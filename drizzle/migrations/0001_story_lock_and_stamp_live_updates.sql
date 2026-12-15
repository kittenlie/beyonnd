-- Stories stay locked in the database: the browser can no longer read the story columns directly.
revoke select on public.experiences from authenticated;
grant select (id, business_id, destination_id, title_en, title_ar, description_en, description_ar,
              how_to_en, how_to_ar, stamp_glyph, status, allow_owner_stamping, is_demo, created_at)
  on public.experiences to authenticated;

-- Returns a story only to a visitor stamped there, the owning business, or an admin.
create or replace function public.experience_story(_experience_id uuid)
returns table (story_en text, story_ar text)
language sql
stable
security definer
set search_path = public
as $$
  select e.story_en, e.story_ar
  from public.experiences e
  where e.id = _experience_id
    and (
      exists (select 1 from public.stamps s where s.experience_id = e.id and s.visitor_id = auth.uid())
      or exists (select 1 from public.businesses b where b.id = e.business_id and b.owner_id = auth.uid())
      or public.has_role(auth.uid(), 'admin')
    )
$$;
revoke execute on function public.experience_story(uuid) from public, anon;
grant execute on function public.experience_story(uuid) to authenticated, service_role;

-- A new stamp reaches its visitor's open passport straight away.
alter publication supabase_realtime add table public.stamps;