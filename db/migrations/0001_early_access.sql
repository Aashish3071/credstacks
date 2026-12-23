create table if not exists early_access (
  email text primary key,
  created_at timestamptz not null default now()
);
