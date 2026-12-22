create table public.early_access (
  email text primary key,
  created_at timestamptz not null default now()
);

-- No policies: only the server's service role key can read or write.
alter table public.early_access enable row level security;
