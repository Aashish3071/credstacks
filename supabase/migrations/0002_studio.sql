-- The studio's saved work. Each person can reach only their own rows and files.
create table public.studio_items (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[0-9a-f]{24}$'),
  data jsonb not null check (pg_column_size(data) < 200000),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.studio_brands (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 200000),
  updated_at timestamptz not null default now()
);

alter table public.studio_items enable row level security;
alter table public.studio_brands enable row level security;

create policy "Own ads" on public.studio_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Own brand" on public.studio_brands for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke all on public.studio_items, public.studio_brands from anon;
grant select, insert, update, delete on public.studio_items, public.studio_brands to authenticated;

-- Photos, logos and clips. Private, and kept in a folder named after the person's id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('studio', 'studio', false, 52428800, array['image/jpeg', 'image/png', 'video/mp4'])
on conflict (id) do nothing;

create policy "Own studio files: read" on storage.objects for select to authenticated
  using (bucket_id = 'studio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Own studio files: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'studio' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Own studio files: delete" on storage.objects for delete to authenticated
  using (bucket_id = 'studio' and (storage.foldername(name))[1] = (select auth.uid())::text);
