/**
 * Breadcrumbs a participant saved from the glasses to the companion app.
 *
 * GET  /api/saved?session_id=…   the ids this session saved (the glasses use it to show "Saved")
 * GET  /api/saved?guest=Guest%204 every breadcrumb this person saved, across both rounds (the app uses it)
 * POST /api/saved  { session_id, breadcrumb_id, saved: boolean }  save or unsave; safe to send twice
 *
 * The app has no login. It finds a participant by the made-up guest name shown on the
 * glasses ("Guest 4"), which is the same anonymity the rest of the prototype already has.
 */
import { z } from 'zod';
import type { Breadcrumb } from '../shared/types.js';
import { getDb } from './_lib/db.js';
import { HttpError, rateLimit, route } from './_lib/http.js';
import { getBreadcrumb, logEvent, requireSession, uuid } from './_lib/repo.js';

const Body = z.object({
  session_id: uuid,
  breadcrumb_id: uuid,
  saved: z.boolean(),
});

const Guest = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .transform((value) => {
    // "4", "guest 4" and "Guest 4" all mean the same person.
    const digits = /^(?:guest\s*)?(\d{1,6})$/i.exec(value);
    return digits ? `Guest ${digits[1]}` : value;
  });

export default route('saved', {
  GET: async (ctx) => {
    const db = getDb();
    const sessionId = ctx.query.get('session_id');
    if (sessionId) {
      const session = await requireSession(db, sessionId);
      const rows = await db.query('select breadcrumb_id from saved_breadcrumbs where session_id = $1::uuid', [session.id]);
      return { ids: rows.map((r) => String(r.breadcrumb_id)) };
    }

    const guest = Guest.parse(ctx.query.get('guest') ?? '');
    rateLimit(`saved-guest:${ctx.ip}`, 60, 60_000);
    const people = await db.query(
      `select s.participant_id, c.display_name
         from contributors c join sessions s on s.id = c.session_id
        where lower(c.display_name) = lower($1)
        order by s.created_at desc
        limit 1`,
      [guest],
    );
    if (!people[0]) throw new HttpError(404, 'guest_not_found', `No one called "${guest}" has used the glasses yet.`);
    const rows = await db.query(
      `select sb.breadcrumb_id, max(sb.created_at) as saved_at
         from saved_breadcrumbs sb join sessions s on s.id = sb.session_id
        where s.participant_id = $1::uuid
        group by sb.breadcrumb_id
        order by saved_at desc
        limit 50`,
      [String(people[0].participant_id)],
    );
    const crumbs: Breadcrumb[] = [];
    for (const row of rows) crumbs.push(await getBreadcrumb(db, String(row.breadcrumb_id), null));
    return { guest: String(people[0].display_name), crumbs };
  },

  POST: async (ctx) => {
    const input = Body.parse(ctx.body);
    const db = getDb();
    const session = await requireSession(db, input.session_id);
    rateLimit(`saved:${session.id}`, 40, 60_000);
    await getBreadcrumb(db, input.breadcrumb_id, session.id); // 404s on an unknown tip
    await db.tx(async (tx) => {
      if (input.saved) {
        const added = await tx.query(
          `insert into saved_breadcrumbs (session_id, breadcrumb_id) values ($1::uuid, $2::uuid)
           on conflict do nothing returning breadcrumb_id`,
          [session.id, input.breadcrumb_id],
        );
        if (added.length > 0) await logEvent(tx, session.id, 'breadcrumb_saved', input.breadcrumb_id, {});
      } else {
        const removed = await tx.query(
          'delete from saved_breadcrumbs where session_id = $1::uuid and breadcrumb_id = $2::uuid returning breadcrumb_id',
          [session.id, input.breadcrumb_id],
        );
        if (removed.length > 0) await logEvent(tx, session.id, 'breadcrumb_unsaved', input.breadcrumb_id, {});
      }
    });
    return { saved: input.saved };
  },
});
