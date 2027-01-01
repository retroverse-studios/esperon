import { inline, title } from '../core/names';
import { card, tell, type Reading } from '../core/reading';
import { VOICES, type Voice } from '../core/voices';
import { ACROSS, small } from './Board';

/** A reading for the printer. It is not seen on the screen. */
export function Paper({ reading, voice, asked, note, when }: { reading: Reading; voice: Voice; asked: string; note: string; when: string }) {
  const { parts, tries } = tell(reading, voice), { layout, cards } = reading;
  return (
    <section className="paper" aria-hidden="true">
      <h1>{asked.trim() || 'A reading'}</h1>
      <p>ESPERON, {when}. {title(reading)}. {VOICES[voice].by}</p>
      <div className="sheet" data-layout={layout}>
        <div className="laid" style={{ gridTemplateColumns: `repeat(${ACROSS[layout]}, 1fr)` }}>{cards.map((c) => <img key={c} src={small(c)} width="240" height="347" alt="" />)}</div>
        <div>
          {parts.map((p) => (
            <div key={p.name} className="part"><h2>{p.name}</h2><p className="words">{p.says}</p>
              {p.at.length === 2 && <p className="small">{card(cards[p.at[0]!]!).name}, coloured by {inline(cards[p.at[1]!]!)}</p>}</div>
          ))}
          <div className="part"><h2>So try this</h2><p className="words">{tries}</p></div>
        </div>
      </div>
      <div className="noted"><h2>Note</h2>{note.trim() ? <p>{note.trim()}</p> : <><i /><i /><i /></>}</div>
      <p className="fun">esperon.retroverse.studio. It is for fun, and it predicts nothing.</p>
    </section>
  );
}
