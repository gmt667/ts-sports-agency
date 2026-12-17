import { q, one } from '@/lib/db';
import { POSITIONS, initials, src, thisYear } from '@/lib/site';
import { savePlayer, deletePlayer, togglePlayer } from '../../actions';
import { PhotoPick, ConfirmForm } from '@/components/AdminBits';
import Note from '@/components/Note';

export const metadata = { title: 'Players' };

export default async function Players({ searchParams: sp }) {
  let edit = null;
  if (sp.edit) edit = await one('SELECT * FROM players WHERE id=$1', [parseInt(sp.edit, 10) || 0]);
  if (sp.new) edit = { id: 0, name: '', position: '', club: '', nationality: 'Malawi', birth_year: '', foot: '', bio: '', video_url: '', featured: 0, visible: 1, sort: 0, photo: '' };
  if (edit) {
    return (
      <>
        <Note sp={sp} />
        <a className="back" href="/admin/players">← All players</a>
        <form className="box form-grid" action={savePlayer}>
          <input type="hidden" name="id" value={edit.id} />
          <div className="photo-col">
            <PhotoPick className="photo-drop tall" current={src(edit.photo)} initials={edit.name ? initials(edit.name) : '+'} />
            <p className="hint">Portrait photos work best. JPG, PNG or WebP, up to 4 MB.</p>
            {edit.photo ? <label className="check"><input type="checkbox" name="remove_photo" /> Remove current photo</label> : null}
          </div>
          <div className="fields">
            <label className="full">Full name *<input name="name" required defaultValue={edit.name} /></label>
            <label>Position<select name="position" defaultValue={edit.position || ''}><option value="">Not set</option>{POSITIONS.map((p) => <option key={p}>{p}</option>)}</select></label>
            <label>Current club<input name="club" defaultValue={edit.club || ''} placeholder="e.g. Silver Strikers" /></label>
            <label>Nationality<input name="nationality" defaultValue={edit.nationality || ''} /></label>
            <label>Year of birth<input name="birth_year" type="number" min="1950" max={thisYear()} defaultValue={edit.birth_year || ''} /></label>
            <label>Preferred foot<select name="foot" defaultValue={edit.foot || ''}><option value="">Not set</option>{['Right', 'Left', 'Both'].map((f) => <option key={f}>{f}</option>)}</select></label>
            <label>Display order<input name="sort" type="number" defaultValue={edit.sort || 0} /><span className="hint">Lower numbers show first.</span></label>
            <label className="full">Highlights video link<input name="video_url" type="url" defaultValue={edit.video_url || ''} placeholder="YouTube link plays on the profile; other links show a button" /></label>
            <label className="full">Profile / bio<textarea name="bio" rows={6} defaultValue={edit.bio || ''} placeholder="Playing style, achievements, career history…" /></label>
            <div className="full checks">
              <label className="check"><input type="checkbox" name="visible" defaultChecked={!!edit.visible} /> Show on website</label>
              <label className="check"><input type="checkbox" name="featured" defaultChecked={!!edit.featured} /> Featured on the home page</label>
            </div>
            <div className="full actions"><button className="btn">Save player</button><a className="ghost" href="/admin/players">Cancel</a></div>
          </div>
        </form>
        {edit.id ? (
          <ConfirmForm action={deletePlayer} message={`Delete ${edit.name}? This can’t be undone.`} className="danger-zone">
            <input type="hidden" name="id" value={edit.id} /><button className="btn danger">Delete player</button>
          </ConfirmForm>
        ) : null}
      </>
    );
  }
  const search = String(sp.q || '').trim();
  const rows = await q('SELECT * FROM players WHERE name ILIKE $1 ORDER BY sort, name', [`%${search}%`]);
  return (
    <>
      <h2 className="page-title">Players</h2>
      <Note sp={sp} />
      <div className="toolbar">
        <form className="search"><input name="q" defaultValue={search} placeholder="Search players" /><button className="ghost">Search</button></form>
        <a className="btn" href="/admin/players?new=1">+ Add player</a>
      </div>
      <section className="box">
        <table className="tbl">
          <thead><tr><th>Name</th><th>Position</th><th>Club</th><th>Age</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="who-cell"><span className="avatar">{p.photo ? <img src={src(p.photo)} alt="" /> : initials(p.name)}</span>
                  <a href={`?edit=${p.id}`}>{p.name}</a>{p.featured ? <> <span className="badge">Featured</span></> : null}</td>
                <td>{p.position || '—'}</td><td>{p.club || '—'}</td><td>{p.birth_year ? thisYear() - p.birth_year : '—'}</td>
                <td><form action={togglePlayer} className="inline"><input type="hidden" name="id" value={p.id} /><button className={`status ${p.visible ? 'on' : 'off'}`} title={`Click to ${p.visible ? 'hide' : 'show'}`}>{p.visible ? 'Visible' : 'Hidden'}</button></form></td>
                <td className="right"><a className="ghost" href={`?edit=${p.id}`}>Edit</a> <a className="ghost" href={`/players/${p.slug}`} target="_blank">View</a></td>
              </tr>
            ))}
            {!rows.length ? <tr><td colSpan={6} className="muted pad">No players found.</td></tr> : null}
          </tbody>
        </table>
      </section>
    </>
  );
}
