alter table public.businesses
  add column photo_paths text[] not null default '{}',
  add column rejection_reason text;
alter table public.businesses
  add constraint businesses_photo_limit check (coalesce(array_length(photo_paths, 1), 0) <= 3);
alter table public.profiles add column is_demo boolean not null default false;
alter table public.destinations add column is_paused boolean not null default false;
alter table public.collections add column is_paused boolean not null default false;

update public.destinations set category = 'oases' where category = 'oasis';
update public.destinations set category = 'nature' where category = 'desert';
update public.destinations set category = 'heritage' where category = 'town';
update public.destinations set category = 'islands' where category in ('island', 'coast');

-- A pending or active request is enough to fill in your own business details.
create or replace function public.has_role_request(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role and status in ('pending', 'active')
  )
$$;
revoke execute on function public.has_role_request(uuid, public.app_role) from public, anon;
grant execute on function public.has_role_request(uuid, public.app_role) to authenticated, service_role;

drop policy "Active business owner or admin adds business" on public.businesses;
create policy "Business requester or admin adds business" on public.businesses for insert to authenticated
  with check (
    (owner_id = (select auth.uid()) and (select public.has_role_request((select auth.uid()), 'business')))
    or (select public.has_role((select auth.uid()), 'admin'))
  );
drop policy "Owner or admin edits business" on public.businesses;
create policy "Owner or admin edits business" on public.businesses for update to authenticated
  using (
    (owner_id = (select auth.uid()) and (select public.has_role_request((select auth.uid()), 'business')))
    or (select public.has_role((select auth.uid()), 'admin'))
  )
  with check (
    (owner_id = (select auth.uid()) and (select public.has_role_request((select auth.uid()), 'business')))
    or (select public.has_role((select auth.uid()), 'admin'))
  );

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
    new.rejection_reason := null;
  elsif new.status is distinct from old.status
     or new.owner_id is distinct from old.owner_id
     or new.is_demo is distinct from old.is_demo
     or new.rejection_reason is distinct from old.rejection_reason then
    raise exception 'Only an admin can verify a business or change its owner';
  end if;
  return new;
end $$;

-- Photos of a verified business, for signed-in people.
create or replace function public.business_photos(_business_id uuid)
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select b.photo_paths from public.businesses b
  where b.id = _business_id and b.status = 'verified' and auth.uid() is not null
$$;
revoke execute on function public.business_photos(uuid) from public, anon;
grant execute on function public.business_photos(uuid) to authenticated, service_role;

-- Daily stamp counts for the owner's own business. Never who was stamped.
create or replace function public.business_stamp_days(_business_id uuid)
returns table (day date, stamps bigint)
language sql
stable
security definer
set search_path = public
as $$
  select s.issued_at::date, count(*)
    from public.stamps s
    join public.experiences e on e.id = s.experience_id
    join public.businesses b on b.id = e.business_id
   where b.id = _business_id
     and ((b.owner_id = auth.uid() and public.has_role(auth.uid(), 'business'))
          or public.has_role(auth.uid(), 'admin'))
   group by 1
   order by 1 desc
   limit 400
$$;
revoke execute on function public.business_stamp_days(uuid) from public, anon;
grant execute on function public.business_stamp_days(uuid) to authenticated, service_role;

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.app_settings to authenticated;
grant all on public.app_settings to service_role;
alter table public.app_settings enable row level security;
create policy "Admins read settings" on public.app_settings for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add settings" on public.app_settings for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins change settings" on public.app_settings for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
insert into public.app_settings (key, value) values ('demo_mode', 'false'::jsonb);

