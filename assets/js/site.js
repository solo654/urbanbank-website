/* =====================================================================
   UrbanBank — motion + interactions for the sections below the hero.
   No frameworks. Respects prefers-reduced-motion throughout.
   ===================================================================== */
(function () {
  'use strict';
  var root = document.documentElement;
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)');
  var FINE = window.matchMedia('(hover: hover) and (pointer: fine)');
  var NARROW = window.matchMedia('(max-width: 900px)');
  var motion = function () { return !RM.matches; };
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(Math.max(v, a), b); };
  var inr = new Intl.NumberFormat('en-IN');
  var vh = window.innerHeight, vw = root.clientWidth;
  var CHEV = '<svg aria-hidden="true"><use href="#chev"/></svg>';
  var CHECK = '<svg aria-hidden="true"><use href="#check"/></svg>';

  /* ------------------------------------------------------------------
     1. Smooth wheel scrolling (native scroll position, so sticky works)
     ------------------------------------------------------------------ */
  var smooth = { on: false, target: window.scrollY, cur: window.scrollY, raf: 0, last: 0 };
  function maxScroll() { return root.scrollHeight - window.innerHeight; }
  function smoothEnabled() { return motion() && FINE.matches; }
  function smoothLoop(t) {
    var dt = smooth.last ? Math.min(t - smooth.last, 64) : 16.7;
    smooth.last = t;
    var k = 1 - Math.pow(1 - 0.1, dt / 16.7);
    smooth.cur += (smooth.target - smooth.cur) * k;
    if (Math.abs(smooth.target - smooth.cur) < 0.4) { smooth.cur = smooth.target; smooth.on = false; }
    window.scrollTo(0, smooth.cur);
    if (smooth.on) smooth.raf = requestAnimationFrame(smoothLoop); else smooth.last = 0;
  }
  function smoothTo(y) {
    smooth.target = clamp(y, 0, maxScroll());
    if (!smooth.on) { smooth.cur = window.scrollY; smooth.on = true; smooth.raf = requestAnimationFrame(smoothLoop); }
  }
  function goTo(y) {
    if (smoothEnabled()) smoothTo(y);
    else window.scrollTo({ top: y, behavior: motion() ? 'smooth' : 'auto' });
  }
  window.addEventListener('wheel', function (e) {
    if (!smoothEnabled() || e.ctrlKey || e.defaultPrevented) return;
    if (root.classList.contains('menu-open')) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    // let inner scrollers (location list) scroll themselves
    var el = e.target;
    while (el && el !== document.body) {
      if (el.scrollHeight > el.clientHeight + 2) {
        var oy = getComputedStyle(el).overflowY;
        if (oy === 'auto' || oy === 'scroll') return;
      }
      el = el.parentElement;
    }
    e.preventDefault();
    var d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1);
    if (!smooth.on) smooth.target = window.scrollY;
    smoothTo(smooth.target + d);
  }, { passive: false });
  window.addEventListener('scroll', function () { if (!smooth.on) { smooth.target = smooth.cur = window.scrollY; } }, { passive: true });
  ['keydown', 'pointerdown', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, function () { if (smooth.on) { smooth.on = false; cancelAnimationFrame(smooth.raf); smooth.last = 0; } }, { passive: true });
  });

  function scrollToHash(hash) {
    var t = hash === '#hero' || hash === '#' ? document.body : document.querySelector(hash);
    if (!t) return false;
    goTo(t === document.body ? 0 : t.getBoundingClientRect().top + window.scrollY);
    return true;
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var h = a.getAttribute('href');
    if (h === '#') { e.preventDefault(); return; }
    if (scrollToHash(h)) { e.preventDefault(); closeMenu(); if (history.replaceState) history.replaceState(null, '', h); }
  });

  /* ------------------------------------------------------------------
     2. Menu overlay (the hero's MORE button)
     ------------------------------------------------------------------ */
  var menu = $('#menu'), more = $('.more');
  function openMenu() {
    menu.classList.add('open'); root.classList.add('menu-open');
    more.setAttribute('aria-expanded', 'true');
    setTimeout(function () { var f = $('a', menu); if (f) f.focus({ preventScroll: true }); }, 300);
  }
  function closeMenu() {
    if (!menu.classList.contains('open')) return;
    menu.classList.remove('open'); root.classList.remove('menu-open');
    more.setAttribute('aria-expanded', 'false');
  }
  if (menu && more) {
    more.addEventListener('click', function () { menu.classList.contains('open') ? (closeMenu(), more.focus()) : openMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) { closeMenu(); more.focus(); } });
    var mx = $('.menu-x', menu); if (mx) mx.addEventListener('click', function () { closeMenu(); more.focus({ preventScroll: true }); });
  }

  /* ------------------------------------------------------------------
     3. Word-mask splitting (same idea as the hero headline)
     ------------------------------------------------------------------ */
  function split(el) {
    if (el.dataset.splitDone) return;
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(function (w, i) {
      return '<span class="w" aria-hidden="true" style="--wi:' + i + '"><span>' + w + '</span></span>';
    }).join(' ');
    el.dataset.splitDone = '1';
  }
  $$('[data-split]').forEach(split);

  /* footer wordmark letters */
  var mark = $('.foot-mark');
  if (mark) mark.innerHTML = 'urbanbank'.split('').map(function (c, i) { return '<span style="--i:' + i + '">' + c + '</span>'; }).join('');

  /* ------------------------------------------------------------------
     4. Reveal on scroll + counters
     ------------------------------------------------------------------ */
  function countUp(el) {
    if (el.dataset.counted) return; el.dataset.counted = '1';
    var to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), sep = el.hasAttribute('data-sep');
    var fmt = function (v) { var s = v.toFixed(dec); return sep ? inr.format(+s) : s; };
    if (!motion()) { el.textContent = fmt(to); return; }
    var t0 = performance.now(), dur = 1800;
    (function step(t) {
      var p = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(2, -10 * p);
      el.textContent = fmt(to * (p === 1 ? 1 : e));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  /* Position-based (not IntersectionObserver): IO reports clip-path:inset()
     elements as barely intersecting, which would strand the clipped reveals. */
  var pending = $$('[data-reveal],[data-split],.foot-mark,.hds');
  function reveal(el) { el.classList.add('in'); $$('[data-count]', el).forEach(countUp); if (el.hasAttribute('data-count')) countUp(el); }
  function checkReveals() {
    if (!pending.length) return;
    var edge = vh * 0.9;
    pending = pending.filter(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < edge && r.bottom > 0 && (r.width || r.height)) { reveal(el); return false; }
      if (r.bottom <= 0 && r.height) { reveal(el); return false; } // already scrolled past (anchor jump)
      return true;
    });
  }
  if (!motion()) { pending.forEach(reveal); pending = []; }

  /* ------------------------------------------------------------------
     5. Solutions: one colour block, re-filled per segment
     ------------------------------------------------------------------ */
  var SOL = {
    personal: {
      tag: 'For you and your family', title: 'Everyday money, sorted.',
      copy: 'Accounts, cards and loans that open in the app and keep working quietly in the background.',
      cta: ['OPEN AN ACCOUNT', '#contact'],
      list: [['Savings and deposits', 'From ৳ 500, compounding quietly', '#rates'], ['Cards', 'Instant freeze, rewards that add up', '#cards'],
             ['Home and auto loans', 'A decision in 24 hours', '#products'], ['Bancassurance', 'Cover bundled with your account', '#contact']],
      mlabel: 'Savings goals', mfig: '৳ 1,84,250', msub: '3 goals · + ৳ 6,400 this month',
      rows: [['Sylhet trip', '70%', .7], ['New laptop', '45%', .45], ['Emergency fund', '88%', .88]],
      chip: 'Round-ups on · ৳ 20 – 45 a day'
    },
    business: {
      tag: 'For founders and finance teams', title: 'Run the business, not the paperwork.',
      copy: 'From a one-loom studio to a 400-person factory: payments, trade and credit in one place.',
      cta: ['TALK TO A BANKER', '#business'],
      list: [['Current accounts', 'Multi-user, with approvals', '#business'], ['Trade finance', 'LCs tracked to the port', '#business'],
             ['Working capital', 'Credit that grows with receivables', '#products'], ['Cash management', 'Collections through open APIs', '#business']],
      mlabel: 'Receivables this quarter', mfig: '৳ 12,84,500', msub: '▲ 12.4% on last quarter',
      rows: [['Payroll, Friday', '48 staff', 1], ['Open LCs', '7 on track', .62], ['Collections today', '৳ 2,14,000', .74]],
      chip: 'Maker–checker approvals on'
    },
    priority: {
      tag: 'For families building wealth', title: 'Wealth, handled personally.',
      copy: 'A dedicated relationship manager, curated deposits and planning that spans generations.',
      cta: ['BOOK A WEALTH CALL', '#contact'],
      list: [['Wealth desk', 'Your own relationship manager', '#contact'], ['Metal card', 'Unlimited lounges, 3× rewards', '#cards'],
             ['Global banking', 'Multi-currency and student files', '#products'], ['Legacy planning', 'Across three generations', '#about']],
      mlabel: 'Family portfolio', mfig: '৳ 3,42,80,000', msub: 'Managed with Farhana, your RM',
      rows: [['FD ladder', '9.25%', .8], ['Treasury bonds', '8.10%', .55], ['Global account', 'USD 12,400', .35]],
      chip: 'Lounge access · unlimited'
    }
  };
  var sol = $('#sol-panel'), segBtns = $$('.seg button'), ink = $('.seg-ink'), solTimer = 0;
  function s(key) { return sol && sol.querySelector('[data-s="' + key + '"]'); }
  function fillSol(key, animate) {
    if (!sol) return;
    var d = SOL[key];
    var put = function () {
      s('tag').textContent = d.tag; s('title').textContent = d.title; s('copy').textContent = d.copy;
      s('list').innerHTML = d.list.map(function (r) { return '<li><a href="' + r[2] + '"><b>' + r[0] + '</b><span>' + r[1] + '</span>' + CHEV + '</a></li>'; }).join('');
      var cta = s('cta'); cta.firstElementChild.textContent = d.cta[0]; cta.setAttribute('href', d.cta[1]);
      s('mlabel').textContent = d.mlabel; s('mfig').textContent = d.mfig; s('msub').textContent = d.msub; s('chip').textContent = d.chip;
      s('mrows').innerHTML = d.rows.map(function (r) { return '<li><span>' + r[0] + '</span><b>' + r[1] + '</b><i data-p="' + r[2] + '"></i></li>'; }).join('');
      var bars = $$('i[data-p]', s('mrows'));
      var grow = function () { bars.forEach(function (b) { b.style.setProperty('--p', b.dataset.p); }); };
      if (motion()) requestAnimationFrame(function () { requestAnimationFrame(grow); }); else grow();
    };
    sol.dataset.seg = key;
    clearTimeout(solTimer);
    if (!animate || !motion()) { put(); return; }
    sol.classList.add('swap');
    solTimer = setTimeout(function () { put(); sol.classList.remove('swap'); }, 300);
  }
  function moveInk() {
    var b = $('.seg button[aria-selected="true"]'); if (!b || !ink) return;
    ink.style.width = b.offsetWidth + 'px'; ink.style.transform = 'translateX(' + b.offsetLeft + 'px)';
  }
  /* WAI-ARIA tabs: roving tabindex, arrows/Home/End move focus and activate */
  function selectTab(btns, b) {
    btns.forEach(function (x) { var on = x === b; x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1; });
    var panel = document.getElementById(b.getAttribute('aria-controls'));
    if (panel) panel.setAttribute('aria-labelledby', b.id);
  }
  function tabKeys(btns) {
    btns.forEach(function (b, i) {
      b.addEventListener('keydown', function (e) {
        var n = btns.length, j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1 + n, ArrowUp: i - 1 + n, Home: 0, End: n - 1 }[e.key];
        if (j === undefined) return;
        e.preventDefault(); var t = btns[j % n]; t.focus(); t.click();
      });
    });
  }
  segBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-selected') === 'true') return;
      selectTab(segBtns, b);
      moveInk(); fillSol(b.dataset.seg, true);
    });
  });
  tabKeys(segBtns);
  fillSol('personal', false);

  /* ------------------------------------------------------------------
     6. Urban App: pinned scroll drives the step; the stage changes colour
     ------------------------------------------------------------------ */
  var appTrack = $('.app-track'), appStage = $('.app-stage'), steps = $$('.app-step'), screens = $$('.scr'), stBtns = $$('.st'), phone = $('.phone');
  var STEP_NAV = ['dark', 'light', 'light', 'light'];
  var appStep = 0, cycle = 0;
  function pinnedApp() { return !NARROW.matches && motion(); }
  function setStep(n) {
    if (n === appStep) return;
    appStep = n;
    steps.forEach(function (s, i) { s.classList.toggle('on', i === n); });
    screens.forEach(function (s, i) { s.classList.toggle('on', i === n); });
    stBtns.forEach(function (b, i) { if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    if (appStage) { appStage.dataset.step = n; appStage.dataset.nav = STEP_NAV[n]; }
  }
  function fillBars(p) { steps.forEach(function (s, i) { s.style.setProperty('--f', clamp(p - i, 0, 1).toFixed(3)); }); }
  function startCycle() {
    if (cycle || !motion()) return;
    var t0 = performance.now();
    cycle = setInterval(function () {
      var p = (performance.now() - t0) / 4200;
      if (p >= 1) { t0 = performance.now(); setStep((appStep + 1) % 4); p = 0; requestFrame(); }
      steps.forEach(function (s, i) { s.style.setProperty('--f', i === appStep ? p.toFixed(3) : 0); });
    }, 50);
  }
  function stopCycle() { clearInterval(cycle); cycle = 0; }
  stBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      var i = +b.dataset.i;
      if (pinnedApp()) {
        var top = appTrack.getBoundingClientRect().top + window.scrollY, span = appTrack.offsetHeight - vh;
        goTo(top + span * (i + 0.35) / 4);
      } else {
        stopCycle(); setStep(i); fillBars(i + 1); if (motion()) startCycle();
      }
    });
  });

  /* ------------------------------------------------------------------
     7. Cards: tiers, 3D tilt, scroll spin, click to flip
     ------------------------------------------------------------------ */
  var TIERS = {
    classic: { name: 'CLASSIC', bg: 'linear-gradient(135deg,#2a4fe0 0%,#1c3aa9 45%,#0c1a5c 100%)', ink: '#ffffff', glow: 'rgba(36,72,212,.42)', fee: '৳ 0', rew: '1×',
      perks: ['Free for life, with no minimum balance', 'Instant virtual card the moment you are approved', 'Zero-interest EMI at 2,000+ partner stores'] },
    signature: { name: 'SIGNATURE', bg: 'linear-gradient(120deg,#ff7d58 0%,#f93f28 42%,#b8260f 100%)', ink: '#331200', glow: 'rgba(249,63,40,.36)', fee: '৳ 2,500', rew: '2×',
      perks: ['Airport lounge access, 8 visits a year', '2× points on dining, travel and fuel', 'Annual fee waived on ৳ 3 lakh yearly spend'] },
    metal: { name: 'METAL', bg: 'linear-gradient(135deg,#3b404d 0%,#14161d 48%,#2c303b 100%)', ink: '#f2b380', glow: 'rgba(10,18,48,.3)', fee: '৳ 15,000', rew: '3×',
      perks: ['Unlimited lounge access for you and a guest', '24/7 concierge and a personal travel desk', '3× points that never expire'] }
  };
  var card = $('#bigcard'), stage = $('#cardStage'), perks = $('.perks'), tierBtns = $$('.tiers button');
  var flipped = false, spin = 0;
  function setTier(key, animate) {
    var t = TIERS[key]; if (!card) return;
    card.style.setProperty('--card-bg', t.bg); card.style.setProperty('--card-ink', t.ink);
    stage.style.setProperty('--glow', t.glow);
    $('[data-tiername]').textContent = t.name; $('[data-fee]').textContent = t.fee; $('[data-rew]').textContent = t.rew;
    var put = function () { perks.innerHTML = t.perks.map(function (p, i) { return '<li style="--i:' + i + '">' + CHECK + '<span>' + p + '</span></li>'; }).join(''); };
    if (animate && motion()) { perks.classList.add('swap'); setTimeout(function () { put(); requestAnimationFrame(function () { perks.classList.remove('swap'); }); }, 300); }
    else put();
  }
  tierBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-selected') === 'true') return;
      selectTab(tierBtns, b);
      setTier(b.dataset.tier, true);
      if (motion() && card) { var tf = getComputedStyle(card).transform; card.animate([{ transform: tf }, { transform: tf + ' scale(.94)', offset: .4 }, { transform: tf }], { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)' }); }
    });
  });
  tabKeys(tierBtns);
  setTier('signature', false);
  function applySpin() { if (card) card.style.setProperty('--spin', (spin + (flipped ? 180 : 0)) + 'deg'); }
  if (card) {
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); }
    });
    card.addEventListener('click', function () {
      flipped = !flipped;
      card.setAttribute('aria-pressed', flipped ? 'true' : 'false');
      card.style.transition = motion() ? 'transform 1s cubic-bezier(.16,1,.3,1)' : 'none';
      applySpin();
      setTimeout(function () { card.style.transition = ''; }, 1000);
    });
    stage.addEventListener('pointermove', function (e) {
      if (!FINE.matches || !motion()) return;
      var r = stage.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card.style.setProperty('--ty', (x * 22) + 'deg'); card.style.setProperty('--tx', (-y * 16) + 'deg');
      card.style.setProperty('--lx', ((x + .5) * 100) + '%'); card.style.setProperty('--ly', ((y + .5) * 100) + '%');
    });
    stage.addEventListener('pointerleave', function () { card.style.setProperty('--ty', '0deg'); card.style.setProperty('--tx', '0deg'); });
  }

  /* ------------------------------------------------------------------
     8. Horizontal timeline (pinned)
     ------------------------------------------------------------------ */
  var tlTrack = $('.tl-track'), tlRow = $('.tl-row'), tlRail = $('.tl-rail'), eras = $$('.era'), tlShift = 0;
  function layoutTimeline() {
    if (!tlTrack) return;
    if (NARROW.matches || !motion()) { tlTrack.style.height = ''; tlShift = 0; tlRow.style.transform = ''; return; }
    var pad = parseFloat(getComputedStyle(tlRail).paddingLeft) || 0;
    tlShift = Math.max(0, tlRow.scrollWidth + pad - vw + 60);
    tlTrack.style.height = (vh + tlShift * 0.75) + 'px'; // horizontal travel runs a little faster than the scroll
  }

  /* ------------------------------------------------------------------
     9. Products carousel: drag with momentum, buttons, wheel-x
     ------------------------------------------------------------------ */
  var car = $('#car'), row = car && $('.car-row', car), prog = $('.car-prog i');
  var cx = 0, cv = 0, dragging = false, moved = 0, sx = 0, sxStart = 0, lastX = 0, lastT = 0, carRaf = 0, carTarget = null;
  function carMin() { return Math.min(0, car.clientWidth - row.scrollWidth); }
  function carApply() {
    row.style.transform = 'translate3d(' + cx + 'px,0,0)';
    var p = carMin() ? cx / carMin() : 0;
    if (prog) prog.style.setProperty('--cp', (clamp(p, 0, 1) * 400) + '%');
  }
  function carLoop() {
    if (carTarget !== null) {
      cx += (carTarget - cx) * 0.14;
      if (Math.abs(carTarget - cx) < 0.5) { cx = carTarget; carTarget = null; }
    } else {
      cx += cv; cv *= 0.94;
      var mn = carMin();
      if (cx > 0) { cx += (0 - cx) * 0.2; cv *= 0.5; }
      if (cx < mn) { cx += (mn - cx) * 0.2; cv *= 0.5; }
      if (Math.abs(cv) < 0.05 && cx <= 0.5 && cx >= mn - 0.5) { cx = clamp(cx, mn, 0); carApply(); carRaf = 0; return; }
    }
    carApply(); carRaf = requestAnimationFrame(carLoop);
  }
  function carKick() { if (!carRaf) carRaf = requestAnimationFrame(carLoop); }
  if (car) {
    car.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      dragging = true; moved = 0; sx = e.clientX; sxStart = cx; lastX = e.clientX; lastT = performance.now(); cv = 0; carTarget = null;
      car.setPointerCapture(e.pointerId); car.classList.add('drag');
    });
    car.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
      var mn = carMin(), nx = sxStart + dx;
      if (nx > 0) nx *= 0.35; if (nx < mn) nx = mn + (nx - mn) * 0.35;
      var now = performance.now(); cv = (e.clientX - lastX) / Math.max(now - lastT, 1) * 16; lastX = e.clientX; lastT = now;
      cx = nx; carApply();
    });
    var end = function () { if (!dragging) return; dragging = false; car.classList.remove('drag'); if (!motion()) cv = 0; carKick(); };
    car.addEventListener('pointerup', end); car.addEventListener('pointercancel', end);
    car.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    car.addEventListener('dragstart', function (e) { e.preventDefault(); });
    car.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); carTarget = null; cx = clamp(cx - e.deltaX, carMin(), 0); cv = 0; carApply();
    }, { passive: false });
    var stepW = function () { var p = $('.prod', row); return p ? p.offsetWidth + 14 : 300; };
    $('.car-btn.next').addEventListener('click', function () { carTarget = clamp(cx - stepW() * 2, carMin(), 0); if (!motion()) { cx = carTarget; carTarget = null; carApply(); } else carKick(); });
    $('.car-btn.prev').addEventListener('click', function () { carTarget = clamp(cx + stepW() * 2, carMin(), 0); if (!motion()) { cx = carTarget; carTarget = null; carApply(); } else carKick(); });
  }

  /* ------------------------------------------------------------------
     10. Rates: ticking FX board + FD calculator
     ------------------------------------------------------------------ */
  var FX = [
    ['USD', 'US dollar', 121.80, 122.90], ['EUR', 'Euro', 131.40, 133.10], ['GBP', 'Pound sterling', 154.20, 156.30],
    ['SAR', 'Saudi riyal', 32.35, 32.95], ['AED', 'UAE dirham', 33.05, 33.60], ['SGD', 'Singapore dollar', 90.10, 91.60]
  ];
  var fxBody = $('#fx tbody'), fxBase = FX.map(function (r) { return r[2]; });
  if (fxBody) {
    fxBody.innerHTML = FX.map(function (r, i) {
      return '<tr><td><span class="cc">' + r[0] + '</span><span class="nm">' + r[1] + '<small>' + r[0] + ' to BDT</small></span></td>' +
        '<td><span class="v" data-b="' + i + '">' + r[2].toFixed(2) + '</span></td><td><span class="v" data-s="' + i + '">' + r[3].toFixed(2) + '</span></td>' +
        '<td class="hide-s"><span class="chg" data-c="' + i + '">0.00%</span></td></tr>';
    }).join('');
  }
  function tickFX() {
    var i = Math.floor(Math.random() * FX.length), r = FX[i];
    var d = (Math.random() - .5) * r[2] * 0.0016;
    r[2] = +(r[2] + d).toFixed(2); r[3] = +(r[3] + d).toFixed(2);
    [['[data-b="' + i + '"]', r[2]], ['[data-s="' + i + '"]', r[3]]].forEach(function (p) {
      var el = $(p[0], fxBody); el.textContent = p[1].toFixed(2);
      el.classList.remove('up', 'dn'); void el.offsetWidth; el.classList.add(d >= 0 ? 'up' : 'dn');
      setTimeout(function () { el.classList.remove('up', 'dn'); }, 900);
    });
    var c = (r[2] - fxBase[i]) / fxBase[i] * 100, ce = $('[data-c="' + i + '"]', fxBody);
    var flat = Math.abs(c) < 0.005;
    ce.textContent = flat ? '0.00%' : (c > 0 ? '▲ ' : '▼ ') + Math.abs(c).toFixed(2) + '%';
    ce.className = 'chg' + (flat ? '' : c > 0 ? ' up' : ' dn');
    ce.setAttribute('aria-label', flat ? 'unchanged' : (c > 0 ? 'up ' : 'down ') + Math.abs(c).toFixed(2) + ' percent');
    var now = new Date(); $('#fxTime').textContent = 'Updated ' + now.toTimeString().slice(0, 8);
  }
  var fxTimer = 0;
  function fxRun(on) {
    if (on && !fxTimer) { tickFX(); fxTimer = setInterval(tickFX, motion() ? 1800 : 6000); }
    if (!on && fxTimer) { clearInterval(fxTimer); fxTimer = 0; }
  }
  var amt = $('#amt'), termBtns = $$('.terms button'), months = 12, rate = 9.00, shown = 0, calcRaf = 0;
  function calc() {
    var P = +amt.value, r = rate / 100, total = P * Math.pow(1 + r / 4, 4 * months / 12), interest = total - P;
    $('#amtOut').textContent = '৳ ' + inr.format(P);
    amt.style.setProperty('--fill', ((P - amt.min) / (amt.max - amt.min) * 100) + '%');
    $('#rateOut').textContent = rate.toFixed(2) + '%';
    $('#intOut').textContent = 'Interest ৳ ' + inr.format(Math.round(interest));
    $('#barP').style.width = (P / total * 100) + '%'; $('#barI').style.width = (interest / total * 100) + '%';
    var from = shown, to = total, t0 = performance.now();
    cancelAnimationFrame(calcRaf);
    if (!motion()) { shown = to; $('#totOut').textContent = '৳ ' + inr.format(Math.round(to)); return; }
    (function step(t) {
      var p = clamp((t - t0) / 600, 0, 1), e = 1 - Math.pow(1 - p, 3);
      shown = from + (to - from) * e; $('#totOut').textContent = '৳ ' + inr.format(Math.round(shown));
      if (p < 1) calcRaf = requestAnimationFrame(step);
    })(t0);
  }
  if (amt) {
    amt.addEventListener('input', calc);
    termBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        termBtns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        months = +b.dataset.m; rate = +b.dataset.r; calc();
      });
    });
    shown = +amt.value; calc();
  }

  /* ------------------------------------------------------------------
     11. Branch & ATM finder
     ------------------------------------------------------------------ */
  var LOC = [
    ['Gulshan Avenue', 'Dhaka · Flagship, open till 8 pm', 'priority', 52, 44],
    ['Motijheel C/A', 'Dhaka · Head office', 'branch', 49, 50],
    ['Dhanmondi 27', 'Dhaka · 24/7 ATM lobby', 'atm', 46, 48],
    ['Agrabad', 'Chattogram · Trade services', 'branch', 74, 74],
    ['Zindabazar', 'Sylhet · Remittance desk', 'branch', 76, 30],
    ['KDA Avenue', 'Khulna · 24/7 ATM', 'atm', 30, 72],
    ['Shaheb Bazar', 'Rajshahi · SME centre', 'branch', 20, 38],
    ['Kolatoli Road', "Cox's Bazar · ATM and CRM", 'atm', 80, 92],
    ['Jahaj Company Mor', 'Rangpur · Branch', 'branch', 28, 16],
    ['Sadar Road', 'Barishal · Branch', 'branch', 46, 78],
    ['Kandirpar', 'Cumilla · Priority lounge', 'priority', 62, 60],
    ['Satmatha', 'Bogura · 24/7 ATM', 'atm', 32, 30]
  ];
  var KIND = { branch: 'Branch', atm: 'ATM', priority: 'Priority' };
  var flist = $('#flist'), map = $('#map'), fq = $('#fq'), chips = $$('.chips button'), kind = 'all';
  if (flist && map) {
    flist.innerHTML = LOC.map(function (l, i) { return '<li data-i="' + i + '" tabindex="0"><span class="nm">' + l[0] + '<small>' + l[1] + '</small></span><span class="kind">' + KIND[l[2]] + '</span></li>'; }).join('') +
      '<li class="f-empty" hidden>No locations match. Try another area.</li>';
    LOC.forEach(function (l, i) {
      var p = document.createElement('button'); p.type = 'button'; p.className = 'pin'; p.dataset.i = i;
      p.style.left = l[3] + '%'; p.style.top = l[4] + '%'; p.style.setProperty('--i', i % 5);
      p.setAttribute('aria-label', l[0] + ', ' + l[1]); p.innerHTML = '<span>' + l[0] + '</span>';
      map.appendChild(p);
    });
    var select = function (i) {
      $$('li[data-i]', flist).forEach(function (li) { li.classList.toggle('act', +li.dataset.i === i); });
      $$('.pin', map).forEach(function (p) { p.classList.toggle('act', +p.dataset.i === i); });
    };
    var filter = function () {
      var q = (fq.value || '').toLowerCase().trim(), n = 0;
      LOC.forEach(function (l, i) {
        var ok = (kind === 'all' || l[2] === kind) && (!q || (l[0] + ' ' + l[1]).toLowerCase().indexOf(q) > -1);
        $('li[data-i="' + i + '"]', flist).hidden = !ok; $('.pin[data-i="' + i + '"]', map).classList.toggle('dim', !ok); if (ok) n++;
      });
      $('.f-empty', flist).hidden = n > 0;
    };
    fq.addEventListener('input', filter);
    chips.forEach(function (c) { c.addEventListener('click', function () { chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); }); kind = c.dataset.k; filter(); }); });
    flist.addEventListener('click', function (e) { var li = e.target.closest('li[data-i]'); if (li) select(+li.dataset.i); });
    flist.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var li = e.target.closest('li[data-i]'); if (li) select(+li.dataset.i); } });
    map.addEventListener('click', function (e) { var p = e.target.closest('.pin'); if (p) { select(+p.dataset.i); var li = $('li[data-i="' + p.dataset.i + '"]', flist); if (li && !li.hidden) li.scrollIntoView({ block: 'nearest' }); } });
    select(0);
  }

  /* ------------------------------------------------------------------
     12. The scroll-linked frame: progress rail, nav colour, pinned sections
     ------------------------------------------------------------------ */
  var parallax = $$('[data-parallax]'), appSec = $('#demo'), cardsSec = $('#cards'), ratesSec = $('#rates');
  var hero = $('.hero'), heroPhoto = $('.hero .photo'), heroStage = $('.hero .stage');
  var surfaces = $$('[data-nav]');
  var ticking = false;
  function frame() {
    ticking = false;
    var y = window.scrollY, max = maxScroll();
    root.style.setProperty('--sp', max > 0 ? (y / max).toFixed(4) : 0);
    root.classList.toggle('scrolled', y > vh * 0.6);
    checkReveals();

    // hero exit: photo sinks slower than the page, copy lifts and fades, veil deepens
    if (motion() && hero && y < vh * 1.4) {
      var hp = clamp(y / vh, 0, 1);
      if (heroPhoto) heroPhoto.style.translate = '0 ' + (y * 0.38).toFixed(1) + 'px';
      if (heroStage) { heroStage.style.translate = '0 ' + (-y * 0.16).toFixed(1) + 'px'; heroStage.style.opacity = clamp(1 - hp * 1.7, 0, 1).toFixed(3); }
      hero.style.setProperty('--hx', (hp * 0.72).toFixed(3));
    }

    // app story
    if (appTrack) {
      if (!pinnedApp()) {
        var r0 = appSec.getBoundingClientRect(), vis = r0.top < vh && r0.bottom > 0;
        if (vis && motion()) startCycle(); else stopCycle();
        if (!motion()) fillBars(appStep + 1);
      } else {
        stopCycle();
        var r = appTrack.getBoundingClientRect(), span = r.height - vh;
        var p = clamp(-r.top / span, 0, 0.9999);
        setStep(Math.floor(p * 4));
        fillBars(p * 4);
        if (phone && FINE.matches) { phone.style.setProperty('--pry', (-12 + p * 20) + 'deg'); phone.style.setProperty('--prx', (5 - p * 5) + 'deg'); }
      }
    }

    // fixed nav recolours by the surface under it (innermost wins); runs after the app step, which can change it
    var under = null;
    for (var si = 0; si < surfaces.length; si++) {
      var sr = surfaces[si].getBoundingClientRect();
      if (sr.top <= 46 && sr.bottom > 46 && sr.height) under = surfaces[si];
    }
    root.classList.toggle('nav-surface', !!under);
    root.classList.toggle('nav-light', !under || under.dataset.nav !== 'dark');

    // timeline
    if (tlTrack && tlShift) {
      var tr = tlTrack.getBoundingClientRect(), tp = clamp(-tr.top / (tr.height - vh), 0, 1);
      tlRow.style.transform = 'translate3d(' + (-tp * tlShift) + 'px,0,0)';
      tlRow.style.setProperty('--tp', tp.toFixed(4));
      eras.forEach(function (e) { e.classList.toggle('lit', e.getBoundingClientRect().left < vw * 0.62); });
    } else if (tlRow) { tlRow.style.setProperty('--tp', 1); eras.forEach(function (e) { e.classList.add('lit'); }); }

    // card spin-in as the section arrives
    if (card && cardsSec) {
      var cr = cardsSec.getBoundingClientRect(), cp = clamp((vh - cr.top) / (vh * 0.9), 0, 1);
      spin = motion() ? (1 - (1 - Math.pow(1 - cp, 3))) * -70 : 0;
      card.style.setProperty('--rz', (motion() ? -6 - (1 - cp) * 10 : -6) + 'deg');
      applySpin();
    }

    // parallax photos
    if (motion()) parallax.forEach(function (img) {
      var pr = img.parentElement.getBoundingClientRect();
      if (pr.bottom < 0 || pr.top > vh) return;
      var c = (pr.top + pr.height / 2 - vh / 2) / vh;
      img.style.transform = 'translate3d(0,' + (c * -100 * parseFloat(img.dataset.parallax)) + '%,0) scale(1.06)';
    });

    // FX only ticks while visible
    if (ratesSec) { var rr = ratesSec.getBoundingClientRect(); fxRun(rr.top < vh && rr.bottom > 0); }
  }
  function requestFrame() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener('scroll', requestFrame, { passive: true });
  function onResize() { vh = window.innerHeight; vw = root.clientWidth; layoutTimeline(); moveInk(); if (car) { cx = clamp(cx, carMin(), 0); carApply(); } requestFrame(); }
  window.addEventListener('resize', onResize);
  [NARROW, RM].forEach(function (mq) { (mq.addEventListener ? mq.addEventListener('change', onResize) : mq.addListener(onResize)); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
  window.addEventListener('load', onResize);
  onResize();

  /* ------------------------------------------------------------------
     13. GSAP ScrollTrigger layer (progressive: the site works without it)
     ------------------------------------------------------------------ */
  if (window.gsap && window.ScrollTrigger && motion()) {
    var gsap = window.gsap, ST = window.ScrollTrigger;
    gsap.registerPlugin(ST);
    var mm = gsap.matchMedia();

    mm.add('(min-width: 901px)', function () {
      // section transitions: each colour panel starts as a narrower card in the paper
      // and opens out to its resting 16px inset as it arrives
      var wide = function () { return Math.round(vw * 0.075) + 'px'; };
      [['#demo', 'top top'], ['#timeline', 'top top'], ['#business', 'top 20%'], ['#impact', 'top 20%']].forEach(function (d) {
        var sec = $(d[0]); if (!sec) return;
        gsap.fromTo(sec, { '--in': wide, '--iny': '40px' }, {
          '--in': '16px', '--iny': '16px', ease: 'none',
          scrollTrigger: { trigger: sec, start: 'top bottom', end: d[1], scrub: 0.6, invalidateOnRefresh: true }
        });
      });
      // the red finale opens from a card to full bleed
      var fin = $('.finale');
      if (fin) gsap.fromTo(fin, { clipPath: function () { return 'inset(0px ' + wide() + ' 0px ' + wide() + ')'; } }, {
        clipPath: 'inset(0px 0px 0px 0px)', ease: 'none',
        scrollTrigger: { trigger: fin, start: 'top bottom', end: 'top 30%', scrub: 0.6, invalidateOnRefresh: true }
      });
      // depth layers: portraits, the floating mock, cards and help tiles travel at their own speeds
      $$('[data-shift]').forEach(function (el) {
        var k = parseFloat(el.dataset.shift) || 0;
        gsap.fromTo(el, { '--sh': -k / 2 }, { '--sh': k / 2, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.8 } });
      });
      // the portraits also drift in from the sides as the story arrives
      $$('.pp').forEach(function (p, i) {
        var fromLeft = p.getBoundingClientRect().left + p.offsetWidth / 2 < vw / 2;
        gsap.fromTo(p, { x: fromLeft ? -60 : 60, rotate: fromLeft ? -2 : 2 }, { x: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: '#about', start: 'top bottom', end: 'top 10%', scrub: 0.8 } });
      });
    });

    // statement band: two rows slide in opposite directions with the scroll
    $$('.sb-row').forEach(function (r) {
      var dir = +r.dataset.sb;
      gsap.fromTo(r, { xPercent: dir < 0 ? 0 : -28 }, { xPercent: dir < 0 ? -28 : 0, ease: 'none', scrollTrigger: { trigger: r.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.5 } });
    });

    // CTA band: the message settles into place as it arrives
    var ctaInner = $('.cta-band .inner');
    if (ctaInner) gsap.fromTo(ctaInner, { scale: 0.92, yPercent: 14 }, { scale: 1, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.cta-band', start: 'top bottom', end: 'center center', scrub: 0.6 } });

    // footer wordmark slides across as the page ends
    var fm = $('.foot-mark');
    if (fm) gsap.fromTo(fm, { xPercent: -8 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 } });

    // scroll velocity → skew: product cards lean, ticker shears
    var skewEls = $$('.prod'), tickEls = $$('.ticker ul');
    var setSkew = skewEls.length ? gsap.quickSetter(skewEls, 'skewY', 'deg') : function () {};
    var setShear = tickEls.length ? gsap.quickSetter(tickEls, 'skewX', 'deg') : function () {};
    var proxy = { s: 0 }, clampS = gsap.utils.clamp(-5, 5);
    ST.create({
      onUpdate: function (self) {
        var sv = clampS(self.getVelocity() / -320);
        if (Math.abs(sv) > Math.abs(proxy.s)) {
          proxy.s = sv;
          gsap.to(proxy, { s: 0, duration: 0.8, ease: 'power3', overwrite: true, onUpdate: function () { setSkew(proxy.s * 0.5); setShear(proxy.s * 2); } });
        }
      }
    });

    // keep trigger positions honest after our own layout changes (timeline height, fonts)
    var refresh = function () { ST.refresh(); };
    window.addEventListener('load', refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
  }
})();
