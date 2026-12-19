-- licethub database setup. Run this once in the Supabase SQL Editor.
-- Safe to run again: tables use "if not exists", policies are dropped first.

-- ============ TABLES ============

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  username_changed_at timestamptz,
  branch text check (branch in ('CSE','AIDS','MECH','ECE','EEE')),
  batch text check (batch in ('2026-30','2025-29','2024-28','2023-27')),
  role text not null default 'student' check (role in ('student','moderator','admin')),
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  blocked boolean not null default false,
  blocked_reason text,
  onboarded boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.student_private (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  college_email text not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  category text not null check (category in ('paper','notes','book','other')),
  title text not null,
  file_path text not null,
  file_name text,
  file_size bigint,
  file_hash text,
  uploader_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','approved','fishy','rejected')),
  ai_note text,
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  image_path text,
  author_id uuid not null references public.profiles(id) on delete cascade,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room text not null default 'normal' check (room in ('normal','promotion','achievement')),
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null default '',
  image_path text,
  created_at timestamptz not null default now(),
  constraint messages_body_check check (char_length(body) <= 2000 and (char_length(body) >= 1 or image_path is not null))
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('message','material')),
  target_id uuid not null,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null default '',
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.username_changes (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  changed_at timestamptz not null default now()
);

create table if not exists public.reactions (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('message','announcement')),
  target_id uuid not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  unique (target_type, target_id, user_id, emoji)
);

create index if not exists messages_room_created_idx on public.messages (room, created_at);
create index if not exists username_changes_user_idx on public.username_changes (user_id, changed_at desc);
create index if not exists reactions_target_idx on public.reactions (target_type, target_id);
create index if not exists materials_subject_idx on public.materials (subject_id, category, status);
create index if not exists reports_status_idx on public.reports (status);

-- ============ HELPER FUNCTIONS ============

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and not blocked);
$$;

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('moderator','admin') and not blocked);
$$;

create or replace function public.is_verified() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'verified' and not blocked and onboarded);
$$;

-- ============ NEW USER TRIGGER ============

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  is_admin_user boolean := lower(new.email) = 'akflamen@gmail.com';
  base_name text := split_part(coalesce(new.email, 'user'), '@', 1);
  meta_name text := coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', '');
begin
  insert into public.profiles (id, username, role, status, onboarded)
  values (
    new.id,
    left(regexp_replace(coalesce(nullif(meta_name, ''), base_name), '[^A-Za-z0-9_.]', '', 'g'), 24),
    case when is_admin_user then 'admin' else 'student' end,
    case when is_admin_user then 'verified' else 'pending' end,
    false
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ PROFILE PROTECTION TRIGGER ============

create or replace function public.protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  admin boolean := public.is_admin();
  claims text := coalesce(current_setting('request.jwt.claims', true), '');
  jwt_role text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role', '');
  used int;
  oldest timestamptz;
begin
  -- Direct SQL (no JWT) and service role are trusted. Inside a security definer
  -- function current_user is the owner, so check the JWT role instead.
  if claims = '' or jwt_role in ('service_role', 'supabase_admin') then
    return new;
  end if;

  if not admin then
    if new.role is distinct from old.role
      or new.status is distinct from old.status
      or new.blocked is distinct from old.blocked
      or new.blocked_reason is distinct from old.blocked_reason
      or new.id is distinct from old.id
      or new.created_at is distinct from old.created_at then
      raise exception 'Only an admin can change role, status or block.';
    end if;
  end if;

  if old.role = 'admin' and new.role <> 'admin' and old.id = auth.uid() then
    raise exception 'You cannot remove your own admin role.';
  end if;

  new.username := trim(new.username);

  if new.username is distinct from old.username then
    if length(new.username) < 3 or length(new.username) > 24 then
      raise exception 'Username must be 3 to 24 characters.';
    end if;
    if new.username !~ '^[A-Za-z0-9_.]+$' then
      raise exception 'Username can use only letters, numbers, dot and underscore.';
    end if;
    if old.onboarded then
      select count(*), min(changed_at) into used, oldest
      from public.username_changes
      where user_id = old.id and changed_at > now() - interval '30 days';
      if used >= 3 then
        raise exception 'You can change your username only 3 times in 30 days. Next change is on %.',
          to_char(oldest + interval '30 days', 'DD Mon YYYY');
      end if;
      insert into public.username_changes (user_id) values (old.id);
      new.username_changed_at := now();
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists protect_profile_trigger on public.profiles;
create trigger protect_profile_trigger
  before update on public.profiles
  for each row execute function public.protect_profile();

-- ============ ROW LEVEL SECURITY ============

alter table public.profiles enable row level security;
alter table public.student_private enable row level security;
alter table public.subjects enable row level security;
alter table public.materials enable row level security;
alter table public.announcements enable row level security;
alter table public.messages enable row level security;
alter table public.reports enable row level security;
alter table public.username_changes enable row level security;
alter table public.reactions enable row level security;

-- profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select to authenticated
  using (public.is_verified() or id = auth.uid() or public.is_staff());

drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- student_private
drop policy if exists "private_select" on public.student_private;
create policy "private_select" on public.student_private for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists "private_insert" on public.student_private;
create policy "private_insert" on public.student_private for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "private_update" on public.student_private;
create policy "private_update" on public.student_private for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

drop policy if exists "private_delete" on public.student_private;
create policy "private_delete" on public.student_private for delete to authenticated
  using (public.is_admin());

-- subjects
drop policy if exists "subjects_select" on public.subjects;
create policy "subjects_select" on public.subjects for select to authenticated
  using (public.is_verified() or public.is_staff());

drop policy if exists "subjects_admin" on public.subjects;
create policy "subjects_admin" on public.subjects for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- materials
drop policy if exists "materials_select" on public.materials;
create policy "materials_select" on public.materials for select to authenticated
  using ((status = 'approved' and public.is_verified()) or uploader_id = auth.uid() or public.is_staff());

drop policy if exists "materials_insert" on public.materials;
create policy "materials_insert" on public.materials for insert to authenticated
  with check (uploader_id = auth.uid() and status = 'pending' and public.is_verified());

drop policy if exists "materials_update_staff" on public.materials;
create policy "materials_update_staff" on public.materials for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop policy if exists "materials_delete_staff" on public.materials;
create policy "materials_delete_staff" on public.materials for delete to authenticated
  using (public.is_staff());

-- announcements
drop policy if exists "announcements_select" on public.announcements;
create policy "announcements_select" on public.announcements for select to authenticated
  using (public.is_verified() or public.is_staff());

drop policy if exists "announcements_insert_staff" on public.announcements;
drop policy if exists "announcements_insert_verified" on public.announcements;
create policy "announcements_insert_verified" on public.announcements for insert to authenticated
  with check (author_id = auth.uid() and public.is_verified());

drop policy if exists "announcements_update_staff" on public.announcements;
create policy "announcements_update_staff" on public.announcements for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop policy if exists "announcements_delete_staff" on public.announcements;
create policy "announcements_delete_staff" on public.announcements for delete to authenticated
  using (public.is_staff());

-- messages
drop policy if exists "messages_select" on public.messages;
create policy "messages_select" on public.messages for select to authenticated
  using (public.is_verified());

drop policy if exists "messages_insert" on public.messages;
create policy "messages_insert" on public.messages for insert to authenticated
  with check (user_id = auth.uid() and public.is_verified());

drop policy if exists "messages_delete_staff" on public.messages;
create policy "messages_delete_staff" on public.messages for delete to authenticated
  using (public.is_staff());

-- reports
drop policy if exists "reports_insert" on public.reports;
create policy "reports_insert" on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and public.is_verified());

