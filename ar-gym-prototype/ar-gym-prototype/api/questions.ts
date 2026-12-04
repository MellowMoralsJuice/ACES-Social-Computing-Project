/**
 * Questions asked to your goal group (the story flow).
 *
 * GET  /api/questions?session_id=…   every question your goal group can see right now, newest first
 * POST /api/questions  { session_id, action: 'ask', body }                       ask your group
 * POST /api/questions  { session_id, action: 'save', question_id, saved }        keep your question after you leave
 * POST /api/questions  { session_id, action: 'answer', question_id, body }      answer someone in your group
 *
 * A question is seen right away by everyone in the gym with the same goal, and by nobody in the
 * other group. It disappears when the asker's session ends, unless they saved it. Seeded
 * questions (shared/story.ts) are always there, so there is something to answer.
 */
import { z } from 'zod';
import { getDb } from './_lib/db.js';
import { HttpError, rateLimit, route } from './_lib/http.js';
import { broadcastChange } from './_lib/realtime.js';
import { bumpContentRev, logEvent, requireSession, uuid, type SessionRow } from './_lib/repo.js';
import type { Db } from './_lib/db.js';

const Ask = z.object({ session_id: uuid, action: z.literal('ask'), body: z.string().trim().min(3).max(200) });
const Save = z.object({ session_id: uuid, action: z.literal('save'), question_id: uuid, saved: z.boolean() });
const Answer = z.object({ session_id: uuid, action: z.literal('answer'), question_id: uuid, body: z.string().trim().min(2).max(300) });
const Body = z.discriminatedUnion('action', [Ask, Save, Answer]);

export interface LiveAnswer {
  id: string;
  author: string;
  body: string;
  mine: boolean;
  created_at: string;
}

export interface LiveQuestion {
  id: string;
  author: string;
  body: string;
  stage: number | null;
  mine: boolean;
  saved: boolean;
  seeded: boolean;
  created_at: string;
  answers: LiveAnswer[];
}

async function group(session: SessionRow): Promise<string> {
  if (!session.goal_group) throw new HttpError(400, 'no_goal_group', 'Join a goal group in the app first.');
  return session.goal_group;
}

async function authorOf(db: Db, sessionId: string): Promise<string> {
  const rows = await db.query('select display_name from contributors where session_id = $1::uuid', [sessionId]);
  return rows[0] ? String(rows[0].display_name) : 'Someone';
}

async function list(db: Db, session: SessionRow): Promise<LiveQuestion[]> {
  const goal = await group(session);
  const rows = await db.query(
    `select q.*, s.completed_at as asker_done
       from live_questions q
       left join sessions s on s.id = q.session_id
      where q.goal_group = $1
        and (q.is_seeded or q.saved or q.session_id = $2::uuid
             or (s.completed_at is null and q.created_at > now() - interval '4 hours'))
      order by q.is_seeded asc, q.created_at desc
      limit 40`,
    [goal, session.id],
  );
  const ids = rows.map((r) => String(r.id));
  const answers = ids.length
    ? await db.query(
        `select * from live_answers where question_id = any(array(select jsonb_array_elements_text(($1::text)::jsonb))::uuid[])
          order by created_at asc`,
        [JSON.stringify(ids)],
      )
    : [];
  return rows.map((r) => ({
    id: String(r.id),
    author: String(r.author),
    body: String(r.body),
    stage: r.stage === null ? null : Number(r.stage),
    mine: String(r.session_id ?? '') === session.id,
    saved: Boolean(r.saved),
    seeded: Boolean(r.is_seeded),
    created_at: new Date(r.created_at as string).toISOString(),
    answers: answers
      .filter((a) => String(a.question_id) === String(r.id))
      .map((a) => ({
        id: String(a.id),
        author: String(a.author),
        body: String(a.body),
        mine: String(a.session_id ?? '') === session.id,
        created_at: new Date(a.created_at as string).toISOString(),
      })),
  }));
}

export default route('questions', {
  GET: async (ctx) => {
    const db = getDb();
    const session = await requireSession(db, ctx.query.get('session_id'));
    return { questions: await list(db, session) };
  },

  POST: async (ctx) => {
    const input = Body.parse(ctx.body);
    const db = getDb();
    const session = await requireSession(db, input.session_id);
    rateLimit(`questions:${session.id}`, 20, 60_000);
    const goal = await group(session);

    if (input.action === 'ask') {
      const author = await authorOf(db, session.id);
      const rows = await db.query(
        `insert into live_questions (session_id, author, goal_group, stage, body) values ($1::uuid, $2, $3, $4, $5) returning id`,
        [session.id, author, goal, session.stage, input.body],
      );
      await logEvent(db, session.id, 'question_asked', null, { question_id: String(rows[0].id), stage: session.stage });
    } else if (input.action === 'save') {
      const rows = await db.query('update live_questions set saved = $3 where id = $1::uuid and session_id = $2::uuid returning id', [
        input.question_id,
        session.id,
        input.saved,
      ]);
      if (!rows[0]) throw new HttpError(404, 'question_not_found', 'You can only keep your own questions.');
      await logEvent(db, session.id, 'question_saved', null, { question_id: input.question_id, saved: input.saved });
    } else {
      const target = await db.query('select goal_group from live_questions where id = $1::uuid', [input.question_id]);
      if (!target[0] || target[0].goal_group !== goal) throw new HttpError(404, 'question_not_found', 'That question is no longer here.');
      const author = await authorOf(db, session.id);
      await db.query('insert into live_answers (question_id, session_id, author, body) values ($1::uuid, $2::uuid, $3, $4)', [
        input.question_id,
        session.id,
        author,
        input.body,
      ]);
      await logEvent(db, session.id, 'question_answered', null, { question_id: input.question_id });
    }

    await bumpContentRev(db);
    await broadcastChange('content');
    return { questions: await list(db, session) };
  },
});
