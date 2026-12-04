/**
 * The app side of the story: everything before, between and after the glasses visits.
 *   Welcome  -> Join (goal group) -> Before visit 1 -> [glasses] -> After visit 1 (journal)
 *   -> Before visit 2 -> [glasses] -> Answer someone -> Done (or try the other group)
 */
import { useEffect, useState, type ReactNode } from 'react';
import { GOAL_GROUPS, MACHINES, STAGES, type GoalGroup, type Stage } from '../../shared/story';
import type { Breadcrumb, SessionInfo } from '../../shared/types';
import { ApiFailure, api } from '../lib/api';
import { buzz } from '../lib/feedback';
import { track } from '../lib/tracker';
import { AFTER, BEFORE, BRANCHES, GROUP_PEOPLE, MOODS } from './content';
import { useGroupQuestions } from './GroupWindow';

export function AppFrame({ children, step }: { children: ReactNode; step: number }) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);
  return (
    <div className="cp">
      <header className="cp-top">
        <span className="cp-logo">
          HOLO<b>-</b>FIT
        </span>
        <ol className="cp-steps" aria-label="Where you are">
          {['Join', 'Visit 1', 'After', 'Visit 2', 'Answer'].map((label, i) => (
            <li key={label} className={i < step ? 'done' : i === step ? 'on' : ''}>
              {label}
            </li>
          ))}
        </ol>
      </header>
      <main className="cp-main">{children}</main>
      <p className="cp-foot">Prototype for a class study. The people, tips and counts were written for it.</p>
    </div>
  );
}

// ---- Welcome + tutorial --------------------------------------------------------------------------

