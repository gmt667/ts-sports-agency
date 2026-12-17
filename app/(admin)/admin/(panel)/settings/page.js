import { getSettings, src } from '@/lib/site';
import { SETTING_FIELDS, SETTING_IMAGES } from '@/lib/settingsMeta';
import { saveSettings } from '../../actions';
import { PhotoPick } from '@/components/AdminBits';
import Note from '@/components/Note';

export const metadata = { title: 'Site settings' };

export default async function Settings({ searchParams }) {
  const S = await getSettings();
  return (
    <>
      <h2 className="page-title">Site settings</h2>
      <Note sp={searchParams} />
      <form action={saveSettings}>
        {Object.entries(SETTING_FIELDS).map(([title, fields]) => (
          <section className="box" key={title}>
            <div className="box-head"><h2>{title}</h2></div>
            <div className="fields pad">
              {Object.entries(fields).map(([k, [label, type]]) => (
                <label key={k} className={type === 'textarea' ? 'full' : ''}>{label}
                  {type === 'textarea'
                    ? <textarea name={k} rows={['about_story', 'principles', 'steps'].includes(k) ? 7 : 3} defaultValue={S[k] || ''} />
                    : <input name={k} type={type === 'input' ? 'text' : type} defaultValue={S[k] || ''} />}
                </label>
              ))}
            </div>
          </section>
        ))}
        <section className="box" id="images">
          <div className="box-head"><h2>Logo and page photos</h2></div>
          <div className="img-grid pad">
            {Object.entries(SETTING_IMAGES).map(([k, label]) => (
              <div className="img-set" key={k}>
                <PhotoPick name={k} className={`photo-drop wide${k === 'logo' ? ' logo-bg' : ''}`} current={src(S[k])} initials="No image" label="Replace" />
                <strong>{label}</strong>
                {k === 'logo' && S.logo ? <label className="check"><input type="checkbox" name="remove_logo" /> Go back to the standard TS Sports crest logo</label> : null}
              </div>
            ))}
          </div>
        </section>
        <div className="sticky-save"><button className="btn">Save all settings</button></div>
      </form>
    </>
  );
}
