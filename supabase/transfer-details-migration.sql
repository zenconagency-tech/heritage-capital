-- Heritage Capital — bank transfer details on transactions
-- Run this in the Supabase SQL editor to store the bank identifiers collected
-- by the domestic/international transfer form.
--
-- Existing rows (and non-transfer entries) keep blank defaults.

alter table transactions add column if not exists transfer_type text not null default '';
alter table transactions add column if not exists bank_name text not null default '';
alter table transactions add column if not exists routing_number text not null default '';
alter table transactions add column if not exists swift_code text not null default '';
alter table transactions add column if not exists intermediary_swift_code text not null default '';
alter table transactions add column if not exists account_number text not null default '';
