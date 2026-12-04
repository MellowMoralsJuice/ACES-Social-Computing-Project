/**
 * What the glasses float over printed QR codes in the room.
 *
 *   A person   someone wearing a code from /qr. Tagged only for participants in the same goal group.
 *   A part     a code on a machine poster (/posters): the bar, the plates, the treadmill belt...
 *              Shows notes about that part from people on the trail (general ones, plus the ones for
 *              this visit) and where people on the trail went next. Another group's parts open nothing.
 *
 * The camera picture is read a few times a second with jsQR. A person tag follows the code; a part
 * card stays where it was seen until it is closed or another code is seen, so it can be read and tapped.
 */
import jsQR from 'jsqr';
import { useEffect, useRef, useState } from 'react';
import {
  findPart,
  machineByKey,
  qrPerson,
  type GoalGroup,
  type Machine,
  type MachinePart,
  type QrPerson,
  type Stage,
} from '../../shared/story';
import { buzz } from '../lib/feedback';
import { Hologram } from './Hologram';
import { track } from '../lib/tracker';

const SCAN_MS = 280;
/** Keep a person tag up briefly after the code leaves the picture, so it does not flicker. */
const LINGER_MS = 1800;
const SCAN_WIDTH = 640;

type Seen =
  | { kind: 'person'; person: QrPerson; x: number; y: number; at: number }
  | { kind: 'part'; machine: Machine; part: MachinePart; x: number; y: number; at: number };

