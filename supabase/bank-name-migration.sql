-- Heritage Capital — beneficiary bank name on transactions
-- Run this in the Supabase SQL editor to store the bank name collected by the
-- local/international transfer forms.
--
-- Existing rows (and non-transfer entries) keep a blank default.

alter table transactions add column if not exists bank_name text not null default '';
