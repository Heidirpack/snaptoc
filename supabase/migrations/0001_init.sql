-- snaptoc schema: profiles, invites, posts, likes + RLS
-- Run this once in the Supabase SQL editor for your project.

-- ---------- profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are visible to any signed-in member"
  on public.profiles for select
  to authenticated
  using (true);

create policy "a user can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

-- Auto-create a profile row whenever a new auth user is created
-- (this fires both for invite redemptions and any future signups).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------- invites ----------
create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  created_by uuid not null references public.profiles (id),
  invited_email text,
  used_by uuid references public.profiles (id),
  used_at timestamptz,
  expires_at timestamptz not null default (now() + interval '14 days'),
  created_at timestamptz not null default now()
);

alter table public.invites enable row level security;

create policy "members can view invites"
  on public.invites for select
  to authenticated
  using (true);

create policy "members can create invites"
  on public.invites for insert
  to authenticated
  with check (created_by = auth.uid());

-- No client-side update/delete policy: invites are only marked "used" by the
-- redeem-invite edge function, which runs with the service role key.

-- ---------- posts ----------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  image_path text not null,
  filter text not null default 'original',
  caption text,
  created_at timestamptz not null default now()
);

alter table public.posts enable row level security;

create policy "members can view all posts"
  on public.posts for select
  to authenticated
  using (true);

create policy "members can create their own posts"
  on public.posts for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "owner or admin can delete a post"
  on public.posts for delete
  to authenticated
  using (
    user_id = auth.uid()
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );

-- ---------- likes ----------
create table if not exists public.likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.likes enable row level security;

create policy "members can view all likes"
  on public.likes for select
  to authenticated
  using (true);

create policy "members can like posts"
  on public.likes for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "members can unlike their own like"
  on public.likes for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------- storage ----------
insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do nothing;

create policy "members can read photos"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'photos');

create policy "members can upload their own photos"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "owner or admin can delete a photo"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
    )
  );

-- ---------- helper RPC: validate an invite code without needing auth ----------
create or replace function public.check_invite(invite_code text)
returns boolean
language sql
security definer set search_path = public
stable
as $$
  select exists (
    select 1 from public.invites
    where code = invite_code
      and used_by is null
      and expires_at > now()
  );
$$;

grant execute on function public.check_invite(text) to anon, authenticated;
