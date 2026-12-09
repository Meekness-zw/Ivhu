-- ivhu: product variants (size, colour, shade, scent, flavour...)
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Needs 003_inventory_sales.sql first. Safe to run more than once.

-- 1. What the options of a product are called ('' = no options) ----------
alter table public.products
  add column if not exists variant_type text not null default '';

-- 2. The options themselves, each with its own stock --------------------
create table if not exists public.product_variants (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  name        text not null,
  -- Hex colour shown as a circle, for colours and shades.
  swatch      text check (swatch is null or swatch ~* '^#[0-9a-f]{6}$'),
  -- null = same price as the product.
  price       numeric(10, 2) check (price is null or price >= 0),
  -- null = not counted yet.
  stock       integer check (stock is null or stock >= 0),
  position    integer not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists product_variants_product_idx on public.product_variants (product_id, position);
alter table public.product_variants enable row level security;

-- 3. Sales remember which option was sold -------------------------------
alter table public.sale_items
  add column if not exists variant_id uuid references public.product_variants (id) on delete set null;
alter table public.sale_items
  add column if not exists variant_name text not null default '';

-- 4. Keep a product's stock in step with its options ---------------------
-- With options, the product's stock is the total of its counted options, and
-- it stays in the store while any option is available.
create or replace function public.sync_product_stock(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count     integer;
  v_counted   integer;
  v_total     integer;
  v_available boolean;
begin
  select count(*),
         count(stock),
         coalesce(sum(stock), 0),
         coalesce(bool_or(stock is null or stock > 0), false)
    into v_count, v_counted, v_total, v_available
    from product_variants
   where product_id = p_id;

  if v_count = 0 then return; end if;

  update products
     set stock = case when v_counted = 0 then null else v_total end,
         in_stock = v_available,
         updated_at = now()
   where id = p_id;
end;
$$;

-- 5. Record a sale: takes units from the option sold, or from the product --
-- p_items: [{"product_id": "...", "variant_id": "..." | null, "quantity": 2, "unit_price": 12.5}, ...]
create or replace function public.record_sale(p_sale jsonb, p_items jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id      uuid;
  v_item    jsonb;
  v_qty     integer;
  v_price   numeric(10, 2);
  v_prod    record;
  v_var     record;
  v_has_var boolean;
  v_total   numeric(10, 2) := 0;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Add at least one product to the sale.';
  end if;

  insert into sales (sold_on, channel, customer, payment, notes)
  values (
    coalesce(nullif(p_sale ->> 'sold_on', '')::date, current_date),
    coalesce(p_sale ->> 'channel', ''),
    coalesce(p_sale ->> 'customer', ''),
    coalesce(p_sale ->> 'payment', ''),
    coalesce(p_sale ->> 'notes', '')
  )
  returning id into v_id;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty   := (v_item ->> 'quantity')::integer;
    v_price := (v_item ->> 'unit_price')::numeric;
    if v_qty is null or v_qty < 1 then raise exception 'Quantities must be at least 1.'; end if;
    if v_price is null or v_price < 0 then raise exception 'Prices can''t be negative.'; end if;

    select p.id, p.name, p.stock, coalesce(b.name, '') as brand_name
      into v_prod
      from products p
      left join brands b on b.slug = p.brand
     where p.id = (v_item ->> 'product_id')::uuid
       for update of p;
    if not found then raise exception 'A product in this sale no longer exists.'; end if;

    select exists (select 1 from product_variants where product_id = v_prod.id) into v_has_var;

    if v_has_var then
      select id, name, stock into v_var
        from product_variants
       where id = nullif(v_item ->> 'variant_id', '')::uuid and product_id = v_prod.id
         for update;
      if not found then raise exception 'Choose an option for "%".', v_prod.name; end if;
      if v_var.stock is not null and v_var.stock < v_qty then
        raise exception 'Only % of "% (%)" left in stock.', v_var.stock, v_prod.name, v_var.name;
      end if;
      update product_variants set stock = stock - v_qty where id = v_var.id and stock is not null;
      perform sync_product_stock(v_prod.id);

      insert into sale_items (sale_id, product_id, variant_id, product_name, variant_name, brand_name, unit_price, quantity)
      values (v_id, v_prod.id, v_var.id, v_prod.name, v_var.name, v_prod.brand_name, v_price, v_qty);
    else
      if v_prod.stock is not null and v_prod.stock < v_qty then
        raise exception 'Only % of "%" left in stock.', v_prod.stock, v_prod.name;
      end if;
      if v_prod.stock is not null then
        update products
           set stock = stock - v_qty, in_stock = (stock - v_qty) > 0, updated_at = now()
         where id = v_prod.id;
      end if;

      insert into sale_items (sale_id, product_id, product_name, brand_name, unit_price, quantity)
      values (v_id, v_prod.id, v_prod.name, v_prod.brand_name, v_price, v_qty);
    end if;

    v_total := v_total + v_price * v_qty;
  end loop;

  update sales set total = v_total where id = v_id;
  return v_id;
end;
$$;

-- 6. Delete a sale and put its units back (into the option if there was one)
create or replace function public.delete_sale(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pid uuid;
begin
  update product_variants v
     set stock = v.stock + i.qty
    from (
      select variant_id, sum(quantity)::integer as qty
        from sale_items
       where sale_id = p_id and variant_id is not null
       group by variant_id
    ) i
   where v.id = i.variant_id and v.stock is not null;

  update products p
     set stock = p.stock + i.qty, in_stock = true, updated_at = now()
    from (
      select product_id, sum(quantity)::integer as qty
        from sale_items
       where sale_id = p_id and product_id is not null and variant_id is null
       group by product_id
    ) i
   where p.id = i.product_id and p.stock is not null;

  for v_pid in
    select distinct product_id from sale_items where sale_id = p_id and variant_id is not null and product_id is not null
  loop
    perform sync_product_stock(v_pid);
  end loop;

  delete from sales where id = p_id;
end;
$$;

-- Only the server (service role) may call these.
revoke all on function public.sync_product_stock(uuid) from public, anon, authenticated;
revoke all on function public.record_sale(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.delete_sale(uuid) from public, anon, authenticated;
grant execute on function public.sync_product_stock(uuid) to service_role;
grant execute on function public.record_sale(jsonb, jsonb) to service_role;
grant execute on function public.delete_sale(uuid) to service_role;

notify pgrst, 'reload schema';
