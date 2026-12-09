-- ivhu: more photos per product
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to run more than once. Keeps all your products.

-- Extra photos shown after the main photo on the product page, in order.
alter table public.products
  add column if not exists images text[] not null default '{}';

notify pgrst, 'reload schema';
