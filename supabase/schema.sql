-- =============================================================================
-- Heritage Capital — Supabase schema for the admin/content backend
-- =============================================================================
-- Run this script in your Supabase project SQL editor, then set the env vars
-- listed in .env.example (SUPABASE_URL, SUPABASE_SERVICE_KEY, ADMIN_EMAIL,
-- ADMIN_PASSWORD, SESSION_SECRET) in the Netlify dashboard.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. site_content — singleton row (id = 1) holding the public contact details
-- -----------------------------------------------------------------------------
create table if not exists site_content (
  id integer primary key default 1 check (id = 1),
  phone text not null default '+1 (800) HERITAGE',
  phone_href text not null default 'tel:+180043744823',
  email text not null default 'hello@heritagecapital.example',
  address text not null default '1401 Walnut Street, Suite 400, Boulder, CO 80302',
  hours text not null default 'Mon–Fri, 9:00 AM–5:00 PM MT',
  routing text not null default 'Provided securely at account opening',
  updated_at timestamptz not null default now()
);

insert into site_content (id) values (1)
  on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 2. products — services and account/loan/wealth products, grouped by "kind"
--    kind: 'services' | 'personal' | 'business' | 'loan' | 'wealth'
-- -----------------------------------------------------------------------------
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  title text not null,
  description text not null default '',
  icon text not null default 'CircleDollarSign',
  details jsonb not null default '[]'::jsonb,
  to_path text not null default '/contact',
  cta text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_kind on products (kind);

