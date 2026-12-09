-- ivhu store schema
-- Run this once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Then run each file in supabase/migrations/ in order (002, 003...).

-- Brands (the main shop filter) -------------------------------------------
create table if not exists public.brands (
  slug        text primary key,
  name        text not null,
  blurb       text not null default '',
  image_url   text,
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);

-- Product types (cleansers, serums...). The table is called categories. ---
create table if not exists public.categories (
  slug        text primary key,
  name        text not null,
  blurb       text not null default '',
  image_url   text,
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);

-- Products ---------------------------------------------------------------
create table if not exists public.products (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  name             text not null,
  subtitle         text not null default '',
  brand            text references public.brands (slug) on update cascade on delete restrict,
  category         text references public.categories (slug) on update cascade on delete restrict,
  size             text not null default '',
  price            numeric(10, 2) not null check (price >= 0),
  compare_at       numeric(10, 2) check (compare_at is null or compare_at >= 0),
  best_seller      boolean not null default false,
  is_new           boolean not null default false,
  published        boolean not null default true,
  in_stock         boolean not null default true,
  description      text not null default '',
  key_ingredients  text[] not null default '{}',
  how_to_use       text not null default '',
  image_url        text,
  visual           jsonb not null default '{"shape":"pump","bg":"#f6ebdd","body":"#fbf6ef","cap":"#3b2116","label":"#ffffff","deco":"none"}',
  position         integer not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists products_category_idx on public.products (category);
create index if not exists products_brand_idx on public.products (brand);

-- Homepage & store settings (key/value) ---------------------------------
create table if not exists public.site_content (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);

-- Security ---------------------------------------------------------------
-- Row Level Security on, with NO public policies: the browser can't read or
-- write these tables directly. All access goes through the Next.js server
-- using the service role key, after the admin password check.
alter table public.brands       enable row level security;
alter table public.categories   enable row level security;
alter table public.products     enable row level security;
alter table public.site_content enable row level security;

-- Image storage ----------------------------------------------------------
-- Public bucket so the storefront can show images; uploads only happen
-- server-side with the service role key.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;
