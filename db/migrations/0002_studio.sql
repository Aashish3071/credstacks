-- Sign-in. These five tables and their column names are the ones Better Auth 1.7 expects.
create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" boolean not null, "image" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

create table "session" ("id" text not null primary key, "expiresAt" timestamptz not null, "token" text not null unique, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);

create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz, "scope" text, "password" text, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz not null);

create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" timestamptz not null, "createdAt" timestamptz default CURRENT_TIMESTAMP not null, "updatedAt" timestamptz default CURRENT_TIMESTAMP not null);

create table "rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);

create index "session_userId_idx" on "session" ("userId");

create index "account_userId_idx" on "account" ("userId");

create index "verification_identifier_idx" on "verification" ("identifier");

-- The studio's saved work. The server reads and writes only the signed-in person's rows (see lib/studio/server.ts).
create table studio_items (
  user_id text not null references "user" (id) on delete cascade,
  id text not null check (id ~ '^[0-9a-f]{24}$'),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

create table studio_brands (
  user_id text primary key references "user" (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- One row per photo, logo or clip. The files themselves are in Vercel Blob, under studio/<user_id>/<id>.
create table studio_files (
  user_id text not null references "user" (id) on delete cascade,
  id text not null check (id ~ '^[0-9a-f]{24}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
