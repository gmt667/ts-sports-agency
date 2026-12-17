'use client';
import { usePathname } from 'next/navigation';

export default function Nav({ items }) {
  const path = usePathname() || '/';
  const here = (h) => (h === '/' ? path === '/' : path === h || path.startsWith(h + '/'));
  return (
    <ul>
      {items.map(([h, label]) => <li key={h}><a href={h} aria-current={here(h) ? 'page' : undefined}>{label}</a></li>)}
      <li className="cta"><a href="/contact" aria-current={here('/contact') ? 'page' : undefined}>Contact us</a></li>
    </ul>
  );
}
