/**
 * The companion app (/app): the part of HOLO-FIT you use before and after a workout,
 * on an iPad or a phone held normally. The glasses are for the moment at the station;
 * the app is for your goal over weeks.
 *
 *   1. Goal: what you are working toward, where you are starting, how often.
 *   2. Trail: people who started where you did. Pick one to follow, then find your
 *      spot on their trail ("I can do about this much now"). That starts your thread.
 *   3. Home, in five tabs:
 *        Today  your next stop, a reroute when the machine is taken, a trail-mate in the gym
 *        Saved  tips you saved from the glasses, found by your guest name ("Guest 4")
 *        Stuck  what others asked at the hard part, with Me too and live help
 *        After  aftercare from your trail, and a note to log today's progress
 *        Later  fast-forward 8 weeks: you finished, so you answer someone who is stuck now
 *
 * Saved tips come from the server (/api/saved). Me too taps, new questions, answers and
 * progress notes are kept on this device, so on a shared iPad each participant's answer is
 * waiting for the next one. The team's controls are behind the gear button.
 */
import { useEffect, useMemo, useState } from 'react';
import type { Breadcrumb } from '../../shared/types';
import { ApiFailure, api } from '../lib/api';
import { loadJson, saveJson } from '../lib/storage';
import { DAYS, STARTS, TRAILS, type Mode, type Person, type Question, type Trail } from './trails';
import './companion.css';

const STORE_KEY = 'argym.companion.v1';

interface Store {
  mode: Mode;
  /** What the live helper says back. Empty = the trail's default reply. */
  liveReply: string;
  meToo: Record<string, number>;
  asked: { id: string; goal: string; text: string }[];
  answers: { goal: string; qid: string; text: string }[];
  participants: number;
  lastGuest: string;
}

const EMPTY_STORE: Store = { mode: 'developed', liveReply: '', meToo: {}, asked: [], answers: [], participants: 0, lastGuest: '' };

interface Me {
  goal: string | null;
  start: string | null;
  days: number | null;
  follow: number | null;
  /** -1 = before their first stop; otherwise the index of the stop that sounds like you now. */
  spot: number | null;
  notes: { text: string; feel: number }[];
  meToo: Record<string, boolean>;
}

const NEW_ME: Me = { goal: null, start: null, days: null, follow: null, spot: null, notes: [], meToo: {} };

type Tab = 'today' | 'saved' | 'stuck' | 'after' | 'later';
const TABS: { key: Tab; label: string; hint: string }[] = [
  { key: 'today', label: 'Today', hint: 'Before' },
  { key: 'saved', label: 'Saved', hint: 'From glasses' },
  { key: 'stuck', label: 'Stuck?', hint: 'Me too' },
  { key: 'after', label: 'After', hint: 'Aftercare' },
  { key: 'later', label: '8 weeks later', hint: 'Guide' },
];

