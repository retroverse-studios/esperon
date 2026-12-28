import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { useRef, useState } from 'react';

const N = 36;
/** The pack, face down in a fan. Slide along it and one card lifts. Let go, or click, to take it. With the keyboard the arrows move and Enter takes. */
export function Fan({ gone, onPick }: { gone: readonly number[]; onPick: (at: number) => void }) {
  const [at, setAt] = useState(18), box = useRef<HTMLDivElement>(null);
  const near = (want: number) => {
    for (let d = 0; d < N; d++) for (const i of [want - d, want + d]) if (i >= 0 && i < N && !gone.includes(i)) return i;
    return 0;
  };
  const step = (from: number, way: number) => {
    let i = from + way;
    while (i >= 0 && i < N && gone.includes(i)) i += way;
    return i >= 0 && i < N ? i : from;
  };
  const from = (e: PointerEvent) => {
    const r = box.current!.getBoundingClientRect(), pad = r.width * 0.08;
    return near(Math.round(((e.clientX - r.left - pad) / (r.width - 2 * pad)) * (N - 1)));
  };
  const here = near(at);
  const key = (e: KeyboardEvent) => {
    const go: Record<string, number> = { ArrowLeft: step(here, -1), ArrowRight: step(here, 1), Home: near(0), End: near(N - 1) };
    if (e.key in go) setAt(go[e.key]!);
    else if (e.key === 'Enter' || e.key === ' ') onPick(here);
    else return;
    e.preventDefault();
  };
  return (
    <div className="fan" ref={box} role="slider" tabIndex={0} aria-label="The pack, face down. The arrow keys move along it, and Enter takes a card" aria-valuemin={1} aria-valuemax={N} aria-valuenow={here + 1}
      aria-valuetext={`Card ${here + 1} of ${N}`} onKeyDown={key} onPointerDown={(e) => setAt(from(e))} onPointerMove={(e) => setAt(from(e))} onPointerUp={(e) => { const i = from(e); setAt(i); onPick(i); }}>
      {Array.from({ length: N }, (_, i) => gone.includes(i) ? null : (
        <img key={i} src="./cards/small/back.webp" alt="" draggable={false} className={i === here ? 'here' : ''} style={{ '--t': (i / (N - 1)) * 2 - 1 } as CSSProperties} />
      ))}
    </div>
  );
}
