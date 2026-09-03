-- Adds video post support. Run this once in the Supabase SQL editor.

alter table public.posts
  add column if not exists media_type text not null default 'photo';

alter table public.posts
  add constraint posts_media_type_check check (media_type in ('photo', 'video'));