export default function Companion() {
  const [store, setStore] = useState<Store>(() => ({ ...EMPTY_STORE, ...(loadJson<Partial<Store>>(STORE_KEY) ?? {}) }));
  const [me, setMe] = useState<Me>(NEW_ME);
  const [screen, setScreen] = useState<'goal' | 'trail' | 'home' | 'done'>('goal');
  const [tab, setTab] = useState<Tab>('today');
  const [panel, setPanel] = useState(false);

  useEffect(() => {
    saveJson(STORE_KEY, store);
  }, [store]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen, tab]);

  const trail = TRAILS.find((t) => t.key === me.goal) ?? null;
  const update = (patch: Partial<Me>) => setMe((current) => ({ ...current, ...patch }));
  const restart = () => {
    setMe(NEW_ME);
    setScreen('goal');
    setTab('today');
    setPanel(false);
  };

  return (
    <div className="cp">
      <header className="cp-top">
        <span className="cp-logo">
          HOLO<b>-</b>FIT <small>app</small>
        </span>
        {screen === 'home' && trail && (
          <nav className="cp-tabs" aria-label="Sections">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                className={tab === t.key ? 'on' : ''}
                aria-current={tab === t.key}
                onClick={() => setTab(t.key)}
              >
                {t.label}
                <small>{t.hint}</small>
              </button>
            ))}
          </nav>
        )}
        <button type="button" className="cp-gear" aria-label="Team controls" onClick={() => setPanel((open) => !open)}>
          ⚙
        </button>
      </header>

      {panel && <TeamPanel store={store} setStore={setStore} onRestart={restart} onClose={() => setPanel(false)} />}

      <main className="cp-main">
        {screen === 'goal' && <GoalStep me={me} update={update} onNext={() => setScreen('trail')} />}
        {screen === 'trail' && trail && (
          <TrailStep
            trail={trail}
            mode={store.mode}
            me={me}
            update={update}
            onBack={() => setScreen('goal')}
            onNext={() => setScreen('home')}
          />
        )}
        {screen === 'home' && trail && (
          <>
            {tab === 'today' && <Today trail={trail} mode={store.mode} me={me} onMove={() => setScreen('trail')} />}
            {tab === 'saved' && <Saved store={store} setStore={setStore} trail={trail} />}
            {tab === 'stuck' && <Stuck trail={trail} store={store} setStore={setStore} me={me} update={update} />}
            {tab === 'after' && <After trail={trail} me={me} update={update} />}
            {tab === 'later' && (
              <Later
                trail={trail}
                store={store}
                me={me}
                onAnswer={(qid, text) => {
                  setStore((s) => ({ ...s, answers: [...s.answers, { goal: trail.key, qid, text }], participants: s.participants + 1 }));
                  setScreen('done');
                }}
              />
            )}
          </>
        )}
        {screen === 'done' && (
          <section className="cp-center">
            <h1>Left for the next person.</h1>
            <p className="cp-mut">Thank you. Please hand the iPad back to the team for a few quick questions.</p>
            <button type="button" className="cp-btn pri" onClick={restart}>
              Start the next participant
            </button>
          </section>
        )}
      </main>
      <p className="cp-foot">Prototype for a class study. The people, posts and counts were written for it.</p>
    </div>
  );
}

// ---- 1. Goal --------------------------------------------------------------------------------

function GoalStep({ me, update, onNext }: { me: Me; update: (p: Partial<Me>) => void; onNext: () => void }) {
  const [error, setError] = useState('');
  return (
    <section>
      <h1>What are you working toward?</h1>
      <p className="cp-mut">
        Your trail, and the people you see on it, depend on these answers. Progress is not only how you look: it can be a distance, a
        weight, or a first rep.
      </p>
      <div className="cp-grid">
        <div>
          <p className="cp-lbl">Goal</p>
          {TRAILS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`cp-opt${me.goal === t.key ? ' sel' : ''}`}
              onClick={() => {
                setError('');
                update(me.goal === t.key ? {} : { goal: t.key, follow: null, spot: null, meToo: {}, notes: [] });
              }}
            >
              <span className="cp-pill">{t.kind}</span> {t.label}
              <small>{t.blurb}</small>
            </button>
          ))}
        </div>
        <div>
          <p className="cp-lbl">Starting point</p>
          {STARTS.map((s) => (
            <button
              key={s.key}
              type="button"
              className={`cp-opt${me.start === s.key ? ' sel' : ''}`}
              onClick={() => (setError(''), update({ start: s.key }))}
            >
              {s.label}
              <small>{s.hint}</small>
            </button>
          ))}
          <p className="cp-lbl">How often</p>
          {DAYS.map((d, i) => (
            <button
              key={d}
              type="button"
              className={`cp-opt${me.days === i ? ' sel' : ''}`}
              onClick={() => (setError(''), update({ days: i }))}
            >
              {d}
            </button>
          ))}
        </div>
      </div>
      <p className="cp-err" role="alert">
        {error}
      </p>
      <div className="cp-row">
        <button
          type="button"
          className="cp-btn pri"
          onClick={() => {
            if (!me.goal || !me.start || me.days === null) return setError('Choose a goal, a starting point and how often first.');
            onNext();
          }}
        >
          Find my trail
        </button>
      </div>
    </section>
  );
}

// ---- 2. Trail: who to follow, and where you are on their trail -------------------------------

