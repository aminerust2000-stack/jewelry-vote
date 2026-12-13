-- Hard-to-guess per-browser credential (UUID alone is not enough).
create table if not exists player_credentials (
  player uuid primary key,
  secret_hash text not null,
  created_at timestamptz not null default now()
);

-- Server-owned seed + last accepted ballot per mode (blocks one-shot fake crowns).
create table if not exists play_sessions (
  player uuid not null references player_credentials (player) on delete cascade,
  mode smallint not null check (mode >= 0 and mode < 750),
  seed bigint not null,
  picks int[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (player, mode)
);

-- One raffle row per verified contact string (email / digits).
create unique index if not exists raffle_entries_email_uq
  on raffle_entries (lower(email))
  where email is not null and length(trim(email)) > 0;

create unique index if not exists raffle_entries_phone_uq
  on raffle_entries (regexp_replace(phone, '\D', '', 'g'))
  where phone is not null and length(trim(phone)) > 0;

-- Shared rate-limit counters (survive across instances better than memory alone).
create table if not exists rate_limits (
  key text primary key,
  count int not null check (count >= 0),
  reset_at timestamptz not null
);
