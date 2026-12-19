import { requireUser } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { POSITIONS, KINDS, initials, src, thisYear } from '@/lib/site';
import { savePlayer, deletePlayer, togglePlayer, addVideo, deleteVideo } from '../../actions';
import { ConfirmForm } from '@/components/AdminBits';
import ClientForm from '@/components/ClientForm';
import VideoAdd from '@/components/VideoAdd';
import Note from '@/components/Note';

export const metadata = { title: 'Clients' };
export const maxDuration = 60; // leaves time for social posts

export default async function Players({ searchParams: sp }) {
  await requireUser();
  let edit = null;
  if (sp.edit) edit = await one('SELECT * FROM players WHERE id=$1', [parseInt(sp.edit, 10) || 0]);
  if (sp.new) edit = { id: 0, kind: Object.hasOwn(KINDS, sp.new) ? sp.new : 'player', name: '', position: '', club: '', nationality: 'Malawi', birth_year: '', foot: '', bio: '', video_url: '', featured: 0, visible: 1, sort: 0, photo: '' };
  if (edit) {
    const [teams, videos] = await Promise.all([q('SELECT name FROM football_teams ORDER BY name'), q('SELECT * FROM client_videos WHERE client_id=$1 ORDER BY id DESC', [edit.id])]);
    return (
      <>
        <Note sp={sp} />
        <a className="back" href="/admin/players">← All clients</a>
        <ClientForm key={edit.id} action={savePlayer} client={edit} photo={src(edit.photo)} initials={edit.name ? initials(edit.name) : '+'} positions={POSITIONS} maxYear={thisYear()} teams={teams.map((t) => t.name)} />
        {edit.id ? (
          <section className="box">
            <div className="box-head"><h2>Videos</h2></div>
            {videos.length ? <table className="tbl"><tbody>{videos.map((v) => (
              <tr key={v.id}><td><a href={v.url} target="_blank" rel="noopener">{v.title || 'Video'}</a></td>
                <td className="right"><ConfirmForm action={deleteVideo} message="Remove this video?" className="inline"><input type="hidden" name="id" value={v.id} /><button className="ghost danger-text">Remove</button></ConfirmForm></td></tr>
            ))}</tbody></table> : null}
            <VideoAdd key={videos.length} action={addVideo} clientId={edit.id} canUpload={!!process.env.BLOB_READ_WRITE_TOKEN} />
          </section>
        ) : <p className="muted">Save first, then open the client again to add videos.</p>}
        {edit.id ? (
          <ConfirmForm action={deletePlayer} message={`Delete ${edit.name}? This can’t be undone.`} className="danger-zone">
            <input type="hidden" name="id" value={edit.id} /><button className="btn danger">Delete {edit.kind}</button>
          </ConfirmForm>
        ) : null}
      </>
    );
  }
  const search = String(sp.q || '').trim();
  const kind = Object.hasOwn(KINDS, sp.kind || '') ? sp.kind : '';
  const rows = await q(`SELECT * FROM players WHERE name ILIKE $1 AND ($2='' OR kind=$2) ORDER BY sort, name`, [`%${search}%`, kind]);
  return (
    <>
      <h2 className="page-title">Clients</h2>
      <Note sp={sp} />
      <div className="toolbar">
        <form className="search"><input name="q" defaultValue={search} placeholder="Search clients" />
          <select name="kind" defaultValue={kind} aria-label="Client type"><option value="">All types</option><option value="player">Players</option><option value="coach">Coaches</option><option value="club">Clubs</option></select><button className="ghost">Search</button></form>
        <span><a className="btn" href="/admin/players?new=player">+ Add player</a> <a className="btn" href="/admin/players?new=club">+ Add club</a></span>
      </div>
      <section className="box">
        <table className="tbl">
          <thead><tr><th>Name</th><th>Type</th><th>Position</th><th>Club / town</th><th>Age</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="who-cell"><span className="avatar">{p.photo ? <img src={src(p.photo)} alt="" /> : initials(p.name)}</span>
                  <a href={`?edit=${p.id}`}>{p.name}</a>{p.featured ? <> <span className="badge">Featured</span></> : null}</td>
                <td>{KINDS[p.kind]}</td><td>{p.kind === 'player' ? p.position || '—' : '—'}</td><td>{(p.kind === 'club' ? p.location : p.club) || '—'}</td><td>{p.birth_year ? thisYear() - p.birth_year : '—'}</td>
                <td><form action={togglePlayer} className="inline"><input type="hidden" name="id" value={p.id} /><button className={`status ${p.visible ? 'on' : 'off'}`} title={`Click to ${p.visible ? 'hide' : 'show'}`}>{p.visible ? 'Visible' : 'Hidden'}</button></form></td>
                <td className="right"><a className="ghost" href={`?edit=${p.id}`}>Edit</a> <a className="ghost" href={`/players/${p.slug}`} target="_blank">View</a></td>
              </tr>
            ))}
            {!rows.length ? <tr><td colSpan={7} className="muted pad">No clients found.</td></tr> : null}
          </tbody>
        </table>
      </section>
    </>
  );
}
