/**
 * The onboarding: one screen, right after the glasses go on and before the station.
 * "What are you working toward?" with a handful of goals to tap (any number), or Skip.
 *
 * Inside the glasses it is a HUD panel over the dimmed camera; in the plain-text
 * baseline (`plain`) it is the same card without the glass. The goals themselves
 * are listed in shared/goals.ts.
 */
import { useState } from 'react';
import { GOALS, type GoalKey } from '../../shared/goals';
import { buzz } from '../lib/feedback';
import { IconArrow, IconCheck } from './Icons';

interface Props {
  plain?: boolean;
  busy: boolean;
  error: string | null;
  /** Called with the picked goals, or with none when the participant skips. */
  onDone: (goals: GoalKey[]) => void;
}

export function Onboarding({ plain = false, busy, error, onDone }: Props) {
  const [picked, setPicked] = useState<GoalKey[]>([]);

  const toggle = (key: GoalKey) => {
    buzz();
    setPicked((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
  };

  const card = (
    <section className={plain ? 'panel plain-card goals' : 'hud-panel goals'} aria-labelledby="goals-title">
      <p className="eyebrow">Before you start</p>
      <h1 id="goals-title">What are you working toward?</h1>
      <p className="fine">Pick any that fit.</p>
      <div className="goal-grid">
        {GOALS.map((goal) => {
          const on = picked.includes(goal.key);
          return (
            <button
              key={goal.key}
              type="button"
              className={`goal${on ? ' is-on' : ''}`}
              aria-pressed={on}
              disabled={busy}
              onClick={() => toggle(goal.key)}
            >
              <span>{goal.label}</span>
              {on && <IconCheck size={16} />}
            </button>
          );
        })}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="goal-actions">
        <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => (buzz(), onDone([]))}>
          Skip
        </button>
        <button
          type="button"
          className="btn btn-primary btn-xl"
          disabled={busy || picked.length === 0}
          onClick={() => (buzz(20), onDone(picked))}
        >
          <span>{busy ? 'Saving…' : 'Continue'}</span>
          {!busy && <IconArrow />}
        </button>
      </div>
    </section>
  );

  return plain ? <main className="screen">{card}</main> : <main className="hud-center">{card}</main>;
}
