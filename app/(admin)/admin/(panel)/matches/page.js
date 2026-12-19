import { requireUser } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { src, fmtDate, localInput, MATCH_SQL } from '@/lib/site';
import { saveMatch, saveResult, deleteMatch } from '../../actions';
import { ConfirmForm, SaveBtn } from '@/components/AdminBits';
import MatchForm from '@/components/MatchForm';
import Note from '@/components/Note';

export const metadata = { title: 'Matches' };

const Logo = ({ p }) => <span className="team-logo sm">{p ? <img src={src(p)} alt="" /> : '?'}</span>;
const Teams = ({ m }) => (
  <td><a className="match-cell" href={`/admin/matches?edit=${m.id}`}><Logo p={m.home_logo} />{m.home} <b>{m.status === 'result' ? `${m.home_score} – ${m.away_score}` : 'v'}</b> {m.away}<Logo p={m.away_logo} /></a>
    {m.visible ? null : <span className="badge">Hidden</span>}</td>
);

export default async function Matches({ searchParams: sp }) {
  await requireUser();
  let edit = null;
  if (sp.edit) edit = await one('SELECT * FROM matches WHERE id=$1', [parseInt(sp.edit, 10) || 0]);
  if (sp.new) edit = { id: 0, status: sp.new === 'result' ? 'result' : 'upcoming', competition: 'FDH Bank Premiership', visible: 1 };
  if (edit) {
    const [teams, comps] = await Promise.all([
      q('SELECT id, name, logo FROM football_teams ORDER BY name'),
      q(`SELECT DISTINCT competition c FROM matches WHERE COALESCE(competition,'')<>''`),
    ]);
    const competitions = [...new Set(['FDH Bank Premiership', 'Friendly', ...comps.map((r) => r.c)])];
    return (
      <>
        <Note sp={sp} />
        <a className="back" href="/admin/matches">← All matches</a>
        <MatchForm key={edit.id} action={saveMatch} teams={teams.map((t) => ({ ...t, logo: src(t.logo) }))} competitions={competitions}
          match={{ ...edit, created_at: null, kickoff: edit.kickoff ? localInput(edit.kickoff) : '' }} />
        <p className="muted">Team not in the list? <a href="/admin/clubs">Add it under Football teams</a>.</p>
        {edit.id ? (
          <ConfirmForm action={deleteMatch} message="Delete this match? This can’t be undone." className="danger-zone">
            <input type="hidden" name="id" value={edit.id} /><button className="btn danger">Delete match</button>
          </ConfirmForm>
        ) : null}
      </>
    );
  }
  const rows = await q(MATCH_SQL + ' ORDER BY m.kickoff DESC');
  const todo = rows.filter((m) => m.status !== 'result').reverse(), done = rows.filter((m) => m.status === 'result');
  const now = Date.now();
  return (
    <>
      <h2 className="page-title">Matches</h2>
      <Note sp={sp} />
      <div className="toolbar"><p className="muted">Upcoming games and results shown on the Matches page.</p>
        <span><a className="btn" href="/admin/matches?new=1">+ Add match</a> <a className="btn" href="/admin/matches?new=result">+ Add result</a></span></div>
      <section className="box">
        <div className="box-head"><h2>Upcoming</h2></div>
        <table className="tbl"><tbody>
          {todo.map((m) => (
            <tr key={m.id}><Teams m={m} />
              <td>{fmtDate(m.kickoff, true)}{m.status === 'postponed' ? <span className="badge">Postponed</span> : new Date(m.kickoff) < now ? <span className="badge">Add the score</span> : null}</td>
              <td className="right"><form action={saveResult} className="score-form"><input type="hidden" name="id" value={m.id} />
                <input name="home_score" type="number" min="0" max="99" required aria-label={`${m.home} goals`} /> – <input name="away_score" type="number" min="0" max="99" required aria-label={`${m.away} goals`} />
                <SaveBtn className="ghost">Save result</SaveBtn></form></td></tr>
          ))}
          {!todo.length ? <tr><td className="muted pad">No upcoming matches. Add the next game above.</td></tr> : null}
        </tbody></table>
      </section>
      <section className="box">
        <div className="box-head"><h2>Results</h2></div>
        <table className="tbl"><tbody>
          {done.map((m) => <tr key={m.id}><Teams m={m} /><td>{fmtDate(m.kickoff, true)}</td><td className="right"><a className="ghost" href={`/admin/matches?edit=${m.id}`}>Edit</a></td></tr>)}
          {!done.length ? <tr><td className="muted pad">No results yet.</td></tr> : null}
        </tbody></table>
      </section>
    </>
  );
}
