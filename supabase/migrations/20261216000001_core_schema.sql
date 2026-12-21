-- =====================================================================
-- ShuleKit Kenya - core schema
-- Amounts are whole Kenya Shillings (integers). Digital goods have no
-- quantities, so cart_items has no quantity column.
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

create sequence if not exists public.order_number_seq start 1000;

-- ---------- helper trigger functions ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- profiles ----------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  email       text not null,
  phone       text check (phone is null or phone ~ '^\+?[0-9]{9,15}$'),
  role        text not null default 'customer' check (role in ('customer', 'contributor', 'admin')),
  status      text not null default 'active' check (status in ('active', 'suspended')),
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role);
create index profiles_email_idx on public.profiles (lower(email));
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Role helper used by RLS policies. SECURITY DEFINER so it can read profiles
-- without recursing into profiles' own policies.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and status = 'active'
  );
$$;

-- New auth user -> profile. Role is ALWAYS 'customer'; client metadata is never trusted for it.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 120));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function public.sync_profile_email();

-- ---------- taxonomy (configurable without code changes) ----------
create table public.levels (
  slug        text primary key check (slug ~ '^[a-z0-9-]+$'),
  name        text not null,
  grade_range text not null,
  description text not null default '',
  sort_order  integer not null default 0,
  is_active   boolean not null default true
);

create table public.grades (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  slug       text not null unique check (slug ~ '^[a-z0-9-]+$'),
  level      text not null references public.levels (slug) on update cascade,
  sort_order integer not null default 0,
  is_active  boolean not null default true
);
create index grades_level_idx on public.grades (level, sort_order);

create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique check (slug ~ '^[a-z0-9-]+$'),
  description text not null default '',
  icon        text not null default 'other',
  sort_order  integer not null default 0,
  is_active   boolean not null default true
);

create table public.subjects (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique check (slug ~ '^[a-z0-9-]+$'),
  learning_area text,
  description   text not null default '',
  levels        text[] not null default '{}',
  is_active     boolean not null default true
);

-- ---------- resources ----------
create table public.resources (
  id                    uuid primary key default gen_random_uuid(),
  title                 text not null check (char_length(title) between 3 and 200),
  slug                  text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  description           text not null check (char_length(description) between 10 and 5000),
  category_id           uuid not null references public.categories (id),
  grade_id              uuid not null references public.grades (id),
  subject_id            uuid references public.subjects (id),
  term                  text not null default 'all-terms' check (term in ('term-1', 'term-2', 'term-3', 'all-terms')),
  year                  integer check (year between 2020 and 2100),
  price                 integer not null default 0 check (price between 0 and 100000),
  compare_at_price      integer check (compare_at_price is null or compare_at_price > price),
  cover_image           text,
  storage_path          text,      -- path inside the PRIVATE 'resources' bucket. Never exposed to anon/authenticated.
  preview_path          text,      -- path inside the public 'previews' bucket
  file_format           text not null default 'pdf' check (file_format in ('pdf', 'docx', 'doc', 'pptx', 'xlsx', 'zip')),
  file_size             bigint check (file_size is null or file_size > 0),
  file_hash             text,      -- SHA-256 for duplicate detection
  includes              text[] not null default '{}',
  curriculum_alignment  text,
  status                text not null default 'draft' check (status in ('draft', 'pending_review', 'published', 'unpublished')),
  contributor_id        uuid references public.profiles (id) on delete set null,
  created_by            uuid references public.profiles (id) on delete set null,
  purchase_count        integer not null default 0 check (purchase_count >= 0),
  published_at          timestamptz,
  search_text           text not null default '',
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  -- A resource cannot go live without a file to sell.
  constraint resources_published_needs_file check (status <> 'published' or storage_path is not null)
);
create unique index resources_file_hash_key on public.resources (file_hash) where file_hash is not null;
create index resources_status_published_idx on public.resources (status, published_at desc);
create index resources_category_idx on public.resources (category_id);
create index resources_grade_idx on public.resources (grade_id);
create index resources_subject_idx on public.resources (subject_id);
create index resources_price_idx on public.resources (price);
create index resources_popularity_idx on public.resources (purchase_count desc);
create index resources_search_trgm_idx on public.resources using gin (search_text gin_trgm_ops);

create or replace function public.resources_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  cat_name   text;
  grade_name text;
  grade_lvl  text;
  subj_name  text;
