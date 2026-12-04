/**
 * /posters: one printable page per machine, with a QR code on each part. Print in landscape and
 * tape them around the room, one goal group's three machines on each side. The glasses open a
 * part's notes only for participants in that machine's goal group.
 *
 * The pictures come from public/machines/<name>.png when someone has added them, and otherwise
 * from the team's Figma file ("HOLO-FIT machine posters").
 */
import qrcode from 'qrcode-generator';
import { useState } from 'react';
import { GOAL_GROUPS, MACHINES, partCode, type Machine } from '../../shared/story';
import './story.css';

function svgFor(text: string): string {
  const code = qrcode(0, 'M');
  code.addData(text);
  code.make();
  return code.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
}

function MachineImage({ machine }: { machine: Machine }) {
  const [src, setSrc] = useState(machine.image);
  return <img src={src} alt={machine.name} onError={() => src !== machine.imageFallback && setSrc(machine.imageFallback)} />;
}

export default function Posters() {
  return (
    <div className="cp posters">
      <p className="posters-help cp-mut">
        Print in landscape, one page per machine, then tape each group&apos;s three posters near each other. Codes work best at least as big
        as a palm and in good light.
      </p>
      {MACHINES.map((m) => (
        <section key={`${m.group}-${m.key}`} className="poster">
          <header>
            <span className={`poster-group poster-${m.group}`}>{GOAL_GROUPS[m.group].label}</span>
            <h1>{m.name}</h1>
          </header>
          <div className="poster-img">
            <MachineImage machine={m} />
            {m.parts.map((p) => (
              <figure key={p.key} className="poster-code" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
                <div dangerouslySetInnerHTML={{ __html: svgFor(partCode(m, p)) }} />
                <figcaption>{p.label}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
