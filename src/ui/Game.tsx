import type { CSSProperties } from 'react';
import { useEffect, useRef, useState } from 'react';
import { again, ANCHOR, best, choices, ends, held, move, next, open, path, say, type Hope, type Player } from '../core/hope';
import { card, CARDS, GENTLEMAN, LADY } from '../core/reading';
import { inline } from '../core/names';
import { below } from '../core/shuffle';
import { large, small } from './Board';

const COLOURS = ['Red', 'Blue', 'Green', 'Gold'], KEPT = 'esperon-game';
const die = () => 1 + below(6);
type Stage = 'throw' | 'rolling' | 'pick' | 'moving' | 'heart' | 'over';
type Who = 'person' | 'robot' | 'nobody';
type Seating = { who: Who; name: string }[];

/** The suits of playing cards, so that the four counters differ in shape as well as in colour. The old packs had them on the cards. */
function Suit({ colour }: { colour: number }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      {colour === 0 && <path d="M12 21C6 16 2.500 12.500 2.500 8.500A4.900 4.900 0 0 1 12 6.500a4.900 4.900 0 0 1 9.500 2C21.500 12.500 18 16 12 21z" />}
      {colour === 1 && <path d="M12 2.500C6 8 3 11 3 14.500a4.500 4.500 0 0 0 7.900 2.900L9.300 21.500h5.400l-1.600-4.100A4.500 4.500 0 0 0 21 14.500C21 11 18 8 12 2.500z" />}
      {colour === 2 && <><circle cx="12" cy="7.300" r="4.500" /><circle cx="7.200" cy="14" r="4.500" /><circle cx="16.800" cy="14" r="4.500" /><path d="M11 10h2l1.700 11.500H9.300z" /></>}
      {colour === 3 && <path d="M12 1.800 20 12l-8 10.200L4 12z" />}
    </svg>
  );
}
const Counter = ({ colour }: { colour: number }) => <span className={`counter c${colour}`}><Suit colour={colour} /></span>;

const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const Die = ({ n }: { n: number }) => (
  <svg className="die" viewBox="0 0 60 60" aria-hidden="true"><rect x="2" y="2" width="56" height="56" rx="9" />{PIPS[n]!.map((p) => <circle key={p} cx={15 + (p % 3) * 15} cy={15 + Math.floor(p / 3) * 15} r="5.200" />)}</svg>
);

/** What a card does, short enough to stand on it. */
function short(n: number) {
  const { pay, go } = card(n).game;
  return [pay && (pay < 0 ? `−${-pay}` : `+${pay}`), go === 'wait' ? 'wait' : go === 'win' ? 'the pot' : go === 'heart' ? '→ 28, 29' : typeof go === 'number' && `${go > n ? '→' : '←'} ${go}`].filter(Boolean).join(' ');
}

/** What was left in this tab, so that a reload does not end the game. Nothing is kept once the tab is closed. */
function left(): { seating: Seating; game: Hope | null } | null {
  try { return JSON.parse(sessionStorage.getItem(KEPT) ?? 'null'); } catch { return null; }
}

