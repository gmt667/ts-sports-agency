import { requireUser } from '@/lib/auth';
import { getSettings, src } from '@/lib/site';
import { getSocial, tokenHint } from '@/lib/social';
import { SETTING_FIELDS, SETTING_IMAGES, SOCIAL_FIELDS } from '@/lib/settingsMeta';
import { saveSettings, saveSocial, testSocial } from '../../actions';
import { PhotoPick, ConfirmForm, SaveBtn } from '@/components/AdminBits';
import Note from '@/components/Note';

export const metadata = { title: 'Site settings' };
export const maxDuration = 60; // leaves time for a test post

export default async function Settings({ searchParams }) {
  await requireUser();
  const S = await getSettings(), social = await getSocial();
  // Only a hint of the token goes to the page
  const saved = { social_fb_page_id: social.pageId, social_ig_id: social.igId, social_webhook_url: social.webhook }, hint = tokenHint(social.token);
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
      <section className="box" id="social">
        <div className="box-head"><h2>Social posting</h2><a href="/admin/social">View social posts</a></div>
        <form action={saveSocial} className="fields pad" autoComplete="off">
          <p className="muted full">Gallery photos and clients are posted only when you tick “Also post to social media”.</p>
          {Object.entries(SOCIAL_FIELDS).map(([k, [label, help]]) => (
            <label key={k}>{label}
              {k === 'social_fb_token'
                ? <input name={k} type="password" autoComplete="new-password" placeholder={hint ? `Saved: ${hint}` : 'Not set'} />
                : <input name={k} type={k === 'social_webhook_url' ? 'url' : 'text'} inputMode={k === 'social_webhook_url' ? undefined : 'numeric'} defaultValue={saved[k]} />}
              <span className="hint">{help}</span>
            </label>
          ))}
          {hint ? <label className="check full"><input type="checkbox" name="remove_token" /> Remove the saved token</label> : null}
          <div className="full actions"><SaveBtn>Save social posting</SaveBtn></div>
        </form>
        <ConfirmForm action={testSocial} message="This publishes a real test post on every account you have set up. Continue?" className="social-test">
          <SaveBtn className="ghost">Send a test post</SaveBtn><span className="hint">Uses the saved details, so save first. You can delete the post afterwards on each platform.</span>
        </ConfirmForm>
      </section>
    </>
  );
}