export function Welcome({ busy, error, onStart }: { busy: boolean; error: string | null; onStart: () => void }) {
  return (
    <AppFrame step={0}>
      <section className="cp-hero">
        <h1>You just signed up at the gym.</h1>
        <p className="cp-mut">HOLO-FIT pairs an app with a pair of smart glasses. Here is how today works:</p>
        <ol className="cp-howto">
          <li>
            <b>Join a goal group.</b> Everyone in it is working toward the same thing.
          </li>
          <li>
            <b>Visit the gym through the glasses.</b> You only see tips for your goal and for where you are in it. Mark the ones that
            actually help.
          </li>
          <li>
            <b>Look around.</b> People wearing a code who share your goal get a small tag over them. Nobody else does.
          </li>
          <li>
            <b>After your workout, log it in the app.</b> Then come back later, ask your group something, and answer someone else.
          </li>
        </ol>
        {error && (
          <p className="cp-err" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="cp-btn pri big" disabled={busy} onClick={onStart}>
          {busy ? 'Starting…' : 'Get started'}
        </button>
      </section>
    </AppFrame>
  );
}

// ---- Join a goal group ---------------------------------------------------------------------------

export function Join({
  busy,
  error,
  preset,
  onJoin,
}: {
  busy: boolean;
  error: string | null;
  preset: GoalGroup | null;
  onJoin: (g: GoalGroup) => void;
}) {
  const [pick, setPick] = useState<GoalGroup | null>(preset);
  const [start, setStart] = useState<number | null>(null);
  const [local, setLocal] = useState('');
  return (
    <AppFrame step={0}>
      <h1>Pick your goal group</h1>
      <p className="cp-mut">Progress is not about how you look: it is a weight off the floor, or a distance you can run.</p>
      <div className="cp-grid">
        {Object.values(GOAL_GROUPS).map((g) => (
          <button
            key={g.key}
            type="button"
            className={`cp-opt cp-card${pick === g.key ? ' sel' : ''}`}
            onClick={() => (buzz(), setPick(g.key), setLocal(''))}
          >
            <span className="cp-pill">{g.kind}</span>
            <strong className="cp-name">{g.label}</strong>
            <small>{g.blurb}</small>
            <small>
              <b>{GROUP_PEOPLE[g.key].length * 6 + 7} people</b> in this group · {GROUP_PEOPLE[g.key].filter((p) => p.here).length} in the
              gym now
            </small>
          </button>
        ))}
      </div>
      <p className="cp-lbl">Where are you starting?</p>
      <div className="cp-row tight">
        {['Brand new', 'A little experience', 'Coming back after a break'].map((s, i) => (
          <button
            key={s}
            type="button"
            className={`cp-btn${start === i ? ' pri' : ''}`}
            aria-pressed={start === i}
            onClick={() => (setStart(i), setLocal(''))}
          >
            {s}
          </button>
        ))}
      </div>
      <p className="cp-err" role="alert">
        {local || error}
      </p>
      <button
        type="button"
        className="cp-btn pri big"
        disabled={busy}
        onClick={() => {
          if (!pick || start === null) return setLocal('Pick a goal group and where you are starting first.');
          onJoin(pick);
        }}
      >
        {busy ? 'Joining…' : 'Join this group'}
      </button>
    </AppFrame>
  );
}

// ---- The group dashboard (shared by Before and After) -------------------------------------------

function Dashboard({ group }: { group: GoalGroup }) {
  const branches = BRANCHES[group];
  const total = branches.reduce((a, b) => a + b.people, 0);
  return (
    <div className="cp-box">
      <h2>Your group</h2>
      <ul className="cp-people">
        {GROUP_PEOPLE[group].map((p) => (
          <li key={p.name}>
            <div className="cp-person-top">
              <b>{p.name}</b>
              {p.here && <span className="cp-pill near">In the gym</span>}
              {p.near && !p.here && <span className="cp-pill">Near you</span>}
            </div>
            <span className="cp-tag">
              Started: {p.started} · {p.branch}
            </span>
            <span className="cp-bar" aria-label={`${Math.round(p.progress * 100)} percent of the way`}>
              <i style={{ width: `${Math.round(p.progress * 100)}%` }} />
            </span>
            <span className="cp-tag">{p.now}</span>
          </li>
        ))}
      </ul>
      <p className="cp-lbl">How people branched out</p>
      {branches.map((b) => (
        <div key={b.name} className="cp-branch">
          <span>{b.name}</span>
          <span className="cp-bar">
            <i style={{ width: `${Math.round((b.people / total) * 100)}%` }} />
          </span>
          <span className="cp-tag">{b.people}</span>
        </div>
      ))}
    </div>
  );
}

// ---- Before a visit -------------------------------------------------------------------------------

export function Before({ session, onGo }: { session: SessionInfo; onGo: () => void }) {
  const group = session.goal_group!;
  const info = GOAL_GROUPS[group];
  const stage = session.stage;
  return (
    <AppFrame step={stage === 1 ? 1 : 3}>
      <p className="cp-kicker">
        {info.label} · {STAGES[stage].label}, {STAGES[stage].week.toLowerCase()}
      </p>
      <h1>{stage === 1 ? 'Your first visit' : 'Four weeks later: back at the gym'}</h1>
      <div className="cp-grid wide">
        <div>
          <div className="cp-box red">
            <p className="cp-lbl">Before you go in</p>
            <ul className="cp-list">
              {BEFORE[group][stage].map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div className="cp-box vio">
            <p className="cp-lbl">In the glasses</p>
            <ul className="cp-list">
              <li>
                Open <b>Breadcrumbs</b> on the right. You see general tips for the {info.station.name.toLowerCase()} plus tips for{' '}
                {STAGES[stage].week.toLowerCase()} of your goal.
              </li>
              <li>
                Tap <b>Helped me</b> on the tips that actually help. Tap <b>Save to app</b> to keep one.
              </li>
              <li>
                Walk up to the machine posters for your goal and point at the codes on their parts. Each one shows notes from people on your
                trail, and where they went next.
              </li>
              <li>Look around the room for someone wearing a code.</li>
              {stage === 2 && (
                <li>
                  Use <b>Ask your goal group</b> to post a question. Only people with your goal see it.
                </li>
              )}
            </ul>
            <button type="button" className="cp-btn pri big" onClick={() => (buzz(20), onGo())}>
              Put on the glasses
            </button>
          </div>
        </div>
        <div>
          <div className="cp-box">
            <h2>Machines on your trail</h2>
            {MACHINES.filter((m) => m.group === group).map((m, i) => (
              <p key={m.key}>
                <b>{m.name}</b>
                {i === 0 ? ' · most people start here' : ''}
                <br />
                <span className="cp-tag">{m.parts.map((p) => p.label.toLowerCase()).join(', ')}</span>
              </p>
            ))}
          </div>
          <Dashboard group={group} />
        </div>
      </div>
    </AppFrame>
  );
}

// ---- After visit 1: aftercare, journal, saved tips --------------------------------------------------

export function After({ session, onNext }: { session: SessionInfo; onNext: () => void }) {
  const group = session.goal_group!;
  const info = GOAL_GROUPS[group];
  const stage = session.stage as Stage;
  const [text, setText] = useState('');
  const [metric, setMetric] = useState('');
  const [mood, setMood] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState<Breadcrumb[] | null>(null);

  useEffect(() => {
    api
      .get<{ crumbs: Breadcrumb[] }>(`/api/saved?guest=${encodeURIComponent(session.contributor.display_name)}`)
      .then((r) => setSaved(r.crumbs))
      .catch(() => setSaved([]));
  }, [session.contributor.display_name]);

  return (
    <AppFrame step={2}>
      <p className="cp-kicker">
        {info.label} · after {STAGES[stage].label.toLowerCase()}
      </p>
      <h1>Nice work. How did it go?</h1>
      <div className="cp-grid wide">
        <div>
          <form
            className="cp-box vio"
            onSubmit={(event) => {
              event.preventDefault();
              if (!metric.trim() && !text.trim()) return setError('Add what you did or a few words about it.');
              if (mood === null) return setError('Pick how you are feeling.');
              track('journal_logged', { stage, metric: metric.trim().slice(0, 120), note: text.trim().slice(0, 400), mood: MOODS[mood] });
              buzz(20);
              onNext();
            }}
          >
            <h2>Log today</h2>
            <label className="cp-lbl" htmlFor="j-metric">
              {info.metric.label}
            </label>
            <input
              id="j-metric"
              value={metric}
              placeholder={info.metric.placeholder}
              onChange={(e) => (setMetric(e.target.value), setError(''))}
            />
            <p className="cp-lbl">How are you feeling?</p>
            <div className="cp-row tight" role="group" aria-label="How are you feeling">
              {MOODS.map((m, i) => (
                <button
                  key={m}
                  type="button"
                  className={`cp-btn sm${mood === i ? ' pri' : ''}`}
                  aria-pressed={mood === i}
                  onClick={() => (setMood(i), setError(''))}
                >
                  {m}
                </button>
              ))}
            </div>
            <label className="cp-lbl" htmlFor="j-note">
              Anything else? Body, energy, what was hard
            </label>
            <textarea
              id="j-note"
              value={text}
              placeholder="Hamstrings tight, but the last set felt smooth."
              onChange={(e) => (setText(e.target.value), setError(''))}
            />
            <p className="cp-err" role="alert">
              {error}
            </p>
            <button type="submit" className="cp-btn pri big">
              Save and fast-forward 4 weeks
            </button>
          </form>
          <div className="cp-box">
            <h2>What your group does after</h2>
            {AFTER[group][stage].map((a) => (
              <p key={a.who}>
                <b>{a.who}:</b> {a.text}
              </p>
            ))}
          </div>
          <div className="cp-box">
            <h2>Saved from the glasses</h2>
            {saved === null ? (
              <p className="cp-tag">Loading…</p>
            ) : saved.length === 0 ? (
              <p className="cp-tag">Nothing saved this time. Next visit, tap Save to app on a tip you want to keep.</p>
            ) : (
              saved.map((c) => (
                <p key={c.id}>
                  “{c.body}” <span className="cp-tag">· {c.contributor.display_name}</span>
                </p>
              ))
            )}
          </div>
        </div>
        <Dashboard group={group} />
      </div>
    </AppFrame>
  );
}

// ---- Answer someone ---------------------------------------------------------------------------------

export function Answer({ session, onDone }: { session: SessionInfo; onDone: () => void }) {
  const group = session.goal_group!;
  const { questions, post } = useGroupQuestions(session.id);
  const open = (questions ?? []).filter((q) => !q.mine);
  const mine = (questions ?? []).filter((q) => q.mine);
  const [pick, setPick] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (!pick) return setError('Pick a question to answer first.');
    if (text.trim().length < 2) return setError('Write a short answer first.');
    setBusy(true);
    try {
      await post({ action: 'answer', question_id: pick, body: text.trim() });
      buzz(20);
      onDone();
    } catch (failure) {
      setError(failure instanceof ApiFailure ? failure.message : 'That did not send. Try again.');
      setBusy(false);
    }
  };

  return (
    <AppFrame step={4}>
      <p className="cp-kicker">{GOAL_GROUPS[group].label} · your group</p>
      <h1>Someone in your group is stuck. Help them out.</h1>
      <p className="cp-mut">These are questions from people with your goal. Pick one you can answer from what you learned today.</p>
      <div className="cp-grid wide">
        <div>
          {questions === null && <p className="cp-tag">Loading questions…</p>}
          {open.map((q) => (
            <button
              key={q.id}
              type="button"
              className={`cp-opt${pick === q.id ? ' sel' : ''}`}
              onClick={() => (setPick(q.id), setError(''))}
            >
              {q.body}
              <small>
                {q.author} · {q.answers.length ? `${q.answers.length} answer${q.answers.length === 1 ? '' : 's'} so far` : 'no answers yet'}
              </small>
            </button>
          ))}
          <label className="cp-lbl" htmlFor="ans">
            Your answer
          </label>
          <textarea
            id="ans"
            value={text}
            placeholder="What worked for you, in a sentence or two"
            onChange={(e) => (setText(e.target.value), setError(''))}
          />
          <p className="cp-err" role="alert">
            {error}
          </p>
          <button type="button" className="cp-btn pri big" disabled={busy} onClick={() => void send()}>
            {busy ? 'Sending…' : 'Send answer and finish'}
          </button>
        </div>
        <div className="cp-box amb">
          <h2>Your question</h2>
          {mine.length === 0 ? (
            <p className="cp-tag">You did not ask anything this time.</p>
          ) : (
            mine.map((q) => (
              <div key={q.id}>
                <p>
                  <b>{q.body}</b>
                </p>
                {q.answers.length === 0 ? (
                  <p className="cp-tag">No answers yet. {q.saved ? 'It stays up after you leave.' : 'It disappears when you finish.'}</p>
                ) : (
                  q.answers.map((a) => (
                    <p key={a.id}>
                      <b>{a.author}:</b> {a.body}
                    </p>
                  ))
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </AppFrame>
  );
}

// ---- Done ------------------------------------------------------------------------------------------

export function Done({
  session,
  canSwitch,
  busy,
  onOther,
  onRestart,
}: {
  session: SessionInfo;
  canSwitch: boolean;
  busy: boolean;
  onOther: () => void;
  onRestart: () => void;
}) {
  const other = session.goal_group === 'deadlift' ? GOAL_GROUPS.half : GOAL_GROUPS.deadlift;
  return (
    <AppFrame step={5}>
      <section className="cp-hero">
        <h1>Thank you. That helps a lot.</h1>
        <p className="guest-line">
          You were <b>{session.contributor.display_name}</b> today.
        </p>
        <p className="cp-mut">
          Good to know: the people, tips and counts were written for this study, the glasses were a picture on this screen, and “four weeks
          later” was simulated.
        </p>
        <div className="cp-row">
          {canSwitch && (
            <button type="button" className="cp-btn pri big" disabled={busy} onClick={onOther}>
              {busy ? 'Switching…' : `Try the other group: ${other.label}`}
            </button>
          )}
          <button type="button" className="cp-btn big" onClick={onRestart}>
            Start over for the next group
          </button>
        </div>
      </section>
    </AppFrame>
  );
}
