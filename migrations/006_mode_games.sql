alter table knockout_votes
  drop constraint if exists knockout_votes_mode_check;

alter table knockout_votes
  add constraint knockout_votes_mode_check check (mode between 0 and 599);
