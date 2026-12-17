-- Public business directory, storefront offerings, youth opportunities and stamp art.
alter table public.businesses
  add column is_youth_led boolean not null default false,
  add column latitude double precision,
  add column longitude double precision;
alter table public.businesses
  add constraint businesses_latitude_range check (latitude is null or latitude between -90 and 90),
  add constraint businesses_longitude_range check (longitude is null or longitude between -180 and 180);

alter table public.experiences
  add column stamp_shape text,
  add column stamp_ink text,
  add column stamp_border text,
  add column stamp_text text;
alter table public.experiences
  add constraint experiences_stamp_shape_check check (stamp_shape is null or stamp_shape in ('circle', 'oval', 'rectangle', 'postal', 'triangle')),
  add constraint experiences_stamp_ink_check check (stamp_ink is null or stamp_ink in ('burgundy', 'blue', 'green', 'purple', 'red')),
  add constraint experiences_stamp_border_check check (stamp_border is null or stamp_border in ('single', 'double', 'dashed')),
  add constraint experiences_stamp_text_length check (stamp_text is null or char_length(stamp_text) <= 24);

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
    new.is_youth_led := false;
    new.rejection_reason := null;
  elsif new.status is distinct from old.status
     or new.owner_id is distinct from old.owner_id
     or new.is_demo is distinct from old.is_demo
     or new.is_youth_led is distinct from old.is_youth_led
     or new.rejection_reason is distinct from old.rejection_reason then
    raise exception 'Only an admin can verify a business or change its owner';
  end if;
  return new;
end $$;

drop view public.businesses_public;
drop function public.verified_business_rows();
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
  photo_paths text[],
  latitude double precision,
  longitude double precision,
  is_youth_led boolean,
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
         b.photo_paths, b.latitude, b.longitude, b.is_youth_led, b.is_demo
    from public.businesses b
   where b.status = 'verified' and auth.uid() is not null
$$;
revoke execute on function public.verified_business_rows() from public, anon;
grant execute on function public.verified_business_rows() to authenticated, service_role;
create view public.businesses_public with (security_invoker = on) as
  select * from public.verified_business_rows();
grant select on public.businesses_public to authenticated, service_role;

create table public.business_offerings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  offering_type text not null check (offering_type in ('product', 'service', 'menu_item')),
  title_en text not null,
  title_ar text,
  description_en text,
  description_ar text,
  price_label_en text,
  price_label_ar text,
  is_available boolean not null default true,
  is_published boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index business_offerings_business_id_idx on public.business_offerings (business_id, display_order, created_at);
create index business_offerings_public_idx on public.business_offerings (business_id, display_order)
  where is_published and is_available;
