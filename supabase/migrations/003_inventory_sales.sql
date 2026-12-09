-- ivhu: inventory and sales
-- Run once in Supabase: Dashboard → SQL Editor → New query → paste → Run.
-- Safe to run more than once. Keeps all your products.

-- 1. Stock count on every product ---------------------------------------
-- null = not counted yet (the product follows its "in stock" switch).
-- A number = units on hand. At 0 the product is hidden from the store.
alter table public.products
  add column if not exists stock integer check (stock is null or stock >= 0);

-- 2. Sales recorded by the admin (in person, WhatsApp, Instagram...) ----
create table if not exists public.sales (
  id          uuid primary key default gen_random_uuid(),
  sold_on     date not null default current_date,
  channel     text not null default '',
  customer    text not null default '',
  payment     text not null default '',
  notes       text not null default '',
  total       numeric(10, 2) not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.sale_items (
  id            uuid primary key default gen_random_uuid(),
  sale_id       uuid not null references public.sales (id) on delete cascade,
  product_id    uuid references public.products (id) on delete set null,
  -- Copied at the time of sale so the record survives renames and deletions.
  product_name  text not null,
  brand_name    text not null default '',
  unit_price    numeric(10, 2) not null check (unit_price >= 0),
  quantity      integer not null check (quantity > 0)
);

create index if not exists sales_sold_on_idx on public.sales (sold_on desc);
create index if not exists sale_items_sale_idx on public.sale_items (sale_id);

alter table public.sales      enable row level security;
alter table public.sale_items enable row level security;

-- 3. Record a sale and take the units out of stock, all or nothing --------
-- p_items: [{"product_id": "...", "quantity": 2, "unit_price": 12.5}, ...]
create or replace function public.record_sale(p_sale jsonb, p_items jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id     uuid;
  v_item   jsonb;
  v_qty    integer;
  v_price  numeric(10, 2);
  v_prod   record;
  v_total  numeric(10, 2) := 0;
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
    if v_prod.stock is not null and v_prod.stock < v_qty then
      raise exception 'Only % of "%" left in stock.', v_prod.stock, v_prod.name;
    end if;

    if v_prod.stock is not null then
      update products
         set stock = stock - v_qty,
             in_stock = (stock - v_qty) > 0,
             updated_at = now()
       where id = v_prod.id;
    end if;

    insert into sale_items (sale_id, product_id, product_name, brand_name, unit_price, quantity)
    values (v_id, v_prod.id, v_prod.name, v_prod.brand_name, v_price, v_qty);

    v_total := v_total + v_price * v_qty;
  end loop;

  update sales set total = v_total where id = v_id;
  return v_id;
end;
$$;

-- 4. Delete a sale recorded by mistake and put its units back in stock ----
create or replace function public.delete_sale(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update products p
     set stock = p.stock + i.qty,
         in_stock = true,
         updated_at = now()
    from (
      select product_id, sum(quantity)::integer as qty
        from sale_items
       where sale_id = p_id and product_id is not null
       group by product_id
    ) i
   where p.id = i.product_id and p.stock is not null;

  delete from sales where id = p_id;
end;
$$;

-- Only the server (service role) may call these.
revoke all on function public.record_sale(jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.delete_sale(uuid) from public, anon, authenticated;
grant execute on function public.record_sale(jsonb, jsonb) to service_role;
grant execute on function public.delete_sale(uuid) to service_role;

-- Make the API pick up the changes straight away.
notify pgrst, 'reload schema';
