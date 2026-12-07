-- ivhu: add brands
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to run more than once: it never overwrites a brand you've already set.

-- 1. Brands table + a brand on every product ----------------------------
create table if not exists public.brands (
  slug        text primary key,
  name        text not null,
  blurb       text not null default '',
  image_url   text,
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);

alter table public.brands enable row level security;

alter table public.products
  add column if not exists brand text references public.brands (slug) on update cascade on delete restrict;

create index if not exists products_brand_idx on public.products (brand);

-- 2. The brands already in the store, matched by the start of each product name.
--    Anything that doesn't match stays without a brand; set it in Admin → Products.
create temporary table if not exists brand_list (slug text, name text, prefix text, position int);
truncate brand_list;
insert into brand_list values
  ('anua',             'Anua',             'anua',             0),
  ('axis-y',           'Axis-Y',           'axis-y',           1),
  ('beauty-of-joseon', 'Beauty of Joseon', 'beauty of joseon', 2),
  ('benzac',           'Benzac',           'benzac',           3),
  ('biodance',         'Biodance',         'biodance',         4),
  ('bondi-sands',      'Bondi Sands',      'bondi sands',      5),
  ('cosrx',            'COSRX',            'cosrx',            6),
  ('daise',            'Daise',            'daise',            7),
  ('dove',             'Dove',             'dove',             8),
  ('dr-althea',        'Dr. Althea',       'dr althea',        9),
  ('eucerin',          'Eucerin',          'eucerin',          10),
  ('la-roche-posay',   'La Roche-Posay',   'la roche-posay',   11),
  ('medicube',         'Medicube',         'medicube',         12),
  ('sunday-rain',      'Sunday Rain',      'sunday rain',      13),
  ('vaseline',         'Vaseline',         'vaseline',         14);

insert into public.brands (slug, name, position)
select slug, name, position from brand_list
on conflict (slug) do nothing;

update public.products p
set brand = b.slug
from brand_list b
where p.brand is null
  and lower(p.name) like b.prefix || '%';

drop table brand_list;

-- 3. "Anua" was set up as a category; it's a brand now. Move its products to
--    a product type, then remove the empty category.
update public.products set category = 'serums'
where category = 'anua' and lower(name) like '%serum%'
  and exists (select 1 from public.categories where slug = 'serums');

update public.products set category = 'cleansers'
where category = 'anua' and (lower(name) like '%cleanser%' or lower(name) like '%cleansing%')
  and exists (select 1 from public.categories where slug = 'cleansers');

delete from public.categories c
where c.slug = 'anua'
  and not exists (select 1 from public.products p where p.category = 'anua');

-- Make the API pick up the new column straight away.
notify pgrst, 'reload schema';
