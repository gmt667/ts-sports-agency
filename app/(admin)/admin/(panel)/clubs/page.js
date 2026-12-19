import { requireUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { initials, src } from '@/lib/site';
import { saveFootballTeam, deleteFootballTeam } from '../../actions';
import { PhotoPick, ConfirmButton, SaveBtn } from '@/components/AdminBits';
import Note from '@/components/Note';

export const metadata = { title: 'Football teams' };

export default async function FootballTeams({ searchParams }) {
  await requireUser();
  const rows = await q('SELECT * FROM football_teams ORDER BY name');
  rows.unshift({ id: 0, name: '', logo: '', league: '' });
  return (
    <>
      <h2 className="page-title">Football teams</h2>
      <Note sp={searchParams} />
      <p className="muted lead">These are the teams you can select when adding a match. The FDH Bank Premiership teams are already here. Use the first card to add any other team, such as a cup opponent or a club abroad.</p>
      <div className="cards">
        {rows.map((t) => (
          <form className="box member" action={saveFootballTeam} key={t.id || `new-${rows.length}`}>
            <input type="hidden" name="id" value={t.id} />
            <h3>{t.id ? t.name : 'Add a team'}</h3>
            <PhotoPick name="logo" className="photo-drop wide logo-bg" current={src(t.logo)} initials={t.name ? initials(t.name) : '+'} label={t.logo ? 'Replace logo' : 'Upload logo'} />
            <label>Team name<input name="name" defaultValue={t.name} required /></label>
            <label>League<input name="league" defaultValue={t.league || ''} placeholder="e.g. FDH Bank Premiership" /></label>
            <div className="actions"><SaveBtn>{t.id ? 'Save' : 'Add team'}</SaveBtn>
              {t.id ? <ConfirmButton className="ghost danger-text" formAction={deleteFootballTeam} formNoValidate message={`Remove ${t.name}?`}>Remove</ConfirmButton> : null}</div>
          </form>
        ))}
      </div>
    </>
  );
}
