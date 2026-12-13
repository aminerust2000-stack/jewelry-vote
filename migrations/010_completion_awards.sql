-- Claim key so concurrent complete POSTs cannot double-award the same finish.
create table if not exists completion_awards (
  player uuid not null,
  mode smallint not null check (mode >= 0 and mode < 750),
  seed bigint not null,
  picks_hash text not null,
  awarded_at timestamptz not null default now(),
  primary key (player, mode, seed, picks_hash)
);

create index if not exists completion_awards_player_idx
  on completion_awards (player);