-- Evidence counters. Real data only unless demo is included.
create or replace function public.evidence_counts(_include_demo boolean)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Admins only';
  end if;
  with real_stamps as (
    select s.id, s.visitor_id, s.experience_id
      from public.stamps s
      join public.profiles p on p.id = s.visitor_id
      join public.experiences e on e.id = s.experience_id
      left join public.businesses b on b.id = e.business_id
     where _include_demo
        or (not s.is_demo and not p.is_demo and not e.is_demo and not coalesce(b.is_demo, false))
  ), real_feedback as (
    select f.id, f.rating, f.would_return, e.business_id
      from public.feedback f
      join real_stamps s on s.id = f.stamp_id
      join public.experiences e on e.id = s.experience_id
     where _include_demo or not f.is_demo
  ), staff as (
    select p.id, p.is_youth
      from public.profiles p
      join public.user_roles r on r.user_id = p.id and r.role = 'staff' and r.status = 'active'
     where _include_demo or not p.is_demo
  )
  select jsonb_build_object(
    'verified_businesses', (select count(*) from public.businesses b where b.status = 'verified' and (_include_demo or not b.is_demo)),
    'live_experiences', (select count(*) from public.experiences e left join public.businesses b on b.id = e.business_id
                          where e.status = 'live' and (_include_demo or (not e.is_demo and not coalesce(b.is_demo, false)))),
    'stamps', (select count(*) from real_stamps),
    'unique_visitors', (select count(distinct visitor_id) from real_stamps),
    'feedback_responses', (select count(*) from real_feedback),
    'businesses_5plus', (select count(*) from (select business_id from real_feedback where business_id is not null group by 1 having count(*) >= 5) x),
    'avg_rating', (select round(avg(rating)::numeric, 2) from real_feedback where rating is not null),
    'rating_n', (select count(*) from real_feedback where rating is not null),
    'return_yes', (select count(*) from real_feedback where would_return = 'yes'),
    'return_maybe', (select count(*) from real_feedback where would_return = 'maybe'),
    'return_no', (select count(*) from real_feedback where would_return = 'no'),
    'return_n', (select count(*) from real_feedback where would_return is not null),
    'active_ambassadors', (select count(*) from staff),
    'youth_ambassadors', (select count(*) from staff where is_youth),
    'ambassador_seconds', (select coalesce(floor(extract(epoch from sum(sh.ended_at - sh.started_at))), 0)
                             from public.shifts sh join staff st on st.id = sh.staff_id where sh.ended_at is not null),
    'stamps_per_place', (select coalesce(jsonb_agg(jsonb_build_object('title_en', title_en, 'title_ar', title_ar, 'n', n) order by n desc), '[]'::jsonb)
                           from (select e.title_en, e.title_ar, count(*) n
                                   from real_stamps s join public.experiences e on e.id = s.experience_id
                                  group by e.id, e.title_en, e.title_ar) x)
  ) into result;
  return result;
end $$;
revoke execute on function public.evidence_counts(boolean) from public, anon;
grant execute on function public.evidence_counts(boolean) to authenticated, service_role;

