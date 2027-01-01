import { useEffect, useRef, useState } from 'react';
import { inline, LAYOUTS, placeOf, same, title } from '../core/names';
import { card, GENTLEMAN, LADY, link, tell, unlink, type Reading } from '../core/reading';
import { put, read as shelf, type Saved } from '../core/shelf';
import { shuffle } from '../core/shuffle';
import { voiced, type Voice } from '../core/voices';
import { Board, large, small } from './Board';
import { Cards } from './Cards';
import { Front, type Way } from './Front';
import { Game } from './Game';
import { Keep } from './Keep';
import { Lay } from './Lay';
import { Own } from './Own';
import { Paper } from './Paper';
import { day, Shelf } from './Shelf';
import { Teller } from './Teller';

const CARTRIDGE = 'https://esperon-2600.retroverse.studio/';
const CODE = 'https://github.com/retroverse-studios/esperon';
const TITLE = document.title;
/** What is written and not saved. The browser keeps it with this page of its history. */
type Draft = { id: string | null; asked: string; note: string };
/** A reading on the table. Its code is made once, because a link is scrambled afresh each time. */
type Open = { reading: Reading; code: string; dealt: boolean };
/** A browser may refuse to say what it has stored. */
const stored = (): Saved[] => { try { return shelf(localStorage); } catch { return []; } };

/** Who told the last one. It is not in a link, so a friend hears it in the voice that they chose. */
const VOICE = 'esperon-voice', teller = (): Voice => { try { const v = localStorage.getItem(VOICE); return voiced(v) ? v : 'house'; } catch { return 'house'; } };

