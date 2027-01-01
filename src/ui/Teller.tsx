import { VOICES, type Voice } from '../core/voices';

/** Who tells it. On paper it only says who did. */
export const Teller = ({ voice, onVoice }: { voice: Voice; onVoice: (v: Voice) => void }) => (
  <p className="voice"><label>Who tells it <select value={voice} onChange={(e) => onVoice(e.target.value as Voice)}>{Object.entries(VOICES).map(([v, o]) => <option key={v} value={v}>{o.label}</option>)}</select></label><span>{VOICES[voice].by}</span></p>
);
