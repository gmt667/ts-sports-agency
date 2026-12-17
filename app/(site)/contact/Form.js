'use client';
import { useFormState, useFormStatus } from 'react-dom';
import { sendEnquiry } from './actions';

const TYPES = { player: 'Player looking for representation', club: 'Club or scout', parent: 'Parent or guardian', other: 'Other' };

function Submit() {
  const { pending } = useFormStatus();
  return <button className="btn" type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send enquiry'}</button>;
}

export default function ContactForm({ initial }) {
  const [state, action] = useFormState(sendEnquiry, { errors: [], sent: false, values: initial });
  const v = state.values;
  return (
    <div className="form panel" id="form">
      <h3>Send an enquiry</h3>
      <p>We read every message and reply by phone or email.</p>
      {state.sent ? <div className="alert" role="status">Thank you. Your enquiry has been sent and an agent will be in touch soon.</div> : null}
      {state.errors.length ? <div className="alert err" role="alert">{state.errors.map((e, i) => <span key={i}>{e}<br /></span>)}</div> : null}
      <form action={action} key={state.sent ? 'sent' : 'form'}>
        <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <div className="two">
          <label>Full name<input name="name" required maxLength={120} autoComplete="name" defaultValue={v.name} /></label>
          <label>Phone<input name="phone" type="tel" maxLength={40} autoComplete="tel" placeholder="+265" defaultValue={v.phone} /></label>
        </div>
        <label>Email<input name="email" type="email" maxLength={160} autoComplete="email" defaultValue={v.email} /></label>
        <label>I am a
          <select name="type" defaultValue={v.type}>{Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
        </label>
        <label>Message<textarea name="message" required maxLength={4000} placeholder="Tell us about yourself or the player you’re interested in" defaultValue={v.message} /></label>
        <Submit />
      </form>
    </div>
  );
}
