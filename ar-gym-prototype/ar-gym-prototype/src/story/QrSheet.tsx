/**
 * /qr: printable codes for the people in the room. A teammate wears one (pinned to a shirt, or
 * held up on a phone). Participants in the same goal group see a floating tag over them in the
 * glasses; the other group sees nothing.
 */
import qrcode from 'qrcode-generator';
import { GOAL_GROUPS, QR_PEOPLE } from '../../shared/story';
import './story.css';

function svgFor(text: string): string {
  const code = qrcode(0, 'M');
  code.addData(text);
  code.make();
  return code.createSvgTag({ cellSize: 10, margin: 2, scalable: true });
}

export default function QrSheet() {
  return (
    <div className="cp qr-sheet">
      <main className="cp-main">
        <h1>Codes for people in the room</h1>
        <p className="cp-mut">
          Print this page. Each code is one person in a goal group. Wear it on your chest, at least as big as your hand, and face the iPad.
          Only participants in the same goal group see a tag over you.
        </p>
        <div className="qr-sheet-grid">
          {QR_PEOPLE.map((p) => (
            <figure key={p.code} className="qr-sheet-card">
              <div className="qr-sheet-code" dangerouslySetInnerHTML={{ __html: svgFor(p.code) }} />
              <figcaption>
                <b>{p.name}</b> · {GOAL_GROUPS[p.group].label}
                <br />
                <span className="cp-tag">{p.status}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </main>
    </div>
  );
}
