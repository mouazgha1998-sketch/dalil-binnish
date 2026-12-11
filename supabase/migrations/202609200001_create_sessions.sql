create extension if not exists pgcrypto;

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  user_type text not null check (user_type in ('admin', 'editor')),
  user_id bigint not null,
  username text,
  role text,
  expires_at timestamptz not null,
  last_seen_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  ip_address text,
  user_agent text
);

alter table public.sessions add column if not exists token_hash text;
update public.sessions
set token_hash = encode(digest(session_token, 'sha256'), 'hex')
where token_hash is null and session_token is not null;

create unique index if not exists idx_sessions_token_hash on public.sessions (token_hash);
create index if not exists idx_sessions_user_lookup on public.sessions (user_type, user_id);
create index if not exists idx_sessions_expiry on public.sessions (expires_at);

alter table public.sessions enable row level security;

create policy "sessions_service_role_write_only"
  on public.sessions
  for all
  using (
    coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb ->> 'role' = 'service_role'
  )
  with check (
    coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb ->> 'role' = 'service_role'
  );

create policy "sessions_service_role_read_only"
  on public.sessions
  for select
  using (
    coalesce(current_setting('request.jwt.claims', true), '{}')::jsonb ->> 'role' = 'service_role'
  );
