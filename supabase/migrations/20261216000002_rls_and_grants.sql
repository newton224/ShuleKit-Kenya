-- =====================================================================
-- Row Level Security and privileges
--
-- Model: deny by default. Supabase grants broad table privileges to the
-- anon/authenticated roles by default, so we revoke everything and grant
-- back only what each role needs. RLS then limits which rows are visible.
-- All payment, order and purchase WRITES happen on the server with the
-- service-role key (which bypasses RLS and never reaches the browser).
-- =====================================================================

-- ---------- reset privileges ----------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------- enable RLS everywhere ----------
alter table public.profiles                 enable row level security;
alter table public.levels                   enable row level security;
alter table public.grades                   enable row level security;
alter table public.categories               enable row level security;
alter table public.subjects                 enable row level security;
alter table public.resources                enable row level security;
alter table public.bundles                  enable row level security;
alter table public.bundle_items             enable row level security;
alter table public.carts                    enable row level security;
alter table public.cart_items               enable row level security;
alter table public.coupons                  enable row level security;
alter table public.orders                   enable row level security;
alter table public.order_items              enable row level security;
alter table public.payments                 enable row level security;
alter table public.purchases                enable row level security;
alter table public.downloads                enable row level security;
alter table public.saved_resources          enable row level security;
alter table public.reviews                  enable row level security;
alter table public.contributor_applications enable row level security;
alter table public.app_settings             enable row level security;

-- ---------- profiles ----------
-- Users may read their own profile and edit ONLY name, phone and avatar.
-- role / status / email can never be changed through the API by a user.
grant select on public.profiles to authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;

create policy profiles_select_own on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy profiles_select_admin on public.profiles for select to authenticated
  using ((select public.is_admin()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------- public taxonomy ----------
grant select on public.levels, public.grades, public.categories, public.subjects to anon, authenticated;
grant insert, update, delete on public.levels, public.grades, public.categories, public.subjects to authenticated;

create policy levels_public_read on public.levels for select to anon, authenticated using (is_active);
create policy grades_public_read on public.grades for select to anon, authenticated using (is_active);
create policy categories_public_read on public.categories for select to anon, authenticated using (is_active);
create policy subjects_public_read on public.subjects for select to anon, authenticated using (is_active);

create policy levels_admin_all on public.levels for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy grades_admin_all on public.grades for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy categories_admin_all on public.categories for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy subjects_admin_all on public.subjects for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- resources ----------
-- COLUMN-LEVEL privileges: storage_path, file_hash and internal ids are never readable
-- through the API, so a paid file's location cannot leak even though the catalogue is public.
grant select (
  id, title, slug, description, category_id, grade_id, subject_id, term, year, price,
  compare_at_price, cover_image, preview_path, file_format, file_size, includes,
  curriculum_alignment, status, purchase_count, published_at, search_text, created_at, updated_at
) on public.resources to anon, authenticated;
grant insert, update, delete on public.resources to authenticated;

create policy resources_public_read on public.resources for select to anon, authenticated
  using (status = 'published');
-- Buyers keep access to what they bought, even if it is later unpublished.
create policy resources_buyer_read on public.resources for select to authenticated
  using (exists (
    select 1 from public.purchases p
    where p.resource_id = resources.id and p.user_id = (select auth.uid())
  ));
create policy resources_admin_all on public.resources for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- bundles ----------
grant select on public.bundles, public.bundle_items to anon, authenticated;
grant insert, update, delete on public.bundles, public.bundle_items to authenticated;

create policy bundles_public_read on public.bundles for select to anon, authenticated using (status = 'published');
create policy bundles_admin_all on public.bundles for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy bundle_items_public_read on public.bundle_items for select to anon, authenticated
  using (exists (select 1 from public.bundles b where b.id = bundle_id and b.status = 'published'));
create policy bundle_items_admin_all on public.bundle_items for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- carts ----------
grant select, insert, delete on public.carts, public.cart_items to authenticated;

create policy carts_own on public.carts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy cart_items_own on public.cart_items for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = (select auth.uid())));

-- ---------- orders, order items, payments, purchases, downloads: READ-ONLY for users ----------
grant select on public.orders, public.order_items, public.purchases, public.downloads to authenticated;
-- Payments: no raw Safaricom payload or request ids for the client.
grant select (
  id, order_id, user_id, amount, phone_number, provider, mpesa_receipt_number,
  transaction_status, result_desc, created_at, updated_at
) on public.payments to authenticated;

create policy orders_select_own on public.orders for select to authenticated using (user_id = (select auth.uid()));
create policy orders_select_admin on public.orders for select to authenticated using ((select public.is_admin()));

create policy order_items_select_own on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = (select auth.uid())));
create policy order_items_select_admin on public.order_items for select to authenticated using ((select public.is_admin()));

create policy payments_select_own on public.payments for select to authenticated using (user_id = (select auth.uid()));
create policy payments_select_admin on public.payments for select to authenticated using ((select public.is_admin()));

create policy purchases_select_own on public.purchases for select to authenticated using (user_id = (select auth.uid()));
create policy purchases_select_admin on public.purchases for select to authenticated using ((select public.is_admin()));

create policy downloads_select_own on public.downloads for select to authenticated using (user_id = (select auth.uid()));
create policy downloads_select_admin on public.downloads for select to authenticated using ((select public.is_admin()));

-- ---------- saved resources ----------
grant select, insert, delete on public.saved_resources to authenticated;
create policy saved_own on public.saved_resources for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- reviews: only genuine buyers may review ----------
grant select (id, resource_id, rating, comment, created_at) on public.reviews to anon, authenticated;
grant insert (user_id, resource_id, rating, comment) on public.reviews to authenticated;
grant update (rating, comment) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;

create policy reviews_public_read on public.reviews for select to anon, authenticated using (true);
create policy reviews_insert_buyer on public.reviews for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.purchases p where p.user_id = (select auth.uid()) and p.resource_id = reviews.resource_id)
  );
create policy reviews_update_own on public.reviews for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy reviews_delete_own on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------- contributor applications ----------
grant select on public.contributor_applications to authenticated;
grant insert (user_id, bio) on public.contributor_applications to authenticated;
grant update on public.contributor_applications to authenticated;

create policy contrib_select_own on public.contributor_applications for select to authenticated using (user_id = (select auth.uid()));
create policy contrib_insert_own on public.contributor_applications for insert to authenticated
  with check (user_id = (select auth.uid()) and application_status = 'pending');
create policy contrib_admin_all on public.contributor_applications for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ---------- coupons and settings: admin only ----------
grant select, insert, update, delete on public.coupons, public.app_settings to authenticated;
create policy coupons_admin_all on public.coupons for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy app_settings_admin_all on public.app_settings for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