grant select, insert, update, delete on public.business_offerings to authenticated;
grant all on public.business_offerings to service_role;
alter table public.business_offerings enable row level security;
create policy "Read public or own business offerings" on public.business_offerings for select to authenticated
  using (
    (is_published and is_available and business_id in (select bp.id from public.businesses_public bp))
    or business_id in (select b.id from public.businesses b where b.owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Verified owners add offerings" on public.business_offerings for insert to authenticated
  with check (
    (
      (select public.has_role((select auth.uid()), 'business'))
      and exists (
        select 1 from public.businesses b
        where b.id = business_id and b.owner_id = (select auth.uid()) and b.status = 'verified'
      )
    )
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Verified owners edit offerings" on public.business_offerings for update to authenticated
  using (
    (
      (select public.has_role((select auth.uid()), 'business'))
      and exists (
        select 1 from public.businesses b
        where b.id = business_id and b.owner_id = (select auth.uid()) and b.status = 'verified'
      )
    )
    or (select public.has_role((select auth.uid()), 'admin'))
  )
  with check (
    (
      (select public.has_role((select auth.uid()), 'business'))
      and exists (
        select 1 from public.businesses b
        where b.id = business_id and b.owner_id = (select auth.uid()) and b.status = 'verified'
      )
    )
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Business owners or admins remove offerings" on public.business_offerings for delete to authenticated
  using (
    business_id in (select b.id from public.businesses b where b.owner_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin'))
  );

create table public.youth_opportunities (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete cascade,
  organizer_business_id uuid references public.businesses(id) on delete cascade,
  title_en text not null,
  title_ar text,
  description_en text not null,
  description_ar text,
  category text not null default 'community' check (category in ('tour_guide', 'storyteller', 'experience_host', 'visitor_support', 'language_support', 'creative', 'event_support', 'community')),
  area text,
  start_date date,
  end_date date,
  eligibility_en text,
  eligibility_ar text,
  skills_en text,
  skills_ar text,
  supervisor_label text,
  status text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint youth_opportunities_date_order check (end_date is null or start_date is null or end_date >= start_date),
  constraint youth_opportunities_supervised check (status <> 'open' or nullif(btrim(supervisor_label), '') is not null)
);
create index youth_opportunities_created_by_idx on public.youth_opportunities (created_by, created_at desc);
create index youth_opportunities_business_id_idx on public.youth_opportunities (organizer_business_id);
create index youth_opportunities_public_idx on public.youth_opportunities (status, created_at desc);
grant select, insert, update, delete on public.youth_opportunities to authenticated;
grant all on public.youth_opportunities to service_role;
alter table public.youth_opportunities enable row level security;
create policy "Read open or own youth opportunities" on public.youth_opportunities for select to authenticated
  using (status = 'open' or created_by = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Verified businesses add youth opportunities" on public.youth_opportunities for insert to authenticated
  with check (
    (
      created_by = (select auth.uid())
      and (select public.has_role((select auth.uid()), 'business'))
      and not is_demo
      and exists (
        select 1 from public.businesses b
        where b.id = organizer_business_id and b.owner_id = (select auth.uid()) and b.status = 'verified'
      )
    )
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Verified businesses edit youth opportunities" on public.youth_opportunities for update to authenticated
  using (
    (created_by = (select auth.uid()) and (select public.has_role((select auth.uid()), 'business')))
    or (select public.has_role((select auth.uid()), 'admin'))
  )
  with check (
    (
      created_by = (select auth.uid())
      and (select public.has_role((select auth.uid()), 'business'))
      and not is_demo
      and exists (
        select 1 from public.businesses b
        where b.id = organizer_business_id and b.owner_id = (select auth.uid()) and b.status = 'verified'
      )
    )
    or (select public.has_role((select auth.uid()), 'admin'))
  );
create policy "Owners or admins remove youth opportunities" on public.youth_opportunities for delete to authenticated
  using (created_by = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create table public.youth_applications (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.youth_opportunities(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  note text,
  status text not null default 'interested' check (status in ('interested', 'withdrawn')),
  created_at timestamptz not null default now()
);
create index youth_applications_opportunity_id_idx on public.youth_applications (opportunity_id);
create index youth_applications_applicant_id_idx on public.youth_applications (applicant_id, created_at desc);
create unique index youth_applications_one_active_idx on public.youth_applications (opportunity_id, applicant_id)
  where status = 'interested';
grant select, insert, update on public.youth_applications to authenticated;
grant all on public.youth_applications to service_role;
alter table public.youth_applications enable row level security;
create policy "Visitors read their own opportunity interest" on public.youth_applications for select to authenticated
  using (applicant_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Eligible visitors express opportunity interest" on public.youth_applications for insert to authenticated
  with check (
    applicant_id = (select auth.uid())
    and status = 'interested'
    and exists (select 1 from public.youth_opportunities o where o.id = opportunity_id and o.status = 'open')
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and (not p.is_minor or p.guardian_consent_at is not null)
    )
  );
create policy "Visitors withdraw their own opportunity interest" on public.youth_applications for update to authenticated
  using (applicant_id = (select auth.uid()))
  with check (applicant_id = (select auth.uid()) and status = 'withdrawn');

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
create trigger business_offerings_touch_updated_at before update on public.business_offerings
  for each row execute function public.touch_updated_at();
create trigger youth_opportunities_touch_updated_at before update on public.youth_opportunities
  for each row execute function public.touch_updated_at();