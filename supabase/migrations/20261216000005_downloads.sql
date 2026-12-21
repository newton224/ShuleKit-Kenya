-- =====================================================================
-- Secure downloads
-- The server calls record_download() (service role only). It proves the user
-- bought the resource, enforces the per-purchase download limit atomically,
-- records the download, and returns the private storage path so the server can
-- mint a short-lived signed URL. The path is never exposed to the browser.
-- =====================================================================
create or replace function public.record_download(p_user uuid, p_resource uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status   text;
  v_purchase uuid;
  v_path     text;
  v_format   text;
  v_slug     text;
  v_limit    integer;
  v_used     integer;
  v_download uuid;
begin
  select status into v_status from public.profiles where id = p_user;
  if v_status is distinct from 'active' then raise exception 'account_inactive'; end if;

  -- Lock the purchase row so two simultaneous requests cannot both slip under the limit.
  select id into v_purchase from public.purchases where user_id = p_user and resource_id = p_resource for update;
  if v_purchase is null then raise exception 'not_purchased'; end if;

  select storage_path, file_format, slug into v_path, v_format, v_slug from public.resources where id = p_resource;
  if v_path is null then raise exception 'file_unavailable'; end if;

  select coalesce((select (value #>> '{}')::integer from public.app_settings where key = 'download_limit_per_purchase'), 10) into v_limit;
  select count(*) into v_used from public.downloads where purchase_id = v_purchase;
  if v_limit > 0 and v_used >= v_limit then raise exception 'download_limit_reached'; end if;

  insert into public.downloads (user_id, resource_id, purchase_id) values (p_user, p_resource, v_purchase) returning id into v_download;

  return jsonb_build_object(
    'download_id', v_download, 'storage_path', v_path, 'file_format', v_format, 'slug', v_slug,
    'used', v_used + 1, 'limit', v_limit
  );
end;
$$;

revoke all on function public.record_download(uuid, uuid) from public, anon, authenticated;
grant execute on function public.record_download(uuid, uuid) to service_role;
