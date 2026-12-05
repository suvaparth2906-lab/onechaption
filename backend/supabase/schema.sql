-- OneChaption Supabase Schema
-- Run this in your Supabase SQL Editor

create extension if not exists "pgcrypto";

-- 1. videos table
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id text not null default 'anonymous',
  original_video_url text not null,
  audio_url text,
  status text not null default 'processing' check (status in ('processing', 'done', 'failed')),
  created_at timestamptz not null default now()
);

-- 2. captions table
create table if not exists public.captions (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  start_time text not null,
  end_time text not null,
  text text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_captions_video_id on public.captions(video_id);

-- 3. templates table
create table if not exists public.templates (
  id text primary key,
  name text not null,
  font text not null,
  color text not null,
  size integer not null,
  position text not null check (position in ('bottom', 'center', 'top')),
  animation text not null,
  preview_image_url text
);

-- 4. rendered_videos table
create table if not exists public.rendered_videos (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  template_id text not null references public.templates(id),
  rendered_url text not null,
  file_size_mb numeric(10, 2) not null,
  created_at timestamptz not null default now()
);

-- Seed default caption templates
insert into public.templates (id, name, font, color, size, position, animation, preview_image_url)
values
  ('1', 'Bold Gaming', 'Impact', '#FF0000', 48, 'bottom', 'pop', 'https://placehold.co/600x340/07070d/ff0000?text=Bold+Gaming'),
  ('2', 'Clean Minimal', 'Arial', '#FFFFFF', 36, 'bottom', 'fade', 'https://placehold.co/600x340/07070d/ffffff?text=Clean+Minimal'),
  ('3', 'Neon Cyber', 'Verdana', '#00F5D4', 42, 'center', 'glow', 'https://placehold.co/600x340/07070d/00f5d4?text=Neon+Cyber'),
  ('4', 'Creator Gold', 'Trebuchet MS', '#FFD166', 44, 'bottom', 'slide', 'https://placehold.co/600x340/07070d/ffd166?text=Creator+Gold'),
  ('5', 'Viral Engaging', 'Arial Black', '#CFE8FF', 64, 'bottom', 'engaging', 'https://placehold.co/600x340/07070d/cfe8ff?text=Viral+Engaging')
on conflict (id) do nothing;
