-- The two-round study: the station exists in two versions ("gyms") that differ only in
-- what the tips say. A session belongs to one gym, and one person's two sessions share a
-- participant_id so they can be paired in the analysis.

alter table sessions
  add column gym text not null default 'established' check (gym in ('established', 'new'));
-- 1, or 2 for the same person's second gym.
alter table sessions
  add column round smallint not null default 1 check (round in (1, 2));
alter table sessions
  add column participant_id uuid not null default gen_random_uuid();
create index sessions_participant_idx on sessions (participant_id);