export function QrTag({ group, stage, onAction }: { group: GoalGroup; stage: Stage; onAction: (message: string) => void }) {
  const [seen, setSeen] = useState<Seen | null>(null);
  const [helped, setHelped] = useState<Record<string, boolean>>({});
  const [holo, setHolo] = useState<Machine | null>(null);
  const closed = useRef<string | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const logged = useRef(new Set<string>());

  useEffect(() => {
    canvas.current ??= document.createElement('canvas');
    const scan = () => {
      const video = document.querySelector<HTMLVideoElement>('.camera-video');
      const c = canvas.current!;
      if (!video || video.readyState < 2 || !video.videoWidth) return;
      const scale = Math.min(1, SCAN_WIDTH / video.videoWidth);
      c.width = Math.round(video.videoWidth * scale);
      c.height = Math.round(video.videoHeight * scale);
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, c.width, c.height);
      const found = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
      const text = found?.data ?? '';
      const person = qrPerson(text);
      const part = findPart(text);
      const ours = (person && person.group === group) || (part && part.machine.group === group);
      if (!found || !ours) {
        // A person tag fades; a part card stays until closed.
        setSeen((current) => (current?.kind === 'person' && Date.now() - current.at > LINGER_MS ? null : current));
        if (!found) closed.current = null;
        return;
      }
      if (closed.current === text) return; // closed while still in view: wait until it leaves the picture
      // Map the code's top edge from the camera picture to the screen (the video is object-fit: cover).
      const rect = video.getBoundingClientRect();
      const cover = Math.max(rect.width / video.videoWidth, rect.height / video.videoHeight);
      const dx = (rect.width - video.videoWidth * cover) / 2;
      const dy = (rect.height - video.videoHeight * cover) / 2;
      const loc = found.location;
      const x = ((loc.topLeftCorner.x + loc.topRightCorner.x) / 2 / scale) * cover + dx + rect.left;
      const y = (Math.min(loc.topLeftCorner.y, loc.topRightCorner.y) / scale) * cover + dy + rect.top;
      if (person) setSeen({ kind: 'person', person, x, y, at: Date.now() });
      else if (part) {
        setSeen((current) =>
          current?.kind === 'part' && current.part === part.part
            ? { ...current, at: Date.now() }
            : { kind: 'part', ...part, x, y, at: Date.now() },
        );
      }
      if (!logged.current.has(text)) {
        logged.current.add(text);
        buzz(15);
        if (person) track('qr_person_seen', { person: person.name, group });
        if (part) track('part_scanned', { machine: part.machine.key, part: part.part.key, group, stage });
      }
    };
    const timer = window.setInterval(scan, SCAN_MS);
    return () => window.clearInterval(timer);
  }, [group, stage]);

  if (holo) {
    const ghosts = holo.ghosts.filter((g) => g.stage === undefined || g.stage === stage);
    return <Hologram machine={holo} ghosts={ghosts} onClose={() => setHolo(null)} />;
  }
  if (!seen) return null;
  const left = Math.min(Math.max(seen.x, 170), window.innerWidth * 0.6);
  const top = Math.max(seen.y - 12, 150);

  if (seen.kind === 'person') {
    const { person } = seen;
    return (
      <div className="qr-tag" style={{ left, top }} role="status">
        <p className="qr-tag-kicker">Same goal as you</p>
        <p className="qr-tag-name">{person.name}</p>
        <p className="qr-tag-line">{person.status}</p>
        <p className="qr-tag-note">{person.note}</p>
        <div className="qr-tag-actions">
          <button
            type="button"
            onClick={() => (buzz(), onAction(`You waved. ${person.name} sees a small marker: someone on your trail said hi.`))}
          >
            Wave
          </button>
          <button type="button" onClick={() => (buzz(), onAction(`${person.name} got a nudge that someone on the trail has a question.`))}>
            Ask {person.name}
          </button>
        </div>
      </div>
    );
  }

  const { machine, part } = seen;
  const notes = part.notes.filter((n) => n.stage === undefined || n.stage === stage);
  const close = () => {
    buzz();
    closed.current = `holofit:part:${machine.group}:${machine.key}:${part.key}`;
    setSeen(null);
  };
  return (
    <div className="qr-tag qr-part" style={{ left, top }} role="dialog" aria-label={`${machine.name}: ${part.label}`}>
      <div className="qr-part-head">
        <p className="qr-tag-kicker">{machine.name} · on your trail</p>
        <button type="button" className="qr-part-x" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      <p className="qr-tag-name">{part.label}</p>
      {notes.map((n) => {
        const id = `${machine.key}:${part.key}:${n.text}`;
        return (
          <div key={id} className="qr-note">
            <p>
              <b>{n.who}:</b> {n.text}
            </p>
            <button
              type="button"
              className={helped[id] ? 'is-on' : ''}
              aria-pressed={Boolean(helped[id])}
              onClick={() => {
                buzz();
                if (!helped[id]) track('part_note_helped', { machine: machine.key, part: part.key, who: n.who, stage });
                setHelped((h) => ({ ...h, [id]: !h[id] }));
              }}
            >
              {helped[id] ? 'Helped' : 'This helped'}
            </button>
          </div>
        );
      })}
      {machine.ghosts.some((g) => g.stage === undefined || g.stage === stage) && (
        <button
          type="button"
          className="qr-holo-button"
          onClick={() => {
            buzz();
            setHolo(machine);
            close();
          }}
        >
          Watch a hologram here
          <small>
            {machine.ghosts
              .filter((g) => g.stage === undefined || g.stage === stage)
              .map((g) => g.who.split(',')[0])
              .join(', ')}
          </small>
        </button>
      )}
      <p className="qr-next-label">Where people on your trail went next</p>
      <div className="qr-tag-actions">
        {machine.next.map((n) => {
          const to = machineByKey(machine.group, n.machine);
          if (!to) return null;
          return (
            <button
              key={n.machine}
              type="button"
              onClick={() => {
                track('next_stop_chosen', { from: machine.key, to: to.key, stage });
                onAction(`Next stop: ${to.name}. ${n.people} people on your trail went there next.`);
                close();
              }}
            >
              {to.name}
              <small>{n.people} people</small>
            </button>
          );
        })}
      </div>
    </div>
  );
}
