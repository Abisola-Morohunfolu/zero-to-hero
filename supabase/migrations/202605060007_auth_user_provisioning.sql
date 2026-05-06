create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  intended_role public.app_role;
  first_name text;
  last_name text;
  organization_name text;
  existing_organization_id bigint;
begin
  intended_role :=
    case coalesce(new.raw_user_meta_data ->> 'intended_role', 'candidate')
      when 'recruiter' then 'recruiter'::public.app_role
      else 'candidate'::public.app_role
    end;

  first_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'first_name', new.raw_user_meta_data ->> 'given_name', '')), '');
  last_name := nullif(trim(coalesce(new.raw_user_meta_data ->> 'last_name', new.raw_user_meta_data ->> 'family_name', '')), '');
  organization_name := nullif(
    trim(coalesce(new.raw_user_meta_data ->> 'organization_name', new.raw_user_meta_data ->> 'company_name', '')),
    ''
  );

  insert into public.user_roles (user_id, role)
  values (new.id, intended_role)
  on conflict (user_id) do nothing;

  if intended_role = 'candidate' then
    insert into public.candidate_profiles (user_id, first_name, last_name)
    values (new.id, first_name, last_name)
    on conflict (user_id) do nothing;

    return new;
  end if;

  insert into public.recruiter_profiles (user_id, first_name, last_name)
  values (new.id, first_name, last_name)
  on conflict (user_id) do nothing;

  select organization_memberships.organization_id
  into existing_organization_id
  from public.organization_memberships
  where organization_memberships.user_id = new.id
  order by organization_memberships.id asc
  limit 1;

  if existing_organization_id is null then
    insert into public.organizations (name, created_by_user_id)
    values (coalesce(organization_name, 'New organization'), new.id)
    returning id into existing_organization_id;

    insert into public.organization_memberships (organization_id, user_id, role)
    values (existing_organization_id, new.id, 'owner')
    on conflict (organization_id, user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_auth_user();
