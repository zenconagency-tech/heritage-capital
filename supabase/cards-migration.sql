-- Card issuance and management
-- Run this before deploying the card-enabled Worker.
-- The singleton card_settings row stores the admin-controlled issuance price.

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

create table if not exists card_settings (
  id integer primary key default 1 check (id = 1),
  cards_enabled boolean not null default true,
  issuance_fee_usd numeric(18, 2) not null default 25,
  issuance_note text not null default 'Card issuance fees are debited from your available account balance.',
  updated_at timestamptz not null default now()
);

insert into card_settings (id) values (1)
  on conflict (id) do nothing;
