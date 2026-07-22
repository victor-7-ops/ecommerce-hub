-- E-Commerce Order Automation Hub — Database Schema
-- Run this in the Supabase SQL editor (or `supabase db push`) on a fresh project.

create extension if not exists "pgcrypto";

-- ─────────────────────────────────────────────────────────────
-- platforms
-- ─────────────────────────────────────────────────────────────
create table if not exists platforms (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,               -- 'shopify' | 'lazada' | 'tiktok' | 'facebook'
  display_name text not null,
  color_code text not null,                -- tailwind-friendly hex used for badges/charts
  webhook_secret text not null default encode(gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- products
-- ─────────────────────────────────────────────────────────────
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  sku text unique not null,
  product_name text not null,
  current_stock int not null default 0,
  reorder_threshold int not null default 10,
  unit_price numeric(10, 2) not null default 0,
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- platform_product_mapping
-- maps each platform's own SKU/id shape back to our canonical product
-- ─────────────────────────────────────────────────────────────
create table if not exists platform_product_mapping (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  platform_id uuid not null references platforms(id) on delete cascade,
  platform_sku text not null,
  unique (platform_id, platform_sku)
);

-- ─────────────────────────────────────────────────────────────
-- orders
-- ─────────────────────────────────────────────────────────────
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  platform_id uuid not null references platforms(id),
  platform_order_id text not null,
  customer_name text not null,
  customer_email text,
  customer_phone text,
  shipping_address jsonb not null,         -- { line1, city, province, zip, country }
  subtotal numeric(10, 2) not null default 0,
  shipping_fee numeric(10, 2) not null default 0,
  total numeric(10, 2) not null default 0,
  status text not null default 'new'
    check (status in ('new', 'processing', 'packed', 'shipped', 'delivered', 'cancelled')),
  tracking_number text,
  courier text,
  oversell_flag boolean not null default false,
  raw_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (platform_id, platform_order_id)
);

-- ─────────────────────────────────────────────────────────────
-- order_items
-- ─────────────────────────────────────────────────────────────
create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id),
  quantity int not null,
  unit_price numeric(10, 2) not null,
  line_total numeric(10, 2) not null
);

-- ─────────────────────────────────────────────────────────────
-- inventory_log
-- every stock movement, negative for deductions, positive for restocks/adjustments
-- ─────────────────────────────────────────────────────────────
create table if not exists inventory_log (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  change_qty int not null,
  reason text not null,                    -- 'order_deduction' | 'manual_adjust' | 'restock' | 'correction'
  reference_order_id uuid references orders(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- notification_log
-- ─────────────────────────────────────────────────────────────
create table if not exists notification_log (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  notification_type text not null,         -- 'order_confirmation' | 'status_update' | 'low_stock_alert'
  sent_to text not null,
  sent_at timestamptz not null default now()
);

-- ─────────────────────────────────────────────────────────────
-- indexes
-- ─────────────────────────────────────────────────────────────
create index if not exists idx_orders_platform on orders(platform_id);
create index if not exists idx_orders_status on orders(status);
create index if not exists idx_orders_created_at on orders(created_at desc);
create index if not exists idx_order_items_order on order_items(order_id);
create index if not exists idx_inventory_log_product on inventory_log(product_id);
create index if not exists idx_platform_mapping_product on platform_product_mapping(product_id);

-- ─────────────────────────────────────────────────────────────
-- updated_at trigger for orders
-- ─────────────────────────────────────────────────────────────
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_orders_updated_at on orders;
create trigger trg_orders_updated_at
  before update on orders
  for each row execute function set_updated_at();

-- ─────────────────────────────────────────────────────────────
-- seed platforms (idempotent)
-- ─────────────────────────────────────────────────────────────
insert into platforms (name, display_name, color_code)
values
  ('shopify', 'Shopify', '#16a34a'),
  ('lazada', 'Lazada', '#f97316'),
  ('tiktok', 'TikTok Shop', '#111827'),
  ('facebook', 'Facebook Shop', '#2563eb')
on conflict (name) do nothing;