drop policy if exists "reports_select_staff" on public.reports;
create policy "reports_select_staff" on public.reports for select to authenticated
  using (public.is_staff());

drop policy if exists "reports_update_staff" on public.reports;
create policy "reports_update_staff" on public.reports for update to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop policy if exists "reports_delete_staff" on public.reports;
create policy "reports_delete_staff" on public.reports for delete to authenticated
  using (public.is_staff());

-- username_changes: read own rows, writes happen only in the trigger
drop policy if exists "username_changes_select" on public.username_changes;
create policy "username_changes_select" on public.username_changes for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- reactions
drop policy if exists "reactions_select" on public.reactions;
create policy "reactions_select" on public.reactions for select to authenticated
  using (public.is_verified());

drop policy if exists "reactions_insert" on public.reactions;
create policy "reactions_insert" on public.reactions for insert to authenticated
  with check (user_id = auth.uid() and public.is_verified());

drop policy if exists "reactions_delete" on public.reactions;
create policy "reactions_delete" on public.reactions for delete to authenticated
  using ((user_id = auth.uid() and public.is_verified()) or public.is_staff());

-- ============ STORAGE ============

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('materials', 'materials', false, 20971520, array['application/pdf'])
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "materials_storage_insert" on storage.objects;
create policy "materials_storage_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'materials' and public.is_verified());

drop policy if exists "materials_storage_select" on storage.objects;
create policy "materials_storage_select" on storage.objects for select to authenticated
  using (bucket_id = 'materials' and public.is_verified());

drop policy if exists "materials_storage_delete" on storage.objects;
create policy "materials_storage_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'materials' and public.is_staff());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('images', 'images', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "images_storage_insert" on storage.objects;
create policy "images_storage_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and public.is_verified() and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "images_storage_delete" on storage.objects;
create policy "images_storage_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (public.is_staff() or (storage.foldername(name))[1] = auth.uid()::text));

-- reactions are cleaned up when the message or announcement is deleted
create or replace function public.delete_reactions_for_target() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from public.reactions where target_id = old.id;
  return old;
end;
$$;

drop trigger if exists cleanup_message_reactions on public.messages;
create trigger cleanup_message_reactions
  after delete on public.messages
  for each row execute function public.delete_reactions_for_target();

drop trigger if exists cleanup_announcement_reactions on public.announcements;
create trigger cleanup_announcement_reactions
  after delete on public.announcements
  for each row execute function public.delete_reactions_for_target();

-- ============ REALTIME ============

do $$
begin
  alter publication supabase_realtime add table public.messages;
  alter publication supabase_realtime add table public.reactions;
exception when duplicate_object then
  null;
end $$;

-- ============ SEED ============

insert into public.subjects (code, name, slug)
values ('MA24101', 'Maths', 'ma24101')
on conflict (code) do nothing;
