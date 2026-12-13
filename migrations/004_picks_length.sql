alter table knockout_votes
  drop constraint if exists knockout_votes_picks_check;

alter table knockout_votes
  add constraint knockout_votes_picks_len check (cardinality(picks) <= 120);
