-- ===== Enums =====
create type public.app_role as enum ('visitor', 'business', 'staff', 'admin');
create type public.role_status as enum ('pending', 'active', 'rejected');
create type public.business_status as enum ('pending', 'verified', 'rejected');
create type public.experience_status as enum ('draft', 'live', 'paused');
create type public.stamp_method as enum ('qr', 'code');
create type public.return_intent as enum ('yes', 'maybe', 'no');

-- ===== Profiles and roles =====
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  language text not null default 'en' check (language in ('en', 'ar')),
  beyond_id text not null unique,
  is_minor boolean not null default false,
  guardian_consent_at timestamptz,
  is_youth boolean not null default false,
  created_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant update (display_name, language, guardian_consent_at, is_youth) on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  status public.role_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select, insert, update, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role and status = 'active'
  )
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Read own profile or admin reads all" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Update own profile or admin updates" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
  with check (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create policy "Read own roles or admin reads all" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Only admins add roles" on public.user_roles
  for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Only admins change roles" on public.user_roles
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Only admins remove roles" on public.user_roles
  for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- Only admins (or server code) may record guardian consent or the youth flag.
create or replace function public.guard_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.guardian_consent_at is distinct from old.guardian_consent_at
      or new.is_youth is distinct from old.is_youth)
     and auth.uid() is not null
     and not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only an admin can change guardian consent or the youth flag';
  end if;
  return new;
end $$;
revoke execute on function public.guard_profile_fields() from public, anon, authenticated;
create trigger guard_profile_fields before update on public.profiles
  for each row execute function public.guard_profile_fields();

-- BEYOND ID: BND- plus 4 characters, no look-alikes, unique.
create or replace function public.generate_beyond_id()
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  candidate text;
begin
  loop
    candidate := 'BND-';
    for i in 1..4 loop
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.profiles where beyond_id = candidate);
  end loop;
  return candidate;
end $$;
revoke execute on function public.generate_beyond_id() from public, anon, authenticated;

-- Signup: profile + active visitor role + optional pending business/staff request. Never admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_name text;
  v_intent text;
