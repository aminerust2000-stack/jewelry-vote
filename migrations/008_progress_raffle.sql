-- Lifetime progress survives play-again (which overwrites knockout_votes).
create table if not exists player_progress (
  player uuid primary key,
  points int not null default 0 check (points >= 0),
  games_completed int not null default 0 check (games_completed >= 0),
  achievements text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- One row per completion event (including replays after clearing a ballot).
create table if not exists game_completions (
  id bigserial primary key,
  player uuid not null references player_progress (player) on delete cascade,
  mode smallint not null check (mode >= 0 and mode < 750),
  size smallint not null check (size >= 0 and size < 3),
  style smallint not null check (style >= 0 and style < 5),
  points_awarded int not null check (points_awarded > 0),
  completed_at timestamptz not null default now()
);

create index if not exists game_completions_player_idx
  on game_completions (player);

create index if not exists game_completions_player_mode_idx
  on game_completions (player, mode);

-- Opt-in raffle: weight = current points (updated when progress grows).
create table if not exists raffle_entries (
  player uuid primary key references player_progress (player) on delete cascade,
  email text,
  phone text,
  points int not null default 0 check (points >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint raffle_entries_contact_chk check (
    (email is not null and length(trim(email)) > 0)
    or (phone is not null and length(trim(phone)) > 0)
  )
);

create table if not exists raffle_draws (
  id bigserial primary key,
  winner_player uuid not null,
  winner_email text,
  winner_phone text,
  winner_points int not null,
  entrants int not null,
  total_weight int not null,
  drawn_by text,
  drawn_at timestamptz not null default now()
);
