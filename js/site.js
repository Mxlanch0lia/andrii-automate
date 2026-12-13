/* Theme switch, animated moves between sections, reveal on scroll, header state, hero parallax.
   No dependencies. The page stays fully readable if this file never loads. */
(function () {
  var root = document.documentElement;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canVT = typeof document.startViewTransition === 'function' && !reduced;
  var head = document.querySelector('.site-head');

  /* ---------- theme ---------- */
  var themeBtn = document.getElementById('theme');
  function labelTheme() {
    var dark = root.dataset.theme === 'dark';
    themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    themeBtn.setAttribute('aria-label', dark ? themeBtn.dataset.labelLight : themeBtn.dataset.labelDark);
  }
  function setTheme(next) {
    root.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    labelTheme();
  }
  if (themeBtn) {
    labelTheme();
    themeBtn.addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      if (!canVT) {
        if (!reduced) {
          root.classList.add('theme-fade');
          setTimeout(function () { root.classList.remove('theme-fade'); }, 700);
        }
        setTheme(next);
        return;
      }
      /* the new theme spreads as a circle from the switch */
      var r = themeBtn.getBoundingClientRect();
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      var far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.style.setProperty('--vx', x + 'px');
      root.style.setProperty('--vy', y + 'px');
      root.style.setProperty('--vr', Math.ceil(far) + 'px');
      root.dataset.vt = 'theme';
      var t = document.startViewTransition(function () { setTheme(next); });
      t.finished.finally(function () { delete root.dataset.vt; });
    });
  }

  /* follow the system setting until the visitor picks a theme */
  if (window.matchMedia) {
    var mq = matchMedia('(prefers-color-scheme: dark)');
    var onScheme = function (e) {
      var saved = null;
      try { saved = localStorage.getItem('theme'); } catch (err) {}
      if (saved !== 'dark' && saved !== 'light') { root.dataset.theme = e.matches ? 'dark' : 'light'; if (themeBtn) labelTheme(); }
    };
    if (mq.addEventListener) mq.addEventListener('change', onScheme);
  }

  /* ---------- language list ---------- */
  var lang = document.querySelector('.lang'), langBtn = document.getElementById('lang');
  function closeLang() { if (lang) { lang.classList.remove('open'); langBtn.setAttribute('aria-expanded', 'false'); } }
  if (lang && langBtn) {
    langBtn.addEventListener('click', function () {
      var open = lang.classList.toggle('open');
      langBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.lang')) closeLang(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLang(); });
  }

  /* ---------- reveal on scroll ---------- */
  var revealEls = [].slice.call(document.querySelectorAll('[data-reveal]'));
  function show(el) {
    if (el.classList.contains('shown')) return;
    el.classList.add('shown');
    var d = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
    setTimeout(function () { el.classList.add('settled'); }, 1100 + d * 90);
  }
  if (reduced || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('shown', 'settled'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { show(en.target); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------- moving between sections ---------- */
  function closeMenu() {
    root.classList.remove('menu-open');
    var b = document.getElementById('menu');
    if (b) b.setAttribute('aria-expanded', 'false');
  }
  function goTo(target, hash) {
    var top = Math.max(0, Math.round(target.getBoundingClientRect().top + scrollY - head.offsetHeight + 1));
    if (Math.abs(top - scrollY) < 4) return;
    var dir = top > scrollY ? 'down' : 'up';
    function jump() {
      window.scrollTo({ top: top, behavior: 'instant' });
      if (hash) history.pushState(null, '', hash);
    }
    if (!canVT) {
      window.scrollTo({ top: top, behavior: reduced ? 'auto' : 'smooth' });
      if (hash) history.pushState(null, '', hash);
      return;
    }
    /* old screen sinks away, the new section rises into place */
    root.dataset.vt = 'nav-' + dir;
    var t = document.startViewTransition(jump);
    t.finished.finally(function () { delete root.dataset.vt; });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    var target = id ? document.getElementById(id) : document.body;
    if (!target) return;
    e.preventDefault();
    closeMenu();
    goTo(target, id ? '#' + id : location.pathname);
  });

  /* ---------- header: shadow when scrolled, sliding marker on the current section ---------- */
  var links = [].slice.call(document.querySelectorAll('.links a[href^="#"]'));
  var ind = document.querySelector('.links .ind');
  var sections = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var current = -1;
  function mark() {
    head.classList.toggle('stuck', scrollY > 8);
    var line = scrollY + head.offsetHeight + innerHeight * 0.3, idx = -1;
    sections.forEach(function (s, i) { if (s && s.offsetTop <= line) idx = i; });
    if (idx === current) return;
    current = idx;
    links.forEach(function (a, i) { a.classList.toggle('on', i === idx); });
    if (!ind) return;
    if (idx < 0) { ind.style.opacity = 0; return; }
    var a = links[idx];
    ind.style.opacity = 1;
    ind.style.width = a.offsetWidth + 'px';
    ind.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }
  var ticking = false;
  addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; mark(); });
  }, { passive: true });
  addEventListener('resize', function () { current = -2; mark(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { current = -2; mark(); });
  mark();

  /* ---------- mobile menu ---------- */
  var menuBtn = document.getElementById('menu');
  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      var open = root.classList.toggle('menu-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
    document.addEventListener('click', function (e) {
      if (root.classList.contains('menu-open') && !e.target.closest('.site-head')) closeMenu();
    });
  }

  /* ---------- language switch without a reload: letters shuffle, then settle in the new language ----------
     Texts come from i18n/<lang>.json (same keys as the data-t attributes). Every language also exists as
     a real page (/, /en/, /ru/, /uk/), so without JS or if the fetch fails the link simply opens that page. */
  var BASE = new URL(root.dataset.root || './', location.href).href;
  var ALPHA = {
    de: 'abcdefghijklmnopqrstuvwxyzäöü', en: 'abcdefghijklmnopqrstuvwxyz',
    ru: 'абвгдежзийклмнопрстуфхцчшщыьэюя', uk: 'абвгдежзиіїйклмнопрстуфхцчшщьюяє'
  };
  /* data-page: path of this page below the language folder ('' for the start page, e.g. 'leistungen/website/');
     data-dict: dictionary name ('' -> i18n/<lang>.json, 'website' -> i18n/website.<lang>.json) */
  var PAGE = root.dataset.page || '', DICT = root.dataset.dict ? root.dataset.dict + '.' : '';
  function langUrl(l) { return BASE + (l === 'de' ? '' : l + '/') + PAGE; }
  function textNodes(el) {
    var out = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (n.nodeValue.trim()) out.push(n);
    return out;
  }
  function isLetter(ch) { return ch.toLowerCase() !== ch.toUpperCase(); }
  /* A narrow band of shuffled letters travels through the text: behind it the new language, ahead of it
     still the old one. Only the band changes, and each letter in it holds for ~80 ms, so nothing flickers. */
  function noise(i, tick) { var x = Math.sin(i * 12.9898 + tick * 78.233) * 43758.5453; return x - Math.floor(x); }
  function wave(oldStr, newStr, front, band, pool, tick) {
    var out = newStr.slice(0, Math.min(front, newStr.length));
    var end = front + band, len = Math.max(oldStr.length, newStr.length);
    for (var i = front; i < Math.min(end, len); i++) {
      var ref = i < newStr.length ? newStr[i] : oldStr[i];
      if (ref === undefined) break;
      if (!isLetter(ref)) { out += ref; continue; }
      var r = pool[(noise(i, tick) * pool.length) | 0];
      out += ref === ref.toUpperCase() ? r.toUpperCase() : r;
    }
    if (end < oldStr.length) out += oldStr.slice(end);
    return out;
  }
  var langBusy = false;
  function applyLang(l, dict, push) {
    var from = root.lang || 'de';
    var pool = (ALPHA[from] || ALPHA.en) + (ALPHA[l] || ALPHA.en);
    var jobs = [];
    [].forEach.call(document.querySelectorAll('[data-t]'), function (el) {
      var html = dict[el.getAttribute('data-t')];
      if (html == null) return;
      var r = el.getBoundingClientRect();
      var visible = r.bottom > -100 && r.top < innerHeight + 100 && r.width > 0;
      if (reduced || !visible) { el.innerHTML = html; return; }
      /* put the new markup in place at once, but let its text nodes still show the old words */
      var oldText = textNodes(el).map(function (n) { return n.nodeValue; });
      el.innerHTML = html;
      var nodes = textNodes(el), finals = nodes.map(function (n) { return n.nodeValue; });
      var len = 0;
      nodes.forEach(function (n, i) {
        var o = oldText[i] || '';
        len = Math.max(len, o.length, finals[i].length);
        n.nodeValue = o || finals[i].replace(/\S/g, ' ');
      });
      jobs.push({ nodes: nodes, finals: finals, olds: nodes.map(function (n, i) { return oldText[i] || ''; }),
                  delay: Math.max(0, r.top / innerHeight) * 220,
                  dur: Math.min(1700, 850 + len * 7), band: Math.max(4, Math.min(12, Math.round(len * 0.22))) });
    });
    [].forEach.call(document.querySelectorAll('[data-t-attr]'), function (el) {
      el.getAttribute('data-t-attr').split(';').forEach(function (pair) {
        var kv = pair.split(':');
        if (kv.length === 2 && dict[kv[1].trim()] != null) el.setAttribute(kv[0].trim(), dict[kv[1].trim()]);
      });
    });
    if (dict['meta.title']) document.title = dict['meta.title'];
    var md = document.querySelector('meta[name="description"]');
    if (md && dict['meta.description']) md.setAttribute('content', dict['meta.description']);
    root.lang = l;
    relink(l);
    [].forEach.call(document.querySelectorAll('.lang-list a'), function (a) {
      if (a.hreflang === l) {
        a.setAttribute('aria-current', 'true');
        var full = document.querySelector('.lang-btn .full'), short = document.querySelector('.lang-btn .short');
        if (full) full.textContent = a.textContent;
        if (short) short.textContent = l.toUpperCase();
      } else a.removeAttribute('aria-current');
    });
    if (themeBtn) labelTheme();
    if (push) history.pushState({ lang: l }, '', langUrl(l));

    var start = performance.now(), last = 0;
    function frame(now) {
      if (now - last < 30) { requestAnimationFrame(frame); return; }
      last = now;
      var open = 0, tick = Math.floor(now / 80);
      jobs.forEach(function (j) {
        if (j.done) return;
        open++;
        var t = now - start - j.delay;
        if (t < 0) return;
        var p = Math.min(1, t / j.dur);
        p = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;      /* ease in and out */
        j.nodes.forEach(function (n, i) {
          var total = Math.max(j.olds[i].length, j.finals[i].length) + j.band;
          n.nodeValue = p >= 1 ? j.finals[i] : wave(j.olds[i], j.finals[i], Math.floor(p * total) - j.band, j.band, pool, tick);
        });
        if (p >= 1) j.done = true;
      });
      if (open) requestAnimationFrame(frame);
      else { langBusy = false; current = -2; mark(); }
    }
    current = -2; mark();
    if (jobs.length) requestAnimationFrame(frame); else langBusy = false;
  }
  /* links to other pages of the site follow the chosen language (they were built for the page's first language) */
  function relink(l) {
    [].forEach.call(document.querySelectorAll('a[href]'), function (a) {
      if (a.closest('.lang-list') || a.getAttribute('href').charAt(0) === '#' || a.href.indexOf(BASE) !== 0) return;
      var rest = a.href.slice(BASE.length).replace(/^(en|ru|uk)\//, '');
      if (/^[^?#]*\.(?!html)[a-z0-9]+([?#]|$)/i.test(rest)) return;      /* a file, not a page */
      a.href = BASE + (l === 'de' ? '' : l + '/') + rest;
    });
  }
  function switchLang(l, href, push) {
    if (langBusy || l === root.lang) return;
    langBusy = true;
    fetch(BASE + 'i18n/' + DICT + l + '.json')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (dict) { applyLang(l, dict, push); })
      .catch(function () { langBusy = false; location.href = href; });
  }
  /* the address changes without a reload, so relative links are fixed to absolute ones once */
  [].forEach.call(document.querySelectorAll('a[href]'), function (a) {
    var h = a.getAttribute('href');
    if (h && !/^(#|[a-z][a-z0-9+.-]*:)/i.test(h)) a.href = a.href;
  });
  [].forEach.call(document.querySelectorAll('.lang-list a[hreflang]'), function (a) {
    a.href = langUrl(a.hreflang) + location.hash;
    a.addEventListener('click', function (e) {
      if (!window.fetch || !window.history || !history.pushState) return;
      e.preventDefault();
      closeLang();
      switchLang(a.hreflang, a.href, true);
    });
  });
  addEventListener('popstate', function () {
    var seg = location.href.slice(BASE.length).split('/')[0];
    var l = ALPHA[seg] && seg !== 'de' ? seg : 'de';
    if (l !== root.lang) switchLang(l, location.href, false);
  });

  /* ---------- questions open and close with a smooth change of height ---------- */
  if (!reduced && Element.prototype.animate) {
    [].forEach.call(document.querySelectorAll('details.faq'), function (d) {
      var sum = d.querySelector('summary'), anim = null;
      function run(from, to, after) {
        if (anim) anim.cancel();
        d.style.overflow = 'hidden';
        anim = d.animate({ height: [from + 'px', to + 'px'] }, { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' });
        anim.onfinish = anim.oncancel = function () { anim = null; d.style.overflow = ''; if (after) after(); };
      }
      sum.addEventListener('click', function (e) {
        e.preventDefault();
        var closed = sum.offsetHeight, from = d.offsetHeight;
        if (d.open && !d.classList.contains('closing')) {
          d.classList.add('closing');
          run(from, closed, function () { d.open = false; d.classList.remove('closing'); });
        } else {
          d.classList.remove('closing');
          d.open = true;
          run(from, d.scrollHeight, null);
        }
      });
    });
  }

  /* ---------- hero: layers shift slightly with the pointer ---------- */
  var scene = document.querySelector('.scene');
  if (scene && !reduced && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', function (e) {
      if (scrollY > innerHeight) return;
      scene.style.setProperty('--px', (e.clientX / innerWidth - 0.5).toFixed(3));
      scene.style.setProperty('--py', (e.clientY / innerHeight - 0.5).toFixed(3));
    }, { passive: true });
  }
})();
