-- =====================================================================
-- Admin support: audit log, dashboard/report aggregates, last-admin guard.
-- Aggregate functions are service-role only; the Next.js admin pages call them
-- after requireAdmin() succeeds.
-- =====================================================================

-- ---------- audit log of administrator actions ----------
create table public.admin_audit_log (
  id          bigint generated always as identity primary key,
  admin_id    uuid references public.profiles (id) on delete set null,
  action      text not null check (char_length(action) between 3 and 80),
  target_type text,
  target_id   text,
  details     jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;
create policy admin_audit_log_select_admin on public.admin_audit_log for select to authenticated
  using ((select public.is_admin()));

-- ---------- never lock everyone out ----------
create or replace function public.profiles_protect_last_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.role = 'admin' and old.status = 'active' and (new.role <> 'admin' or new.status <> 'active') then
    if not exists (select 1 from public.profiles where id <> old.id and role = 'admin' and status = 'active') then
      raise exception 'last_admin';
    end if;
  end if;
  return new;
end;
$$;
create trigger profiles_protect_last_admin
  before update of role, status on public.profiles
  for each row execute function public.profiles_protect_last_admin();

-- ---------- overview numbers ----------
create or replace function public.admin_overview()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'users_total',          (select count(*) from public.profiles),
    'users_30d',            (select count(*) from public.profiles where created_at > now() - interval '30 days'),
    'resources_published',  (select count(*) from public.resources where status = 'published'),
    'resources_draft',      (select count(*) from public.resources where status <> 'published'),
    'orders_paid',          (select count(*) from public.orders where payment_status = 'paid' and total_amount > 0),
    'orders_pending',       (select count(*) from public.orders where payment_status = 'pending'),
    'revenue_total',        coalesce((select sum(amount) from public.payments where transaction_status = 'success'), 0),
    'revenue_30d',          coalesce((select sum(amount) from public.payments where transaction_status = 'success' and updated_at > now() - interval '30 days'), 0),
    'downloads_30d',        (select count(*) from public.downloads where downloaded_at > now() - interval '30 days'),
    'needs_review',         (
      select count(*) from public.payments
      where (transaction_status in ('pending', 'timeout') and checkout_request_id is not null and created_at < now() - interval '15 minutes')
         or (transaction_status = 'failed' and result_desc like 'Amount mismatch%')
    )
  );
$$;

-- ---------- sales report (Kenya dates, successful M-Pesa payments only) ----------
create or replace function public.admin_report(p_from date, p_to date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with pay as (
    select p.order_id, p.amount, (p.updated_at at time zone 'Africa/Nairobi')::date as day
    from public.payments p
    where p.transaction_status = 'success'
      and (p.updated_at at time zone 'Africa/Nairobi')::date between p_from and p_to
  ),
  daily as (select day, count(*)::int as orders, sum(amount)::int as revenue from pay group by day),
  items as (select oi.resource_id, oi.price_at_purchase from pay join public.order_items oi on oi.order_id = pay.order_id),
  top as (
    select r.id, r.title, count(*)::int as sales, sum(i.price_at_purchase)::int as revenue
    from items i join public.resources r on r.id = i.resource_id
    group by r.id, r.title order by sum(i.price_at_purchase) desc, count(*) desc limit 10
  ),
  cats as (
    select c.name, count(*)::int as sales, sum(i.price_at_purchase)::int as revenue
    from items i join public.resources r on r.id = i.resource_id join public.categories c on c.id = r.category_id
    group by c.name order by sum(i.price_at_purchase) desc
  )
  select jsonb_build_object(
    'orders',     (select count(*) from pay),
    'revenue',    coalesce((select sum(amount) from pay), 0),
    'daily',      coalesce((select jsonb_agg(to_jsonb(d) order by d.day) from daily d), '[]'::jsonb),
    'top',        coalesce((select jsonb_agg(to_jsonb(t)) from top t), '[]'::jsonb),
    'categories', coalesce((select jsonb_agg(to_jsonb(c)) from cats c), '[]'::jsonb)
  );
$$;

revoke all on function public.profiles_protect_last_admin() from public, anon, authenticated;
revoke all on function public.admin_overview() from public, anon, authenticated;
revoke all on function public.admin_report(date, date) from public, anon, authenticated;
grant execute on function public.admin_overview() to service_role;
grant execute on function public.admin_report(date, date) to service_role;
