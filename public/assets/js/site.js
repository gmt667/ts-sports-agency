// Mobile menu
const btn = document.querySelector('.menu-btn'), nav = document.querySelector('nav.main');
if (btn) btn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  btn.setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
});

// Clients: search + position / type filter
const roster = document.getElementById('roster');
if (roster) {
  const q = document.getElementById('q'), count = document.getElementById('count'), empty = document.getElementById('empty');
  const chips = document.querySelectorAll('.chip');
  let pos = '';
  const apply = () => {
    const term = q.value.trim().toLowerCase(); let n = 0;
    roster.querySelectorAll('.card').forEach(c => {
      const ok = c.dataset.name.includes(term) && (!pos || c.dataset.pos === pos);
      c.hidden = !ok; n += ok;
    });
    roster.querySelectorAll('.roster-group').forEach(g => { g.hidden = !g.querySelector('.card:not([hidden])'); });
    count.textContent = `${n} ${n === 1 ? (roster.dataset.word || 'client') : (roster.dataset.words || 'clients')}`;
    empty.style.display = n ? 'none' : 'block';
  };
  q.addEventListener('input', apply);
  chips.forEach(ch => ch.addEventListener('click', () => {
    chips.forEach(c => c.setAttribute('aria-pressed', 'false'));
    ch.setAttribute('aria-pressed', 'true'); pos = ch.dataset.pos; apply();
  }));
  apply();
}

// Gallery lightbox
const lb = document.getElementById('lightbox');
if (lb) {
  const items = [...document.querySelectorAll('.gallery a')];
  const img = lb.querySelector('img'), cap = lb.querySelector('figcaption');
  let i = 0;
  const show = k => { i = (k + items.length) % items.length; img.src = items[i].href; img.alt = items[i].dataset.caption || ''; cap.textContent = items[i].dataset.caption || ''; };
  items.forEach((a, k) => a.addEventListener('click', ev => { ev.preventDefault(); show(k); lb.showModal(); }));
  lb.querySelector('.lb-prev').onclick = () => show(i - 1);
  lb.querySelector('.lb-next').onclick = () => show(i + 1);
  lb.querySelector('.lb-close').onclick = () => lb.close();
  lb.addEventListener('click', ev => { if (ev.target === lb) lb.close(); });
  document.addEventListener('keydown', ev => { if (!lb.open) return; if (ev.key === 'ArrowLeft') show(i - 1); if (ev.key === 'ArrowRight') show(i + 1); });
}
