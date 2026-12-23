-- arete platform schema for Supabase (run in SQL Editor)
create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique,
  name text not null,
  email text unique not null,
  plan text not null default 'Free trial',
  status text not null default 'pending' check (status in ('pending','approved','paused','rejected')),
  stage_email_verify boolean not null default false,
  stage_admin_approval boolean not null default false,
  stage_connect_email boolean not null default false,
  stage_connect_social boolean not null default false,
  stage_first_post boolean not null default false,
  connections jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.confirmation_emails (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid references public.subscribers(id) on delete cascade,
  email text not null,
  stage text not null,
  token text unique not null,
  sent_at timestamptz not null default now(),
  confirmed_at timestamptz
);

create table if not exists public.post_queue (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid references public.subscribers(id) on delete cascade,
  channels text[] not null default '{}',
  body text not null,
  scheduled_time time,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.subscribers enable row level security;
alter table public.confirmation_emails enable row level security;
alter table public.post_queue enable row level security;
