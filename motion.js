/* Motion for the portfolio page: intro curtain, entrance, scroll reveal,
   sticky header, progress bar, custom cursor, magnetic buttons, parallax,
   velocity marquee, scrambled section labels, pointer spotlight/tilt and
   scroll-through previews. */
(function () {
  var root = document.documentElement;
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = matchMedia('(hover: none)').matches;
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  root.classList.add('js');

  // Scrollbar width, so the full-bleed bands do not cause sideways scroll.
  function sbw() { root.style.setProperty('--sbw', (innerWidth - root.clientWidth) + 'px'); }
  sbw(); addEventListener('resize', sbw);

  // Intro curtain: the head script decides (once per session, never with reduced motion).
  var intro = document.querySelector('.intro'), introMs = 0;
  if (!intro || reduced || root.classList.contains('no-intro')) root.classList.add('no-intro');
  else {
    var name = intro.querySelector('.intro__name');
    name.innerHTML = name.textContent.split('').map(function (c, i) { return '<span style="--i:' + i + '">' + c + '</span>'; }).join('');
    introMs = 1250;
    setTimeout(function () { intro.classList.add('is-done'); }, introMs);
    setTimeout(function () { root.classList.add('no-intro'); }, introMs + 1200);
  }

  // Stats count up once when they come into view.
  function countUp(scope) {
    $$('[data-count]', scope).forEach(function (el) {
      var target = +el.getAttribute('data-count'), t0 = null;
      requestAnimationFrame(function step(t) {
        if (t0 === null) t0 = t + 300;
        var p = clamp((t - t0) / 1000, 0, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      });
    });
  }

  // Hero headline: every word sits in its own mask and rises out of it.
  $$('[data-split]').forEach(function (h) {
    var words = h.textContent.trim().split(/\s+/);
    h.innerHTML = words.map(function (w, i) { return '<span class="w" style="--i:' + i + '"><span>' + w + '</span></span>'; }).join(' ');
  });
  $$('.hero [data-enter]').forEach(function (el, i) { el.style.setProperty('--d', (introMs * 0.75 + 350 + i * 120) + 'ms'); });
  $$('[data-split] .w').forEach(function (w) { w.firstChild.style.transitionDelay = 'calc(var(--i) * 60ms + ' + (introMs * 0.75 + 120) + 'ms)'; });
  requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add('loaded'); }); });

  // Section labels decode from noise when they appear.
  var glyphs = 'АБВГДЕЖЗИКЛМНОПРСТУФabcdefghijklmnopqrstuvwxyz0123456789/<>_';
  function scramble(el) {
    if (reduced || el.dataset.scrambled) return;
    el.dataset.scrambled = '1';
    var text = el.textContent, frame = 0, total = 22;
    (function tick() {
      var out = '';
      for (var i = 0; i < text.length; i++) {
        var settle = (i / text.length) * total * 0.7 + 5;
        out += text[i] === ' ' || frame >= settle ? text[i] : glyphs[(Math.random() * glyphs.length) | 0];
      }
      el.textContent = out;
      if (++frame <= total) setTimeout(tick, 34); else el.textContent = text;
    })();
  }

  // Sticky header: hides on the way down, returns on the way up; progress bar.
  var top = document.querySelector('.top'), bar = document.querySelector('.progress'), ticking = false, lastY = scrollY;
  function onScroll() {
    ticking = false;
    var y = scrollY;
    top.classList.toggle('is-scrolled', y > 10);
    top.classList.toggle('is-hidden', y > 400 && y > lastY + 2);
    if (y < lastY - 2 || y < 400) top.classList.remove('is-hidden');
    lastY = y;
    var max = root.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Current section in the nav.
  if ('IntersectionObserver' in window) {
    var navIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$('.top__nav a').forEach(function (a) { a.classList.toggle('is-current', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('main section[id]').forEach(function (s) { navIO.observe(s); });
  }

  // Scroll reveal: only what starts below the fold, so nothing visible flickers.
  if (!reduced && 'IntersectionObserver' in window) {
    var targets = $$('section:not(.hero) > h2, .now__grid > div, .card, .shot, .front__intro, .pubs__stats, .pub, .thesis, .contact > p')
      .filter(function (el) { return el.getBoundingClientRect().top > innerHeight * 0.9; });
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        el.style.setProperty('--d', Math.min(n++, 4) * 90 + 'ms');
        el.classList.add('is-in');
        if (el.tagName === 'H2') scramble(el);
        if (el.classList.contains('front__intro') || el.classList.contains('pubs__stats')) countUp(el);
        if (el.classList.contains('card')) setTimeout(function () { el.classList.add('is-done'); }, 1500);
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
    targets.forEach(function (el) { el.classList.add('will-reveal'); io.observe(el); });
    var atBottom = function () {
      if (scrollY + innerHeight < root.scrollHeight - 4) return;
      targets.forEach(function (el) { el.classList.add('is-in', 'is-done'); });
      removeEventListener('scroll', atBottom);
    };
    addEventListener('scroll', atBottom, { passive: true });
  }

  // One rAF loop for everything tied to scroll position or velocity.
  var heroText = document.querySelector('.hero__text'), heroPhoto = document.querySelector('.hero__photo');
  var track = document.querySelector('.marquee__track');
  var bridge = document.querySelector('.bridge'), hs = document.querySelector('.hscroll');
  var strip = hs && hs.querySelector('.front__grid'), pinned = false, travel = 0;
  // Pin the gallery only where a wheel drives it; touch and narrow screens swipe natively.
  function layoutStrip() {
    if (!hs) return;
    pinned = !reduced && !touch && innerWidth > 900;
    hs.classList.toggle('is-native', !pinned);
    strip.style.transform = '';
    travel = pinned ? Math.max(0, strip.scrollWidth - hs.clientWidth) : 0;
    hs.style.height = pinned ? (travel + innerHeight) + 'px' : '';
  }
  layoutStrip(); addEventListener('resize', layoutStrip); addEventListener('load', layoutStrip);
  var bridgeWords = bridge ? $$('.bridge__text', bridge) : [];
  var off = 0, vel = 0, prevY = scrollY, skew = 0;
  if (track) track.innerHTML += track.innerHTML; // two copies for a seamless loop
  function frame() {
    var y = scrollY, dy = y - prevY; prevY = y;
    vel = lerp(vel, dy, 0.12);
    if (!reduced) {
      // hero parallax: text drifts up and fades, portrait lags behind
      if (y < innerHeight * 1.2) {
        heroText.style.transform = 'translate3d(0,' + (y * -0.12).toFixed(1) + 'px,0)';
        heroText.style.opacity = clamp(1 - y / (innerHeight * 0.9), 0, 1).toFixed(3);
        heroPhoto.style.translate = '0 ' + (y * 0.18).toFixed(1) + 'px';
      }
      // marquee: base speed plus scroll velocity, skewed by it
      if (track) {
        var half = track.scrollWidth / 2;
        off -= 0.6 + Math.abs(vel) * 0.9;
        if (off <= -half) off += half;
        skew = lerp(skew, clamp(vel * -0.35, -10, 10), 0.15);
        track.style.setProperty('--mx-off', off.toFixed(1) + 'px');
        track.style.setProperty('--skew', skew.toFixed(2) + 'deg');
      }
      // bridge: words fill with ink one by one, then the line draws down into the block
      if (bridge) {
        var br = bridge.getBoundingClientRect(), bp = clamp(-br.top / Math.max(1, br.height - innerHeight), 0, 1);
        bridgeWords.forEach(function (t) {
          var ws = t.children, n = ws.length;
          for (var i = 0; i < n; i++) ws[i].style.setProperty('--f', clamp(bp * 1.6 * n - i, 0, 1).toFixed(3));
        });
        bridge.style.setProperty('--line', clamp((bp - 0.62) / 0.38, 0, 1).toFixed(3));
      }
      // pinned gallery: vertical progress through the block becomes horizontal travel
      if (pinned) {
        var hr = hs.getBoundingClientRect(), hp = clamp(-hr.top / Math.max(1, travel), 0, 1);
        strip.style.transform = 'translate3d(' + (-hp * travel).toFixed(1) + 'px,0,0)';
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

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

  if (touch || reduced) return;

  // Custom cursor: the dot follows exactly, the ring eases after it.
  var ring = document.querySelector('.cursor'), dot = document.querySelector('.cursor-dot');
  if (ring && dot) {
    root.classList.add('has-cursor');
    var mx = -100, my = -100, rx = -100, ry = -100;
    var state = function (t) {
      t = t && t.closest ? t : null;
      ring.classList.toggle('is-view', !!(t && t.closest('.shot, .pub')));
      ring.classList.toggle('is-link', !!(t && !t.closest('.shot, .pub') && t.closest('a, button')));
    };
    addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      state(e.target);
    }, { passive: true });
    // Scrolling moves content under a still pointer without a pointermove.
    addEventListener('scroll', function () { state(document.elementFromPoint(mx, my)); }, { passive: true });
    document.addEventListener('pointerleave', function () { ring.classList.add('is-hidden'); dot.classList.add('is-hidden'); });
    document.addEventListener('pointerenter', function () { ring.classList.remove('is-hidden'); dot.classList.remove('is-hidden'); });
    (function follow() {
      rx = lerp(rx, mx, 0.16); ry = lerp(ry, my, 0.16);
      ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      requestAnimationFrame(follow);
    })();
  }

  // Magnetic buttons: pulled toward the pointer, spring back on leave.
  $$('.hero__links a, .shot-more__arrow, .theme-toggle, .lang-toggle').forEach(function (el) {
    el.style.transition = (el.style.transition ? el.style.transition + ', ' : '') + 'transform .5s cubic-bezier(.16, 1, .3, 1)';
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      el.style.transform = 'translate(' + (x * 0.3).toFixed(1) + 'px,' + (y * 0.4).toFixed(1) + 'px)';
    });
    el.addEventListener('pointerleave', function () { el.style.transform = ''; });
  });

  // Pointer spotlight on cards, tilt on previews.
  $$('.card').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });
  $$('[data-tilt]').forEach(function (shot) {
    var frameEl = shot.querySelector('.shot__frame'), raf = 0;
    shot.addEventListener('pointermove', function (e) {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var r = frameEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        frameEl.style.setProperty('--ry', ((x - .5) * 6).toFixed(2) + 'deg');
        frameEl.style.setProperty('--rx', ((.5 - y) * 4).toFixed(2) + 'deg');
        frameEl.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        frameEl.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
    });
    shot.addEventListener('pointerleave', function () { frameEl.style.setProperty('--rx', '0deg'); frameEl.style.setProperty('--ry', '0deg'); });
  });
})();
