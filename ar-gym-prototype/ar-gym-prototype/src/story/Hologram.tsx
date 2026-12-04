/**
 * Hologram breadcrumbs: someone on your trail doing this machine's movement, replayed in the glasses
 * as a glowing see-through figure. Several people per machine, with different bodies, so there is
 * no single "correct" body to copy. Drawn live as a side-view figure (no video files):
 * each movement moves the hips, shoulders, hands and feet, and the knees and elbows are solved.
 */
import { useEffect, useRef, useState } from 'react';
import type { Ghost, Machine, Movement } from '../../shared/story';
import { buzz } from '../lib/feedback';
import { track } from '../lib/tracker';

type P = [number, number];
interface Pose {
  hip: P;
  shoulder: P;
  feet: [P, P];
  hands: [P, P];
  /** Which way the knees and elbows bend (1 = forward / up, -1 = back). */
  knee: 1 | -1;
  elbow: 1 | -1;
  /** Props drawn under the figure. */
  props: 'bar' | 'cable' | 'bench' | 'belt' | 'bike' | 'wall';
  bar?: P;
}

const THIGH = 48;
const SHIN = 47;
const UPPER = 33;
const FORE = 31;
const TORSO = 62;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpP = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const ease = (t: number) => (1 - Math.cos(Math.PI * 2 * t)) / 2; // 0 -> 1 -> 0 over one rep
const along = (from: P, deg: number, len: number): P => [
  from[0] + Math.sin((deg * Math.PI) / 180) * len,
  from[1] - Math.cos((deg * Math.PI) / 180) * len,
];

/** Two-bone solve: where the middle joint (knee, elbow) sits between a and c. */
function joint(a: P, c: P, l1: number, l2: number, dir: 1 | -1): P {
  const dx = c[0] - a[0];
  const dy = c[1] - a[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const along1 = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along1 * along1));
  const ux = dx / (Math.hypot(dx, dy) || 1);
  const uy = dy / (Math.hypot(dx, dy) || 1);
  return [a[0] + ux * along1 - uy * h * dir, a[1] + uy * along1 + ux * h * dir];
}

function pose(movement: Movement, t: number, hold: boolean): Pose {
  const cycle = t % 1;
  switch (movement) {
    case 'hinge': {
      // A hold at the top for "pause" versions: the figure stands still for part of the rep.
      const p = hold ? ease(Math.min(1, cycle / 0.75)) : ease(cycle);
      const hip = lerpP([-6, -96], [-36, -76], p);
      const shoulder = along(hip, lerp(4, 68, p), TORSO);
      const hand: P = [shoulder[0] + 2, Math.min(-24, shoulder[1] + 62)];
      return {
        hip,
        shoulder,
        feet: [
          [0, 0],
          [4, 0],
        ],
        hands: [hand, [hand[0] + 3, hand[1]]],
        knee: -1,
        elbow: 1,
        props: 'bar',
        bar: hand,
      };
    }
    case 'row': {
      const p = ease(cycle);
      const hip: P = [-20, -48];
      const shoulder = along(hip, lerp(18, -8, p), TORSO);
      const reach: P = [shoulder[0] + 62, shoulder[1] + 14];
      const pull: P = [shoulder[0] + 16, shoulder[1] + 34];
      const hand = lerpP(reach, pull, p);
      return {
        hip,
        shoulder,
        feet: [
          [62, -24],
          [66, -24],
        ],
        hands: [hand, [hand[0] + 3, hand[1]]],
        knee: -1,
        elbow: 1,
        props: 'cable',
        bar: hand,
      };
    }
    case 'thrust': {
      const p = ease(cycle);
      const shoulder: P = [-62, -46];
      const hip = lerpP([-12, -18], [-4, -50], p);
      return {
        hip,
        shoulder,
        feet: [
          [52, 0],
          [56, 0],
        ],
        hands: [
          [hip[0] - 4, hip[1] - 8],
          [hip[0] - 1, hip[1] - 8],
        ],
        knee: -1,
        elbow: 1,
        props: 'bench',
        bar: [hip[0], hip[1] - 10],
      };
    }
    case 'run': {
      const a = cycle * Math.PI * 2;
      const hip: P = [0, -92 + Math.abs(Math.sin(a)) * 3];
      const shoulder = along(hip, 8, TORSO);
      const foot = (ph: number): P => [30 * Math.cos(ph), -Math.max(0, 24 * Math.sin(ph))];
      const hand = (ph: number): P => [shoulder[0] + 18 * Math.cos(ph + Math.PI), shoulder[1] + 42];
      return { hip, shoulder, feet: [foot(a), foot(a + Math.PI)], hands: [hand(a), hand(a + Math.PI)], knee: -1, elbow: 1, props: 'belt' };
    }
    case 'bike': {
      const a = cycle * Math.PI * 2;
      const hip: P = [-22, -82];
      const shoulder = along(hip, 32, TORSO);
      const crank: P = [22, -30];
      const pedal = (ph: number): P => [crank[0] + 17 * Math.cos(ph), crank[1] + 17 * Math.sin(ph)];
      return {
        hip,
        shoulder,
        feet: [pedal(a), pedal(a + Math.PI)],
        hands: [
          [50, -118],
          [53, -118],
        ],
        knee: -1,
        elbow: 1,
        props: 'bike',
      };
    }
    case 'stretch': {
      const s = Math.sin(cycle * Math.PI * 2) * 4;
      const hip: P = [6 + s, -88];
      const shoulder = along(hip, 28 + s, TORSO);
      return {
        hip,
        shoulder,
        feet: [
          [-34, 0],
          [26, 0],
        ],
        hands: [
          [70, -128],
          [70, -122],
        ],
        knee: -1,
        elbow: 1,
        props: 'wall',
      };
    }
  }
}

