'use client';
import { usePathname } from 'next/navigation';

export default function AdminNav({ menu, unread }) {
  const path = usePathname() || '';
  const on = (h) => (h === '/admin' ? path === '/admin' : path.startsWith(h));
  return (
    <nav>{menu.map(([h, label, d]) => (
      <a key={h} href={h} className={on(h) ? 'on' : undefined}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={d} /></svg>{label}
        {h === '/admin/enquiries' && unread ? <b className="pill">{unread}</b> : null}
      </a>
    ))}</nav>
  );
}
