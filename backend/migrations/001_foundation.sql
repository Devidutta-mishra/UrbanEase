create extension if not exists citext;
create extension if not exists pgcrypto;

create table if not exists schema_migrations (
  id text primary key,
  applied_at timestamptz not null default now()
);

create type user_role as enum ('admin', 'owner', 'bachelor');

create table users (
  id uuid primary key default gen_random_uuid(),
  external_auth_uid text unique,
  email citext unique not null,
  display_name text not null,
  avatar_url text,
  role user_role not null,
  phone_number text,
  suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_users_external_auth_uid on users(external_auth_uid);
create index idx_users_role on users(role);
