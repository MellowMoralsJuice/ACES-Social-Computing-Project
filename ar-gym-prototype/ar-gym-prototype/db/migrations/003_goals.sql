-- Onboarding: the goals a participant picked ("Build muscle", ...). Empty when they skipped.
-- Keys are listed in shared/goals.ts.
alter table sessions
  add column goals text[] not null default '{}';

-- The in-app questionnaire is gone (the team runs its own form instead). The survey_responses
-- table and the two survey_* columns on settings are left in place, unused, so answers
-- collected by earlier versions are not lost. sessions.completed_at now means
-- "the participant tapped Finish".
