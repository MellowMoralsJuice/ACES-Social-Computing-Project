-- Companion app: a participant can save a breadcrumb from the glasses to their app.
-- One row per (session, breadcrumb). The app finds them again through the guest name
-- ("Guest 4"), which leads to the participant_id, so both rounds of a two-round link count.
create table saved_breadcrumbs (
  session_id     uuid not null references sessions (id) on delete cascade,
  breadcrumb_id  uuid not null references breadcrumbs (id) on delete cascade,
  created_at     timestamptz not null default now(),
  primary key (session_id, breadcrumb_id)
);
create index saved_breadcrumbs_breadcrumb_idx on saved_breadcrumbs (breadcrumb_id);
