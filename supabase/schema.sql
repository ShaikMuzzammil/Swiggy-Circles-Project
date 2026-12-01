-- ─────────────────────────────────────────────────────────────────────────────
-- Swiggy Circles — Supabase schema
-- Run this once in the Supabase SQL editor (Dashboard → SQL → New query → paste
-- → Run). Then set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in your env and the
-- app persists users, orders, emails, circles and pricing settings in Postgres.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists sc_users (
  id            text primary key,
  name          text not null,
  email         text not null unique,
  phone         text default '',
  room          text default '',
  salt          text not null default '',
  hash          text not null default '',
  created_at    timestamptz not null default now(),
  streak_days   int not null default 1,
  total_saved   numeric(10,2) not null default 0,
  orders_count  int not null default 0
);

create table if not exists sc_orders (
  id         text primary key,
  payload    jsonb not null,          -- full StoredOrder document
  created_at timestamptz not null default now()
);
create index if not exists sc_orders_created on sc_orders (created_at desc);

create table if not exists sc_outbox (
  id         text primary key,
  payload    jsonb not null,          -- full MailRecord document
  created_at timestamptz not null default now()
);
create index if not exists sc_outbox_created on sc_outbox (created_at desc);

create table if not exists sc_circles (
  id      text primary key,
  payload jsonb not null              -- full Circle document
);

create table if not exists sc_settings (
  key   text primary key,             -- 'hubs' (fee ladders, tiers, windows)
  value jsonb not null
);

-- The service-role key is server-side only; RLS can stay enabled with no
-- policies so anonymous clients have zero direct access.
alter table sc_users    enable row level security;
alter table sc_orders   enable row level security;
alter table sc_outbox   enable row level security;
alter table sc_circles  enable row level security;
alter table sc_settings enable row level security;
