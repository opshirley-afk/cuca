-- Second Brain (Segundo Cérebro) — initial schema (Supabase / Postgres)
-- Apply in the Supabase SQL Editor, or as a migration.
-- Note: enums/identifiers are in English (code); user-facing labels (areas, type
-- display names) are Portuguese and live in the app UI, not here.

create extension if not exists "pgcrypto";

-- ---------- ITEMS ----------
create table if not exists items (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,

  title         text not null,
  body          text,                 -- content / payload (e.g. a drafted message)

  -- TYPE: behavior / destination
  type          text not null check (type in ('appointment','task','note','project','collection')),

  -- AREAS: theme; 1–2 per item; Portuguese labels from the catalog
  areas         text[] not null default '{}',

  -- TRIAGE lifecycle (orthogonal to completion status)
  triage_state  text not null default 'captured'
                  check (triage_state in ('captured','triaged','needs_clarification')),

  -- COMPLETION status (applies to task & project; others stay 'open')
  status        text not null default 'open' check (status in ('open','done')),
  archived_at   timestamptz,          -- manual archive (escape hatch, e.g. wishlist projects)

  -- capture
  source        text,                 -- 'quick_add' | 'share' | 'email'
  format        text,                 -- 'text' | 'link' | 'image' | 'audio'
  media_url     text,                 -- file in Supabase Storage (image/audio)
  source_url    text,                 -- original link (post/article)

  -- schedule / deadline / recurrence
  due_at        timestamptz,          -- appointment: date+time | task/project: deadline
                                       -- when all_day is true, due_at is local midnight
                                       -- and only the date is meaningful
  recurrence    text,                 -- habit (e.g. 'weekly')
  priority      text check (priority in ('p1','p2','p3','p4')),
  google_event_id text,               -- appointment: Google Calendar event id

  -- triage engine
  confidence    numeric,              -- AI confidence (0..1); low => needs_clarification

  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- NOTE ON DERIVED STATES (computed in app/queries, not stored):
--   overdue   = type='task'  and status='open' and due_at is not null and due_at < now()
--   A PROJECT auto-completes (status='done') when every task linked to it via a
--   'belongs_to' relation has status='done'. This is enforced in app logic (or a
--   trigger). Unfinished wishlist projects are retired via archived_at, not 'done'.

create index if not exists items_user_idx   on items(user_id);
create index if not exists items_type_idx    on items(type);
create index if not exists items_state_idx   on items(triage_state);
create index if not exists items_status_idx  on items(status);
create index if not exists items_areas_idx   on items using gin(areas);
create index if not exists items_due_idx     on items(due_at);

-- full-text search (title + body); content is Portuguese
alter table items add column if not exists search_tsv tsvector
  generated always as (to_tsvector('portuguese', coalesce(title,'') || ' ' || coalesce(body,''))) stored;
create index if not exists items_search_idx on items using gin(search_tsv);

-- all_day distinguishes "date only" due_at from a genuine date+time; when
-- true, due_at is local midnight and only the date is meaningful.
alter table items add column if not exists all_day boolean not null default false;

-- ---------- RELATIONS ----------
create table if not exists relations (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  from_id    uuid not null references items(id) on delete cascade,
  to_id      uuid not null references items(id) on delete cascade,
  kind       text not null check (kind in
               ('belongs_to','supports','links_to','graduates_to','nests','precedes')),
  created_at timestamptz not null default now(),
  unique (from_id, to_id, kind)
);

create index if not exists relations_from_idx on relations(from_id);
create index if not exists relations_to_idx   on relations(to_id);

-- ---------- GOOGLE TOKENS ----------
-- One row per user (this app has a single real user, but scoped like
-- everything else for consistency). Holds the OAuth refresh token used to
-- create Calendar events for 'appointment' items -- see lib/google.
create table if not exists google_tokens (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  refresh_token text not null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------- updated_at trigger ----------
create or replace function set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

drop trigger if exists items_updated_at on items;
create trigger items_updated_at before update on items
  for each row execute function set_updated_at();

drop trigger if exists google_tokens_updated_at on google_tokens;
create trigger google_tokens_updated_at before update on google_tokens
  for each row execute function set_updated_at();

-- ---------- RLS (each user sees only their own) ----------
alter table items         enable row level security;
alter table relations     enable row level security;
alter table google_tokens enable row level security;

create policy "items_owner"         on items         for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "relations_owner"     on relations     for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "google_tokens_owner" on google_tokens for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------- GRANTS ----------
-- New Supabase projects grant these by default via ALTER DEFAULT PRIVILEGES,
-- but that default can go missing (schema applied under a different role, a
-- stray REVOKE, a restored table, ...). RLS policies alone don't help if the
-- base table grant is missing: SELECT gets rejected before RLS ever filters
-- rows, raising Postgres error 42501 (insufficient_privilege) instead of just
-- returning an empty set. Make the grant explicit so it doesn't silently
-- depend on project defaults.
--
-- service_role is included too: it bypasses RLS, but bypassing RLS doesn't
-- exempt it from needing the base table grant like any other role — a
-- service-role script hits the same 42501 otherwise.
grant usage on schema public to authenticated, anon, service_role;

grant select, insert, update, delete on items         to authenticated, service_role;
grant select, insert, update, delete on relations     to authenticated, service_role;
grant select, insert, update, delete on google_tokens to authenticated, service_role;
