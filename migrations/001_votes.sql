create table ballots (
  voter uuid not null,
  round smallint not null check (round between 0 and 7),
  pick smallint check (pick in (round*2, round*2+1)),
  primary key (voter, round)
);
