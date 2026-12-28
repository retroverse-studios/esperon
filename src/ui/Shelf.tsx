import { useRef, useState } from 'react';
import { unlink } from '../core/reading';
import { back, inside, merge, pack, read, take, type Saved } from '../core/shelf';
import { small } from './Board';

export const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

/** The readings kept in this browser. */
export function Shelf({ list, onList, onOpen }: { list: Saved[]; onList: (l: Saved[]) => void; onOpen: (r: Saved) => void }) {
  const [said, say] = useState(''), [gone, setGone] = useState<{ r: Saved; at: number } | null>(null);
  const file = useRef<HTMLInputElement>(null), name = useRef<HTMLHeadingElement>(null);
  const attempt = (f: () => void) => { try { f(); } catch { say('This browser would not change what it has stored. Nothing was changed.'); } };
  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([pack(list)], { type: 'application/json' }));
    a.download = `esperon-readings-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  };
  const open = async (f: File | undefined) => {
    if (!f) return;
    setGone(null);
    try {
      const n = merge(localStorage, await f.text());
      onList(read(localStorage));
      say([`${n.added} added.`, n.had && `${n.had} already here.`, n.bad && `${n.bad} could not be read.`].filter(Boolean).join(' '));
    } catch { say('That is not a file of ESPERON readings, or this browser will not store it. Nothing was changed.'); }
  };
  return (
    <section className="shelf" id="readings">
      <h2 ref={name} tabIndex={-1}>Your readings</h2>
      {list.length === 0
        ? <p>Nothing saved yet. When you have a reading, you can keep it here with your question and a note.</p>
        : <p>They stay in this browser, on this device. If you clear the browser’s data they go too, so save them to a file if they matter to you.</p>}
      <ul>
        {list.map((r, at) => {
          const { layout, cards, me } = unlink(r.code)!, what = inside(r.code), few = layout === 'pair' || layout === 'three' ? cards : [me ?? cards[4]!];
          return (
            <li key={r.id}>
              <button className="open" onClick={() => onOpen(r)}>
                <span className="few">{few.map((c) => <img key={c} src={small(c)} width="240" height="347" alt="" loading="lazy" />)}</span>
                <span><b>{r.asked || what}</b> <span>{r.asked && `${what}. `}{day(r.saved)}</span> {r.note && <i>{r.note}</i>}</span>
              </button>
              <button className="plain" aria-label={`Delete: ${r.asked || what}`} onClick={() => attempt(() => { onList(take(localStorage, r.id)); setGone({ r, at }); say(`Deleted: ${r.asked || what}.`); name.current?.focus({ preventScroll: true }); })}>Delete</button>
            </li>
          );
        })}
      </ul>
      <p className="told"><span role="status">{said}</span> {gone && <button className="plain" onClick={() => attempt(() => { onList(back(localStorage, gone.r, gone.at)); setGone(null); say('It is back.'); })}>Undo</button>}</p>
      <p className="files">
        {list.length > 0 && <button className="plain" onClick={() => save()}>Save them to a file</button>}
        <button className="plain" onClick={() => file.current?.click()}>Load a file</button>
        <input ref={file} type="file" accept=".json,application/json" aria-label="A file of readings" hidden onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} />
      </p>
      <p className="small">A file saved on the Atari version’s page works here too.</p>
    </section>
  );
}
