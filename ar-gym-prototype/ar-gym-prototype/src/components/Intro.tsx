/**
 * The app screens, before the glasses go on.
 *
 * This part looks like a phone app, not like glasses: light, warm, upright-friendly.
 * Three short steps:
 *   1. hello  - what this is, in three lines
 *   2. goals  - "What brings you in today?" Lifting or running (one, both, or skip; shared/goals.ts)
 *   3. ready  - what happens next, then "Put on the glasses"
 *
 * Nothing is sent until the last button: the session is created with the goals in it,
 * the phone asks for the camera, and the view becomes the glasses. The goals decide which
 * tips the glasses show first ("For you").
 *
 * The plain-text baseline uses the same screens with a last step that does not mention glasses.
 */
import { useState } from 'react';
import { GOALS, type GoalKey } from '../../shared/goals';
import { buzz } from '../lib/feedback';
import { IconArrow, IconBack, IconCheck } from './Icons';

type Step = 'hello' | 'goals' | 'ready';
const STEPS: Step[] = ['hello', 'goals', 'ready'];

interface Props {
  baseline: boolean;
  busy: boolean;
  error: string | null;
  /** The last button: start the session with these goals (none = skipped). */
  onStart: (goals: GoalKey[]) => void;
}

/** One wide lens with a nose notch, and two tip cards floating in it. */
function GlassesArt() {
  return (
    <svg className="intro-art" viewBox="0 0 240 124" role="img" aria-label="A pair of glasses showing two tips">
      <defs>
        <linearGradient id="intro-lens" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe3c2" />
          <stop offset="1" stopColor="#ffb681" />
        </linearGradient>
      </defs>
      <path d="M22 50 6 42M218 50l16-8" stroke="#2a1d14" strokeWidth="7" strokeLinecap="round" />
      <path
        d="M20 52c0-12 8-18 20-18h160c12 0 20 6 20 18v20c0 18-12 28-30 28h-40c-12 0-20-8-24-18-3-8-9-8-12 0-4 10-12 18-24 18H50c-18 0-30-10-30-28Z"
        fill="url(#intro-lens)"
        stroke="#2a1d14"
        strokeWidth="7"
        strokeLinejoin="round"
      />
      <g fill="#fff">
        <rect x="40" y="48" width="58" height="30" rx="9" opacity="0.95" />
        <rect x="142" y="48" width="58" height="30" rx="9" opacity="0.8" />
      </g>
      <g stroke="#e2591f" strokeWidth="4" strokeLinecap="round">
        <path d="M50 59h30M50 68h20" />
        <path d="M152 59h34M152 68h18" opacity="0.6" />
      </g>
      <g fill="#f2a34e">
        <circle cx="120" cy="16" r="5" />
        <circle cx="100" cy="24" r="3.5" opacity="0.7" />
        <circle cx="141" cy="23" r="3" opacity="0.6" />
      </g>
    </svg>
  );
}

