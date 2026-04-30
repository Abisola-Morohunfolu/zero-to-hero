create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
as $$
declare
  claims jsonb;
  current_role public.app_role;
  current_account_status public.account_status;
begin
  claims := event->'claims';

  select user_roles.role, user_roles.account_status
  into current_role, current_account_status
  from public.user_roles
  where user_roles.user_id = (event->>'user_id')::uuid;

  if current_role is null then
    return jsonb_build_object('claims', claims);
  end if;

  claims := jsonb_set(
    claims,
    '{app_metadata}',
    coalesce(claims->'app_metadata', '{}'::jsonb)
      || jsonb_build_object(
        'platform_role', current_role,
        'account_status', current_account_status
      ),
    true
  );

  return jsonb_build_object('claims', claims);
end;
$$;

grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from anon, authenticated, public;
