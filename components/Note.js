export default function Note({ sp }) {
  if (!sp?.msg) return null;
  return <div className={`note ${['err', 'warn'].includes(sp.t) ? sp.t : 'ok'}`}>{String(sp.msg).slice(0, 700)}</div>;
}
