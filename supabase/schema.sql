-- CyberVault Multi-User Database Schema (Supabase PostgreSQL)
-- Run this entire script in your Supabase Dashboard -> SQL Editor.

create extension if not exists "pgcrypto";

-- 1. Categories table (scoped per user)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null,
  description text,
  created_at timestamptz not null default now(),
  unique (user_id, slug)
);

-- 2. Notes table (scoped per user)
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  title text not null,
  slug text not null,
  summary text,
  content text not null default '',
  tags text[] not null default '{}',
  is_pinned boolean not null default false,
  attachment_urls text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for faster per-user queries
create index if not exists idx_categories_user_id on public.categories(user_id);
create index if not exists idx_notes_user_id on public.notes(user_id);
create index if not exists idx_notes_category_id on public.notes(category_id);

-- 3. Enable Row Level Security (RLS) so each account only sees its own data
alter table public.categories enable row level security;
alter table public.notes enable row level security;

-- Categories RLS policies
drop policy if exists "Users can view own categories" on public.categories;
create policy "Users can view own categories"
  on public.categories for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own categories" on public.categories;
create policy "Users can insert own categories"
  on public.categories for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own categories" on public.categories;
create policy "Users can update own categories"
  on public.categories for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own categories" on public.categories;
create policy "Users can delete own categories"
  on public.categories for delete
  using (auth.uid() = user_id);

-- Notes RLS policies
drop policy if exists "Users can view own notes" on public.notes;
create policy "Users can view own notes"
  on public.notes for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own notes" on public.notes;
create policy "Users can insert own notes"
  on public.notes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own notes" on public.notes;
create policy "Users can update own notes"
  on public.notes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own notes" on public.notes;
create policy "Users can delete own notes"
  on public.notes for delete
  using (auth.uid() = user_id);

-- 4. Seed a starter 'DevOps Research' category when a new account signs up
create or replace function public.handle_new_user_starter_category()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.categories (user_id, name, slug, description)
  values (
    new.id,
    'DevOps Research',
    'devops-research',
    'CI/CD, containers, cloud infrastructure, and research notes.'
  )
  on conflict (user_id, slug) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_category on auth.users;
create trigger on_auth_user_created_category
  after insert on auth.users
  for each row execute procedure public.handle_new_user_starter_category();
