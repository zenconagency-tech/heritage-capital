-- Heritage Capital — payment settings (member transfer control)
-- Run this in the Supabase SQL editor to add the payment_settings table.

create table if not exists payment_settings (
  id integer primary key default 1 check (id = 1),
  payments_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into payment_settings (id, payments_enabled)
values (1, true)
on conflict (id) do nothing;
