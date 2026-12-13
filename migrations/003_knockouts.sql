create table knockout_votes (
  player uuid not null,
  mode smallint not null check (mode between 0 and 2),
  picks int[] not null check (cardinality(picks) <= 60),
  primary key (player,mode)
);