begin
  v_name := left(coalesce(nullif(trim(meta->>'display_name'), ''), split_part(coalesce(new.email, 'Guest'), '@', 1)), 60);
  insert into public.profiles (id, display_name, language, beyond_id, is_minor)
  values (
    new.id,
    v_name,
    case when meta->>'language' = 'ar' then 'ar' else 'en' end,
    public.generate_beyond_id(),
    coalesce(meta->>'is_minor', 'false') = 'true'
  );
  insert into public.user_roles (user_id, role, status) values (new.id, 'visitor', 'active');
  v_intent := meta->>'requested_role';
  if v_intent in ('business', 'staff') then
    insert into public.user_roles (user_id, role, status)
    values (new.id, v_intent::public.app_role, 'pending');
  end if;
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== Content =====
create table public.destinations (
  id uuid primary key default gen_random_uuid(),
  name_en text, name_ar text,
  region_en text, region_ar text,
  category text,
  summary_en text, summary_ar text,
  maps_url text,
  is_verified boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.destinations to authenticated;
grant all on public.destinations to service_role;
alter table public.destinations enable row level security;
create policy "Signed-in users read destinations" on public.destinations for select to authenticated using (true);
create policy "Admins add destinations" on public.destinations for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit destinations" on public.destinations for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove destinations" on public.destinations for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name_en text, name_ar text,
  description_en text, description_ar text,
  category text,
  area text,
  maps_url text,
  contact_phone text,
  contact_email text,
  contact_public boolean not null default false,
  status public.business_status not null default 'pending',
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index businesses_owner_id_idx on public.businesses (owner_id);
create index businesses_status_idx on public.businesses (status);
grant select, insert, update, delete on public.businesses to authenticated;
grant all on public.businesses to service_role;
alter table public.businesses enable row level security;
create policy "Owner or admin reads business" on public.businesses for select to authenticated
  using (owner_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Active business owner or admin adds business" on public.businesses for insert to authenticated
  with check (
    (owner_id = (select auth.uid()) and (select public.has_role((select auth.uid()), 'business')))
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Owner or admin edits business" on public.businesses for update to authenticated
  using (
    (owner_id = (select auth.uid()) and (select public.has_role((select auth.uid()), 'business')))
    or (select public.has_role((select auth.uid()), 'admin'))
  )
  with check (
    (owner_id = (select auth.uid()) and (select public.has_role((select auth.uid()), 'business')))
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Admins remove businesses" on public.businesses for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- Only admins verify a business, change its owner or mark it as demo.
create or replace function public.guard_business_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.has_role(auth.uid(), 'admin') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending';
    new.is_demo := false;
  elsif new.status is distinct from old.status
     or new.owner_id is distinct from old.owner_id
     or new.is_demo is distinct from old.is_demo then
    raise exception 'Only an admin can verify a business or change its owner';
  end if;
  return new;
end $$;
revoke execute on function public.guard_business_fields() from public, anon, authenticated;
create trigger guard_business_fields before insert or update on public.businesses
  for each row execute function public.guard_business_fields();

create table public.experiences (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses(id) on delete cascade,
  destination_id uuid references public.destinations(id) on delete set null,
  title_en text, title_ar text,
  description_en text, description_ar text,
  how_to_en text, how_to_ar text,
  story_en text, story_ar text,
  stamp_glyph text,
  status public.experience_status not null default 'draft',
  allow_owner_stamping boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index experiences_business_id_idx on public.experiences (business_id);
create index experiences_destination_id_idx on public.experiences (destination_id);
create index experiences_status_idx on public.experiences (status);
grant select, insert, update, delete on public.experiences to authenticated;
grant all on public.experiences to service_role;
alter table public.experiences enable row level security;
create policy "Read live, own or admin experiences" on public.experiences for select to authenticated
  using (
    status = 'live'
    or business_id in (select id from public.businesses where owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Owner or admin adds experience" on public.experiences for insert to authenticated
  with check (
    ((select public.has_role((select auth.uid()), 'business'))
      and business_id in (select id from public.businesses where owner_id = (select auth.uid())))
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Owner or admin edits experience" on public.experiences for update to authenticated
  using (
    ((select public.has_role((select auth.uid()), 'business'))
      and business_id in (select id from public.businesses where owner_id = (select auth.uid())))
    or (select public.has_role((select auth.uid()), 'admin'))
  )
  with check (
    ((select public.has_role((select auth.uid()), 'business'))
      and business_id in (select id from public.businesses where owner_id = (select auth.uid())))
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Owner or admin removes experience" on public.experiences for delete to authenticated
  using (
    ((select public.has_role((select auth.uid()), 'business'))
      and business_id in (select id from public.businesses where owner_id = (select auth.uid())))
    or (select public.has_role((select auth.uid()), 'admin'))
  );

-- Only admins switch on owner stamping or mark demo; owners go live only once verified.
create or replace function public.guard_experience_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.has_role(auth.uid(), 'admin') then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.allow_owner_stamping := false;
    new.is_demo := false;
  elsif new.allow_owner_stamping is distinct from old.allow_owner_stamping
     or new.is_demo is distinct from old.is_demo
     or new.business_id is distinct from old.business_id then
    raise exception 'Only an admin can change owner stamping, demo status or the owning business';
  end if;
  if new.status = 'live' and not exists (
    select 1 from public.businesses b where b.id = new.business_id and b.status = 'verified'
  ) then
    raise exception 'An experience can go live only after its business is verified';
  end if;
  return new;
end $$;
revoke execute on function public.guard_experience_fields() from public, anon, authenticated;
create trigger guard_experience_fields before insert or update on public.experiences
  for each row execute function public.guard_experience_fields();

create table public.collections (
  id uuid primary key default gen_random_uuid(),
  name_en text, name_ar text,
  glyph text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.collections to authenticated;
grant all on public.collections to service_role;
alter table public.collections enable row level security;
create policy "Signed-in users read collections" on public.collections for select to authenticated using (true);
create policy "Admins add collections" on public.collections for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit collections" on public.collections for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove collections" on public.collections for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.collection_experiences (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections(id) on delete cascade,
  experience_id uuid not null references public.experiences(id) on delete cascade,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (collection_id, experience_id)
);
create index collection_experiences_experience_id_idx on public.collection_experiences (experience_id);
grant select, insert, update, delete on public.collection_experiences to authenticated;
grant all on public.collection_experiences to service_role;
alter table public.collection_experiences enable row level security;
create policy "Signed-in users read collection items" on public.collection_experiences for select to authenticated using (true);
create policy "Admins add collection items" on public.collection_experiences for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit collection items" on public.collection_experiences for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove collection items" on public.collection_experiences for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- ===== Staff =====
create table public.staff_assignments (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.profiles(id) on delete cascade,
  experience_id uuid not null references public.experiences(id) on delete cascade,
  supervisor_name text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (staff_id, experience_id)
);
create index staff_assignments_experience_id_idx on public.staff_assignments (experience_id);
grant select, insert, update, delete on public.staff_assignments to authenticated;
grant all on public.staff_assignments to service_role;
alter table public.staff_assignments enable row level security;
create policy "Staff read own assignments, admin all" on public.staff_assignments for select to authenticated
  using (staff_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins assign staff" on public.staff_assignments for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit assignments" on public.staff_assignments for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove assignments" on public.staff_assignments for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.profiles(id) on delete cascade,
  experience_id uuid not null references public.experiences(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);
create index shifts_staff_id_idx on public.shifts (staff_id, started_at desc);
create index shifts_experience_id_idx on public.shifts (experience_id);
grant select on public.shifts to authenticated;
grant all on public.shifts to service_role;
alter table public.shifts enable row level security;
create policy "Staff read own shifts, admin all" on public.shifts for select to authenticated
  using (staff_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.ambassador_records (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.profiles(id) on delete cascade,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create index ambassador_records_staff_id_idx on public.ambassador_records (staff_id);
create index ambassador_records_approved_by_idx on public.ambassador_records (approved_by);
grant select, insert, update, delete on public.ambassador_records to authenticated;
grant all on public.ambassador_records to service_role;
alter table public.ambassador_records enable row level security;
create policy "Staff read own record, admin all" on public.ambassador_records for select to authenticated
  using (staff_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add ambassador records" on public.ambassador_records for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit ambassador records" on public.ambassador_records for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove ambassador records" on public.ambassador_records for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- ===== Scan tokens and stamps: written only by server functions =====
create table public.scan_tokens (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.profiles(id) on delete cascade,
  token_hash text not null unique,
  short_code text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index scan_tokens_visitor_id_idx on public.scan_tokens (visitor_id, created_at desc);
grant all on public.scan_tokens to service_role;
alter table public.scan_tokens enable row level security;

create table public.stamps (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null references public.profiles(id) on delete cascade,
  experience_id uuid not null references public.experiences(id) on delete cascade,
  issued_by uuid references public.profiles(id) on delete set null,
  shift_id uuid references public.shifts(id) on delete set null,
  method public.stamp_method not null,
  issued_at timestamptz not null default now(),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  unique (visitor_id, experience_id)
);
create index stamps_experience_id_idx on public.stamps (experience_id);
create index stamps_issued_by_idx on public.stamps (issued_by);
create index stamps_shift_id_idx on public.stamps (shift_id);
grant select on public.stamps to authenticated;
grant all on public.stamps to service_role;
alter table public.stamps enable row level security;
create policy "Visitor, issuer or admin reads stamp" on public.stamps for select to authenticated
  using (
    visitor_id = (select auth.uid())
    or issued_by = (select auth.uid())
    or (select public.has_role((select auth.uid()), 'admin'))
  );

-- ===== Feedback =====
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  stamp_id uuid not null unique references public.stamps(id) on delete cascade,
  visitor_id uuid not null references public.profiles(id) on delete cascade,
  rating smallint check (rating between 1 and 5),
  enjoyed_tags text[] not null default '{}',
  improve_tags text[] not null default '{}',
  comment text,
  would_return public.return_intent,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index feedback_visitor_id_idx on public.feedback (visitor_id);
grant select, delete on public.feedback to authenticated;
grant insert (stamp_id, visitor_id, rating, enjoyed_tags, improve_tags, comment, would_return) on public.feedback to authenticated;
grant update (rating, enjoyed_tags, improve_tags, comment, would_return) on public.feedback to authenticated;
grant all on public.feedback to service_role;
alter table public.feedback enable row level security;
create policy "Visitor reads own feedback, admin all" on public.feedback for select to authenticated
  using (visitor_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Visitor leaves feedback on own stamp" on public.feedback for insert to authenticated
  with check (
    visitor_id = (select auth.uid())
    and stamp_id in (select id from public.stamps where visitor_id = (select auth.uid()))
  );
create policy "Visitor edits own feedback" on public.feedback for update to authenticated
  using (visitor_id = (select auth.uid()))
  with check (visitor_id = (select auth.uid()));
create policy "Visitor removes own feedback" on public.feedback for delete to authenticated
  using (visitor_id = (select auth.uid()));

-- The business a piece of the caller's own feedback belongs to.
create or replace function public.own_feedback_business(_feedback_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select e.business_id
  from public.feedback f
  join public.stamps s on s.id = f.stamp_id
  join public.experiences e on e.id = s.experience_id
  where f.id = _feedback_id and f.visitor_id = auth.uid()
$$;
revoke execute on function public.own_feedback_business(uuid) from public, anon;
grant execute on function public.own_feedback_business(uuid) to authenticated, service_role;

create table public.contact_shares (
  id uuid primary key default gen_random_uuid(),
  feedback_id uuid not null unique references public.feedback(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  contact_value text not null,
  consented_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index contact_shares_business_id_idx on public.contact_shares (business_id);
grant select, delete on public.contact_shares to authenticated;
grant insert (feedback_id, business_id, contact_value) on public.contact_shares to authenticated;
grant all on public.contact_shares to service_role;
alter table public.contact_shares enable row level security;
create policy "Visitor or the business reads contact share" on public.contact_shares for select to authenticated
  using (
    feedback_id in (select id from public.feedback where visitor_id = (select auth.uid()))
    or business_id in (select id from public.businesses where owner_id = (select auth.uid()))
  );
create policy "Adult visitor shares contact on own feedback" on public.contact_shares for insert to authenticated
  with check (
    business_id = public.own_feedback_business(feedback_id)
    and not exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_minor)
  );
create policy "Visitor withdraws contact share" on public.contact_shares for delete to authenticated
  using (feedback_id in (select id from public.feedback where visitor_id = (select auth.uid())));

-- Businesses read feedback only through this view: no visitor identity, no stamp link, date only.
create or replace function public.business_feedback_rows()
returns table (
  id uuid,
  business_id uuid,
  experience_id uuid,
  rating smallint,
  enjoyed_tags text[],
  improve_tags text[],
  comment text,
  would_return public.return_intent,
  is_demo boolean,
  submitted_on date
)
language sql
stable
security definer
set search_path = public
as $$
  select f.id, e.business_id, s.experience_id, f.rating, f.enjoyed_tags, f.improve_tags,
         f.comment, f.would_return, f.is_demo, f.created_at::date
  from public.feedback f
  join public.stamps s on s.id = f.stamp_id
  join public.experiences e on e.id = s.experience_id
  join public.businesses b on b.id = e.business_id
  where (b.owner_id = auth.uid() and public.has_role(auth.uid(), 'business'))
     or public.has_role(auth.uid(), 'admin')
$$;
revoke execute on function public.business_feedback_rows() from public, anon;
grant execute on function public.business_feedback_rows() to authenticated, service_role;
create view public.business_feedback with (security_invoker = on) as
  select * from public.business_feedback_rows();
grant select on public.business_feedback to authenticated, service_role;

-- Public fields of verified businesses; contact details only when the business made them public.
create or replace function public.verified_business_rows()
returns table (
  id uuid,
  name_en text, name_ar text,
  description_en text, description_ar text,
  category text,
  area text,
  maps_url text,
  contact_phone text,
  contact_email text,
  is_demo boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select b.id, b.name_en, b.name_ar, b.description_en, b.description_ar, b.category, b.area, b.maps_url,
         case when b.contact_public then b.contact_phone end,
         case when b.contact_public then b.contact_email end,
         b.is_demo
  from public.businesses b
  where b.status = 'verified' and auth.uid() is not null
$$;
revoke execute on function public.verified_business_rows() from public, anon;
grant execute on function public.verified_business_rows() to authenticated, service_role;
create view public.businesses_public with (security_invoker = on) as
  select * from public.verified_business_rows();
grant select on public.businesses_public to authenticated, service_role;

create table public.insight_summaries (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  response_count integer not null default 0,
  themes jsonb not null default '[]'::jsonb,
  generated_at timestamptz not null default now(),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index insight_summaries_business_id_idx on public.insight_summaries (business_id, generated_at desc);
grant select on public.insight_summaries to authenticated;
grant all on public.insight_summaries to service_role;
alter table public.insight_summaries enable row level security;
create policy "Business or admin reads summaries" on public.insight_summaries for select to authenticated
  using (
    business_id in (select id from public.businesses where owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin'))
  );

-- ===== Audit log (append-only) and pilot notes =====
create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  meta jsonb not null default '{}'::jsonb,
  at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index audit_log_at_idx on public.audit_log (at desc);
create index audit_log_actor_id_idx on public.audit_log (actor_id);
grant select on public.audit_log to authenticated;
grant select, insert on public.audit_log to service_role;
alter table public.audit_log enable row level security;
create policy "Admins read the audit log" on public.audit_log for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.audit_log_append_only()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  raise exception 'The audit log is append-only';
end $$;
revoke execute on function public.audit_log_append_only() from public, anon, authenticated;
create trigger audit_log_append_only before update or delete on public.audit_log
  for each row execute function public.audit_log_append_only();

create table public.pilot_notes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  session_date date,
  place text,
  participants text,
  what_worked text,
  what_confused text,
  what_we_changed text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create index pilot_notes_author_id_idx on public.pilot_notes (author_id);
grant select, insert, update, delete on public.pilot_notes to authenticated;
grant all on public.pilot_notes to service_role;
alter table public.pilot_notes enable row level security;
create policy "Admins read pilot notes" on public.pilot_notes for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add pilot notes" on public.pilot_notes for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit pilot notes" on public.pilot_notes for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove pilot notes" on public.pilot_notes for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
