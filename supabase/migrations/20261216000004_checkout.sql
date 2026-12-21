-- =====================================================================
-- Checkout and payment settlement
--
-- Every function below is SECURITY DEFINER and executable ONLY by the
-- service role. The browser can never call them; the Next.js server calls
-- them after authenticating the user. Prices are read from the database
-- here, so a tampered cart or request body cannot change what is charged.
-- =====================================================================

-- ---------- audit log of everything Safaricom sends us ----------
create table public.mpesa_callbacks (
  id                  bigint generated always as identity primary key,
  checkout_request_id text,
  result_code         integer,
  result_desc         text,
  amount              numeric,
  receipt             text,
  outcome             text not null,
  payload             jsonb not null,
  received_at         timestamptz not null default now()
);
create index mpesa_callbacks_checkout_idx on public.mpesa_callbacks (checkout_request_id);
alter table public.mpesa_callbacks enable row level security;
revoke all on public.mpesa_callbacks from anon, authenticated;
grant select on public.mpesa_callbacks to authenticated;
create policy mpesa_callbacks_select_admin on public.mpesa_callbacks for select to authenticated
  using ((select public.is_admin()));

-- ---------- create an order (and, for paid carts, the pending payment) ----------
create or replace function public.create_checkout(p_user uuid, p_resource_ids uuid[], p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status  text;
  v_ids     uuid[];
  v_found   integer;
  v_total   integer;
  v_order   public.orders%rowtype;
  v_payment uuid;
begin
  -- Serialise checkouts per user so two tabs cannot race each other.
  select status into v_status from public.profiles where id = p_user for update;
  if v_status is null then raise exception 'user_not_found'; end if;
  if v_status <> 'active' then raise exception 'account_inactive'; end if;

  select coalesce(array_agg(distinct x), '{}') into v_ids from unnest(p_resource_ids) as x where x is not null;
  if cardinality(v_ids) = 0 then raise exception 'empty_cart'; end if;
  if cardinality(v_ids) > 20 then raise exception 'too_many_items'; end if;

  -- Prices come from the database, never from the request.
  select count(*), coalesce(sum(price), 0) into v_found, v_total
  from public.resources where id = any (v_ids) and status = 'published';
  if v_found <> cardinality(v_ids) then raise exception 'resource_unavailable'; end if;

  if exists (select 1 from public.purchases where user_id = p_user and resource_id = any (v_ids)) then
    raise exception 'already_purchased';
  end if;

  -- Free items: grant immediately, no payment needed.
  if v_total = 0 then
    insert into public.orders (user_id, subtotal_amount, total_amount, payment_status, order_status)
    values (p_user, 0, 0, 'paid', 'completed') returning * into v_order;
    insert into public.order_items (order_id, resource_id, price_at_purchase)
      select v_order.id, id, price from public.resources where id = any (v_ids);
    insert into public.purchases (user_id, resource_id, order_id)
      select p_user, id, v_order.id from public.resources where id = any (v_ids);
    return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number, 'free', true, 'total', 0);
  end if;

  if p_phone is null or p_phone !~ '^254[0-9]{9}$' then raise exception 'invalid_phone'; end if;

  -- One STK prompt at a time (a prompt stays valid for roughly a minute or two).
  if exists (
    select 1 from public.payments
    where user_id = p_user and transaction_status in ('initiated', 'pending') and created_at > now() - interval '3 minutes'
  ) then
    raise exception 'payment_in_progress';
  end if;

  insert into public.orders (user_id, subtotal_amount, total_amount, payment_status, order_status)
  values (p_user, v_total, v_total, 'pending', 'awaiting_payment') returning * into v_order;
  insert into public.order_items (order_id, resource_id, price_at_purchase)
    select v_order.id, id, price from public.resources where id = any (v_ids);
  insert into public.payments (order_id, user_id, amount, phone_number, transaction_status)
  values (v_order.id, p_user, v_total, p_phone, 'initiated') returning id into v_payment;

  return jsonb_build_object(
    'order_id', v_order.id, 'order_number', v_order.order_number,
    'payment_id', v_payment, 'free', false, 'total', v_total
  );
end;
$$;