begin
  select name into cat_name from public.categories where id = new.category_id;
  select name, level into grade_name, grade_lvl from public.grades where id = new.grade_id;
  select name into subj_name from public.subjects where id = new.subject_id;

  new.search_text := lower(concat_ws(' ',
    new.title, new.description, cat_name, grade_name, grade_lvl, subj_name,
    new.term, new.curriculum_alignment, array_to_string(new.includes, ' ')));

  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;

create trigger resources_before_write
  before insert or update on public.resources
  for each row execute function public.resources_before_write();
create trigger resources_updated_at before update on public.resources
  for each row execute function public.set_updated_at();

-- ---------- bundles ----------
create table public.bundles (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 3 and 200),
  slug        text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  price       integer not null check (price between 0 and 100000),
  cover_image text,
  status      text not null default 'draft' check (status in ('draft', 'published', 'unpublished')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger bundles_updated_at before update on public.bundles
  for each row execute function public.set_updated_at();

create table public.bundle_items (
  bundle_id   uuid not null references public.bundles (id) on delete cascade,
  resource_id uuid not null references public.resources (id) on delete restrict,
  primary key (bundle_id, resource_id)
);
create index bundle_items_resource_idx on public.bundle_items (resource_id);

-- ---------- carts (server-side cart for future sync) ----------
create table public.carts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null unique references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.cart_items (
  id          uuid primary key default gen_random_uuid(),
  cart_id     uuid not null references public.carts (id) on delete cascade,
  resource_id uuid not null references public.resources (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (cart_id, resource_id)
);

-- ---------- coupons (discount codes: future phase) ----------
create table public.coupons (
  id             uuid primary key default gen_random_uuid(),
  code           text not null check (code = upper(code) and char_length(code) between 3 and 40),
  discount_type  text not null check (discount_type in ('percent', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  expiry_date    timestamptz,
  usage_limit    integer check (usage_limit is null or usage_limit > 0),
  times_used     integer not null default 0 check (times_used >= 0),
  active         boolean not null default true,
  created_at     timestamptz not null default now(),
  constraint coupons_percent_range check (discount_type <> 'percent' or discount_value <= 100)
);
create unique index coupons_code_key on public.coupons (code);

-- ---------- orders and payments ----------
create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_number    text not null unique default (
    'SK-' || to_char(now() at time zone 'Africa/Nairobi', 'YYMMDD') || '-' || lpad(nextval('public.order_number_seq')::text, 6, '0')
  ),
  -- RESTRICT: financial records are retained; accounts with orders are anonymised, never hard-deleted.
  user_id         uuid not null references public.profiles (id) on delete restrict,
  subtotal_amount integer not null default 0 check (subtotal_amount >= 0),
  discount_amount integer not null default 0 check (discount_amount >= 0),
  total_amount    integer not null check (total_amount >= 0),
  coupon_id       uuid references public.coupons (id),
  payment_status  text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'cancelled')),
  order_status    text not null default 'created' check (order_status in ('created', 'awaiting_payment', 'completed', 'cancelled')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (payment_status, created_at desc);
create trigger orders_updated_at before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.orders (id) on delete cascade,
  resource_id       uuid not null references public.resources (id) on delete restrict,
  price_at_purchase integer not null check (price_at_purchase >= 0),
  unique (order_id, resource_id)
);
create index order_items_resource_idx on public.order_items (resource_id);

create table public.payments (
  id                   uuid primary key default gen_random_uuid(),
  order_id             uuid not null references public.orders (id) on delete restrict,
  user_id              uuid not null references public.profiles (id) on delete restrict,
  amount               integer not null check (amount > 0),
  phone_number         text not null check (phone_number ~ '^254[0-9]{9}$'),
  provider             text not null default 'mpesa' check (provider in ('mpesa')),
  merchant_request_id  text,
  checkout_request_id  text unique,
  mpesa_receipt_number text,
  transaction_status   text not null default 'initiated'
    check (transaction_status in ('initiated', 'pending', 'success', 'failed', 'cancelled', 'timeout')),
  result_code          integer,
  result_desc          text,
  callback_data        jsonb,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  -- A payment can only be 'success' with a receipt number from Safaricom.
  constraint payments_success_needs_receipt check (transaction_status <> 'success' or mpesa_receipt_number is not null)
);
create unique index payments_receipt_key on public.payments (mpesa_receipt_number) where mpesa_receipt_number is not null;
create index payments_order_idx on public.payments (order_id);
create index payments_user_idx on public.payments (user_id, created_at desc);
create trigger payments_updated_at before update on public.payments
  for each row execute function public.set_updated_at();

-- An order can only become 'paid' when a successful payment for the full amount exists
-- (free orders, total 0, are the only exception).
create or replace function public.orders_validate_paid()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.payment_status = 'paid' and (tg_op = 'INSERT' or old.payment_status is distinct from 'paid') then
    if new.total_amount > 0 and not exists (
      select 1 from public.payments p
      where p.order_id = new.id and p.transaction_status = 'success' and p.amount = new.total_amount
    ) then
      raise exception 'order cannot be marked paid without a successful payment for the full amount';
    end if;
  end if;
  return new;
end;
$$;

create trigger orders_validate_paid
  before insert or update of payment_status on public.orders
  for each row execute function public.orders_validate_paid();

-- ---------- purchases (the right to download) ----------
create table public.purchases (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete restrict,
  resource_id  uuid not null references public.resources (id) on delete restrict,
  order_id     uuid not null references public.orders (id) on delete restrict,
  payment_id   uuid references public.payments (id) on delete restrict,
  purchased_at timestamptz not null default now(),
  unique (user_id, resource_id)  -- no duplicate purchases
);
create index purchases_resource_idx on public.purchases (resource_id);
create index purchases_order_idx on public.purchases (order_id);

-- A purchase must be tied to a paid order that belongs to the same user and contains the resource.
create or replace function public.purchases_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  o record;
begin
  select id, user_id, payment_status, total_amount into o from public.orders where id = new.order_id;
  if o.id is null or o.user_id <> new.user_id then
    raise exception 'purchase must belong to the order owner';
  end if;
  if o.payment_status <> 'paid' then
    raise exception 'purchase requires a paid order';
  end if;
  if not exists (select 1 from public.order_items oi where oi.order_id = new.order_id and oi.resource_id = new.resource_id) then
    raise exception 'resource is not part of the order';
  end if;
  if o.total_amount > 0 and (
    new.payment_id is null or not exists (
      select 1 from public.payments p
      where p.id = new.payment_id and p.order_id = new.order_id and p.transaction_status = 'success'
    )
  ) then
    raise exception 'purchase requires a successful payment';
  end if;
  return new;
end;
$$;

create trigger purchases_validate
  before insert on public.purchases
  for each row execute function public.purchases_validate();

create or replace function public.purchases_count_sale()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.resources set purchase_count = purchase_count + 1 where id = new.resource_id;
  return new;
end;
$$;

create trigger purchases_count_sale
  after insert on public.purchases
  for each row execute function public.purchases_count_sale();

create table public.downloads (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  resource_id   uuid not null references public.resources (id) on delete cascade,
  purchase_id   uuid not null references public.purchases (id) on delete cascade,
  downloaded_at timestamptz not null default now()
);
create index downloads_user_idx on public.downloads (user_id, downloaded_at desc);
create index downloads_purchase_idx on public.downloads (purchase_id);

-- ---------- engagement ----------
create table public.saved_resources (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  resource_id uuid not null references public.resources (id) on delete cascade,
  created_at  timestamptz not null default now(),
  unique (user_id, resource_id)
);
create index saved_resources_user_idx on public.saved_resources (user_id, created_at desc);

create table public.reviews (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  resource_id uuid not null references public.resources (id) on delete cascade,
  rating      smallint not null check (rating between 1 and 5),
  comment     text check (comment is null or char_length(comment) <= 2000),
  created_at  timestamptz not null default now(),
  unique (user_id, resource_id)
);
create index reviews_resource_idx on public.reviews (resource_id);

-- ---------- contributors (future phase) ----------
create table public.contributor_applications (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references public.profiles (id) on delete cascade,
  application_status text not null default 'pending' check (application_status in ('pending', 'approved', 'rejected')),
  bio                text check (bio is null or char_length(bio) <= 2000),
  submitted_at       timestamptz not null default now(),
  reviewed_at        timestamptz,
  reviewed_by        uuid references public.profiles (id) on delete set null
);
create index contributor_applications_user_idx on public.contributor_applications (user_id);

-- ---------- platform settings (download limits, commission, ...) ----------
create table public.app_settings (
  key         text primary key check (key ~ '^[a-z0-9_]+$'),
  value       jsonb not null,
  description text not null default '',
  updated_at  timestamptz not null default now()
);
create trigger app_settings_updated_at before update on public.app_settings
  for each row execute function public.set_updated_at();
