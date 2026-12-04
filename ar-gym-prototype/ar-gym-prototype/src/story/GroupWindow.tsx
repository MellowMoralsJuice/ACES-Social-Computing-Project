/**
 * "Ask your goal group": a small window in the glasses (visit 2). A question posted here shows up
 * right away for everyone in the gym with the same goal, and for nobody else. It disappears when
 * you finish, unless you keep it. Answers from your group appear under it as they come in.
 */
import { useCallback, useEffect, useState } from 'react';
import { ApiFailure, api } from '../lib/api';
import { buzz } from '../lib/feedback';

export interface LiveQuestion {
  id: string;
  author: string;
  body: string;
  stage: number | null;
  mine: boolean;
  saved: boolean;
  seeded: boolean;
  created_at: string;
  answers: { id: string; author: string; body: string; mine: boolean; created_at: string }[];
}

const POLL_MS = 3000;

/** The goal group's questions, kept fresh. */
export function useGroupQuestions(sessionId: string, live = true) {
  const [questions, setQuestions] = useState<LiveQuestion[] | null>(null);
  const load = useCallback(async () => {
    try {
      const r = await api.get<{ questions: LiveQuestion[] }>(`/api/questions?session_id=${encodeURIComponent(sessionId)}`);
      setQuestions(r.questions);
    } catch {
      /* keep what we have; the next poll tries again */
    }
  }, [sessionId]);
  useEffect(() => {
    void load();
    if (!live) return;
    const timer = window.setInterval(() => void load(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [load, live]);
  const post = useCallback(
    async (body: Record<string, unknown>) => {
      const r = await api.post<{ questions: LiveQuestion[] }>('/api/questions', { session_id: sessionId, ...body });
      setQuestions(r.questions);
    },
    [sessionId],
  );
  return { questions, post };
}

export function GroupWindow({ sessionId, groupLabel }: { sessionId: string; groupLabel: string }) {
  const { questions, post } = useGroupQuestions(sessionId);
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = (questions ?? []).filter((q) => q.mine);
  const others = (questions ?? []).filter((q) => !q.mine && !q.seeded);

  const ask = async () => {
    const body = draft.trim();
    if (body.length < 3) return setError('Type your question first.');
    setBusy(true);
    setError('');
    try {
      await post({ action: 'ask', body });
      buzz(20);
      setDraft('');
    } catch (failure) {
      setError(failure instanceof ApiFailure ? failure.message : 'That did not send. Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" className="group-pill" onClick={() => (buzz(), setOpen(true))}>
        Ask your group{mine.some((q) => q.answers.length) ? ' · new answer' : ''}
      </button>
    );
  }

  return (
    <section className="group-window" aria-label="Ask your goal group">
      <header>
        <div>
          <h2>Ask your goal group</h2>
          <p>Only people in the gym with your goal ({groupLabel}) see this.</p>
        </div>
        <button type="button" className="group-x" aria-label="Hide" onClick={() => (buzz(), setOpen(false))}>
          ×
        </button>
      </header>
      <div className="group-scroll">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void ask();
          }}
        >
          <textarea
            value={draft}
            maxLength={200}
            placeholder="What are you stuck on right now?"
            onChange={(e) => (setDraft(e.target.value), setError(''))}
            aria-label="Your question"
          />
          {error && (
            <p className="group-err" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="group-send" disabled={busy}>
            {busy ? 'Sending…' : 'Ask now'}
          </button>
        </form>

        {mine.map((q) => (
          <article key={q.id} className="group-q is-mine">
            <p className="group-who">You asked</p>
            <p>{q.body}</p>
            {q.answers.length === 0 ? (
              <p className="group-wait">Waiting for someone in your group…</p>
            ) : (
              q.answers.map((a) => (
                <p key={a.id} className="group-a">
                  <b>{a.author}:</b> {a.body}
                </p>
              ))
            )}
            <label className="group-keep">
              <input
                type="checkbox"
                checked={q.saved}
                onChange={(e) => {
                  buzz();
                  void post({ action: 'save', question_id: q.id, saved: e.target.checked }).catch(() => undefined);
                }}
              />
              <span>{q.saved ? 'Kept after you leave' : 'Keep it after I leave (otherwise it disappears)'}</span>
            </label>
          </article>
        ))}

        {others.length > 0 && <p className="group-sub">Asked in the gym right now</p>}
        {others.map((q) => (
          <article key={q.id} className="group-q">
            <p className="group-who">{q.author}</p>
            <p>{q.body}</p>
            {q.answers.map((a) => (
              <p key={a.id} className="group-a">
                <b>{a.author}:</b> {a.body}
              </p>
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}