/** The dice game of about 1799, on the 36 cards, for two to four. Some of them can be ESPERON. */
export function Game() {
  const [had] = useState(left);
  const [seating, seat] = useState<Seating>(had?.seating ?? [{ who: 'person', name: '' }, { who: 'robot', name: '' }, { who: 'nobody', name: '' }, { who: 'nobody', name: '' }]);
  const [game, setGame] = useState<Hope | null>(had?.game ?? null);
  const [stage, setStage] = useState<Stage>(had?.game?.won ? 'over' : 'throw');
  const [dice, setDice] = useState<[number, number]>([6, 6]);
  const [walking, walk] = useState<number | null>(null), [text, tell] = useState(''), [asked, look] = useState<number | null>(null), [sure, setSure] = useState(false);
  const love = useRef(0);      // the move that ended on the Heart, while they choose
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined), panel = useRef<HTMLDivElement>(null), top = useRef<HTMLHeadingElement>(null);
  // Leaving the page stops the clock, and whatever was waiting for it never goes on.
  const wait = (ms: number) => new Promise<void>((go) => { timer.current = setTimeout(go, ms); });
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { top.current?.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' }); }, [game === null]);
  useEffect(() => { try { sessionStorage.setItem(KEPT, JSON.stringify({ seating, game })); } catch { /* it is only lost at a reload */ } }, [seating, game]);
  const me = game?.seats[game.turn];
  useEffect(() => {
    if (stage === 'throw' && me?.robot) { const t = setTimeout(roll, 1100); return () => clearTimeout(t); }
    // The button that was pressed has gone. Whoever plays by keyboard goes on from the next one.
    if (document.activeElement === document.body) panel.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [stage, game]);

  const begin = (players: Player[]) => { setGame(open(players)); setStage('throw'); tell(''); look(null); setSure(false); };
  const pass = (g: Hope) => { setGame(next(g)); setStage('throw'); };

  async function roll() {
    if (!game || !me) return;
    setStage('rolling'); look(null); setSure(false);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (let i = 0; i < 8; i++) { setDice([die(), die()]); await wait(75); }
    const a = die(), b = die();
    setDice([a, b]);
    const h = held(game, a, b);
    if (h.held) {
      const still = h.game.seats[h.game.turn]!.stuck;
      const said = `Threw ${a} and ${b}, not a double. ${still ? 'Still waiting.' : 'Free to go next time.'}`;
      tell(`${me.name}: ${said}`);
      pass(say(h.game, said));
      return;
    }
    setGame(h.game);
    if (!me.robot) { setStage('pick'); return; }
    setStage('moving'); await wait(900);
    await go(h.game, best(me.at, a, b), [a, b]);
  }

  /** Walk there, a card at a time, and then the card has its say. */
  async function go(g: Hope, steps: number, [a, b]: readonly [number, number]) {
    const who = g.seats[g.turn]!, { to } = ends(who.at, steps), thrown = `Threw ${a} and ${b}, and moved ${steps}. `;
    setStage('moving'); look(null);
    for (const at of path(who.at, steps)) { walk(at); await wait(170); }
    if (card(to).game.go === 'heart') {
      tell(`${who.name} is on the Heart. ${who.robot ? '' : 'Which one is it?'}`);
      if (!who.robot) { love.current = steps; setStage('heart'); return; }
      await wait(900);
      settle(g, steps, thrown, GENTLEMAN + below(2));
    } else {
      if (typeof card(to).game.go === 'number') { tell(`${card(to).name}. ${card(to).game.says}`); await wait(900); }
      settle(g, steps, thrown);
    }
  }
  function settle(g: Hope, steps: number, thrown: string, heart?: number) {
    const { game: after, landed: l } = move(g, steps, heart), who = after.seats[after.turn]!, c = card(l.to), owes = c.game.pay < 0 && -l.paid < -c.game.pay;
    const what = l.back && l.to === ANCHOR ? 'The Anchor, but walking backwards. That does not count.'
      : l.won ? `The Anchor. The pot is theirs, ${l.paid} marks.`
      : heart ? `The Heart, and on to ${inline(heart)}, ${heart}.` : `${c.name}. ${c.game.says}${owes ? ` There ${-l.paid === 1 ? 'was only 1' : l.paid ? `were only ${-l.paid}` : 'was nothing'} to pay with.` : ''}`;
    const g2 = say(after, thrown + what);
    walk(null); tell(`${who.name}: ${what}`);
    if (l.won) { setGame(g2); setStage('over'); } else pass(g2);
  }

  if (!game || !me) return <Setup head={top} seating={seating} seat={seat} begin={begin} />;
  const moves = stage === 'pick' ? choices(...dice).map((steps, i) => ({ steps, from: i === 1 ? 'both dice' : i ? 'the right die' : dice[0] === dice[1] ? 'one die' : 'the left die', ...ends(me.at, steps) })) : [];
  const where = (i: number) => (i === game.turn && walking !== null ? walking : game.seats[i]!.at);
  const heading = stage === 'over' ? `${me.name} wins the pot` : me.stuck && stage === 'throw' ? `${me.name} needs a double` : me.robot ? `${me.name} is playing` : stage === 'pick' ? `${me.name}, choose a move` : stage === 'heart' ? `${me.name} is in love` : stage === 'rolling' ? `${me.name} throws` : stage === 'moving' ? `${me.name} moves` : `${me.name} to throw`;
  return (
    <section className="hope">
      <ol className="square">
        {CARDS.map((c) => {
          const m = moves.find((x) => x.to === c.number);
          return (
            <li key={c.number} className={m ? 'open' : asked === c.number ? 'asked' : ''}>
              <button aria-label={`${c.number}, ${c.name}.${m ? ` Move ${m.steps} to here.` : ''} ${game.seats.filter((_, i) => where(i) === c.number).map((s) => `${s.name} is here.`).join(' ')}`} onClick={() => (m ? go(game, m.steps, dice) : look(c.number))}>
                <img src={small(c.number)} width="240" height="347" alt="" draggable={false} />
                <span className="no">{c.number}</span>{short(c.number) && <span className="does">{short(c.number)}</span>}
              </button>
            </li>
          );
        })}
        {game.seats.map((s, i) => {
          const at = where(i), here = game.seats.map((_, k) => k).filter((k) => where(k) === at), k = here.indexOf(i), many = here.length > 1;
          return <li key={'counter' + s.colour} className="stands" style={{ '--x': (at - 1) % 6, '--y': Math.floor((at - 1) / 6), '--dx': many ? (k % 2 ? 0.27 : -0.27) : 0, '--dy': many ? (here.length > 2 ? (k > 1 ? 0.2 : -0.2) : 0) : 0 } as CSSProperties}><Counter colour={s.colour} /></li>;
        })}
      </ol>
      <div className="side">
        <div className="act" ref={panel}>
          <div className="dice"><Die n={dice[0]} /><Die n={dice[1]} /><span className="unseen" role="status">{stage === 'pick' ? `${dice[0]} and ${dice[1]}` : ''}</span></div>
          <h1 ref={top} tabIndex={-1}><Counter colour={me.colour} /> {heading}</h1>
          {stage === 'throw' && !me.robot && <p><button className="go" onClick={roll}>Throw the dice</button></p>}
          {moves.length > 0 && <ul className="moves">{moves.map((m) => (
            <li key={m.steps}><button onClick={() => go(game, m.steps, dice)}>
              <b>Move {m.steps}</b><span>{card(m.to).name}, {m.to}. {m.to === ANCHOR && m.back ? 'Backwards, so it does not count.' : card(m.to).game.says}</span><span className="small">{m.from}</span>
            </button></li>
          ))}</ul>}
          {stage === 'heart' && <ul className="two pickone">{[GENTLEMAN, LADY].map((n) => <li key={n}><button onClick={() => settle(game, love.current, `Threw ${dice[0]} and ${dice[1]}. `, n)}><img src={large(n)} width="720" height="1040" alt="" /><b>{card(n).name}, {n}</b></button></li>)}</ul>}
          {stage === 'over' && <p className="ways"><button className="go" onClick={() => { setGame(again(game)); setStage('throw'); tell(''); }}>Play another round</button> <span className="small">{game.seats.some((s) => !s.purse) ? 'Somebody has no marks left, so everybody starts again with 16.' : 'You keep the marks you have, and put in 6 each.'}</span></p>}
          <p className="told" role="status">{asked ? `${card(asked).name}, ${asked}. ${asked === 24 ? 'On to the Gentleman, 28, or the Lady, 29. You choose.' : card(asked).game.says}` : text}</p>
        </div>
        <ul className="seats">
          {game.seats.map((s, i) => (
            <li key={s.colour} aria-current={i === game.turn || undefined}>
              <Counter colour={s.colour} />
              <span><b>{s.name}</b> <span className="small">{s.robot && s.name !== 'ESPERON' ? 'ESPERON plays. ' : ''}on {inline(where(i))}, {where(i)}{s.stuck ? ', waiting' : ''}</span>{s.said && <span className="small said1">{s.said}</span>}</span>
              <span className="marks"><b>{s.purse}</b> {s.purse === 1 ? 'mark' : 'marks'}</span>
            </li>
          ))}
          <li className="pot"><span>In the pot</span><span className="marks"><b>{game.pot}</b> marks</span></li>
        </ul>
        <details><summary>The rules</summary><Rules /></details>
        <p>{sure ? <><span>That ends this game. </span><button className="plain" onClick={() => { clearTimeout(timer.current); walk(null); setGame(null); }}>End it</button> <button className="plain" onClick={() => setSure(false)}>Play on</button></>
          : <button className="plain" onClick={() => (stage === 'over' ? setGame(null) : setSure(true))}>Change who is playing</button>}</p>
      </div>
    </section>
  );
}

const Rules = () => (
  <ol className="rules">
    <li>Everybody has 16 marks and puts 6 in the pot. All the counters start on the Rider.</li>
    <li>Throw both dice. Move by one of them, or by the two together.</li>
    <li>Do what the card says. It is written on the card: −2 pays the pot, +6 takes from it, and an arrow sends you to another card.</li>
    <li>On the Coffin, the Mountain and the Cross you wait. A double gets you out, or somebody else landing there. After two throws you are free anyway.</li>
    <li>Reach the Anchor, 35, and the pot is yours. Past the Cross you are counted back, and the Anchor does not count backwards.</li>
  </ol>
);

/** Who sits where. */
function Setup({ head, seating, seat, begin }: { head: React.RefObject<HTMLHeadingElement | null>; seating: Seating; seat: (s: Seating) => void; begin: (p: Player[]) => void }) {
  const set = (i: number, more: Partial<Seating[number]>) => seat(seating.map((s, k) => (k === i ? { ...s, ...more } : s)));
  const robots = seating.filter((s) => s.who === 'robot').length;
  const players = seating.flatMap(({ who, name }, colour): Player[] => (who === 'nobody' ? [] : [{ colour, robot: who === 'robot', name: who === 'person' ? name.trim() || COLOURS[colour]! : robots === 1 ? 'ESPERON' : COLOURS[colour]! }]));
  const enough = players.length > 1, somebody = players.some((p) => !p.robot);
  return (
    <section className="setup">
      <div>
        <h1 ref={head} tabIndex={-1}>The Game of Hope</h1>
        <p className="lead">This is what the cards were made for, about 1799. You race along them with two dice, from the Rider to the Anchor. Two to four can play, on one screen, and ESPERON will take a seat if you are short of people.</p>
        <form onSubmit={(e) => { e.preventDefault(); begin(players); }}>
          <h2>Who is playing?</h2>
          <ul className="chairs">
            {seating.map((s, i) => (
              <li key={i}>
                <Counter colour={i} />
                <select aria-label={`Who plays ${COLOURS[i]!.toLowerCase()}?`} value={s.who} onChange={(e) => set(i, { who: e.target.value as Who })}><option value="person">A person</option><option value="robot">ESPERON</option><option value="nobody">Nobody</option></select>
                {s.who === 'person' && <input aria-label={`The name of ${COLOURS[i]!.toLowerCase()}, if you like`} placeholder={COLOURS[i]} value={s.name} maxLength={14} autoComplete="off" onChange={(e) => set(i, { name: e.target.value })} />}
              </li>
            ))}
          </ul>
          <p className="ways"><button className="go" disabled={!enough || !somebody}>Put in 6 marks each, and start</button>{!enough ? <span>It needs two players.</span> : !somebody && <span>One of them has to be a person.</span>}</p>
        </form>
      </div>
      <div><h2>The rules</h2><Rules /><p className="small">In the old rules you always moved by both dice, and could wait for a very long time. We changed those two things.</p></div>
    </section>
  );
}
