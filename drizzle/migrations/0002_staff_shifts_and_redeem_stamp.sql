-- One open shift per ambassador, and fast lookups of recent attempts.
create unique index shifts_one_open_per_staff_idx on public.shifts (staff_id) where ended_at is null;
create index audit_log_actor_action_at_idx on public.audit_log (actor_id, action, at desc);

-- Any shift is closed at 10 hours.
create or replace function public.close_stale_shifts(_staff_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  with closed as (
    update public.shifts
       set ended_at = started_at + interval '10 hours'
     where staff_id = _staff_id and ended_at is null and started_at <= now() - interval '10 hours'
    returning id, experience_id
  )
  insert into public.audit_log (actor_id, action, entity, entity_id, meta)
  select _staff_id, 'shift_auto_ended', 'shift', id::text, jsonb_build_object('experience_id', experience_id)
  from closed;
$$;

create or replace function public.start_shift(_staff_id uuid, _experience_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_supervisor text;
  v_status public.experience_status;
  v_is_minor boolean;
  v_consent timestamptz;
  v_shift_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(_staff_id::text, 0));

  if not public.has_role(_staff_id, 'staff') then
    return jsonb_build_object('ok', false, 'reason', 'not_staff');
  end if;

  select a.supervisor_name into v_supervisor
    from public.staff_assignments a
   where a.staff_id = _staff_id and a.experience_id = _experience_id and a.active;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_assigned');
  end if;

  select e.status into v_status from public.experiences e where e.id = _experience_id;
  if v_status is distinct from 'live' then
    return jsonb_build_object('ok', false, 'reason', 'place_not_live');
  end if;

  select p.is_minor, p.guardian_consent_at into v_is_minor, v_consent
    from public.profiles p where p.id = _staff_id;
  if v_is_minor and (v_consent is null or coalesce(btrim(v_supervisor), '') = '') then
    return jsonb_build_object('ok', false, 'reason', 'guardian_needed');
  end if;

  perform public.close_stale_shifts(_staff_id);

  with closed as (
    update public.shifts set ended_at = now()
     where staff_id = _staff_id and ended_at is null
    returning id, experience_id
  )
  insert into public.audit_log (actor_id, action, entity, entity_id, meta)
  select _staff_id, 'shift_ended', 'shift', id::text, jsonb_build_object('experience_id', experience_id)
  from closed;

  insert into public.shifts (staff_id, experience_id)
  values (_staff_id, _experience_id)
  returning id into v_shift_id;

  insert into public.audit_log (actor_id, action, entity, entity_id, meta)
  values (_staff_id, 'shift_started', 'shift', v_shift_id::text, jsonb_build_object('experience_id', _experience_id));

  return jsonb_build_object('ok', true, 'shift_id', v_shift_id);
end $$;

create or replace function public.end_shift(_staff_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(_staff_id::text, 0));
  perform public.close_stale_shifts(_staff_id);

  with closed as (
    update public.shifts set ended_at = now()
     where staff_id = _staff_id and ended_at is null
    returning id, experience_id
  )
  insert into public.audit_log (actor_id, action, entity, entity_id, meta)
  select _staff_id, 'shift_ended', 'shift', id::text, jsonb_build_object('experience_id', experience_id)
  from closed;

  return jsonb_build_object('ok', true);
end $$;

-- The one way a stamp is created. Every outcome is written to the audit log.
create or replace function public.redeem_stamp(
  _actor_id uuid,
  _method public.stamp_method,
  _token_hash text,
  _beyond_id text,
  _code text,
  _owner_experience_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_reason text;
  v_mode text := case when _owner_experience_id is null then 'staff' else 'owner' end;
  v_experience_id uuid;
  v_shift_id uuid;
  v_status public.experience_status;
  v_glyph text;
  v_title_en text;
  v_title_ar text;
  v_exp_demo boolean;
  v_token_id uuid;
  v_visitor_id uuid;
  v_expires timestamptz;
  v_used timestamptz;
  v_stamp_id uuid;
  v_first_name text;
  v_beyond_id text;
  v_failures integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(_actor_id::text, 0));

  if exists (
    select 1 from public.audit_log
     where actor_id = _actor_id and action = 'stamp_locked' and at > now() - interval '5 minutes'
  ) then
    insert into public.audit_log (actor_id, action, entity, meta)
    values (_actor_id, 'stamp_refused', 'stamp', jsonb_build_object('reason', 'locked', 'method', _method, 'mode', v_mode));
    return jsonb_build_object('ok', false, 'reason', 'locked');
  end if;

  <<checks>>
  loop
    if _owner_experience_id is null then
      if not public.has_role(_actor_id, 'staff') then
        v_reason := 'not_staff'; exit checks;
      end if;
      perform public.close_stale_shifts(_actor_id);
      -- The place comes from the open shift, never from the phone.
      select s.id, s.experience_id into v_shift_id, v_experience_id
        from public.shifts s
       where s.staff_id = _actor_id and s.ended_at is null
       order by s.started_at desc limit 1;
      if v_shift_id is null then
        v_reason := 'no_shift'; exit checks;
      end if;
      if not exists (
        select 1 from public.staff_assignments a
         where a.staff_id = _actor_id and a.experience_id = v_experience_id and a.active
      ) then
        v_reason := 'not_assigned'; exit checks;
      end if;
    else
      if not public.has_role(_actor_id, 'business') or not exists (
        select 1 from public.experiences e
          join public.businesses b on b.id = e.business_id
         where e.id = _owner_experience_id and b.owner_id = _actor_id
           and b.status = 'verified' and e.allow_owner_stamping
      ) then
        v_reason := 'not_assigned'; exit checks;
      end if;
      v_experience_id := _owner_experience_id;
    end if;

    select e.status, e.stamp_glyph, e.title_en, e.title_ar, e.is_demo
      into v_status, v_glyph, v_title_en, v_title_ar, v_exp_demo
      from public.experiences e where e.id = v_experience_id;
    if v_status is distinct from 'live' then
      v_reason := 'place_not_live'; exit checks;
    end if;

    if _method = 'qr' then
      select t.id, t.visitor_id, t.expires_at, t.used_at
        into v_token_id, v_visitor_id, v_expires, v_used
        from public.scan_tokens t
       where t.token_hash = _token_hash
         for update of t;
      if v_token_id is null then
        v_reason := 'unknown'; exit checks;
      end if;
    else
      -- BEYOND ID and 6-digit code must both match.
      select t.id, t.visitor_id, t.expires_at, t.used_at
        into v_token_id, v_visitor_id, v_expires, v_used
        from public.scan_tokens t
        join public.profiles p on p.id = t.visitor_id
       where p.beyond_id = upper(btrim(_beyond_id)) and t.short_code = _code
       order by (t.used_at is not null), t.created_at desc
       limit 1
         for update of t;
      if v_token_id is null then
        v_reason := 'mismatch'; exit checks;
      end if;
    end if;

    if v_used is not null then
      v_reason := 'used'; exit checks;
    end if;
    if v_expires <= now() then
      v_reason := 'expired'; exit checks;
    end if;
    if v_visitor_id = _actor_id then
      v_reason := 'own_code'; exit checks;
    end if;
    if exists (
      select 1 from public.stamps st where st.visitor_id = v_visitor_id and st.experience_id = v_experience_id
    ) then
      v_reason := 'already_stamped'; exit checks;
    end if;

    begin
      insert into public.stamps (visitor_id, experience_id, issued_by, shift_id, method, is_demo)
      values (v_visitor_id, v_experience_id, _actor_id, v_shift_id, _method, coalesce(v_exp_demo, false))
      returning id into v_stamp_id;
    exception when unique_violation then
      v_reason := 'already_stamped';
    end;
    exit checks;
  end loop;

  if v_reason is not null then
    insert into public.audit_log (actor_id, action, entity, entity_id, meta)
    values (_actor_id, 'stamp_failed', 'stamp', null,
      jsonb_build_object('reason', v_reason, 'method', _method, 'mode', v_mode,
                         'experience_id', v_experience_id, 'shift_id', v_shift_id));
    select count(*) into v_failures from public.audit_log
     where actor_id = _actor_id and action = 'stamp_failed' and at > now() - interval '5 minutes';
    if v_failures >= 10 then
      insert into public.audit_log (actor_id, action, entity, meta)
      values (_actor_id, 'stamp_locked', 'stamp',
        jsonb_build_object('failures', v_failures, 'locked_until', now() + interval '5 minutes'));
    end if;
    return jsonb_build_object('ok', false, 'reason', v_reason);
  end if;

  update public.scan_tokens set used_at = now() where id = v_token_id;

  insert into public.audit_log (actor_id, action, entity, entity_id, meta)
  values (_actor_id, 'stamp_issued', 'stamp', v_stamp_id::text,
    jsonb_build_object('method', _method, 'mode', v_mode, 'experience_id', v_experience_id,
                       'shift_id', v_shift_id, 'visitor_id', v_visitor_id));

  select split_part(btrim(p.display_name), ' ', 1), p.beyond_id
    into v_first_name, v_beyond_id
    from public.profiles p where p.id = v_visitor_id;

  return jsonb_build_object(
    'ok', true, 'stamp_id', v_stamp_id, 'first_name', v_first_name, 'beyond_id', v_beyond_id,
    'glyph', v_glyph, 'title_en', v_title_en, 'title_ar', v_title_ar);
end $$;

revoke execute on function public.close_stale_shifts(uuid) from public, anon, authenticated;
revoke execute on function public.start_shift(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.end_shift(uuid) from public, anon, authenticated;
revoke execute on function public.redeem_stamp(uuid, public.stamp_method, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.close_stale_shifts(uuid) to service_role;
grant execute on function public.start_shift(uuid, uuid) to service_role;
grant execute on function public.end_shift(uuid) to service_role;
grant execute on function public.redeem_stamp(uuid, public.stamp_method, text, text, text, uuid) to service_role;

-- Stamps the caller issued: first name, time and method only. No search, no browsing.
create or replace function public.my_recent_stamps(_shift_id uuid, _experience_id uuid)
returns table (id uuid, first_name text, issued_at timestamptz, method public.stamp_method)
language sql
stable
security definer
set search_path = public
as $$
  select s.id, split_part(btrim(p.display_name), ' ', 1), s.issued_at, s.method
    from public.stamps s
    join public.profiles p on p.id = s.visitor_id
   where s.issued_by = auth.uid()
     and (
       (_shift_id is not null and s.shift_id = _shift_id)
       or (_shift_id is null and s.shift_id is null and s.experience_id = _experience_id
           and s.issued_at > now() - interval '12 hours')
     )
   order by s.issued_at desc
   limit 20
$$;
revoke execute on function public.my_recent_stamps(uuid, uuid) from public, anon;
grant execute on function public.my_recent_stamps(uuid, uuid) to authenticated, service_role;

-- The caller's own shift timeline and totals (their own rows only, under the normal access rules).
create or replace function public.my_shift_timeline()
returns table (shift_id uuid, experience_id uuid, title_en text, title_ar text,
               started_at timestamptz, ended_at timestamptz, stamp_count bigint)
language sql
stable
security invoker
set search_path = public
as $$
  select sh.id, sh.experience_id, e.title_en, e.title_ar, sh.started_at, sh.ended_at,
         (select count(*) from public.stamps st where st.shift_id = sh.id)
    from public.shifts sh
    left join public.experiences e on e.id = sh.experience_id
   where sh.staff_id = auth.uid()
   order by sh.started_at desc
   limit 100
$$;

create or replace function public.my_staff_totals()
returns table (finished_seconds bigint, finished_shifts bigint, places_covered bigint, stamps_issued bigint)
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(floor(extract(epoch from sum(sh.ended_at - sh.started_at))), 0)::bigint,
         count(*),
         count(distinct sh.experience_id),
         (select count(*) from public.stamps st where st.issued_by = auth.uid() and st.shift_id is not null)
    from public.shifts sh
   where sh.staff_id = auth.uid() and sh.ended_at is not null
$$;
revoke execute on function public.my_shift_timeline() from public, anon;
revoke execute on function public.my_staff_totals() from public, anon;
grant execute on function public.my_shift_timeline() to authenticated, service_role;
grant execute on function public.my_staff_totals() to authenticated, service_role;