'use client';
import { useState } from 'react';
import { SaveBtn } from '@/components/AdminBits';

function TeamSelect({ label, name, teams, value, onChange, other }) {
  const t = teams.find((x) => String(x.id) === value);
  return (
    <div className="team-pick">
      <span className="team-logo">{t?.logo ? <img src={t.logo} alt="" /> : '?'}</span>
      <label>{label}<select name={name} required value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select a team</option>
        {teams.map((x) => <option key={x.id} value={x.id} disabled={String(x.id) === other}>{x.name}</option>)}
      </select></label>
    </div>
  );
}

/** Add / edit a match. Score fields appear only for a result. */
export default function MatchForm({ action, match: m, teams, competitions }) {
  const [home, setHome] = useState(String(m.home_id || ''));
  const [away, setAway] = useState(String(m.away_id || ''));
  const [status, setStatus] = useState(m.status);
  return (
    <form className="box fields pad" action={action}>
      <input type="hidden" name="id" value={m.id} />
      <TeamSelect label="Home team *" name="home_id" teams={teams} value={home} onChange={setHome} other={away} />
      <TeamSelect label="Away team *" name="away_id" teams={teams} value={away} onChange={setAway} other={home} />
      <label>Date and kick-off time *<input name="kickoff" type="datetime-local" required defaultValue={m.kickoff} /><span className="hint">Malawi time.</span></label>
      <label>Status<select name="status" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="upcoming">Upcoming match</option><option value="result">Result (played)</option><option value="postponed">Postponed</option>
      </select></label>
      {status === 'result' ? (
        <>
          <label>Home goals *<input name="home_score" type="number" min="0" max="99" required defaultValue={m.home_score ?? ''} /></label>
          <label>Away goals *<input name="away_score" type="number" min="0" max="99" required defaultValue={m.away_score ?? ''} /></label>
        </>
      ) : null}
      <label>Competition<input name="competition" list="competitions" defaultValue={m.competition || ''} /><datalist id="competitions">{competitions.map((c) => <option key={c} value={c} />)}</datalist></label>
      <label>Stadium<input name="venue" defaultValue={m.venue || ''} placeholder="e.g. Bingu National Stadium" /></label>
      <label className="check full"><input type="checkbox" name="visible" defaultChecked={!!m.visible} /> Show on website</label>
      <div className="full actions"><SaveBtn>Save match</SaveBtn><a className="ghost" href="/admin/matches">Cancel</a></div>
    </form>
  );
}
