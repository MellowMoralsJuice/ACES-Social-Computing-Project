/**
 * POST /api/sessions  { group?, baseline?, gym?, after? } — start an anonymous participant session.
 * POST /api/sessions  { session_id, goals?, finished? } — update one:
 *      `goals` is the onboarding answer (a list of keys from shared/goals.ts; empty = skipped),
 *      `finished: true` marks the session complete when the participant taps Finish.
 *
 * `gym` picks the version of the station ('established' by default, or 'new').
 * `after` is the id of this same person's first session: the new session becomes
 * their round 2 and shares its participant_id and goals, so the two can be paired
 * and the onboarding is not asked twice.
 *
 * No names, no contact info, no roles. Everyone can read, vote, thank and add,
 * and everyone gets a friendly made-up name ("Guest 4") to post under.
 * `group` is an optional tag carried by the link (?group=novice) so the team
 * can split the room without any picker in the app.
 */
import { z } from 'zod';
import { GOAL_KEYS, cleanGoals } from '../shared/goals.js';
import { GOAL_GROUP_KEYS } from '../shared/story.js';
import type { Contributor, SessionInfo } from '../shared/types.js';
import { getDb } from './_lib/db.js';
import { rateLimit, route, type Ctx } from './_lib/http.js';
import { broadcastChange } from './_lib/realtime.js';
import { bumpContentRev, getSettings, logEvent, requireSession, uuid } from './_lib/repo.js';

const Body = z.object({
  group: z
    .string()
    .regex(/^[a-z0-9_-]{1,24}$/)
    .nullable()
    .optional(),
  baseline: z.boolean().optional().default(false),
  gym: z.enum(['established', 'new']).optional().default('established'),
  after: uuid.nullable().optional(),
  /** The story flow: the goal group chosen in the app. */
  goal_group: z.enum(GOAL_GROUP_KEYS).nullable().optional(),
});

const Update = z.object({
  session_id: uuid,
  goals: z.array(z.enum(GOAL_KEYS)).max(GOAL_KEYS.length).optional(),
  finished: z.literal(true).optional(),
  /** The story flow: switch goal group (the other group's round) or move to the next visit. */
  goal_group: z.enum(GOAL_GROUP_KEYS).optional(),
  stage: z.union([z.literal(1), z.literal(2)]).optional(),
});

/** Record the onboarding answer and / or mark the session finished. Both are safe to send twice. */
async function update(ctx: Ctx) {
  const input = Update.parse(ctx.body);
  const db = getDb();
  const session = await requireSession(db, input.session_id);
  rateLimit(`session-update:${session.id}`, 30, 60_000);

  const goals = input.goals === undefined ? session.goals : cleanGoals(input.goals);
  const finished = await db.tx(async (tx) => {
    if (input.goal_group !== undefined || input.stage !== undefined) {
      await tx.query('update sessions set goal_group = coalesce($2, goal_group), stage = coalesce($3, stage) where id = $1::uuid', [
        session.id,
        input.goal_group ?? null,
        input.stage ?? null,
      ]);
      // The glasses refetch their tips: a new visit shows a different set.
      await bumpContentRev(tx);
      await logEvent(tx, session.id, 'stage_changed', null, {
        goal_group: input.goal_group ?? session.goal_group,
        stage: input.stage ?? session.stage,
      });
    }
    if (input.goals !== undefined) {
      await tx.query('update sessions set goals = array(select jsonb_array_elements_text(($2::text)::jsonb)) where id = $1::uuid', [
        session.id,
        JSON.stringify(goals),
      ]);
      await logEvent(tx, session.id, 'goals_set', null, { goals, skipped: goals.length === 0 });
    }
    if (!input.finished) return false;
    const done = await tx.query('update sessions set completed_at = now() where id = $1::uuid and completed_at is null returning id', [
      session.id,
    ]);
    if (done[0]) await logEvent(tx, session.id, 'session_finished', null, {});
    return true;
  });
  // The admin panel's participant list shows goals and who has finished.
  await broadcastChange('state');
  const story = input.goal_group !== undefined || input.stage !== undefined;
  return story
    ? { goals, finished, goal_group: input.goal_group ?? session.goal_group, stage: input.stage ?? session.stage }
    : { goals, finished };
}

export default route('sessions', {
  POST: async (ctx) => {
    if (ctx.body && typeof ctx.body === 'object' && 'session_id' in ctx.body) return update(ctx);
    const input = Body.parse(ctx.body);
    // A whole class can share one public IP, so this only stops a runaway loop.
    rateLimit(`session:${ctx.ip}`, 120, 60_000);
    const db = getDb();
    return db.tx(async (tx): Promise<SessionInfo> => {
      const settings = await getSettings(tx);
      // Was the app already being steered by hand when this participant started?
      const pinned = await tx.query("select 1 from breadcrumbs where pin_state <> 'none' limit 1");
      const overrideActive = settings.virtual_clock_offset_seconds > 0 || pinned.length > 0;
      const group = input.group ?? null;
      // Round 2 of the same person: carry their participant id over from the first session.
      const first = input.after ? await requireSession(tx, input.after) : null;
      const round = first ? 2 : 1;
      const goals = first?.goals ?? [];

      const rows = await tx.query(
        `insert into sessions (group_tag, prototype_version, baseline_mode, override_active, gym, round, participant_id, goals, goal_group)
         values ($1, $2, $3, $4, $5, $6, coalesce($7::uuid, gen_random_uuid()),
                 array(select jsonb_array_elements_text(($8::text)::jsonb)), $9)
         returning id, created_at, participant_id`,
        [
          group,
          settings.prototype_version,
          input.baseline,
          overrideActive,
          input.gym,
          round,
          first?.participant_id ?? null,
          JSON.stringify(goals),
          input.goal_group ?? null,
        ],
      );
      const id = String(rows[0].id);

      // A made-up name, so tips never carry a real identity.
      const created = await tx.query(
        `insert into contributors (display_name, session_id)
         values ('Guest ' || nextval('guest_number_seq'), $1::uuid) returning id, display_name`,
        [id],
      );
      const contributor: Contributor = {
        id: String(created[0].id),
        display_name: String(created[0].display_name),
        has_loaf_badge: false,
        is_seeded: false,
      };

      await logEvent(tx, id, 'session_started', null, {
        group,
        baseline: input.baseline,
        override_active: overrideActive,
        gym: input.gym,
        round,
      });

      return {
        id,
        group,
        prototype_version: settings.prototype_version,
        baseline_mode: input.baseline,
        gym: input.gym,
        round,
        participant_id: String(rows[0].participant_id),
        goals,
        created_at: new Date(rows[0].created_at as string).toISOString(),
        clock_skip_seconds: 0,
        contributor,
        goal_group: input.goal_group ?? null,
        stage: 1,
      };
    });
  },
});
