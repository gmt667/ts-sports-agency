'use client';
import { useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { login } from '@/app/(admin)/admin/actions';

/** A form that asks "are you sure?" before it submits. */
export function ConfirmForm({ message, children, ...rest }) {
  return <form {...rest} onSubmit={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</form>;
}
export function ConfirmButton({ message, children, ...rest }) {
  return <button {...rest} onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}>{children}</button>;
}

// Vercel rejects any request over about 4.5 MB before our code runs, so photos are shrunk in the browser first.
const REQUEST_MAX = 3.6 * 1024 * 1024, PHOTO_MAX = 900 * 1024; // the settings form can send four photos at once

async function shrink(file, max) {
  if (file.size <= max) return file;
  const bmp = await createImageBitmap(file);
  // PNG keeps a logo's transparent background; JPEG is the fallback when the PNG stays too big
  for (const type of file.type === 'image/png' ? ['image/png', 'image/jpeg'] : ['image/jpeg']) {
    for (const [side, quality] of [[2200, 0.85], [1600, 0.85], [1200, 0.8], [800, 0.6]]) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
      const x = c.getContext('2d');
      if (type === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); }
      x.drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, type, quality));
      if (blob && blob.size <= max) return new File([blob], file.name.replace(/\.\w+$/, '') + (type === 'image/png' ? '.png' : '.jpg'), { type });
    }
  }
  throw new Error('too big');
}

/** A photo picker that shows the chosen picture straight away and shrinks big photos before they are sent. */
export function PhotoPick({ name = 'photo', current, initials, className = 'photo-drop', multiple = false, label = 'Upload photo', accept = 'image/jpeg,image/png,image/webp', required }) {
  const [url, setUrl] = useState(current || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function pick(e) {
    const input = e.target, files = [...input.files];
    setErr('');
    if (!files.length) { if (!multiple) setUrl(current || ''); return; }
    setBusy(true);
    input.setCustomValidity('Still preparing the photo. Try again in a moment.'); // holds back Save until ready
    const out = new DataTransfer(), bad = [], max = Math.min(PHOTO_MAX, REQUEST_MAX / files.length);
    for (const f of files) { try { out.items.add(await shrink(f, max)); } catch { bad.push(f.name); } }
    input.files = out.files;
    input.setCustomValidity('');
    setBusy(false);
    if (bad.length) setErr(`Could not use ${bad.join(', ')}. Choose a JPG, PNG or WebP photo${multiple ? ', or fewer at once' : ''}.`);
    if (!multiple) setUrl(out.files[0] ? URL.createObjectURL(out.files[0]) : current || '');
  }
  return (
    <>
      {!multiple ? (
        <div className={className}>
          {url ? <img src={url} alt="" /> : <span className="ph-init">{initials || '+'}</span>}
        </div>
      ) : null}
      <label className="file">{busy ? 'Preparing photo…' : label}
        <input type="file" name={name} accept={accept} multiple={multiple} required={required} onChange={pick} />
      </label>
      {err ? <p className="note err" role="alert">{err}</p> : null}
    </>
  );
}

function Go() { const { pending } = useFormStatus(); return <button className="btn wide" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>; }
export function LoginForm() {
  const [state, action] = useFormState(login, { error: '' });
  return (
    <form action={action} autoComplete="on">
      <h1>Sign in</h1>
      <p className="muted">Manage players, team, gallery and enquiries.</p>
      {state?.error ? <div className="note err" role="alert">{state.error}</div> : null}
      <label>Username<input name="username" required autoFocus autoComplete="username" /></label>
      <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
      <Go />
      <a className="muted small" href="/">← Back to the website</a>
    </form>
  );
}
export function SaveBtn({ children = 'Save', className = 'btn' }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{pending ? 'Saving…' : children}</button>;
}