export function Intro({ baseline, busy, error, onStart }: Props) {
  const [step, setStep] = useState<Step>('hello');
  const [picked, setPicked] = useState<GoalKey[]>([]);
  const index = STEPS.indexOf(step);

  const go = (next: Step) => {
    buzz();
    setStep(next);
  };
  const toggle = (key: GoalKey) => {
    buzz();
    setPicked((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
  };
  // Shown in the order the goals are listed, whatever order they were tapped in.
  const goals = GOALS.filter((goal) => picked.includes(goal.key)).map((goal) => goal.key);

  return (
    <main className="intro">
      <div className="intro-inner">
        <header className="intro-top">
          {index > 0 ? (
            <button type="button" className="intro-back" disabled={busy} onClick={() => go(STEPS[index - 1])}>
              <IconBack size={18} />
              <span>Back</span>
            </button>
          ) : (
            <span className="intro-brand">Gym Glasses</span>
          )}
          <div className="intro-dots" role="img" aria-label={`Step ${index + 1} of ${STEPS.length}`}>
            {STEPS.map((s) => (
              <span key={s} className={s === step ? 'is-on' : ''} />
            ))}
          </div>
        </header>

        {step === 'hello' && (
          <section className="intro-body intro-split" key="hello">
            <div className="intro-lead">
              <GlassesArt />
              <h1>Good to see you.</h1>
              <p className="intro-lede">
                {baseline
                  ? 'A few friendly tips for one gym station, from people who trained here before you.'
                  : 'The people who trained here before you left a few tips. Your glasses will show them right where you need them.'}
              </p>
            </div>
            <ul className="intro-points">
              <li className="intro-point">
                <span className="intro-emoji" aria-hidden="true">
                  🍞
                </span>
                <span>
                  <strong>Tips from real people</strong>
                  <small>Short notes left at each station by members and trainers.</small>
                </span>
              </li>
              <li className="intro-point">
                <span className="intro-emoji" aria-hidden="true">
                  🎯
                </span>
                <span>
                  <strong>{baseline ? 'It starts with you' : 'Picked for what you do'}</strong>
                  <small>
                    {baseline
                      ? 'First, tell us if you are here to lift or to run.'
                      : 'Lifting or running? Tell us and we will show the tips that fit, written for beginners.'}
                  </small>
                </span>
              </li>
              <li className="intro-point">
                <span className="intro-emoji" aria-hidden="true">
                  {baseline ? '📋' : '👓'}
                </span>
                <span>
                  <strong>{baseline ? 'All in one place' : 'Right where you look'}</strong>
                  <small>
                    {baseline
                      ? 'One simple card to read before you try the movement.'
                      : 'Put on the glasses and the tips are there at the station.'}
                  </small>
                </span>
              </li>
            </ul>
          </section>
        )}

        {step === 'goals' && (
          <section className="intro-body" key="goals" aria-labelledby="goals-title">
            <div className="intro-lead">
              <h1 id="goals-title">What brings you in today?</h1>
              <p className="intro-lede">
                Pick one, or both.{' '}
                {baseline ? 'There are no wrong answers.' : 'Your glasses will start with beginner-friendly tips that match.'}
              </p>
            </div>
            <div className="goal-grid">
              {GOALS.map((goal) => {
                const on = picked.includes(goal.key);
                return (
                  <button
                    key={goal.key}
                    type="button"
                    className={`goal-tile${on ? ' is-on' : ''}`}
                    aria-pressed={on}
                    onClick={() => toggle(goal.key)}
                  >
                    <span className="intro-emoji" aria-hidden="true">
                      {goal.icon}
                    </span>
                    <span className="goal-text">
                      <strong>{goal.label}</strong>
                      <small>{goal.hint}</small>
                    </span>
                    <span className="goal-check" aria-hidden="true">
                      <IconCheck size={14} />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 'ready' && (
          <section className="intro-body intro-split" key="ready">
            <div className="intro-lead">
              {!baseline && <GlassesArt />}
              <h1>You are all set.</h1>
              <p className="intro-lede">
                {goals.length > 0
                  ? baseline
                    ? 'Thanks. Here is what you picked:'
                    : 'Your glasses will start with tips for:'
                  : baseline
                    ? 'No goals picked. That works too.'
                    : 'No goals picked, so you will see every tip. That works too.'}
              </p>
              {goals.length > 0 && (
                <ul className="intro-chips">
                  {GOALS.filter((goal) => goals.includes(goal.key)).map((goal) => (
                    <li key={goal.key}>
                      <span aria-hidden="true">{goal.icon}</span> {goal.label}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <ul className="intro-points">
              {baseline ? (
                <li className="intro-point">
                  <span className="intro-emoji" aria-hidden="true">
                    📋
                  </span>
                  <span>
                    <strong>Read, then try it</strong>
                    <small>Read the tips, try the movement, and tap Done when you are finished.</small>
                  </span>
                </li>
              ) : (
                <>
                  <li className="intro-point">
                    <span className="intro-emoji" aria-hidden="true">
                      📱
                    </span>
                    <span>
                      <strong>Turn your phone sideways</strong>
                      <small>For today, this phone is your pair of smart glasses.</small>
                    </span>
                  </li>
                  <li className="intro-point">
                    <span className="intro-emoji" aria-hidden="true">
                      📷
                    </span>
                    <span>
                      <strong>Say yes to the camera</strong>
                      {/* The one-line explanation comes before the phone's own permission prompt. */}
                      <small>It lets you see the room through the glasses. Nothing is recorded or saved.</small>
                    </span>
                  </li>
                </>
              )}
            </ul>
          </section>
        )}

        <footer className="intro-cta">
          {error && (
            <p className="intro-error" role="alert">
              {error}
            </p>
          )}
          {step === 'hello' && (
            <button type="button" className="intro-btn" onClick={() => go('goals')}>
              <span>Get started</span>
              <IconArrow />
            </button>
          )}
          {step === 'goals' && (
            <>
              <button type="button" className="intro-btn" disabled={picked.length === 0} onClick={() => go('ready')}>
                <span>{picked.length === 0 ? 'Pick one to continue' : 'Continue'}</span>
                {picked.length > 0 && <IconArrow />}
              </button>
              <button type="button" className="intro-link" onClick={() => (setPicked([]), go('ready'))}>
                Skip for now
              </button>
            </>
          )}
          {step === 'ready' && (
            <button type="button" className="intro-btn" disabled={busy} onClick={() => (buzz(20), onStart(goals))}>
              <span>{busy ? 'Starting…' : baseline ? 'Show me the tips' : 'Put on the glasses'}</span>
              {!busy && <IconArrow />}
            </button>
          )}
        </footer>
      </div>
    </main>
  );
}