-- -----------------------------------------------------------------------------
-- 3. rates — the featured "rate cards" shown on the homepage
-- -----------------------------------------------------------------------------
create table if not exists rates (
  id uuid primary key default gen_random_uuid(),
  rate text not null,
  label text not null default 'APY*',
  product text not null,
  type text not null,
  note text not null default '',
  featured boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. rate_rows — the full rate table shown on Personal/Loans pages
-- -----------------------------------------------------------------------------
create table if not exists rate_rows (
  id uuid primary key default gen_random_uuid(),
  product text not null,
  rate text not null,
  term text not null,
  type text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. members — member accounts created from the public sign-in flow
-- -----------------------------------------------------------------------------
create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null default '',
  phone text not null default '',
  address text not null default '',
  id_document_name text not null default '',
  id_document_data text not null default '',
  proof_of_address_name text not null default '',
  proof_of_address_data text not null default '',
  status text not null default 'pending',
  suspended boolean not null default false,
  irs_hold boolean not null default false,
  account_type text not null default 'personal',
  password_hash text,
  account_number text,
  routing_number text,
  signed_in_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_members_email on members (email);

alter table members add column if not exists phone text not null default '';
alter table members add column if not exists address text not null default '';
alter table members add column if not exists id_document_name text not null default '';
alter table members add column if not exists id_document_data text not null default '';
alter table members add column if not exists proof_of_address_name text not null default '';
alter table members add column if not exists proof_of_address_data text not null default '';

-- -----------------------------------------------------------------------------
-- 6. investments — holdings belonging to a member, managed by the admin
-- -----------------------------------------------------------------------------
create table if not exists investments (
  id uuid primary key default gen_random_uuid(),
  member_email text not null,
  symbol text not null,
  name text not null default '',
  units numeric not null default 0,
  cost_basis_usd numeric not null default 0,
  price_usd numeric not null default 0,
  network text not null default '',
  receive_address text not null default '',
  receive_memo text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table investments add column if not exists price_usd numeric not null default 0;
alter table investments add column if not exists network text not null default '';
alter table investments add column if not exists receive_address text not null default '';
alter table investments add column if not exists receive_memo text not null default '';

create index if not exists idx_investments_member_email on investments (member_email);

-- -----------------------------------------------------------------------------
-- 6b. crypto_settings — singleton controls for member crypto send/receive
-- -----------------------------------------------------------------------------
create table if not exists crypto_settings (
  id integer primary key default 1 check (id = 1),
  send_enabled boolean not null default true,
  receive_enabled boolean not null default true,
  buy_enabled boolean not null default true,
  sell_enabled boolean not null default true,
  allow_balance_funding boolean not null default true,
  allow_card_funding boolean not null default true,
  min_send_usd numeric(18, 2) not null default 10,
  min_trade_usd numeric(18, 2) not null default 10,
  max_trade_usd numeric(18, 2) not null default 25000,
  card_fee_percent numeric(5, 2) not null default 2.5,
  confirmation_note text not null default 'Only send supported assets on the stated network. Blockchain transfers are irreversible.',
  trade_confirmation_note text not null default 'Crypto prices are set by your advisor and may change before settlement.',
  updated_at timestamptz not null default now()
);

alter table crypto_settings add column if not exists buy_enabled boolean not null default true;
alter table crypto_settings add column if not exists sell_enabled boolean not null default true;
alter table crypto_settings add column if not exists allow_balance_funding boolean not null default true;
alter table crypto_settings add column if not exists allow_card_funding boolean not null default true;
alter table crypto_settings add column if not exists min_trade_usd numeric(18, 2) not null default 10;
alter table crypto_settings add column if not exists max_trade_usd numeric(18, 2) not null default 25000;
alter table crypto_settings add column if not exists card_fee_percent numeric(5, 2) not null default 2.5;
alter table crypto_settings add column if not exists trade_confirmation_note text not null default 'Crypto prices are set by your advisor and may change before settlement.';

insert into crypto_settings (id) values (1)
  on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 6c. cards — virtual cards issued to members, managed by the admin
-- -----------------------------------------------------------------------------
create table if not exists cards (
  id uuid primary key default gen_random_uuid(),
  member_email text not null,
  label text not null default 'Virtual card',
  holder text not null default '',
  number text not null,
  expiry text not null,
  frozen boolean not null default false,
  network text not null default 'VISA',
  tint text not null default 'navy',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cards_member_email on cards (member_email);

-- -----------------------------------------------------------------------------
-- 6d. card_settings — singleton controls for card issuance pricing
-- -----------------------------------------------------------------------------
create table if not exists card_settings (
  id integer primary key default 1 check (id = 1),
  cards_enabled boolean not null default true,
  issuance_fee_usd numeric(18, 2) not null default 25,
  issuance_note text not null default 'Card issuance fees are debited from your available account balance.',
  updated_at timestamptz not null default now()
);

insert into card_settings (id) values (1)
  on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 6e. deposit_settings — singleton control for member self-funding ("Add money")
-- -----------------------------------------------------------------------------
create table if not exists deposit_settings (
  id integer primary key default 1 check (id = 1),
  deposits_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into deposit_settings (id) values (1)
  on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 6f. payment_settings — singleton control for member-initiated transfers
-- -----------------------------------------------------------------------------
create table if not exists payment_settings (
  id integer primary key default 1 check (id = 1),
  payments_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into payment_settings (id) values (1)
  on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 7. transactions — a member's transaction history, managed by the admin
-- -----------------------------------------------------------------------------
create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  member_email text not null,
  name text not null,
  datetime timestamptz not null default now(),
  type text not null default 'debit',
  status text not null default 'successful',
  amount numeric not null default 0,
  category text not null default 'General',
  affects_balance boolean not null default true,
  funding_source text not null default '',
  -- Bank transfer identifiers. Blank for non-transfer entries (send, Zelle,
  -- bills, crypto, card purchases) and for legacy rows.
  transfer_type text not null default '',
  bank_name text not null default '',
  routing_number text not null default '',
  swift_code text not null default '',
  intermediary_swift_code text not null default '',
  account_number text not null default '',
  created_at timestamptz not null default now()
);

alter table transactions add column if not exists affects_balance boolean not null default true;
alter table transactions add column if not exists funding_source text not null default '';
alter table transactions add column if not exists transfer_type text not null default '';
alter table transactions add column if not exists bank_name text not null default '';
alter table transactions add column if not exists routing_number text not null default '';
alter table transactions add column if not exists swift_code text not null default '';
alter table transactions add column if not exists intermediary_swift_code text not null default '';
alter table transactions add column if not exists account_number text not null default '';

create index if not exists idx_transactions_member_email on transactions (member_email);

-- -----------------------------------------------------------------------------
-- 8. investment_plans — tiered investment plans (borrowed from Nova Capital)
-- -----------------------------------------------------------------------------
create table if not exists investment_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  min_amount numeric(18, 2) not null default 100,
  max_amount numeric(18, 2),
  daily_roi numeric(5, 2) not null,
  duration_days integer not null,
  features jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into investment_plans (name, min_amount, max_amount, daily_roi, duration_days, features)
select v.name, v.min_amount, v.max_amount, v.daily_roi, v.duration_days, v.features::jsonb
from (values
  ('Starter', 500::numeric, 1999::numeric, 1.2::numeric, 30, '["Basic support", "Weekly reports"]'),
  ('Silver', 2000::numeric, 4999::numeric, 1.8::numeric, 60, '["Priority support", "Daily reports", "Auto-compounding"]'),
  ('Gold', 5000::numeric, 9999::numeric, 2.5::numeric, 90, '["Dedicated manager", "Daily reports", "Auto-compounding", "Referral bonus"]'),
  ('Platinum', 10000::numeric, 20000::numeric, 3.5::numeric, 180, '["VIP manager", "Real-time reports", "Auto-compounding", "Priority withdrawals", "Referral bonus"]'),
  ('Diamond', 20001::numeric, null::numeric, 5.0::numeric, 365, '["VIP manager", "Real-time reports", "Auto-compounding", "Priority withdrawals", "Referral bonus", "Exclusive signals"]')
) as v(name, min_amount, max_amount, daily_roi, duration_days, features)
where not exists (
  select 1 from investment_plans p where lower(p.name) = lower(v.name)
);

-- -----------------------------------------------------------------------------
-- Seed the content tables from the current static defaults so the live site has
-- a starting point. Idempotent: only inserts when the tables are empty.
-- -----------------------------------------------------------------------------
insert into rates (rate, label, product, type, note, featured, sort_order) values
  ('4.25%', 'APY*', 'Heritage High-Yield Savings', 'Savings', 'No minimum balance', true, 0),
  ('3.90%', 'APY*', '18-Month Certificate', 'Certificates', 'Fixed rate term', false, 1),
  ('2.75%', 'APR*', 'Heritage Cash Back Card', 'Credit', 'Introductory rate', false, 2),
  ('6.49%', 'APR*', 'Personal Loan', 'Lending', 'Qualified borrowers', false, 3)
on conflict do nothing;

insert into rate_rows (product, rate, term, type, sort_order) values
  ('Heritage Checking', '0.10%', 'Variable', 'APY', 0),
  ('High-Yield Savings', '4.25%', 'Variable', 'APY', 1),
  ('12-Month Certificate', '3.65%', '12 months', 'APY', 2),
  ('18-Month Certificate', '3.90%', '18 months', 'APY', 3),
  ('Cash Back Card', '2.75%', 'Introductory', 'APR', 4),
  ('Personal Loan', '6.49%', '24–60 months', 'APR', 5)
on conflict do nothing;
