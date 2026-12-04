-- The story flow: a participant joins a goal group (stronger deadlift or a half marathon) in the
-- app, then visits the gym twice through the glasses. Each visit is a stage of the goal.
alter table sessions
  add column goal_group text check (goal_group is null or goal_group in ('deadlift', 'half'));
alter table sessions
  add column stage smallint not null default 1 check (stage in (1, 2));

-- A tip for one stage of the goal (1 = first visit, 2 = a later visit). null = a general tip, always shown.
alter table breadcrumbs
  add column stage smallint check (stage is null or stage in (1, 2));

-- Questions asked to your goal group from the glasses. Seen right away by everyone in the gym with
-- the same goal; they disappear when the asker's session ends unless the asker saved them.
create table live_questions (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid references sessions (id) on delete cascade,
  author      text not null,
  goal_group  text not null check (goal_group in ('deadlift', 'half')),
  stage       smallint check (stage is null or stage in (1, 2)),
  body        text not null check (char_length(body) between 3 and 200),
  saved       boolean not null default false,
  is_seeded   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index live_questions_goal_idx on live_questions (goal_group, created_at desc);
create index live_questions_session_idx on live_questions (session_id);

create table live_answers (
  id           uuid primary key default gen_random_uuid(),
  question_id  uuid not null references live_questions (id) on delete cascade,
  session_id   uuid references sessions (id) on delete set null,
  author       text not null,
  body         text not null check (char_length(body) between 2 and 300),
  is_seeded    boolean not null default false,
  created_at   timestamptz not null default now()
);
create index live_answers_question_idx on live_answers (question_id);
create index live_answers_session_idx on live_answers (session_id);