export function App() {
  const [way, setWay] = useState<Way | null>(null);
  const [open, setOpen] = useState<Open | null>(null);
  const [question, ask] = useState('');
  const [place, setPlace] = useState(() => placeOf(location.hash));
  const [list, setList] = useState(stored);
  const [kept, setKept] = useState<Saved | null>(null);
  const [note, setNote] = useState('');
  const [said, say] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [voice, hear] = useState(teller);
  const top = useRef<HTMLHeadingElement>(null);

  const clear = () => { setOpen(null); setWay(null); ask(''); setKept(null); setNote(''); say(''); setLeaving(false); };
  // A link with a reading in it, from the cartridge or from a friend, or one that was saved here.
  useEffect(() => {
    const go = () => {
      const to = placeOf(location.hash);
      setPlace(to);
      if (to) { clear(); return; }
      const reading = unlink(location.hash);
      if (!reading) { if (!location.hash) clear(); return; }
      const had = history.state as Draft | null, code = location.hash.slice(1);
      lay(reading, code, stored().find((r) => (had ? r.id === had.id : same(r.code, code))) ?? null);
      if (had) { ask(had.asked); setNote(had.note); }
    };
    go();
    addEventListener('popstate', go);
    return () => removeEventListener('popstate', go);
  }, []);
  // Not at every key: some browsers count.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => history.replaceState({ id: kept?.id ?? null, asked: question, note } satisfies Draft, ''), 300);
    return () => clearTimeout(t);
  }, [open, kept, question, note]);
  useEffect(() => { if (place) return; if (way || open) top.current?.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' }); }, [way, open, place]);
  useEffect(() => { document.title = typeof place === 'number' ? `${card(place).name}: ESPERON` : place === 'game' ? 'The Game of Hope: ESPERON' : place ? 'The 36 cards: ESPERON' : open ? `${title(open.reading)}: ESPERON` : TITLE; }, [place, open]);

  const lay = (reading: Reading, code: string, mine: Saved | null) => {
    clear();
    setOpen({ reading, code, dealt: false }); setKept(mine); ask(mine?.asked ?? ''); setNote(mine?.note ?? '');
  };
  const show = (reading: Reading, dealt = false) => {
    const code = link(reading);
    history.pushState({ id: null, asked: question, note: '' } satisfies Draft, '', '#' + code);
    setOpen({ reading, code, dealt }); setWay(null);
  };
  const leave = () => { if (location.hash) history.pushState(null, '', location.pathname + location.search); setPlace(null); clear(); };
  // Going on to another question, or to the front, does not drop a note without asking.
  const loose = note.trim() !== (kept?.note ?? '') || (kept !== null && question.trim() !== kept.asked);
  const again = () => { if (open && loose) setLeaving(true); else leave(); };
  const save = () => {
    try {
      const one = put(localStorage, { id: kept?.id ?? null, code: open!.code, asked: question, note });
      setKept(one); ask(one.asked); setNote(one.note); setList(stored()); setLeaving(false);
      say('Saved in this browser.');
    } catch { setLeaving(false); say('This browser will not store anything for this page, so it cannot be saved. You can still print it, or copy the link.'); }
  };

  return (
    <>
      <header className="bar">
        <button className="brand" onClick={again}>ESPERON</button>
        <a href="#cards" aria-current={place === 'all' ? 'page' : undefined}>The 36 cards</a>
        <a href="#game" aria-current={place === 'game' ? 'page' : undefined}>The game</a>
        {!way && !open && !place && list.length > 0 && <button className="plain" onClick={() => document.getElementById('readings')?.scrollIntoView()}>Your readings ({list.length})</button>}
        <a href={CARTRIDGE}>The Atari version</a>
      </header>
      <main>
        {place === 'game' ? <Game /> : place ? <Cards place={place} />
          : open ? <Table key={open.code} head={top} {...open} question={question} again={again} voice={voice} onVoice={(v) => { hear(v); try { localStorage.setItem(VOICE, v); } catch { /* then it is for this visit only */ } }}>
            <Keep question={question} ask={(q) => { ask(q); say(''); setLeaving(false); }} note={note} write={(n) => { setNote(n); say(''); setLeaving(false); }}
              saved={kept !== null} changed={loose} said={said} leaving={leaving} save={save} leave={leave} />
          </Table>
          : way ? (
            <section>
              <h1 ref={top} tabIndex={-1}>{question || (way === 'own' ? 'Your own cards' : way === 'all' ? 'Which card is you?' : LAYOUTS[way].name)}</h1>
              {way === 'own' ? <Own onRead={show} /> : way === 'all' ? <Who onPick={(me) => show({ layout: 'all', cards: shuffle(), me }, true)} asked={!!question} /> : <Lay key={way} layout={way} voice={voice} onRead={(cards) => show({ layout: way, cards })} />}
              <p className="back"><button className="plain" onClick={again}>Start again</button></p>
            </section>
          ) : (
            <Front question={question} ask={ask} choose={setWay} list={list}
              shelf={<Shelf list={list} onList={setList} onOpen={(r) => { history.pushState(null, '', '#' + r.code); lay(unlink(r.code)!, r.code, r); }} />} />
          )}
      </main>
      <footer>
        <p>It is for fun. The shuffle is fair, and there is no scientific evidence that cards tell anybody anything. Nothing here predicts anything. Mistakes may remain. If you find one, please <a href="https://github.com/retroverse-studios/esperon/issues">tell us</a>.</p>
        <p>The cards come from a board game of about 1799, and the meanings from many people since. The words here are our own. <a href="https://github.com/retroverse-studios/esperon-2600/blob/main/BRIEF.md#where-the-facts-came-from">Where we read about them</a>.</p>
        <p>ESPERON is made by <a href="https://2600.retroverse.studio/">RetroVerse Studios</a> with the help of generative AI models. They painted the cards too, in the look of old prints. <a href={CODE + '/blob/main/AI-USE.md'}>How AI was used</a>.</p>
      </footer>
      {open && !place && <Paper reading={open.reading} voice={voice} asked={question} note={note} when={day(kept?.saved ?? new Date().toISOString())} />}
    </>
  );
}

/** Before all 36 are laid out: which of the two is you. */
function Who({ onPick, asked }: { onPick: (me: number) => void; asked: boolean }) {
  return (
    <div className="who">
      <p className="lead">{asked && 'Which card is you? '}Take either. It only marks your place on the table, and the reading is in the cards that fall around it.</p>
      <div className="two">{[GENTLEMAN, LADY].map((c) => <button key={c} onClick={() => onPick(c)}><img src={large(c)} width="720" height="1040" alt="" /><b>{card(c).name}</b></button>)}</div>
    </div>
  );
}

function Table({ head, reading, dealt, question, again, voice, onVoice, children }: Open & {
  head: React.RefObject<HTMLHeadingElement | null>; question: string; again: () => void; voice: Voice; onVoice: (v: Voice) => void; children: React.ReactNode;
}) {
  const { layout, cards, me } = reading, { parts, tries, around } = tell(reading, voice);
  const [part, setPart] = useState<number | null>(null), [chosen, choose] = useState<number | null>(null), [copied, setCopied] = useState('');
  const square = around !== null, one = layout === 'pair';
  const used = [...new Set([...(square ? [around] : []), ...parts.flatMap((p) => p.at)])].map((at) => cards[at]!);
  const copy = () => navigator.clipboard.writeText(location.href).then(() => setCopied('Copied.'), () => setCopied('Copy the address at the top of the browser.'));
  const c = chosen === null ? null : card(cards[chosen]!);
  return (
    <article className="reading" data-layout={layout}>
      {question && <p className="question">{question}</p>}
      <h1 ref={head} tabIndex={-1}>{one ? parts[0]!.says : title(reading)}</h1>
      <div className="table">
        <div>
          <Board layout={layout} cards={cards} me={around} dealt={dealt} chosen={chosen} lit={part === null ? undefined : parts[part]!.at} onCard={(at) => { setPart(null); choose(chosen === at ? null : at); }} />
          <p className="look" role="status">{c ? <><b>{c.name}.</b> {c.means} <a href={`#card-${c.number}`}>More about it</a></> : 'Tap a card to see what it means.'}</p>
        </div>
        <div className="told">
          <Teller voice={voice} onVoice={onVoice} />
          {layout === 'nine' && <p>The card in the middle stands for you, or for what you asked about.</p>}
          {square && layout !== 'nine' && <p>{card(me!).name} is you. The cards that touch it make the reading{layout === 'all' ? ', and the rest are only on the table' : ''}.</p>}
          {one ? <p>{card(cards[0]!).name}, coloured by {inline(cards[1]!)}. The first card is the thing, and the second says what sort.</p> : (
            <ol className="parts">
              {parts.map((p, i) => (
                <li key={p.name}><button aria-pressed={part === i} disabled={!p.at.length} onClick={() => { choose(null); setPart(part === i ? null : i); }}>
                  <span className="name">{p.name}</span>
                  <span className="words">{p.says}</span>
                  {p.at.length === 2 && <span className="small">{card(cards[p.at[0]!]!).name}, coloured by {inline(cards[p.at[1]!]!)}</span>}
                </button></li>
              ))}
            </ol>
          )}
          <p className="try"><span className="name">So try this</span><span className="words">{tries}</span></p>
        </div>
      </div>
      <section className="used">
        <h2>{one ? 'The two cards' : 'The cards in it'}</h2>
        <ul>{used.map((n) => <li key={n}><a href={`#card-${n}`} tabIndex={-1} aria-hidden="true"><img src={small(n)} width="240" height="347" alt="" loading="lazy" /></a><div><h3><a href={`#card-${n}`}>{card(n).name}</a></h3><p>{card(n).long}</p></div></li>)}</ul>
      </section>
      {children}
      <div className="after">
        <button className="plain" onClick={() => print()}>Print it</button>
        <button className="plain" onClick={copy}>Copy a link to this</button>
        <button className="plain" onClick={again}>Ask something else</button>
        <span role="status">{copied}</span>
      </div>
      <p className="small">Private, unless you share it. The link holds your cards, in a part that a browser does not send to any server. Your question and your note are not in it.</p>
    </article>
  );
}
