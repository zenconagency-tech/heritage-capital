-- Heritage Capital — deposit settings (member self-funding control)
-- Run this in the Supabase SQL editor to add the deposit_settings table.

create table if not exists deposit_settings (
  id integer primary key default 1 check (id = 1),
  deposits_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into deposit_settings (id, deposits_enabled)
values (1, true)
on conflict (id) do nothing;
