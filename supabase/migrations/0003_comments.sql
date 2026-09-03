-- Adds comments on posts. Run this once in the Supabase SQL editor.

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

alter table public.comments enable row level security;

create policy "members can view all comments"
  on public.comments for select
  to authenticated
  using (true);

create policy "members can comment"
  on public.comments for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "owner, post owner, or admin can delete a comment"
  on public.comments for delete
  to authenticated
  using (
    user_id = auth.uid()
    or exists (select 1 from public.posts p where p.id = post_id and p.user_id = auth.uid())
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin)
  );
