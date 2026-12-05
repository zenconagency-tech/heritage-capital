-- Crypto conversion support
-- Run this before deploying the conversion-enabled Worker.
-- Existing holdings keep their current value; set each asset's current USD price
-- in Admin -> Crypto wallets so member buys and valuations use an explicit price.

alter table investments add column if not exists price_usd numeric not null default 0;

alter table transactions add column if not exists affects_balance boolean not null default true;
alter table transactions add column if not exists funding_source text not null default '';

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
