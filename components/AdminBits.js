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

/** A photo picker that shows the chosen picture straight away. */
export function PhotoPick({ name = 'photo', current, initials, className = 'photo-drop', multiple = false, label = 'Upload photo', accept = 'image/jpeg,image/png,image/webp', required }) {
  const [url, setUrl] = useState(current || '');
  return (
    <>
      {!multiple ? (
        <div className={className}>
          {url ? <img src={url} alt="" /> : <span className="ph-init">{initials || '+'}</span>}
        </div>
      ) : null}
      <label className="file">{label}
        <input type="file" name={name} accept={accept} multiple={multiple} required={required}
          onChange={(e) => { const f = e.target.files && e.target.files[0]; if (f && !multiple) setUrl(URL.createObjectURL(f)); }} />
      </label>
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
