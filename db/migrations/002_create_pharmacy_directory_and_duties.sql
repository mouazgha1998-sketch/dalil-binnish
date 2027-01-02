create table if not exists public.pharmacy_directory (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null default '',
  whatsapp text not null default '',
  address text not null default '',
  neighborhood text not null default '',
  map_url text not null default '',
  working_hours text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pharmacy_duty_assignments (
  id uuid primary key default gen_random_uuid(),
  pharmacy_id uuid not null references public.pharmacy_directory(id) on delete cascade,
  duty_date date not null,
  created_at timestamptz not null default now(),
  unique (pharmacy_id, duty_date)
);

create index if not exists pharmacy_duty_assignments_date_idx
  on public.pharmacy_duty_assignments (duty_date);

alter table public.pharmacy_directory enable row level security;
alter table public.pharmacy_duty_assignments enable row level security;

drop policy if exists pharmacy_directory_public_read on public.pharmacy_directory;
create policy pharmacy_directory_public_read
  on public.pharmacy_directory
  for select
  to anon, authenticated
  using (true);

drop policy if exists pharmacy_duty_assignments_public_read on public.pharmacy_duty_assignments;
create policy pharmacy_duty_assignments_public_read
  on public.pharmacy_duty_assignments
  for select
  to anon, authenticated
  using (true);

revoke insert, update, delete, truncate, references, trigger
  on public.pharmacy_directory, public.pharmacy_duty_assignments
  from anon, authenticated;

grant select on public.pharmacy_directory, public.pharmacy_duty_assignments
  to anon, authenticated;
grant select, insert, update, delete
  on public.pharmacy_directory, public.pharmacy_duty_assignments
  to service_role;
