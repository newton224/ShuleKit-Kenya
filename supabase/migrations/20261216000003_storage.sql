-- =====================================================================
-- Storage buckets
--   covers, previews, promo : PUBLIC (safe, marketing-grade images/previews)
--   resources               : PRIVATE (paid files). No policy grants read access to
--                             anon or authenticated; downloads use short-lived signed
--                             URLs minted by the server after purchase verification.
-- Public buckets can be read by URL but cannot be LISTED (no select policy).
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('covers',    'covers',    true,  5242880,  array['image/jpeg', 'image/png', 'image/webp']),
  ('previews',  'previews',  true,  10485760, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  ('promo',     'promo',     true,  5242880,  array['image/jpeg', 'image/png', 'image/webp']),
  ('resources', 'resources', false, 52428800, array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip'
  ])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Only administrators may write to any bucket from the browser/API. (Server uploads use the service role.)
create policy storage_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('covers', 'previews', 'promo', 'resources') and (select public.is_admin()));
create policy storage_admin_update on storage.objects for update to authenticated
  using (bucket_id in ('covers', 'previews', 'promo', 'resources') and (select public.is_admin()))
  with check (bucket_id in ('covers', 'previews', 'promo', 'resources') and (select public.is_admin()));
create policy storage_admin_delete on storage.objects for delete to authenticated
  using (bucket_id in ('covers', 'previews', 'promo', 'resources') and (select public.is_admin()));