function Figure({ movement, ghost, slow }: { movement: Movement; ghost: Ghost; slow: boolean }) {
  const [, setFrame] = useState(0);
  const start = useRef(performance.now());
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setFrame((f) => f + 1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const seconds = (performance.now() - start.current) / 1000;
  const tempo = ghost.tempo * (slow ? 2 : 1);
  const hold = ghost.note.toLowerCase().includes('hold');
  const p = pose(movement, seconds / tempo, hold);
  const knees = p.feet.map((f) => joint(p.hip, f, THIGH, SHIN, p.knee));
  const elbows = p.hands.map((h) => joint(p.shoulder, h, UPPER, FORE, p.elbow));
  const head = along(p.shoulder, Math.atan2(p.shoulder[0] - p.hip[0], p.hip[1] - p.shoulder[1]) * (180 / Math.PI), 18);
  const line = (a: P, b: P, w = 9) => <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeWidth={w} />;

  return (
    <svg viewBox="-110 -165 220 185" className="holo-svg" aria-hidden="true">
      <g transform={`scale(${ghost.scale}) translate(0 ${(1 - ghost.scale) * 10})`}>
        <g className="holo-props">
          <line x1="-100" y1="2" x2="100" y2="2" strokeWidth="2" />
          {p.props === 'bench' && <rect x="-96" y="-44" width="44" height="12" rx="3" />}
          {p.props === 'cable' && (
            <>
              <rect x="-44" y="-44" width="40" height="8" rx="3" />
              <line x1={p.bar![0]} y1={p.bar![1]} x2="100" y2={p.bar![1] - 4} strokeWidth="1.5" />
            </>
          )}
          {p.props === 'belt' && <rect x="-60" y="1" width="120" height="7" rx="3" />}
          {p.props === 'bike' && (
            <>
              <circle cx="22" cy="-30" r="22" fill="none" strokeWidth="3" />
              <rect x="-34" y="-80" width="24" height="5" rx="2" />
              <line x1="44" y1="-118" x2="58" y2="-118" strokeWidth="4" />
            </>
          )}
          {p.props === 'wall' && <line x1="76" y1="-150" x2="76" y2="2" strokeWidth="4" />}
        </g>
        <g className="holo-body" strokeLinecap="round" fill="none">
          {/* The far side, dimmer, then the near side */}
          <g opacity="0.5">
            {line(p.hip, knees[1])}
            {line(knees[1], p.feet[1])}
            {line(p.shoulder, elbows[1], 7)}
            {line(elbows[1], p.hands[1], 7)}
          </g>
          {line(p.hip, p.shoulder, 13)}
          {line(p.hip, knees[0])}
          {line(knees[0], p.feet[0])}
          {line(p.shoulder, elbows[0], 7)}
          {line(elbows[0], p.hands[0], 7)}
          <circle cx={head[0]} cy={head[1]} r="11" className="holo-head" />
        </g>
        {p.props === 'bar' && p.bar && <circle cx={p.bar[0]} cy={p.bar[1]} r="21" className="holo-plate" />}
        {p.props === 'bench' && p.bar && <circle cx={p.bar[0]} cy={p.bar[1]} r="17" className="holo-plate" />}
      </g>
    </svg>
  );
}

export function Hologram({ machine, ghosts, onClose }: { machine: Machine; ghosts: Ghost[]; onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [slow, setSlow] = useState(false);
  const [helped, setHelped] = useState<Record<number, boolean>>({});
  const ghost = ghosts[Math.min(index, ghosts.length - 1)];
  useEffect(() => {
    track('hologram_played', { machine: machine.key, who: ghost.who });
  }, [machine.key, ghost.who]);

  return (
    <section className="holo" aria-label={`Hologram: ${ghost.who} at the ${machine.name}`}>
      <div className="holo-stage">
        <Figure key={`${ghost.who}-${slow}`} movement={machine.movement} ghost={ghost} slow={slow} />
      </div>
      <div className="holo-card">
        <p className="qr-tag-kicker">Hologram · {machine.name}</p>
        <p className="holo-who">{ghost.who}</p>
        <p className="holo-note">{ghost.note}</p>
        {ghosts.length > 1 && (
          <div className="holo-chips" role="group" aria-label="Whose hologram">
            {ghosts.map((g, i) => (
              <button
                key={g.who}
                type="button"
                className={i === index ? 'is-on' : ''}
                aria-pressed={i === index}
                onClick={() => (buzz(), setIndex(i))}
              >
                {g.who}
              </button>
            ))}
          </div>
        )}
        <div className="qr-tag-actions">
          <button type="button" aria-pressed={slow} className={slow ? 'is-on' : ''} onClick={() => (buzz(), setSlow((s) => !s))}>
            {slow ? 'Normal speed' : 'Slow down'}
          </button>
          <button
            type="button"
            className={helped[index] ? 'is-on' : ''}
            aria-pressed={Boolean(helped[index])}
            onClick={() => {
              buzz();
              if (!helped[index]) track('hologram_helped', { machine: machine.key, who: ghost.who });
              setHelped((h) => ({ ...h, [index]: !h[index] }));
            }}
          >
            {helped[index] ? 'Helped' : 'This helped'}
          </button>
          <button type="button" onClick={() => (buzz(), onClose())}>
            Close
          </button>
        </div>
      </div>
    </section>
  );
}
