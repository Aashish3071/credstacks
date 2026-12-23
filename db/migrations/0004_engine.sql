-- Work the studio's engine has to do. One row per step: planning a pack, making one picture, or making one clip.
create table studio_jobs (
  id text primary key check (id ~ '^[0-9a-f]{24}$'),
  user_id text not null references "user" (id) on delete cascade,
  pack_id text not null,
  item_id text,
  kind text not null check (kind in ('plan', 'image', 'clip')),
  -- blocked: waits for the plan. waiting: the AI service is making the clip.
  state text not null check (state in ('blocked', 'queued', 'running', 'waiting', 'done', 'failed')),
  -- Jobs on the person's own key can only run while their browser sends that key. Keys are never stored here.
  own_key boolean not null,
  provider text,
  input jsonb not null,
  outside_id text,
  tries integer not null default 0,
  due timestamptz not null default now(),
  held_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index studio_jobs_open_idx on studio_jobs (due) where state in ('queued', 'running', 'waiting');
create index studio_jobs_user_idx on studio_jobs (user_id, item_id);

-- What each account has used (negative) and been given back or bought (positive). The free allowance is added in code.
create table studio_usage (
  id bigint generated always as identity primary key,
  user_id text not null references "user" (id) on delete cascade,
  kind text not null check (kind in ('image', 'clip')),
  amount integer not null,
  reason text not null,
  job_id text,
  created_at timestamptz not null default now()
);
create index studio_usage_user_idx on studio_usage (user_id);
