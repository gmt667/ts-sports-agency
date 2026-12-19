'use client';
import { useState } from 'react';
import { PhotoPick, SaveBtn } from '@/components/AdminBits';

const KINDS = [['player', 'Player'], ['coach', 'Coach'], ['club', 'Club']];

/** Add / edit form for a client. The fields change with the chosen type; the ones that don't apply are not sent. */
export default function ClientForm({ action, client: c, photo, initials, positions, maxYear, teams }) {
  const [kind, setKind] = useState(c.kind);
  const club = kind === 'club';
  return (
    <form className="box form-grid" action={action}>
      <input type="hidden" name="id" value={c.id} />
      <div className="photo-col">
        <PhotoPick className={`photo-drop ${club ? 'club-logo' : 'tall'}`} current={photo} initials={initials} label={club ? 'Upload logo' : 'Upload photo'} />
        <p className="hint">{club ? 'Use the club’s logo or badge.' : 'Portrait photos work best.'} JPG, PNG or WebP. Large photos are made smaller for you.</p>
        {c.photo ? <label className="check"><input type="checkbox" name="remove_photo" /> Remove current {club ? 'logo' : 'photo'}</label> : null}
      </div>
      <div className="fields">
        <label className="full">Client type<select name="kind" value={kind} onChange={(e) => setKind(e.target.value)}>{KINDS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
        <label className="full">{club ? 'Club name' : 'Full name'} *<input name="name" required defaultValue={c.name} /></label>
        {kind === 'player' ? <label>Position<select name="position" defaultValue={c.position || ''}><option value="">Not set</option>{positions.map((p) => <option key={p}>{p}</option>)}</select></label> : null}
        {club ? (
          <>
            <label>League<input name="league" defaultValue={c.league || ''} placeholder="e.g. TNM Super League" /></label>
            <label>Town or city<input name="location" defaultValue={c.location || ''} placeholder="e.g. Lilongwe" /></label>
            <label>Club website<input name="website" defaultValue={c.website || ''} placeholder="Website or Facebook page" /></label>
          </>
        ) : <label>Current club<input name="club" list="teams" defaultValue={c.club || ''} placeholder="Select a team or type a name" /><datalist id="teams">{teams.map((t) => <option key={t} value={t} />)}</datalist></label>}
        <label>{club ? 'Country' : 'Nationality'}<input name="nationality" defaultValue={c.nationality || ''} /></label>
        {!club ? <label>Year of birth<input name="birth_year" type="number" min="1950" max={maxYear} defaultValue={c.birth_year || ''} /></label> : null}
        {kind === 'player' ? <label>Preferred foot<select name="foot" defaultValue={c.foot || ''}><option value="">Not set</option>{['Right', 'Left', 'Both'].map((f) => <option key={f}>{f}</option>)}</select></label> : null}
        <label>Display order<input name="sort" type="number" defaultValue={c.sort || 0} /><span className="hint">Lower numbers show first.</span></label>
        <label className="full">{club ? 'Video link' : 'Highlights video link'}<input name="video_url" type="url" defaultValue={c.video_url || ''} placeholder="YouTube link plays on the profile; other links show a button" /></label>
        <label className="full">{club ? 'About the club' : 'Profile / bio'}<textarea name="bio" rows={6} defaultValue={c.bio || ''} placeholder={club ? 'History, honours, what the club is looking for…' : 'Playing style, achievements, career history…'} /></label>
        <div className="full checks">
          <label className="check"><input type="checkbox" name="visible" defaultChecked={!!c.visible} /> Show on website</label>
          <label className="check"><input type="checkbox" name="featured" defaultChecked={!!c.featured} /> Featured on the home page</label>
          <label className="check"><input type="checkbox" name="social" /> Also post to social media</label>
        </div>
        <div className="full actions"><SaveBtn>Save {kind}</SaveBtn><a className="ghost" href="/admin/players">Cancel</a></div>
      </div>
    </form>
  );
}