function TrailStep({
  trail,
  mode,
  me,
  update,
  onBack,
  onNext,
}: {
  trail: Trail;
  mode: Mode;
  me: Me;
  update: (p: Partial<Me>) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [error, setError] = useState('');
  const people = trail.people[mode];
  const picked = me.follow !== null ? people[me.follow] : null;
  return (
    <section>
      <h1>People who started where you are</h1>
      <p className="cp-mut">
        Trail toward <b>{trail.label}</b>. Sorted by how close their starting point is to yours, not by how impressive the result is.
      </p>
      <div className="cp-grid">
        {people.map((p, i) => (
          <button
            key={p.name}
            type="button"
            className={`cp-opt cp-card${me.follow === i ? ' sel' : ''}`}
            onClick={() => {
              setError('');
              if (me.follow !== i) update({ follow: i, spot: null });
              window.setTimeout(() => document.getElementById('cp-spot')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
            }}
          >
            <span className={`cp-pill${p.near ? ' near' : ''}`}>{p.status}</span>
            <strong className="cp-name">{p.name}</strong>
            <small>
              <b>Started:</b> {p.start}
            </small>
            <small>
              <b>Now:</b> {p.now}
            </small>
            <small>
              <b>Branch:</b> {p.branch} · {p.rating ? `easy to follow ${p.rating}/5` : 'no ratings yet'}
            </small>
          </button>
        ))}
      </div>
      {mode === 'day1' && (
        <p className="cp-tag">Only {people.length === 1 ? '1 person is' : `${people.length} people are`} on this trail so far.</p>
      )}

      {picked && (
        <div className="cp-box vio" id="cp-spot">
          <h2>Where are you on {picked.name}&apos;s trail?</h2>
          <p className="cp-mut">
            Compare yourself to their stops and start your thread at the one that sounds like you now. You can move it later.
          </p>
          <button type="button" className={`cp-opt${me.spot === -1 ? ' sel' : ''}`} onClick={() => (setError(''), update({ spot: -1 }))}>
            Before their first stop
            <small>I am not there yet</small>
          </button>
          {picked.stops.map((s, j) => (
            <button
              key={s.when}
              type="button"
              className={`cp-opt${me.spot === j ? ' sel' : ''}`}
              onClick={() => (setError(''), update({ spot: j }))}
            >
              {s.when}: {s.note}
              <small>{s.stuck ? 'A stuck point. Start here if this is happening to you.' : 'I can do about this much now'}</small>
            </button>
          ))}
        </div>
      )}
      <p className="cp-err" role="alert">
        {error}
      </p>
      <div className="cp-row">
        <button type="button" className="cp-btn" onClick={onBack}>
          Back
        </button>
        <button
          type="button"
          className="cp-btn pri"
          onClick={() => {
            if (me.follow === null) return setError('Pick one person to follow first.');
            if (me.spot === null) return setError('Choose where you are on their trail first.');
            onNext();
          }}
        >
          Start my thread
        </button>
      </div>
    </section>
  );
}

function Thread({ person, me, onMove }: { person: Person; me: Me; onMove?: () => void }) {
  const here = (
    <li className="next" key="here">
      <b>You are here</b>
      <span>{me.notes.length ? `${me.notes.length} session${me.notes.length === 1 ? '' : 's'} logged` : 'Your thread starts today'}</span>
      {me.notes.map((n, i) => (
        <span key={i} className="cp-you">
          You: {n.text} {n.feel ? `(felt ${n.feel}/5)` : ''}
        </span>
      ))}
    </li>
  );
  return (
    <div className="cp-box">
      <h2>{person.name}&apos;s trail</h2>
      <ol className="cp-tl">
        {me.spot === -1 && here}
        {person.stops.flatMap((s, j) => [
          <li key={s.when} className={s.stuck ? 'stuck' : ''}>
            <b>{s.when}</b>
            <span>{s.note}</span>
          </li>,
          ...(j === me.spot ? [here] : []),
        ])}
      </ol>
      {onMove && (
        <button type="button" className="cp-btn sm" onClick={onMove}>
          Move my starting point
        </button>
      )}
    </div>
  );
}

// ---- Today (before the workout) ---------------------------------------------------------------

function Today({ trail, mode, me, onMove }: { trail: Trail; mode: Mode; me: Me; onMove: () => void }) {
  const person = trail.people[mode][me.follow ?? 0];
  const t = trail.today;
  const developed = mode === 'developed';
  const [status, setStatus] = useState('');
  return (
    <section>
      <h1>Today&apos;s session</h1>
      <p className="cp-mut">
        Following {person.name} on the {person.branch.toLowerCase()} branch. In the gym, your glasses only show breadcrumbs for this trail.
      </p>
      <div className="cp-grid wide">
        <div>
          <div className="cp-box red">
            <p className="cp-lbl">Next stop</p>
            <h2>{t.next}</h2>
            <p>{t.nextNote}</p>
            {trail.station && (
              <a className="cp-btn" href={`/?s=${trail.station.code}`}>
                Open the glasses for this station
              </a>
            )}
          </div>
          <div className="cp-box">
            <p className="cp-lbl">Right now in the gym</p>
            <p>
              <b>{t.taken} is taken.</b> {developed ? t.wait : 'In use.'}
            </p>
            <p>
              <b>Reroute: {t.reroute}.</b> {developed ? t.rerouteCount : 'Nobody on your trail has tried this yet.'}
            </p>
            <button
              type="button"
              className="cp-btn"
              onClick={() =>
                setStatus(developed ? t.rerouteDone : 'Rerouted. No tips here yet: you are the first on your trail to try it.')
              }
            >
              Take this route
            </button>
            {developed ? (
              <div className="cp-mate">
                <p>
                  <b>{t.mate} is here.</b> {t.mateRel}.
                </p>
                <button
                  type="button"
                  className="cp-btn sm"
                  onClick={() => setStatus(`You waved. ${t.mate} sees a small marker: someone on your trail said hi.`)}
                >
                  Wave
                </button>
                <button type="button" className="cp-btn sm" onClick={() => setStatus(t.togetherDone)}>
                  {t.together}
                </button>
              </div>
            ) : (
              <p className="cp-tag">Nobody else on your trail is in the gym right now.</p>
            )}
            <p className="cp-status" aria-live="polite">
              {status}
            </p>
          </div>
        </div>
        <Thread person={person} me={me} onMove={onMove} />
      </div>
    </section>
  );
}

// ---- Saved (from the glasses) ------------------------------------------------------------------

function Saved({ store, setStore, trail }: { store: Store; setStore: (f: (s: Store) => Store) => void; trail: Trail }) {
  const [guest, setGuest] = useState(store.lastGuest);
  const [state, setState] = useState<{ loading: boolean; error: string; name: string; crumbs: Breadcrumb[] | null }>({
    loading: false,
    error: '',
    name: '',
    crumbs: null,
  });

  const find = async () => {
    if (!guest.trim()) return setState((s) => ({ ...s, error: 'Type the guest name from your glasses first, like Guest 4.' }));
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const r = await api.get<{ guest: string; crumbs: Breadcrumb[] }>(`/api/saved?guest=${encodeURIComponent(guest.trim())}`);
      setStore((s) => ({ ...s, lastGuest: r.guest }));
      setState({ loading: false, error: '', name: r.guest, crumbs: r.crumbs });
    } catch (failure) {
      setState({
        loading: false,
        error: failure instanceof ApiFailure ? failure.message : 'Could not load your saves.',
        name: '',
        crumbs: null,
      });
    }
  };

  return (
    <section>
      <h1>Saved from your glasses</h1>
      <p className="cp-mut">At a station, tap Save to app on any tip. It lands here, so you can plan with it before your next session.</p>
      <form
        className="cp-box cp-find"
        onSubmit={(event) => {
          event.preventDefault();
          void find();
        }}
      >
        <label className="cp-lbl" htmlFor="cp-guest">
          Your guest name on the glasses
        </label>
        <div className="cp-row tight">
          <input
            id="cp-guest"
            value={guest}
            placeholder="Guest 4"
            autoComplete="off"
            onChange={(e) => (setGuest(e.target.value), setState((s) => ({ ...s, error: '' })))}
          />
          <button type="submit" className="cp-btn pri" disabled={state.loading}>
            {state.loading ? 'Looking…' : 'Show my saves'}
          </button>
        </div>
        <p className="cp-err" role="alert">
          {state.error}
        </p>
      </form>

      {state.crumbs && state.crumbs.length === 0 && (
        <div className="cp-box">
          <h2>Nothing saved yet, {state.name}</h2>
          <p className="cp-mut">Put on the glasses at a station and tap Save to app on a tip you want to keep.</p>
        </div>
      )}
      {state.crumbs?.map((c) => (
        <article key={c.id} className="cp-box cp-crumb">
          <p className="cp-lbl">
            {c.kind === 'audio' ? 'Audio tip' : 'Text tip'} · {trail.station?.name ?? 'Seated dumbbell shoulder press'}
          </p>
          <p className="cp-quote">{c.body || 'A recorded tip with no transcript.'}</p>
          <p className="cp-tag">
            {c.contributor.display_name}
            {c.is_verified ? ' · verified' : ''} · helped {c.helped_count} {c.helped_count === 1 ? 'person' : 'people'}
          </p>
        </article>
      ))}
    </section>
  );
}

// ---- Stuck (me too + live help) ---------------------------------------------------------------

function useQuestions(trail: Trail, store: Store, mode: Mode): (Question & { yours?: boolean })[] {
  return useMemo(() => {
    const base: (Question & { yours?: boolean })[] = trail.questions[mode].map((q) => ({ ...q, replies: [...q.replies] }));
    for (const a of store.asked.filter((x) => x.goal === trail.key))
      base.push({ id: a.id, text: a.text, count: 0, replies: [], yours: true });
    for (const q of base) {
      q.count += store.meToo[`${trail.key}:${q.id}`] ?? 0;
      for (const a of store.answers.filter((x) => x.goal === trail.key && x.qid === q.id))
        q.replies.push(['Someone who finished this trail', a.text]);
    }
    return base;
  }, [trail, store, mode]);
}

function Stuck({
  trail,
  store,
  setStore,
  me,
  update,
}: {
  trail: Trail;
  store: Store;
  setStore: (f: (s: Store) => Store) => void;
  me: Me;
  update: (p: Partial<Me>) => void;
}) {
  const questions = useQuestions(trail, store, store.mode);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [help, setHelp] = useState<'idle' | 'typing' | 'replied'>('idle');
  const developed = store.mode === 'developed';

  const meToo = (qid: string) => {
    if (me.meToo[qid]) return;
    update({ meToo: { ...me.meToo, [qid]: true } });
    setStore((s) => ({ ...s, meToo: { ...s.meToo, [`${trail.key}:${qid}`]: (s.meToo[`${trail.key}:${qid}`] ?? 0) + 1 } }));
  };

  return (
    <section>
      <h1>{trail.stuck.title}</h1>
      <p className="cp-mut">
        Here is what other people asked at this stage of your trail. Tap <b>Me too</b> if it is you, or ask your own.
      </p>
      <div className="cp-grid wide">
        <div>
          {questions.map((q) => (
            <div key={q.id} className="cp-q">
              <p className="cp-count">
                <b>{q.count}</b> {q.count === 1 ? 'person' : 'people'}
                {q.yours && <span className="cp-tag"> · asked by a participant today</span>}
              </p>
              <p>{q.text}</p>
              <div className="cp-row tight">
                <button
                  type="button"
                  className={`cp-btn${me.meToo[q.id] ? ' pri' : ''}`}
                  aria-pressed={Boolean(me.meToo[q.id])}
                  onClick={() => meToo(q.id)}
                >
                  {me.meToo[q.id] ? 'You and others' : 'Me too'}
                </button>
                {q.replies.length > 0 ? (
                  <button
                    type="button"
                    className="cp-btn"
                    aria-expanded={Boolean(open[q.id])}
                    onClick={() => setOpen((o) => ({ ...o, [q.id]: !o[q.id] }))}
                  >
                    {q.replies.length} {q.replies.length === 1 ? 'answer' : 'answers'}
                  </button>
                ) : (
                  <span className="cp-tag">No answers yet</span>
                )}
              </div>
              {open[q.id] &&
                q.replies.map(([who, text], i) => (
                  <div key={i} className="cp-rep">
                    <b>{who}</b>
                    <span>{text}</span>
                  </div>
                ))}
            </div>
          ))}
          <form
            className="cp-box"
            onSubmit={(event) => {
              event.preventDefault();
              const text = draft.trim();
              if (!text) return setError('Type a question first.');
              setStore((s) => ({ ...s, asked: [...s.asked, { id: `n${Date.now()}`, goal: trail.key, text }] }));
              setDraft('');
            }}
          >
            <label className="cp-lbl" htmlFor="cp-ask">
              Ask your own, anonymously
            </label>
            <textarea id="cp-ask" value={draft} placeholder={trail.stuck.ask} onChange={(e) => (setDraft(e.target.value), setError(''))} />
            <p className="cp-err" role="alert">
              {error}
            </p>
            <button type="submit" className="cp-btn">
              Post question
            </button>
          </form>
        </div>
        <div className="cp-box teal">
          <h2>Live help</h2>
          {developed ? (
            <>
              <p>
                <b>{trail.helper.name}</b> is further along this trail and is in the gym today. They have answered {trail.helper.answered}{' '}
                questions at this stage.
              </p>
              <button
                type="button"
                className="cp-btn pri"
                disabled={help !== 'idle'}
                onClick={() => {
                  setHelp('typing');
                  window.setTimeout(() => setHelp('replied'), 5500);
                }}
              >
                {help === 'idle' ? `Ask ${trail.helper.name}` : 'Asked'}
              </button>
              {help === 'typing' && <p className="cp-typing">{trail.helper.name} is between sets, typing…</p>}
              {help === 'replied' && (
                <>
                  <div className="cp-rep you">
                    <b>{trail.helper.name}, across the gym</b>
                    <span>{store.liveReply.trim() || trail.helper.reply}</span>
                  </div>
                  <p className="cp-tag">Your question and their answer join this stage of the trail for the next person.</p>
                </>
              )}
            </>
          ) : (
            <p className="cp-mut">
              Nobody who is further along this trail is in the gym right now. Your Me too will reach them when they come in.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

// ---- After (aftercare + log progress) --------------------------------------------------------

function After({ trail, me, update }: { trail: Trail; me: Me; update: (p: Partial<Me>) => void }) {
  const [text, setText] = useState('');
  const [feel, setFeel] = useState(0);
  const [error, setError] = useState('');
  const [logged, setLogged] = useState(false);
  return (
    <section>
      <h1>After your session</h1>
      <p className="cp-mut">What people on your trail do afterwards, and a quick note so your thread keeps up with you.</p>
      <div className="cp-grid wide">
        <div>
          {trail.aftercare.map((a) => (
            <div key={a.who} className="cp-box">
              <p className="cp-lbl">{a.who}</p>
              <p>{a.text}</p>
            </div>
          ))}
        </div>
        <form
          className="cp-box vio"
          onSubmit={(event) => {
            event.preventDefault();
            if (!text.trim()) return setError('Write a short note first, like the weight or distance you did.');
            update({ notes: [...me.notes, { text: text.trim(), feel }] });
            setText('');
            setFeel(0);
            setLogged(true);
          }}
        >
          <h2>Log today</h2>
          <label className="cp-lbl" htmlFor="cp-note">
            What did you do? Numbers, a feeling, anything
          </label>
          <textarea
            id="cp-note"
            value={text}
            placeholder="12 lb, 3 sets of 8. Last set was hard."
            onChange={(e) => (setText(e.target.value), setError(''), setLogged(false))}
          />
          <p className="cp-lbl">How did it feel?</p>
          <div className="cp-row tight" role="group" aria-label="How did it feel, 1 to 5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                className={`cp-btn sm${feel === n ? ' pri' : ''}`}
                aria-pressed={feel === n}
                onClick={() => setFeel(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="cp-err" role="alert">
            {error}
          </p>
          <button type="submit" className="cp-btn pri">
            Add to my thread
          </button>
          {logged && <p className="cp-status">Added. It shows on your trail in Today, and people behind you will see it as a stop.</p>}
        </form>
      </div>
    </section>
  );
}

// ---- Later (fast-forward: you finished, now you guide) ------------------------------------------

function Later({ trail, store, me, onAnswer }: { trail: Trail; store: Store; me: Me; onAnswer: (qid: string, text: string) => void }) {
  const questions = useQuestions(trail, store, store.mode);
  const sorted = [...questions].sort((a, b) => b.count - a.count);
  const [pick, setPick] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const start = STARTS.find((s) => s.key === me.start)?.label ?? '';
  const chosen = sorted.find((q) => q.id === pick);
  return (
    <section>
      <h1>8 weeks later. You did it.</h1>
      <p className="cp-mut">
        {trail.label}, done. You are not leaving the trail: you are now one of the people a newcomer sees ahead of them. If you start a new
        goal, you are a newcomer there and a guide here at the same time.
      </p>
      <div className="cp-grid wide">
        <div className="cp-box">
          <h2>Your before and after</h2>
          <p>
            <b>Started:</b> {start}, {me.days !== null ? DAYS[me.days] : ''}
            <br />
            <b>Finished:</b> {trail.label} in 8 weeks
            <br />
            <b>Logged:</b> {me.notes.length} session{me.notes.length === 1 ? '' : 's'} in this test
          </p>
          <p className="cp-tag">You choose what newcomers see: notes only, notes and numbers, or photos. Notes only is the default.</p>
        </div>
        <div className="cp-box amb">
          <h2>Where people are stuck right now</h2>
          <p className="cp-mut">You were here once. Pick one to answer.</p>
          {sorted.map((q) => (
            <button
              key={q.id}
              type="button"
              className={`cp-opt${pick === q.id ? ' sel' : ''}`}
              onClick={() => (setPick(q.id), setError(''))}
            >
              <span className="cp-amb">{q.count + (me.meToo[q.id] ? 1 : 0)} people · </span>
              {q.text}
              <small>
                {q.replies.length ? `${q.replies.length} answers so far` : 'No answers yet'}
                {q.yours ? ' · asked by a participant today' : ''}
              </small>
            </button>
          ))}
        </div>
      </div>
      {chosen && (
        <form
          className="cp-box"
          onSubmit={(event) => {
            event.preventDefault();
            if (!text.trim()) return setError('Write a short answer first.');
            onAnswer(chosen.id, text.trim());
          }}
        >
          <label className="cp-lbl" htmlFor="cp-answer">
            What would you tell them? The next person on this iPad will see it at the hard part of their trail.
          </label>
          <textarea
            id="cp-answer"
            value={text}
            placeholder="What actually got you past it"
            onChange={(e) => (setText(e.target.value), setError(''))}
          />
          <p className="cp-err" role="alert">
            {error}
          </p>
          <button type="submit" className="cp-btn pri">
            Leave it for the next person
          </button>
        </form>
      )}
      {!chosen && (
        <p className="cp-err" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

// ---- Team controls ------------------------------------------------------------------------------

function TeamPanel({
  store,
  setStore,
  onRestart,
  onClose,
}: {
  store: Store;
  setStore: (f: (s: Store) => Store) => void;
  onRestart: () => void;
  onClose: () => void;
}) {
  const [armed, setArmed] = useState(false);
  const taps = Object.values(store.meToo).reduce((a, b) => a + b, 0);
  return (
    <section className="cp-panel" aria-label="Team controls">
      <h2>Team controls</h2>
      <p className="cp-lbl">How far along the community is</p>
      <div className="cp-seg" role="group" aria-label="System state">
        <button
          type="button"
          className={store.mode === 'day1' ? 'on' : ''}
          onClick={() => (setStore((s) => ({ ...s, mode: 'day1' })), onRestart())}
        >
          Day 1 (just launched)
        </button>
        <button
          type="button"
          className={store.mode === 'developed' ? 'on' : ''}
          onClick={() => (setStore((s) => ({ ...s, mode: 'developed' })), onRestart())}
        >
          Developed (week 6)
        </button>
      </div>
      <label className="cp-lbl" htmlFor="cp-live">
        Live help reply (blank uses the default)
      </label>
      <textarea
        id="cp-live"
        value={store.liveReply}
        placeholder="Type what the helper says back"
        onChange={(e) => setStore((s) => ({ ...s, liveReply: e.target.value }))}
      />
      <p className="cp-tag">
        Participants finished: {store.participants} · Me too taps: {taps} · questions asked: {store.asked.length} · answers left:{' '}
        {store.answers.length}
      </p>
      <div className="cp-row">
        <button type="button" className="cp-btn" onClick={onRestart}>
          New participant
        </button>
        <button
          type="button"
          className="cp-btn"
          onClick={() => {
            if (!armed) return setArmed(true);
            setStore((s) => ({ ...EMPTY_STORE, mode: s.mode, liveReply: s.liveReply }));
            setArmed(false);
          }}
        >
          {armed ? 'Tap again to clear' : 'Clear everything participants added'}
        </button>
        <button type="button" className="cp-btn pri" onClick={onClose}>
          Close
        </button>
      </div>
    </section>
  );
}
