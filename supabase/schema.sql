-- Run this entire script in Supabase Dashboard > SQL Editor.
create table if not exists public.admins (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.content (
  id text primary key,
  type text not null check (type in ('profile','education','project','certification','experience','skill','activity','writeup','gallery','gallery-category')),
  title text not null,
  summary text not null default '',
  body text not null default '',
  data jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_content_public on public.content(status,type,published_at desc,created_at desc);
create index if not exists idx_content_updated on public.content(updated_at desc);

-- The Worker uses the Supabase service-role key, so keep RLS enabled and do not expose that key.
alter table public.admins enable row level security;
alter table public.content enable row level security;
