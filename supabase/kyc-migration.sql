-- KYC/onboarding fields for member registration (phone + address + ID/proof documents).
-- Run in the Supabase SQL editor for existing databases.
alter table members add column if not exists phone text not null default '';
alter table members add column if not exists address text not null default '';
alter table members add column if not exists id_document_name text not null default '';
alter table members add column if not exists id_document_data text not null default '';
alter table members add column if not exists proof_of_address_name text not null default '';
alter table members add column if not exists proof_of_address_data text not null default '';
