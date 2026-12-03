/**
 * POST /api/sessions  { group?, baseline?, gym?, after? } — start an anonymous participant session.
 *
 * `gym` picks the version of the station ('established' by default, or 'new').
 * `after` is the id of this same person's first session: the new session becomes
 * their round 2 and shares its participant_id, so the two can be paired.
 *
 * No names, no contact info, no roles. Everyone can read, vote, thank and add,
 * and everyone gets a friendly made-up name ("Guest 4") to post under.
 * `group` is an optional tag carried by the link (?group=novice) so the team
 * can split the room without any picker in the app.
 */
import { z } from 'zod';
import type { Contributor, SessionInfo } from '../shared/types.js';
import { getDb } from './_lib/db.js';
import { rateLimit, route } from './_lib/http.js';
import { getSettings, logEvent, requireSession, uuid } from './_lib/repo.js';

const Body = z.object({
  group: z
    .string()
    .regex(/^[a-z0-9_-]{1,24}$/)
    .nullable()
    .optional(),
  baseline: z.boolean().optional().default(false),
  gym: z.enum(['established', 'new']).optional().default('established'),
  after: uuid.nullable().optional(),
});

export default route('sessions', {
  POST: async (ctx) => {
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

      const rows = await tx.query(
        `insert into sessions (group_tag, prototype_version, baseline_mode, override_active, gym, round, participant_id)
         values ($1, $2, $3, $4, $5, $6, coalesce($7::uuid, gen_random_uuid())) returning id, created_at, participant_id`,
        [group, settings.prototype_version, input.baseline, overrideActive, input.gym, round, first?.participant_id ?? null],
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
        created_at: new Date(rows[0].created_at as string).toISOString(),
        clock_skip_seconds: 0,
        contributor,
      };
    });
  },
});
