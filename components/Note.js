export default function Note({ sp }) {
  if (!sp?.msg) return null;
  return <div className={`note ${sp.t === 'err' ? 'err' : 'ok'}`}>{String(sp.msg).slice(0, 400)}</div>;
}
