-- Security hardening: stop authenticated users from writing privileged columns
-- via the anon key. RLS row checks (auth.uid() = id) don't restrict WHICH
-- columns change, so we guard them with BEFORE UPDATE triggers and tighten the
-- listing-media / chat-media storage policies to the owner's folder.

-- ---------------------------------------------------------------------------
-- 1. profiles: only admins/mods (or service_role) may change role, ban state,
--    verification and review stats. Everyone else gets these columns reverted.
-- ---------------------------------------------------------------------------
create or replace function public.guard_profile_privileged_cols()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  is_staff boolean;
begin
  -- service_role (e.g. webhooks / server jobs) has no auth.uid(); let it through
  if auth.uid() is null then
    return new;
  end if;

  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'moderator')
  ) into is_staff;

  if not is_staff then
    new.role           := old.role;
    new.is_banned      := old.is_banned;
    new.banned_until   := old.banned_until;
    new.ban_reason     := old.ban_reason;
    new.is_verified    := old.is_verified;
    new.rating         := old.rating;
    new.completed_deals := old.completed_deals;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_guard_privileged_cols on public.profiles;
create trigger profiles_guard_privileged_cols
before update on public.profiles
for each row
execute function public.guard_profile_privileged_cols();

-- ---------------------------------------------------------------------------
-- 2. listings: boosted_until is paid promotion — only the Stripe webhook
--    (service_role, no auth.uid()) may change it. Owners keep editing
--    everything else (title, price, status, etc.).
-- ---------------------------------------------------------------------------
create or replace function public.guard_listing_boost()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- service_role has no auth.uid(); let the webhook set the boost
  if auth.uid() is null then
    return new;
  end if;

  if new.boosted_until is distinct from old.boosted_until then
    new.boosted_until := old.boosted_until;
  end if;

  return new;
end;
$$;

drop trigger if exists listings_guard_boost on public.listings;
create trigger listings_guard_boost
before update on public.listings
for each row
execute function public.guard_listing_boost();

-- ---------------------------------------------------------------------------
-- 3. storage: scope listing-media / chat-media writes to the uploader's own
--    folder (paths are `<uid>/<file>`), so nobody can overwrite or delete
--    another user's photos. Public read stays unchanged.
-- ---------------------------------------------------------------------------
drop policy if exists "listing media authenticated upload" on storage.objects;
create policy "listing media authenticated upload"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'listing-media'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "listing media authenticated update" on storage.objects;
create policy "listing media authenticated update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'listing-media'
  and auth.uid()::text = (storage.foldername(name))[1]
)
with check (
  bucket_id = 'listing-media'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "listing media authenticated delete" on storage.objects;
create policy "listing media authenticated delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'listing-media'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "chat media authenticated upload" on storage.objects;
create policy "chat media authenticated upload"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'chat-media'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "chat media authenticated update" on storage.objects;
create policy "chat media authenticated update"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'chat-media'
  and auth.uid()::text = (storage.foldername(name))[1]
)
with check (
  bucket_id = 'chat-media'
  and auth.uid()::text = (storage.foldername(name))[1]
);

drop policy if exists "chat media authenticated delete" on storage.objects;
create policy "chat media authenticated delete"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'chat-media'
  and auth.uid()::text = (storage.foldername(name))[1]
);
