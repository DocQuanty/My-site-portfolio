/* Motion for the portfolio page: entrance, scroll reveal, sticky header,
   progress bar, pointer spotlight/tilt and scroll-through previews. */
(function () {
  var root = document.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = matchMedia('(hover: none)').matches;
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  root.classList.add('js');

  // Scrollbar width, so the full-bleed showcase band does not cause sideways scroll.
  function sbw() { root.style.setProperty('--sbw', (innerWidth - root.clientWidth) + 'px'); }
  sbw(); addEventListener('resize', sbw);

  // Showcase headline: words animate in when the band scrolls into view.
  $$('.sc-title > [data-lang]').forEach(function (g) { $$('.w', g).forEach(function (w, i) { w.style.setProperty('--i', i); }); });
  var title = document.querySelector('.sc-title');
  if (title) {
    if (reduced || !('IntersectionObserver' in window)) title.classList.add('is-in');
    else {
      var tio = new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { title.classList.add('is-in'); tio.disconnect(); countUp(); }
      }, { threshold: 0.4 });
      tio.observe(title);
    }
  }
  function countUp() {
    $$('[data-count]').forEach(function (el) {
      var target = +el.getAttribute('data-count'), t0 = null;
      requestAnimationFrame(function step(t) {
        if (t0 === null) t0 = t + 300;
        var p = Math.min(1, Math.max(0, (t - t0) / 1000));
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      });
    });
  }

  // Split hero headings into words for a staggered entrance.
  $$('[data-split]').forEach(function (h) {
    var words = h.textContent.trim().split(/\s+/);
    h.innerHTML = words.map(function (w, i) { return '<span class="w" style="--i:' + i + '">' + w + '</span>'; }).join(' ');
  });
  $$('.hero [data-enter]').forEach(function (el, i) { el.style.setProperty('--d', (250 + i * 110) + 'ms'); });
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('loaded'); }); });

  // Sticky header + progress bar.
  var top = document.querySelector('.top'), bar = document.querySelector('.progress'), ticking = false;
  function onScroll() {
    ticking = false;
    top.classList.toggle('is-scrolled', scrollY > 10);
    var max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Scroll reveal: only what starts below the fold, so nothing visible flickers.
  if (!reduced && 'IntersectionObserver' in window) {
    var targets = $$('section:not(.hero):not(.showcase) > h2, .now__grid > div, .card, .shot, .sc-eyebrow, .sc-lead, .sc-stats, .sc-more, .pubs li, .pubs > p, .contact > p')
      .filter(function (el) { return el.getBoundingClientRect().top > innerHeight * 0.9; });
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.style.setProperty('--d', Math.min(n++, 4) * 90 + 'ms');
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    targets.forEach(function (el) { el.classList.add('will-reveal'); io.observe(el); });
    var atBottom = function () {
      if (scrollY + innerHeight < document.documentElement.scrollHeight - 4) return;
      targets.forEach(function (el) { el.classList.add('is-in'); });
      removeEventListener('scroll', atBottom);
    };
    addEventListener('scroll', atBottom, { passive: true });
  }

  // How far each preview scrolls on hover.
  function measure() {
    $$('.shot').forEach(function (shot) {
      var screen = shot.querySelector('.shot__screen'), img = screen && screen.querySelector('img');
      if (!img || !img.naturalWidth) return;
      var travel = Math.max(0, img.getBoundingClientRect().height - screen.clientHeight);
      img.style.setProperty('--to', -travel + 'px');
      img.style.setProperty('--dur', Math.min(7, Math.max(1.2, travel / 260)) + 's');
    });
  }
  $$('.shot__screen img').forEach(function (img) { if (img.complete) measure(); else img.addEventListener('load', measure); });
  addEventListener('resize', measure);
  // Hidden language variants change layout widths; re-measure on switch.
  var langBtn = document.querySelector('.lang-toggle');
  if (langBtn) langBtn.addEventListener('click', function () { requestAnimationFrame(measure); });

  // Touch screens: play the preview while it is in view.
  if (touch && !reduced && 'IntersectionObserver' in window) {
    var peek = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('peek', e.intersectionRatio > 0.6); });
    }, { threshold: [0, 0.6, 1] });
    $$('.shot').forEach(function (s) { peek.observe(s); });
  }

  // Pointer spotlight on cards, tilt on previews (desktop only).
  if (!touch && !reduced) {
    $$('.card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    $$('[data-tilt]').forEach(function (shot) {
      var frame = shot.querySelector('.shot__frame'), raf = 0;
      shot.addEventListener('pointermove', function (e) {
        if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0;
          var r = frame.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          frame.style.setProperty('--ry', ((x - .5) * 6).toFixed(2) + 'deg');
          frame.style.setProperty('--rx', ((.5 - y) * 4).toFixed(2) + 'deg');
          frame.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
          frame.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        });
      });
      shot.addEventListener('pointerleave', function () { frame.style.setProperty('--rx', '0deg'); frame.style.setProperty('--ry', '0deg'); });
    });
  }
})();
