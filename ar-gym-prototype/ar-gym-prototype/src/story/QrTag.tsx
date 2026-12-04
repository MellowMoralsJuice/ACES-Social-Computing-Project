/**
 * Floating tags over people in the room. Someone wears a printed QR code (print them from /qr);
 * the glasses read the camera picture a few times a second and, when the code belongs to a
 * person in the participant's own goal group, float a small tag over them. Someone in the
 * other goal group is never tagged: to this participant they are just another person.
 */
import jsQR from 'jsqr';
import { useEffect, useRef, useState } from 'react';
import { qrPerson, type GoalGroup, type QrPerson } from '../../shared/story';
import { buzz } from '../lib/feedback';
import { track } from '../lib/tracker';

const SCAN_MS = 280;
/** Keep the tag up briefly after the code leaves the picture, so it does not flicker. */
const LINGER_MS = 1800;
const SCAN_WIDTH = 480;

interface Seen {
  person: QrPerson;
  x: number;
  y: number;
  at: number;
}

export function QrTag({ group, onAction }: { group: GoalGroup; onAction: (message: string) => void }) {
  const [seen, setSeen] = useState<Seen | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const logged = useRef(new Set<string>());

  useEffect(() => {
    canvas.current ??= document.createElement('canvas');
    const scan = () => {
      const video = document.querySelector<HTMLVideoElement>('.camera-video');
      const c = canvas.current!;
      if (!video || video.readyState < 2 || !video.videoWidth) return;
      const scale = SCAN_WIDTH / video.videoWidth;
      c.width = SCAN_WIDTH;
      c.height = Math.round(video.videoHeight * scale);
      const ctx = c.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, c.width, c.height);
      const found = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' });
      const person = found ? qrPerson(found.data) : null;
      if (!found || !person || person.group !== group) {
        setSeen((current) => (current && Date.now() - current.at > LINGER_MS ? null : current));
        return;
      }
      // Map the code's top edge from the camera picture to the screen (the video is object-fit: cover).
      const rect = video.getBoundingClientRect();
      const cover = Math.max(rect.width / video.videoWidth, rect.height / video.videoHeight);
      const dx = (rect.width - video.videoWidth * cover) / 2;
      const dy = (rect.height - video.videoHeight * cover) / 2;
      const loc = found.location;
      const cx = ((loc.topLeftCorner.x + loc.topRightCorner.x) / 2 / scale) * cover + dx + rect.left;
      const top = (Math.min(loc.topLeftCorner.y, loc.topRightCorner.y) / scale) * cover + dy + rect.top;
      setSeen({ person, x: cx, y: top, at: Date.now() });
      if (!logged.current.has(person.code)) {
        logged.current.add(person.code);
        buzz(15);
        track('qr_person_seen', { person: person.name, group });
      }
    };
    const timer = window.setInterval(scan, SCAN_MS);
    return () => window.clearInterval(timer);
  }, [group]);

  if (!seen) return null;
  const { person } = seen;
  const left = Math.min(Math.max(seen.x, 150), window.innerWidth - 150);
  const top = Math.max(seen.y - 12, 120);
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
