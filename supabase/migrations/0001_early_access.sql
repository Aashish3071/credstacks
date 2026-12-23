create table public.early_access (
  email text primary key,
  created_at timestamptz not null default now()
);

-- No policies, so nobody can read or write the table with the public key.
alter table public.early_access enable row level security;

-- The website adds an address through this function, which can only add and never read.
create function public.join_early_access(address text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  address := lower(trim(address));
  if address is null or length(address) > 254 or address !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception 'invalid email';
  end if;
  insert into public.early_access (email) values (address) on conflict do nothing;
end;
$$;

revoke all on function public.join_early_access(text) from public;
grant execute on function public.join_early_access(text) to anon;
