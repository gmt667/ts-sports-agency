(function(){
  window.__mo = 1;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var $$ = function(s, c){ return Array.prototype.slice.call((c||document).querySelectorAll(s)); };
  if (reduce) { root.classList.remove('mo'); return; }

  /* 1. Mark what should reveal as it scrolls into view, with a small stagger inside each group */
  var groups = [
    ['.section-head', null], ['.kicker', null],
    ['.stats', null],
    ['.split .media', 'left'], ['.split > div:not(.media)', 'right'],
    ['.featured .card', 'zoom'], ['.roster .card', 'zoom'],
    ['.grid-3 .link-card', null], ['.svc-grid .svc', null],
    ['.principles > div', null], ['.steps li', null],
    ['.team .person', null], ['.fifa-box', 'right'],
    ['.contact-grid > div', null], ['.who > div', null], ['.c-item', 'left'],
    ['.gallery a', 'zoom'], ['.cta-band .wrap', null], ['.profile > div', null], ['.empty-state', null]
  ];
  groups.forEach(function(g){
    $$(g[0]).forEach(function(el, i){
      if (el.closest('.hero')) return;
      el.setAttribute('data-rv', g[1] || '');
      el.style.setProperty('--d', Math.min(i % 8, 7));
    });
  });
  /* the grid of all clients can be long: only the first screens animate, filtering brings its own pop */
  $$('.roster .card').forEach(function(el, i){ if (i > 11) el.removeAttribute('data-rv'); });

  /* 2. Split big page titles into rising words */
  $$('.page-hero h1, .split h2, .cta-band h2').forEach(function(h){
    if (h.querySelector('.w')) return;
    var n = 0;
    (function walk(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(c){
        if (c.nodeType === 3) {
          var parts = c.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function(p){
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            var i = document.createElement('i'); i.textContent = p; i.style.setProperty('--i', n++);
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
      });
    })(h);
    h.classList.add('words'); h.setAttribute('data-wd', '1');
  });

  /* 3. Count up the numbers in the stats row */
  function countUp(el){
    var m = el.textContent.match(/^(\d+)(.*)$/); if (!m) return;
    var end = parseInt(m[1], 10), tail = m[2], t0 = null, dur = 1400;
    if (!end) return;
    el.textContent = '0' + tail;
    function step(t){ if (!t0) t0 = t; var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(end * e) + tail; if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }

  /* 4. One observer for everything */
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if (!en.isIntersecting) return;
      var el = en.target; el.classList.add('in'); io.unobserve(el);
      if (el.classList.contains('stats')) $$('b', el).forEach(countUp);
    });
  }, { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  $$('[data-rv], .words, .kicker, .stats').forEach(function(el){ io.observe(el); });

  /* 5. Scroll progress bar, header state, gentle parallax */
  var bar = document.createElement('div'); bar.className = 'scroll-bar'; document.body.appendChild(bar);
  var header = document.querySelector('header.site');
  var bgs = $$('.hero .bg, .page-hero .bg, .cta-band .bg');
  var suns = $$('.hero-sun, .page-sun');
  var ticking = false;
  function frame(){
    ticking = false;
    var y = window.pageYOffset, h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(y / h, 1) : 0) + ')';
    if (header) header.classList.toggle('scrolled', y > 30);
    bgs.forEach(function(b){
      var r = b.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      b.style.transform = 'translate3d(0,' + (r.top * -0.18).toFixed(1) + 'px,0) scale(1.12)';
    });
    suns.forEach(function(s){
      var r = s.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      s.style.marginTop = (r.top * 0.12).toFixed(1) + 'px';
    });
  }
  function onScroll(){ if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); frame();

  /* 6. 3D tilt on cards for mouse users */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('a.card, .person').forEach(function(c){
      c.classList.add('tilt');
      c.addEventListener('pointermove', function(e){
        var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transition = 'transform .08s linear, border-color .2s, box-shadow .35s';
        c.style.transform = 'perspective(800px) rotateY(' + (x * 8).toFixed(2) + 'deg) rotateX(' + (-y * 8).toFixed(2) + 'deg) translateY(-6px)';
      });
      c.addEventListener('pointerleave', function(){ c.style.transition = ''; c.style.transform = ''; });
    });
  }
})();
