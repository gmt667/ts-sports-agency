import { requireUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { ICON_KEYS } from '@/lib/site';
import { Icon } from '@/lib/ui';
import { saveService, deleteService } from '../../actions';
import { ConfirmButton } from '@/components/AdminBits';
import Note from '@/components/Note';

export const metadata = { title: 'Services' };

export default async function Services({ searchParams }) {
  await requireUser();
  const rows = await q('SELECT * FROM services ORDER BY sort,id');
  rows.push({ id: 0, title: '', description: '', icon: 'pen', sort: rows.length + 1, visible: 1 });
  return (
    <>
      <h2 className="page-title">Services</h2>
      <Note sp={searchParams} />
      <p className="muted lead">Shown on the Services page and in the scrolling strip on the home page. The last row adds a new service.</p>
      <section className="box">
        {rows.map((s) => (
          <form className="svc-row" action={saveService} key={s.id}>
            <input type="hidden" name="id" value={s.id} />
            <span className="svc-ico"><Icon k={s.icon} className="i" /></span>
            <div className="svc-fields">
              <input name="title" defaultValue={s.title} placeholder={s.id ? '' : 'New service name'} required={!!s.id} aria-label="Service name" />
              <textarea name="description" rows={2} aria-label="Description" placeholder="Short description" defaultValue={s.description || ''} />
            </div>
            <div className="svc-meta">
              <label>Icon<select name="icon" defaultValue={s.icon}>{ICON_KEYS.map((k) => <option key={k}>{k}</option>)}</select></label>
              <label>Order<input type="number" name="sort" defaultValue={s.sort || 0} /></label>
              <label className="check"><input type="checkbox" name="visible" defaultChecked={!!s.visible} /> Visible</label>
            </div>
            <div className="actions col"><button className="btn sm">{s.id ? 'Save' : 'Add'}</button>
              {s.id ? <ConfirmButton className="ghost danger-text" formAction={deleteService} formNoValidate message="Remove this service?">Remove</ConfirmButton> : null}</div>
          </form>
        ))}
      </section>
    </>
  );
}
