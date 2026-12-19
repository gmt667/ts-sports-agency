import { requireUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { initials, src } from '@/lib/site';
import { saveTeam, deleteTeam } from '../../actions';
import { PhotoPick, ConfirmButton } from '@/components/AdminBits';
import Note from '@/components/Note';

export const metadata = { title: 'Team' };

export default async function Team({ searchParams }) {
  await requireUser();
  const rows = await q('SELECT * FROM team ORDER BY sort,id');
  rows.push({ id: 0, name: '', role: '', bio: '', photo: '', sort: rows.length + 1, visible: 1, x_name: '', x_url: '', facebook_url: '', instagram_url: '' });
  return (
    <>
      <h2 className="page-title">Team</h2>
      <Note sp={searchParams} />
      <p className="muted lead">These people appear in “Meet the team” on the About page. The last card adds a new person.</p>
      <div className="cards">
        {rows.map((t) => (
          <form className="box member" action={saveTeam} key={t.id}>
            <input type="hidden" name="id" value={t.id} />
            <h3>{t.id ? t.name : 'Add a team member'}</h3>
            <PhotoPick current={src(t.photo)} initials={t.name ? initials(t.name) : '+'} />
            {t.photo ? <label className="check"><input type="checkbox" name="remove_photo" /> Remove photo</label> : null}
            <label>Name<input name="name" defaultValue={t.name} required={!!t.id} /></label>
            <label>Role<input name="role" defaultValue={t.role || ''} placeholder="e.g. FIFA-licensed agent" /></label>
            <label>Short bio<textarea name="bio" rows={3} defaultValue={t.bio || ''} /></label>
            <details className="soc-fields" open={!!(t.x_url || t.x_name || t.facebook_url || t.instagram_url)}><summary>Social media (optional)</summary>
              <label>Name on X<input name="x_name" defaultValue={t.x_name || ''} placeholder="e.g. King Tau" /></label>
              <label>X profile link<input name="x_url" defaultValue={t.x_url || ''} placeholder="https://x.com/username" /></label>
              <label>Facebook profile link<input name="facebook_url" defaultValue={t.facebook_url || ''} /></label>
              <label>Instagram profile link<input name="instagram_url" defaultValue={t.instagram_url || ''} /></label>
            </details>
            <div className="row2"><label>Order<input type="number" name="sort" defaultValue={t.sort || 0} /></label>
              <label className="check"><input type="checkbox" name="visible" defaultChecked={!!t.visible} /> Visible</label></div>
            <div className="actions"><button className="btn">{t.id ? 'Save' : 'Add member'}</button>
              {t.id ? <ConfirmButton className="ghost danger-text" formAction={deleteTeam} formNoValidate message={`Remove ${t.name}?`}>Remove</ConfirmButton> : null}</div>
          </form>
        ))}
      </div>
    </>
  );
}