-- Demo set: obviously fictional, every row marked is_demo.
create or replace function public.load_demo_data(_visitor uuid, _staff uuid, _owner uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  b1 uuid := 'b0de0000-0000-4000-8000-000000000001';
  b2 uuid := 'b0de0000-0000-4000-8000-000000000002';
  b3 uuid := 'b0de0000-0000-4000-8000-000000000003';
  d1 uuid := 'd0de0000-0000-4000-8000-000000000001';
  d2 uuid := 'd0de0000-0000-4000-8000-000000000002';
  d3 uuid := 'd0de0000-0000-4000-8000-000000000003';
  d4 uuid := 'd0de0000-0000-4000-8000-000000000004';
  d5 uuid := 'd0de0000-0000-4000-8000-000000000005';
  x1 uuid := 'e0de0000-0000-4000-8000-000000000001';
  x2 uuid := 'e0de0000-0000-4000-8000-000000000002';
  x3 uuid := 'e0de0000-0000-4000-8000-000000000003';
  x4 uuid := 'e0de0000-0000-4000-8000-000000000004';
  x5 uuid := 'e0de0000-0000-4000-8000-000000000005';
  x6 uuid := 'e0de0000-0000-4000-8000-000000000006';
  c1 uuid := 'c0de0000-0000-4000-8000-000000000001';
  c2 uuid := 'c0de0000-0000-4000-8000-000000000002';
  c3 uuid := 'c0de0000-0000-4000-8000-000000000003';
begin
  update public.profiles set is_demo = true where id in (_visitor, _staff, _owner);
  insert into public.user_roles (user_id, role, status) values (_staff, 'staff', 'active'), (_owner, 'business', 'active')
  on conflict (user_id, role) do update set status = 'active';

  insert into public.destinations (id, name_en, name_ar, region_en, region_ar, category, summary_en, summary_ar, is_verified, is_demo) values
    (d1, 'Liwa Oasis', 'واحة ليوا', 'Al Dhafra', 'الظفرة', 'oases', 'Liwa Oasis is an oasis area in the Al Dhafra region.', 'واحة ليوا منطقة واحات في منطقة الظفرة.', false, true),
    (d2, 'Sir Bani Yas Island', 'جزيرة صير بني ياس', 'Al Dhafra', 'الظفرة', 'islands', 'Sir Bani Yas Island is an island off the coast of Al Dhafra.', 'جزيرة صير بني ياس جزيرة قبالة ساحل الظفرة.', false, true),
    (d3, 'Dalma Island', 'جزيرة دلما', 'Al Dhafra', 'الظفرة', 'islands', 'Dalma Island is an island in the Al Dhafra region.', 'جزيرة دلما جزيرة في منطقة الظفرة.', false, true),
    (d4, 'Madinat Zayed', 'مدينة زايد', 'Al Dhafra', 'الظفرة', 'heritage', 'Madinat Zayed is a town in the Al Dhafra region.', 'مدينة زايد مدينة في منطقة الظفرة.', false, true),
    (d5, 'Al Mugheirah Bay', 'خليج المغيرة', 'Al Dhafra', 'الظفرة', 'nature', 'Al Mugheirah Bay is a bay on the Al Dhafra coast.', 'خليج المغيرة خليج على ساحل الظفرة.', false, true)
  on conflict (id) do nothing;

  insert into public.businesses (id, owner_id, name_en, name_ar, description_en, description_ar, category, area, status, is_demo) values
    (b1, _owner, 'Demo Dates Farm Stand', 'كشك تمور تجريبي', 'A fictional farm stand used to show how BEYOND works.', 'كشك مزرعة خيالي لعرض طريقة عمل بيوند.', 'oases', 'Liwa Oasis', 'verified', true),
    (b2, _staff, 'Demo Weaving Corner', 'ركن السدو التجريبي', 'A fictional craft corner used to show how BEYOND works.', 'ركن حِرَف خيالي لعرض طريقة عمل بيوند.', 'crafts', 'Madinat Zayed', 'verified', true),
    (b3, _visitor, 'Demo Coast Kitchen', 'مطبخ الساحل التجريبي', 'A fictional kitchen used to show how BEYOND works.', 'مطبخ خيالي لعرض طريقة عمل بيوند.', 'food', 'Dalma Island', 'verified', true)
  on conflict (id) do nothing;

  insert into public.experiences (id, business_id, destination_id, title_en, title_ar, description_en, description_ar, how_to_en, how_to_ar, story_en, story_ar, stamp_glyph, status, allow_owner_stamping, is_demo) values
    (x1, b1, d1, 'Demo date tasting', 'تذوّق تمور تجريبي', 'Sample content: taste three kinds of dates at the stand.', 'محتوى تجريبي: تذوّق ثلاثة أنواع من التمور في الكشك.', 'Visit the stand and show your code to the host.', 'زر الكشك وأظهر رمزك للمضيف.', 'Demo story: every palm here has a name the family still uses.', 'حكاية تجريبية: لكل نخلة هنا اسم ما زالت العائلة تناديها به.', 'TreePalm', 'live', true, true),
    (x2, b1, d1, 'Demo farm walk', 'جولة مزرعة تجريبية', 'Sample content: a short walk between the palms.', 'محتوى تجريبي: جولة قصيرة بين النخيل.', 'Finish the walk and show your code at the gate.', 'أكمل الجولة وأظهر رمزك عند البوابة.', 'Demo story: the old water channel is cleaned by hand before each season.', 'حكاية تجريبية: يُنظَّف مجرى الماء القديم باليد قبل كل موسم.', 'Wheat', 'live', true, true),
    (x3, b2, d4, 'Demo weaving table', 'طاولة السدو التجريبية', 'Sample content: try one row of weaving.', 'محتوى تجريبي: جرّب نسج صف واحد.', 'Weave one row and show your code.', 'انسج صفًا واحدًا وأظهر رمزك.', 'Demo story: each pattern is a signature that a weaver can read.', 'حكاية تجريبية: كل نقش توقيع تقرؤه الناسجة.', 'Store', 'live', false, true),
    (x4, b2, d4, 'Demo pattern stamp', 'ختم النقوش التجريبي', 'Sample content: learn the names of three patterns.', 'محتوى تجريبي: تعرّف على أسماء ثلاثة نقوش.', 'Name one pattern and show your code.', 'سمِّ نقشًا واحدًا وأظهر رمزك.', 'Demo story: red, black and white came first; other colours arrived with trade.', 'حكاية تجريبية: الأحمر والأسود والأبيض أولًا، ثم جاءت بقية الألوان مع التجارة.', 'Landmark', 'live', false, true),
    (x5, b3, d3, 'Demo fish lunch', 'غداء سمك تجريبي', 'Sample content: a shared plate by the water.', 'محتوى تجريبي: طبق مشترك قرب الماء.', 'Order at the counter and show your code.', 'اطلب عند المنضدة وأظهر رمزك.', 'Demo story: the recipe changes with whatever the boats bring in.', 'حكاية تجريبية: تتغيّر الوصفة بحسب ما تجلبه القوارب.', 'Fish', 'live', false, true),
    (x6, b3, d3, 'Demo coffee corner', 'ركن القهوة التجريبي', 'Sample content: a cup of coffee and a date.', 'محتوى تجريبي: فنجان قهوة وتمرة.', 'Ask for a cup and show your code.', 'اطلب فنجانًا وأظهر رمزك.', 'Demo story: the first cup is always poured for the guest.', 'حكاية تجريبية: الفنجان الأول يُصبّ دائمًا للضيف.', 'Coffee', 'live', false, true)
  on conflict (id) do nothing;

  insert into public.collections (id, name_en, name_ar, glyph, is_demo) values
    (c1, 'Demo Oasis Explorer', 'مستكشف الواحة التجريبي', 'TreePalm', true),
    (c2, 'Demo Crafts Explorer', 'مستكشف الحِرَف التجريبي', 'Landmark', true),
    (c3, 'Demo Coast Explorer', 'مستكشف الساحل التجريبي', 'Sailboat', true)
  on conflict (id) do nothing;
  insert into public.collection_experiences (collection_id, experience_id, is_demo) values
    (c1, x1, true), (c1, x2, true), (c2, x3, true), (c2, x4, true), (c3, x5, true), (c3, x6, true)
  on conflict (collection_id, experience_id) do nothing;

  insert into public.staff_assignments (staff_id, experience_id) values (_staff, x1), (_staff, x2)
  on conflict (staff_id, experience_id) do nothing;
  insert into public.shifts (staff_id, experience_id, started_at, ended_at)
  select _staff, x1, now() - interval '1 day 5 hours', now() - interval '1 day 1 hour'
  where not exists (select 1 from public.shifts where staff_id = _staff);

  insert into public.stamps (id, visitor_id, experience_id, issued_by, method, issued_at, is_demo)
  select md5(v.id::text || x.id::text)::uuid, v.id, x.id, _staff, 'qr', now() - (v.n + x.n) * interval '20 hours', true
    from (values (_visitor, 0), (_staff, 1), (_owner, 2)) v(id, n)
   cross join (values (x1, 0), (x2, 1)) x(id, n)
  on conflict do nothing;
  insert into public.stamps (id, visitor_id, experience_id, issued_by, method, issued_at, is_demo)
  values (md5(_visitor::text || x3::text)::uuid, _visitor, x3, null, 'code', now() - interval '2 hours', true)
  on conflict do nothing;

  insert into public.feedback (stamp_id, visitor_id, rating, enjoyed_tags, improve_tags, comment, would_return, is_demo)
  select md5(f.v::text || f.x::text)::uuid, f.v, f.rating, f.enjoyed, f.improve, f.comment, f.ret::public.return_intent, true
    from (values
      (_visitor, x1, 5, array['hospitality','quality'], array[]::text[], 'Demo comment: the host explained every kind of date.', 'yes'),
      (_staff, x1, 4, array['hospitality','authenticity'], array['signage'], 'Demo comment: lovely welcome, but the stand was hard to spot from the road.', 'yes'),
      (_owner, x1, 4, array['quality','value'], array['signage','language'], 'Demo comment: I would like the labels in English too.', 'maybe'),
      (_visitor, x2, 5, array['atmosphere','authenticity'], array[]::text[], 'Demo comment: the walk was calm and shaded.', 'yes'),
      (_staff, x2, 3, array['atmosphere'], array['waiting','signage'], 'Demo comment: we waited a while and were not sure where to start.', 'maybe'),
      (_owner, x2, 4, array['hospitality','atmosphere'], array['hours'], 'Demo comment: opening hours were not posted at the gate.', 'yes')
    ) f(v, x, rating, enjoyed, improve, comment, ret)
  on conflict (stamp_id) do nothing;

  insert into public.pilot_notes (session_date, place, participants, what_worked, what_confused, what_we_changed, is_demo)
  select current_date - 1, 'Demo Dates Farm Stand', 'Demo: 3 testers', 'Demo: scanning took a few seconds.', 'Demo: one tester looked for the code on the Passport tab.', 'Demo: made the My code tab label clearer.', true
  where not exists (select 1 from public.pilot_notes where is_demo);
end $$;

-- Removes every demo row and returns the demo accounts so the server can delete them.
create or replace function public.remove_demo_data()
returns uuid[]
language plpgsql
security definer
set search_path = public
as $$
declare
  demo_users uuid[];
begin
  select coalesce(array_agg(id), '{}') into demo_users from public.profiles where is_demo;
  delete from public.insight_summaries where is_demo or business_id in (select id from public.businesses where is_demo);
  delete from public.feedback where is_demo;
  delete from public.stamps where is_demo;
  delete from public.collection_experiences where is_demo or collection_id in (select id from public.collections where is_demo);
  delete from public.collections where is_demo;
  delete from public.experiences where is_demo;
  delete from public.businesses where is_demo;
  delete from public.destinations where is_demo;
  delete from public.pilot_notes where is_demo;
  return demo_users;
end $$;
revoke execute on function public.load_demo_data(uuid, uuid, uuid) from public, anon, authenticated;
revoke execute on function public.remove_demo_data() from public, anon, authenticated;
grant execute on function public.load_demo_data(uuid, uuid, uuid) to service_role;
grant execute on function public.remove_demo_data() to service_role;

-- Business photos: an owner manages only the files in their own folder.
create policy "Owners upload own business photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'business-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners replace own business photos" on storage.objects for update to authenticated
  using (bucket_id = 'business-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'business-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Owners delete own business photos" on storage.objects for delete to authenticated
  using (bucket_id = 'business-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);