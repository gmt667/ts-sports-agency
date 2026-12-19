import { requireUser } from '@/lib/auth';
import { q, one } from '@/lib/db';
import { tel, wa, fmtDate } from '@/lib/site';
import { enquiryAction } from '../../actions';
import { ConfirmButton } from '@/components/AdminBits';
import Note from '@/components/Note';

export const metadata = { title: 'Enquiries' };

const Hidden = ({ id, d }) => <><input type="hidden" name="id" value={id} /><input type="hidden" name="do" value={d} /></>;

export default async function Enquiries({ searchParams: sp }) {
  await requireUser();
  if (sp.view) {
    const r = await one('SELECT * FROM enquiries WHERE id=$1', [parseInt(sp.view, 10) || 0]);
    if (r) {
      await q('UPDATE enquiries SET is_read=1 WHERE id=$1', [r.id]);
      return (
        <>
          <a className="back" href="/admin/enquiries">← All enquiries</a>
          <section className="box message">
            <dl className="meta">
              <div><dt>Name</dt><dd>{r.name}</dd></div><div><dt>Type</dt><dd>{r.type}</dd></div>
              <div><dt>Phone</dt><dd>{r.phone ? <a href={tel(r.phone)}>{r.phone}</a> : '—'}</dd></div>
              <div><dt>Email</dt><dd>{r.email ? <a href={`mailto:${r.email}`}>{r.email}</a> : '—'}</dd></div>
              <div><dt>Received</dt><dd>{fmtDate(r.created_at, true)}</dd></div>
            </dl>
            <div className="body" style={{ whiteSpace: 'pre-line' }}>{r.message}</div>
            <div className="actions">
              {r.email ? <a className="btn" href={`mailto:${r.email}?subject=${encodeURIComponent('Re: your enquiry to TS Sports Agency')}`}>Reply by email</a> : null}
              {r.phone ? <a className="btn" href={wa(r.phone)} target="_blank" rel="noopener">Reply on WhatsApp</a> : null}
              <form action={enquiryAction} className="inline"><Hidden id={r.id} d="unread" /><button className="ghost">Mark as unread</button></form>
              <form action={enquiryAction} className="inline"><Hidden id={r.id} d="delete" /><ConfirmButton className="ghost danger-text" message="Delete this enquiry?">Delete</ConfirmButton></form>
            </div>
          </section>
        </>
      );
    }
  }
  const rows = await q('SELECT * FROM enquiries ORDER BY id DESC');
  return (
    <>
      <h2 className="page-title">Enquiries</h2>
      <Note sp={sp} />
      <div className="toolbar"><p className="muted">Messages sent from the website’s Contact page. Unread messages are highlighted.</p>
        {rows.length ? <form action={enquiryAction}><Hidden id="0" d="all_read" /><button className="ghost">Mark all as read</button></form> : null}</div>
      <section className="box">
        <table className="tbl">
          <thead><tr><th>From</th><th>Type</th><th>Contact</th><th>Message</th><th>Received</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={r.is_read ? '' : 'unread'}>
                <td><a href={`?view=${r.id}`}>{r.name}</a></td><td>{r.type}</td><td>{r.phone || r.email}</td>
                <td className="clip">{String(r.message).length > 70 ? String(r.message).slice(0, 70) + '…' : r.message}</td><td>{fmtDate(r.created_at)}</td>
              </tr>
            ))}
            {!rows.length ? <tr><td colSpan={5} className="muted pad">No enquiries yet.</td></tr> : null}
          </tbody>
        </table>
      </section>
    </>
  );
}
