create table admin_sessions (
  token_hash text primary key,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table knockout_votes
  drop constraint if exists knockout_votes_mode_check;

alter table knockout_votes
  add constraint knockout_votes_mode_check check (mode between 0 and 749);
