-- Run once in Supabase → SQL Editor (ProbashiSathi)
create extension if not exists vector;

alter table users add column if not exists public_uid varchar(16);
alter table users add column if not exists display_name varchar(128);
alter table users add column if not exists magic_link_otp_hash varchar(64);
alter table users add column if not exists magic_link_expires_at timestamptz;
create unique index if not exists ix_users_public_uid on users (public_uid) where public_uid is not null;