-- ---------- settlement (shared by callback, reconciliation and replay) ----------
create or replace function public.settle_payment_core(
  p_checkout text, p_code integer, p_desc text, p_amount numeric, p_receipt text, p_payload jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  pay      public.payments%rowtype;
  v_status text;
begin
  select * into pay from public.payments where checkout_request_id = p_checkout for update;
  if not found then return 'unknown_payment'; end if;

  -- Callbacks are retried and can be replayed: a settled payment is never touched again.
  -- ('timeout' is the one non-final state: a late success callback is still honoured.)
  if pay.transaction_status in ('success', 'failed', 'cancelled') then return 'already_processed'; end if;

  if p_code = 0 then
    if p_receipt is null or btrim(p_receipt) = '' or p_amount is null then
      return 'invalid';  -- never mark paid without a receipt and an amount; leave it for review
    end if;

    if p_amount <> pay.amount then
      update public.payments
        set transaction_status = 'failed', result_code = p_code, callback_data = p_payload,
            result_desc = left('Amount mismatch: received ' || p_amount || ', expected ' || pay.amount || '. Needs manual review.', 300)
        where id = pay.id;
      update public.orders set payment_status = 'failed', order_status = 'cancelled'
        where id = pay.order_id and payment_status = 'pending';
      return 'amount_mismatch';
    end if;

    begin
      update public.payments
        set transaction_status = 'success', mpesa_receipt_number = btrim(p_receipt),
            result_code = p_code, result_desc = left(p_desc, 300), callback_data = p_payload
        where id = pay.id;
    exception when unique_violation then
      return 'duplicate_receipt';  -- this receipt already paid for something else
    end;

    update public.orders set payment_status = 'paid', order_status = 'completed' where id = pay.order_id;
    insert into public.purchases (user_id, resource_id, order_id, payment_id)
      select pay.user_id, oi.resource_id, pay.order_id, pay.id
      from public.order_items oi where oi.order_id = pay.order_id
      on conflict (user_id, resource_id) do nothing;
    return 'success';
  end if;

  v_status := case p_code when 1032 then 'cancelled' when 1037 then 'timeout' else 'failed' end;
  update public.payments
    set transaction_status = v_status, result_code = p_code, result_desc = left(p_desc, 300), callback_data = p_payload
    where id = pay.id;
  update public.orders
    set payment_status = case v_status when 'cancelled' then 'cancelled' else 'failed' end, order_status = 'cancelled'
    where id = pay.order_id and payment_status = 'pending';
  return v_status;
end;
$$;

create or replace function public.settle_payment(
  p_checkout text, p_code integer, p_desc text, p_amount numeric, p_receipt text, p_payload jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_outcome text;
begin
  v_outcome := public.settle_payment_core(p_checkout, p_code, p_desc, p_amount, p_receipt, p_payload);
  insert into public.mpesa_callbacks (checkout_request_id, result_code, result_desc, amount, receipt, outcome, payload)
  values (p_checkout, p_code, left(p_desc, 300), p_amount, p_receipt, v_outcome, p_payload);
  return v_outcome;
end;
$$;

-- ---------- link the Daraja request to our payment ----------
create or replace function public.attach_stk_request(p_payment uuid, p_merchant text, p_checkout text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  cb        record;
  v_outcome text;
begin
  update public.payments
    set merchant_request_id = p_merchant, checkout_request_id = p_checkout, transaction_status = 'pending'
    where id = p_payment and transaction_status = 'initiated';
  if not found then raise exception 'payment_not_initiated'; end if;

  -- Rare race: Safaricom's callback landed before this call. Replay it now.
  select id, result_code, result_desc, amount, receipt, payload into cb
    from public.mpesa_callbacks
    where checkout_request_id = p_checkout and outcome = 'unknown_payment'
    order by id desc limit 1;
  if found then
    v_outcome := public.settle_payment_core(p_checkout, cb.result_code, cb.result_desc, cb.amount, cb.receipt, cb.payload);
    update public.mpesa_callbacks set outcome = 'replayed_' || v_outcome where id = cb.id;
    return v_outcome;
  end if;
  return 'pending';
end;
$$;

-- ---------- Daraja rejected the push request outright ----------
create or replace function public.fail_initiated_payment(p_payment uuid, p_desc text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order uuid;
begin
  update public.payments
    set transaction_status = 'failed', result_desc = left(p_desc, 300)
    where id = p_payment and transaction_status = 'initiated'
    returning order_id into v_order;
  if v_order is not null then
    update public.orders set payment_status = 'failed', order_status = 'cancelled'
      where id = v_order and payment_status = 'pending';
  end if;
end;
$$;

-- ---------- lock the functions down: service role only ----------
revoke all on function public.create_checkout(uuid, uuid[], text) from public, anon, authenticated;
revoke all on function public.settle_payment_core(text, integer, text, numeric, text, jsonb) from public, anon, authenticated;
revoke all on function public.settle_payment(text, integer, text, numeric, text, jsonb) from public, anon, authenticated;
revoke all on function public.attach_stk_request(uuid, text, text) from public, anon, authenticated;
revoke all on function public.fail_initiated_payment(uuid, text) from public, anon, authenticated;

grant execute on function public.create_checkout(uuid, uuid[], text) to service_role;
grant execute on function public.settle_payment(text, integer, text, numeric, text, jsonb) to service_role;
grant execute on function public.attach_stk_request(uuid, text, text) to service_role;
grant execute on function public.fail_initiated_payment(uuid, text) to service_role;
