/* הרגעים החיים של האתר:
   1. נשימה אחת לפני הכניסה (דף הבית)
   2. כותרות שנספגות בדף כמו דיו
   3. שמיים חיים: עננים, להקת ציפורים בשחר ובשקיעה, כוכב נופל בלילה
   4. שדה הבקרים: נקודה לכל בוקר נקי, שורה לכל שנה (עמוד "מי אני")
   5. חוט זהב שנמתח לאורך הדרך בגלילה (דף הבית)
   6. כיסאות שמתמלאים אחד אחד (עמוד הקבוצות)
   הכול נעצר למי שביקש פחות תנועה. */
(function () {
  'use strict';
  var root = document.documentElement;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  function time() { return root.getAttribute('data-time') || 'day'; }
  function css(name) { return getComputedStyle(root).getPropertyValue(name).trim(); }

  /* ================= 2. דיו ================= */
  function ink(el) {
    if (!el) return;
    el.classList.remove('inked');
    var i = 0;
    Array.prototype.slice.call(el.childNodes).forEach(function walk(node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement('span');
          w.className = 'w'; w.style.setProperty('--d', i++); w.textContent = part;
          frag.appendChild(w);
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1 && node.tagName !== 'BR' && !node.classList.contains('w')) {
        Array.prototype.slice.call(node.childNodes).forEach(walk);
      }
    });
    void el.offsetWidth;
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('inked'); }); });
  }
  function inkPage() {
    var h = document.querySelector('.lede h1');
    ink(h);
    var lede = document.querySelector('.lede');
    if (lede) lede.classList.add('inked');
  }

  /* ================= 1. נשימה ================= */
  function threshold(done) {
    var t = document.getElementById('threshold');
    if (!t || !root.classList.contains('breathe')) { done(); return; }
    var cue = t.querySelector('.t-cue');
    var timers = [];
    var finished = false;
    function end() {
      if (finished) return; finished = true;
      timers.forEach(clearTimeout);
      try { sessionStorage.setItem('dd-breathed', '1'); } catch (e) {}
      t.classList.add('leaving');
      setTimeout(function () { root.classList.remove('breathe'); }, 1300);
      setTimeout(done, 350);
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape' || e.key === 'Enter') end(); }
    document.addEventListener('keydown', onKey);
    t.addEventListener('click', end);
    t.classList.add('go');
    timers.push(setTimeout(function () { cue.textContent = 'שאיפה'; }, 1200));
    timers.push(setTimeout(function () { cue.textContent = 'ונשיפה'; }, 5200));
    timers.push(setTimeout(function () { cue.textContent = ''; }, 9300));
    timers.push(setTimeout(end, 9800));
  }

  /* ================= 3. שמיים חיים ================= */
  var PALETTE = {
    dawn: { cloud: [255, 238, 230], a: .3, bird: [74, 58, 52], ba: .55 },
    day: { cloud: [255, 255, 255], a: .42, bird: [40, 40, 40], ba: .35 },
    dusk: { cloud: [255, 220, 190], a: .26, bird: [60, 36, 24], ba: .6 },
    night: { cloud: [170, 180, 215], a: .06, bird: [0, 0, 0], ba: 0 }
  };

  function Sky(host) {
    var cv = document.createElement('canvas');
    cv.className = 'sky-canvas'; cv.setAttribute('aria-hidden', 'true');
    host.appendChild(cv);
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, clouds = [], birds = [], meteors = [], last = 0, nextFlock = 2500, nextMeteor = 3000, visible = true;

    function rnd(a, b) { return a + Math.random() * (b - a); }
    function resize() {
      W = host.clientWidth; H = host.clientHeight;
      cv.width = W * DPR; cv.height = H * DPR;
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      if (!clouds.length) {
        var n = Math.max(3, Math.round(W / 280));
        for (var i = 0; i < n; i++) clouds.push(makeCloud(rnd(-0.1, 1.1) * W));
      }
    }
    function makeCloud(x) {
      var s = rnd(.6, 1.35), puffs = [];
      var k = 8 + Math.floor(rnd(0, 6));
      for (var i = 0; i < k; i++) {
        var u = rnd(-1, 1);
        puffs.push({ dx: u * 150 * s, dy: rnd(-10, 6) * s * (1 - Math.abs(u)), r: rnd(40, 85) * s * (1 - .45 * Math.abs(u)) });
      }
      return { x: x, y: rnd(.12, .62) * (H || 300), v: rnd(4, 9) * s, puffs: puffs };
    }
    function flock() {
      var n = 4 + Math.floor(rnd(0, 5)), y = rnd(.18, .55) * H, dir = Math.random() < .5 ? 1 : -1;
      var x0 = dir > 0 ? -60 : W + 60, v = rnd(26, 40) * dir;
      for (var i = 0; i < n; i++) {
        birds.push({ x: x0 - dir * (i * rnd(16, 26)), y: y + (i % 2 ? 1 : -1) * i * rnd(4, 8),
          v: v * rnd(.92, 1.06), s: rnd(4, 6.5), ph: rnd(0, 6.28), f: rnd(7, 10) });
      }
    }
    function meteor() {
      meteors.push({ x: rnd(.15, .95) * W, y: rnd(.05, .35) * H, vx: -rnd(320, 460), vy: rnd(110, 170), life: 0, max: rnd(.7, 1.1) });
    }
    function drawCloud(c, p) {
      ctx.save(); ctx.translate(c.x, c.y); ctx.scale(1, .38); ctx.translate(-c.x, -c.y);
      c.puffs.forEach(function (q) {
        var g = ctx.createRadialGradient(c.x + q.dx, c.y + q.dy, 0, c.x + q.dx, c.y + q.dy, q.r);
        var col = p.cloud.join(',');
        g.addColorStop(0, 'rgba(' + col + ',' + p.a + ')');
        g.addColorStop(1, 'rgba(' + col + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(c.x + q.dx, c.y + q.dy, q.r, 0, 6.283); ctx.fill();
      });
      ctx.restore();
    }
    function frame(ts) {
      if (!visible) { last = 0; return; }
      var dt = last ? Math.min((ts - last) / 1000, .05) : 0; last = ts;
      var t = time(), p = PALETTE[t];
      ctx.clearRect(0, 0, W, H);

      clouds.forEach(function (c) {
        c.x -= c.v * dt;
        if (c.x < -320) { var n = makeCloud(W + 320); c.x = n.x; c.y = n.y; c.puffs = n.puffs; c.v = n.v; }
        drawCloud(c, p);
      });

      if (!still) {
        nextFlock -= dt * 1000;
        if (nextFlock <= 0 && (t === 'dawn' || t === 'dusk' || (t === 'day' && Math.random() < .35)) && !birds.length) {
          flock(); nextFlock = rnd(9000, 16000);
        } else if (nextFlock <= 0) nextFlock = 4000;

        ctx.lineWidth = 1.3; ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(' + p.bird.join(',') + ',' + p.ba + ')';
        birds = birds.filter(function (b) {
          b.x += b.v * dt; b.y += Math.sin(ts / 900 + b.ph) * 4 * dt;
          var flap = Math.sin(ts / 1000 * b.f + b.ph) * b.s * .7;
          ctx.beginPath();
          ctx.moveTo(b.x - b.s, b.y - flap);
          ctx.quadraticCurveTo(b.x - b.s * .4, b.y - flap * .2 - 1, b.x, b.y);
          ctx.quadraticCurveTo(b.x + b.s * .4, b.y - flap * .2 - 1, b.x + b.s, b.y - flap);
          ctx.stroke();
          return b.x > -120 && b.x < W + 120;
        });

        if (t === 'night') {
          nextMeteor -= dt * 1000;
          if (nextMeteor <= 0) { meteor(); nextMeteor = rnd(6000, 14000); }
        }
        meteors = meteors.filter(function (m) {
          m.life += dt; m.x += m.vx * dt; m.y += m.vy * dt;
          var k = 1 - m.life / m.max, len = .16;
          var g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * len, m.y - m.vy * len);
          g.addColorStop(0, 'rgba(255,250,235,' + (.85 * k) + ')');
          g.addColorStop(1, 'rgba(255,250,235,0)');
          ctx.strokeStyle = g; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * len, m.y - m.vy * len); ctx.stroke();
          return m.life < m.max;
        });
        requestAnimationFrame(frame);
      }
    }
    resize();
    addEventListener('resize', function () { resize(); if (still) frame(0); });
    if (still) { frame(0); return; }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        var was = visible; visible = e[0].isIntersecting && !document.hidden;
        if (visible && !was) requestAnimationFrame(frame);
      }).observe(host);
    }
    document.addEventListener('visibilitychange', function () {
      var was = visible; visible = !document.hidden;
      if (visible && !was) requestAnimationFrame(frame);
    });
    document.addEventListener('dd-time-change', function () { birds = []; meteors = []; nextFlock = 1200; nextMeteor = 1500; });
    requestAnimationFrame(frame);
  }

  /* ================= 4. טבעות הבקרים: גזע של עץ, טבעת לכל שנה ================= */
  function mornings(cv) {
    if (!window.DD) return;
    var wrap = cv.parentNode;
    var info = document.querySelector('[data-morning-info]');
    var todayDot = wrap.querySelector('.today-dot');
    var defaultInfo = info ? info.textContent : '';
    var c = window.DD.cleanDate.split('-');
    var start = Date.UTC(+c[0], +c[1] - 1, +c[2]);
    var end = window.DD.today;
    var sm = +c[1] - 1, sd = +c[2];

    // טבעת לכל שנה: טבעת חדשה בכל יום שנה
    var rows = [[]];
    for (var d = start, n = 0; d <= end; d += 864e5, n++) {
      var dt = new Date(d);
      if (n > 0 && dt.getUTCMonth() === sm && dt.getUTCDate() === sd) rows.push([]);
      rows[rows.length - 1].push(d);
    }
    var Y = rows.length;
    // עובי שונה לכל שנה, כמו בעץ אמיתי (קבוע, לא אקראי בכל טעינה)
    var widths = [], acc = [0];
    for (var i = 0; i < Y; i++) {
      var w = .75 + .5 * Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453 % 1);
      widths.push(w); acc.push(acc[i] + w);
    }
    var ctx = cv.getContext('2d'), S, cx, cy, r0, R, drawn = 0, hover = -1, pinned = -1, raf;
    var fmt = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

    function wob(th, i) {
      var k = .012 + .03 * (i / Y);
      return 1 + k * (Math.sin(th * 3 + 1.3) * .6 + Math.sin(th * 5 + i * .21) * .3 + Math.sin(th * 2 - .7) * .5);
    }
    function rad(i) { return r0 + (R - r0) * (acc[i + 1] / acc[Y]); }
    function ang(j) { return -Math.PI / 2 + 6.2832 * j / 365.25; }
    function pt(i, j) { var th = ang(j), r = rad(i) * wob(th, i); return [cx + r * Math.cos(th), cy + r * Math.sin(th)]; }

    function layout() {
      S = Math.min(wrap.clientWidth, 560);
      cv.width = S * DPR; cv.height = S * DPR;
      cv.style.width = S + 'px'; cv.style.height = S + 'px'; cv.style.margin = '0 auto';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      cx = cy = S / 2; r0 = S * .035; R = S / 2 - 14;
      if (todayDot) {
        var p = pt(Y - 1, rows[Y - 1].length - 1), off = (wrap.clientWidth - S) / 2;
        todayDot.style.left = (off + p[0]) + 'px'; todayDot.style.top = p[1] + 'px';
      }
    }
    function ring(i, upto) {
      ctx.beginPath();
      var steps = Math.max(24, Math.ceil(upto / 3));
      for (var s = 0; s <= steps; s++) {
        var j = upto * s / steps, th = ang(j), r = rad(i) * wob(th, i);
        var x = cx + r * Math.cos(th), y = cy + r * Math.sin(th);
        s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    function draw(upto) {
      ctx.clearRect(0, 0, S, S);
      // עץ הלב: גוון עדין במרכז
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
      g.addColorStop(0, css('--gold-soft')); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.globalAlpha = .55;
      ctx.beginPath(); ctx.arc(cx, cy, rad(Math.max(0, Math.min(upto, Y) - 1)), 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1; ctx.lineCap = 'round';
      var muted = css('--muted'), gold = css('--gold');
      for (var i = 0; i < Math.min(upto, Y); i++) {
        var last = i === Y - 1, len = last ? rows[i].length - 1 : 365.25;
        ctx.strokeStyle = (i === hover || last) ? gold : muted;
        ctx.globalAlpha = i === hover ? 1 : (pinned >= 0 ? .12 : last ? .9 : .28 + .45 * (i / Y));
        ctx.lineWidth = (i === hover ? 2.2 : 1) * widths[i];
        ring(i, len);
      }
      ctx.globalAlpha = 1;
      // סדק קטן מהמרכז, כמו בגזע חתוך
      ctx.strokeStyle = muted; ctx.globalAlpha = .18; ctx.lineWidth = .8;
      ctx.beginPath(); ctx.moveTo(cx + r0 * .5, cy + r0 * .3);
      ctx.quadraticCurveTo(cx + R * .28, cy + R * .12, cx + R * .44, cy + R * .3); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    function grow() {
      var t0 = performance.now(), dur = 4200;
      (function step(now) {
        var k = Math.min(1, (now - t0) / dur);
        drawn = Math.ceil(Y * (1 - Math.pow(1 - k, 2.2)));
        draw(drawn);
        if (k < 1) raf = requestAnimationFrame(step);
        else wrap.classList.add('done');
      })(t0);
    }
    layout();
    if (still || !('IntersectionObserver' in window)) { draw(Y); wrap.classList.add('done'); }
    else {
      draw(0);
      var io = new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) { io.disconnect(); grow(); }
      }, { threshold: .3 });
      io.observe(cv);
    }
    addEventListener('resize', function () { layout(); draw(wrap.classList.contains('done') ? Y : drawn); });
    document.addEventListener('dd-time-change', function () { setTimeout(function () { draw(Y); }, 50); });

    function at(e) {
      var b = cv.getBoundingClientRect();
      var x = e.clientX - b.left - cx, y = e.clientY - b.top - cy;
      var th = Math.atan2(y, x), dist = Math.sqrt(x * x + y * y);
      var j = Math.floor(((th + Math.PI / 2 + 6.2832) % 6.2832) / 6.2832 * 365.25);
      var best = -1, bd = 1e9;
      for (var i = 0; i < Y; i++) {
        var dd = Math.abs(rad(i) * wob(th, i) - dist);
        if (dd < bd) { bd = dd; best = i; }
      }
      if (best < 0 || bd > (R - r0) / Y + 4) return null;
      j = Math.min(j, rows[best].length - 1);
      if (best === Y - 1 && Math.floor(((th + Math.PI / 2 + 6.2832) % 6.2832) / 6.2832 * 365.25) > rows[best].length - 1) return { year: best + 1, i: best, partial: true };
      var count = 0;
      for (var k = 0; k < best; k++) count += rows[k].length;
      return { n: count + j + 1, d: rows[best][j], year: best + 1, i: best };
    }
    // כרטיס שנה במרכז הגזע
    var card = document.createElement('div');
    card.className = 'ring-card'; card.setAttribute('aria-live', 'polite');
    wrap.appendChild(card);
    var short = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' });
    function placeCard() { card.style.left = (wrap.clientWidth / 2) + 'px'; card.style.top = (S / 2) + 'px'; }
    function openCard(i) {
      pinned = i; hover = i; draw(Y); placeCard();
      var r = rows[i], first = 0;
      for (var k = 0; k < i; k++) first += rows[k].length;
      var last = i === Y - 1, ago = Y - 1 - i;
      card.innerHTML = '<span class="rc-k">השנה ה־' + (i + 1) + '</span>' +
        '<span class="rc-d">' + short.format(new Date(r[0])) + (last ? ' · עד היום' : ' – ' + short.format(new Date(r[r.length - 1]))) + '</span>' +
        '<span class="rc-n">' + r.length.toLocaleString('he-IL') + ' בקרים</span>' +
        '<span class="rc-s">' + (last ? 'הטבעת הזאת עוד נכתבת.' : ago === 0 ? '' : ago === 1 ? 'לפני שנה.' : 'לפני ' + ago + ' שנים.') + '</span>' +
        '<span class="rc-m">בקרים ' + (first + 1).toLocaleString('he-IL') + ' עד ' + (first + r.length).toLocaleString('he-IL') + '</span>';
      wrap.classList.add('pinned');
      card.classList.remove('on'); void card.offsetWidth; card.classList.add('on');
    }
    function closeCard() { pinned = -1; hover = -1; wrap.classList.remove('pinned'); card.classList.remove('on'); draw(Y); }
    function show(e) {
      if (!wrap.classList.contains('done') || pinned >= 0) return;
      var hit = at(e), h = hit ? hit.i : -1;
      if (h !== hover) { hover = h; draw(Y); }
      if (!info) return;
      if (!hit) { info.textContent = defaultInfo; return; }
      if (hit.partial) { info.textContent = 'השנה ה-' + hit.year + ' · הטבעת הזאת עוד נכתבת. בוקר אחד בכל פעם.'; return; }
      info.textContent = 'השנה ה-' + hit.year + ' · בוקר ' + hit.n.toLocaleString('he-IL') + ' · ' + fmt.format(new Date(hit.d));
    }
    cv.addEventListener('pointermove', show);
    cv.addEventListener('click', function (e) {
      if (!wrap.classList.contains('done')) { if (raf) cancelAnimationFrame(raf); draw(Y); wrap.classList.add('done'); }
      var hit = at(e);
      if (!hit || hit.i === pinned) { closeCard(); return; }
      openCard(hit.i);
    });
    card.addEventListener('click', closeCard);
    cv.addEventListener('pointerleave', function () { if (pinned >= 0) return; hover = -1; draw(Y); if (info) info.textContent = defaultInfo; });
    addEventListener('resize', placeCard);
  }

  /* ================= 5. חוט הזהב ================= */
  function thread(svg) {
    var main = svg.parentNode, path = svg.querySelector('path'), dot = svg.querySelector('circle'), len = 0;
    function build() {
      // החוט מתחיל מתחת לפתיחה, כדי לא לעבור על התמונה
      var hero = document.querySelector('.hero');
      var top = hero ? hero.offsetTop + hero.offsetHeight : 0;
      svg.style.top = top + 'px';
      var h = main.scrollHeight - top, w = 80, d = 'M 40 0', y = 0, side = 1;
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      svg.style.height = h + 'px';
      while (y < h - 260) {
        var ny = Math.min(y + 260, h - 40);
        d += ' C ' + (40 + 30 * side) + ' ' + (y + 90) + ', ' + (40 + 30 * side) + ' ' + (ny - 90) + ', 40 ' + ny;
        y = ny; side = -side;
      }
      path.setAttribute('d', d);
      len = path.getTotalLength();
      path.style.strokeDasharray = len;
      dot.setAttribute('cx', 40); dot.setAttribute('cy', y);
      update();
    }
    function update() {
      var b = svg.getBoundingClientRect();
      var k = (innerHeight * .75 - b.top) / b.height;
      k = Math.max(0, Math.min(1, k));
      path.style.strokeDashoffset = len * (1 - k);
      svg.classList.toggle('arrived', k > .985);
    }
    build();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', build);
    if (document.fonts) document.fonts.ready.then(build);
  }

  /* ================= 7. פודקאסט: נטען מיוטיוב רק בלחיצה ================= */
  /* עמוד ההחלמה */
  function onView(el, fn, opt) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { fn(); return; }
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { fn(); o.disconnect(); } }, opt || { threshold: .4 }).observe(el);
  }
  // לעולם לא → היום לא
  var nev = document.querySelector('[data-never]');
  if (nev) {
    var go = function () { nev.classList.remove('go'); void nev.offsetWidth; nev.classList.add('go'); };
    onView(nev, function () { setTimeout(go, 500); });
    var again = document.querySelector('[data-never-again]'); if (again) again.addEventListener('click', go);
  }
  // קרחון: פנס מתחת למים
  var berg = document.querySelector('[data-berg]');
  if (berg) {
    var under = berg.querySelector('.berg-under'), uws = under.querySelectorAll('.uw');
    under.addEventListener('mousemove', function (e) {
      var r = under.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      under.style.setProperty('--mx', x + 'px'); under.style.setProperty('--my', y + 'px');
      berg.classList.add('touched');
      uws.forEach(function (w) {
        var b = w.getBoundingClientRect(), dx = b.left + b.width / 2 - e.clientX, dy = b.top + b.height / 2 - e.clientY;
        w.classList.toggle('shine', dx * dx + dy * dy < 130 * 130);
      });
    });
    under.addEventListener('mouseleave', function () { uws.forEach(function (w) { w.classList.remove('shine'); }); });
  }
  // שביל 12 האבנים: הולכים לבד, אבן אחרי אבן, ואפשר לעצור על כל אחת
  var p12 = document.querySelector('[data-path12]'), sdata = document.getElementById('steps12');
  if (p12 && sdata) {
    var ST = JSON.parse(sdata.textContent), stones = p12.querySelectorAll('.stone12'), trail = p12.querySelector('[data-trail]'),
        card = p12.querySelector('.step-card'), cn = p12.querySelector('[data-sc-n]'), cv = p12.querySelector('[data-sc-v]'), ct = p12.querySelector('[data-sc-t]');
    var cur = -1, timer = null, hold = false;
    var show = function (i) {
      cur = i;
      stones.forEach(function (s, k) { s.classList.toggle('on', k === i); s.classList.toggle('past', k < i); });
      trail.style.strokeDashoffset = (100 - (i / 11) * 100).toFixed(1);
      cn.textContent = 'צעד ' + (i + 1); cv.textContent = ST[i][0]; ct.textContent = ST[i][1];
      card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
    };
    var walk = function () { if (!hold) show((cur + 1) % 12); };
    stones.forEach(function (s, k) {
      s.addEventListener('mouseenter', function () { hold = true; show(k); });
      s.addEventListener('mouseleave', function () { hold = false; });
      s.addEventListener('click', function () { show(k); });
      s.addEventListener('focus', function () { hold = true; show(k); });
      s.addEventListener('blur', function () { hold = false; });
    });
    show(0);
    if (!still) onView(p12, function () { timer = setInterval(walk, 3200); }, { threshold: .3 });
  }
  // פנסים
  var lan = document.querySelector('[data-lanterns]');
  onView(lan, function () { lan.classList.add('glowing'); }, { threshold: .3 });

  /* טופס פנייה: מכין הודעה ופותח אותה בוואטסאפ או במייל. לא שולח לשום שרת */
  (function ask() {
    var f = document.querySelector('[data-ask]');
    if (!f) return;
    var note = document.querySelector('[data-note]'), sign = document.querySelector('[data-note-sign]'),
        err = f.querySelector('[data-ask-err]'), reachLabel = f.querySelector('[data-reach-label]'), reach = f.elements.reach;
    var TOPIC = { 'טיפול אישי': 'אשמח לשמוע על טיפול אישי.', 'להצטרף למעגל': 'אשמח לשמוע על המעגלים, ואולי להצטרף.',
      'התמכרות והחלמה': 'אשמח לליווי בהתמכרות ובהחלמה.', 'ליווי לבן משפחה': 'אשמח לליווי למשפחה של אדם מכור.',
      'רק לשאול שאלה': 'יש לי שאלה.' };
    function v(n) { var e = f.elements[n]; return e ? (e.value || '').trim() : ''; }
    function text() {
      var L = ['שלום דורון,'];
      if (v('topic')) L.push(TOPIC[v('topic')] + (v('for') === 'בשביל מישהו קרוב' && v('topic') !== 'ליווי לבן משפחה' ? ' הפנייה היא בשביל מישהו קרוב אליי.' : ''));
      else if (v('for') === 'בשביל מישהו קרוב') L.push('אני פונה בשביל מישהו קרוב אליי.');
      if (v('msg')) L.push(v('msg'));
      var back = [];
      if (v('how')) back.push(v('how') === 'מייל' ? 'במייל' : v('how') === 'וואטסאפ' ? 'בוואטסאפ' : 'בטלפון');
      if (v('reach')) back.push(v('reach'));
      if (v('when') && v('when') !== 'לא משנה') back.push('הכי נוח ' + v('when'));
      if (back.length) L.push('אפשר לחזור אליי ' + back.join(', ') + '.');
      L.push('תודה,' + (v('name') ? ' ' + v('name') : ''));
      return L;
    }
    function render() {
      var how = v('how');
      reachLabel.textContent = how === 'מייל' ? 'מייל' : 'טלפון';
      reach.type = how === 'מייל' ? 'email' : 'tel';
      reach.autocomplete = how === 'מייל' ? 'email' : 'tel';
      var L = text(), d = document.createElement('div');
      var r = v('reach');
      note.innerHTML = L.slice(0, -1).map(function (x) {
        d.textContent = x; var h = d.innerHTML;
        if (r) { d.textContent = r; var rr = d.innerHTML; h = h.split(rr).join('<bdi dir="ltr">' + rr + '</bdi>'); }
        return h;
      }).join('<br>');
      sign.textContent = L[L.length - 1];
      f.querySelectorAll('.ask-q').forEach(function (q) {
        q.classList.toggle('done', !!q.querySelector('input:checked') || (q.querySelector('[name=name]') && v('name') && v('reach')));
      });
    }
    var CIRCLE = { recovery: 'מעגל ההחלמה', families: 'מעגל המשפחות', silence: 'מעגל השקט' };
    var circ = CIRCLE[new URLSearchParams(location.search).get('circle')];
    if (circ) {
      var r0 = f.querySelector('input[name=topic][value="להצטרף למעגל"]'); if (r0) r0.checked = true;
      if (!f.elements.msg.value) f.elements.msg.value = 'מעניין אותי ' + circ + '.';
    }
    f.addEventListener('input', render); f.addEventListener('change', render); render();
    var via = 'wa';
    f.querySelectorAll('[data-send]').forEach(function (b) { b.addEventListener('click', function () { via = b.getAttribute('data-send'); }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var miss = [];
      if (!v('topic')) miss.push('במה אפשר לעזור');
      if (!v('how')) miss.push('איך לחזור אליך');
      if (!v('name')) miss.push('שם');
      if (!v('reach')) miss.push(v('how') === 'מייל' ? 'מייל' : 'טלפון');
      if (miss.length) { err.textContent = 'חסר עוד: ' + miss.join(', ') + '.'; return; }
      err.textContent = '';
      var body = text().join('\n');
      if (via === 'mail') location.href = 'mailto:drwqrd@gmail.com?subject=' + encodeURIComponent('פנייה מהאתר: ' + v('topic')) + '&body=' + encodeURIComponent(body);
      else window.open('https://wa.me/972544952740?text=' + encodeURIComponent(body), '_blank', 'noopener');
    });
  })();

  /* שעון הניקיון: ימים, שנים, ושעון של היום הזה */
  (function cleanClock() {
    var box = document.querySelector('[data-clean-clock]');
    if (!box) return;
    var CD = ((window.DD && window.DD.cleanDate) || '1989-01-26').split('-').map(Number);
    var fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    function il() {
      var o = {}; fmt.formatToParts(new Date()).forEach(function (p) { o[p.type] = +p.value; });
      return { y: o.year, m: o.month, d: o.day, h: o.hour, mi: o.minute, s: o.second };
    }
    function dayNum(y, m, d) { return Math.floor(Date.UTC(y, m - 1, d) / 864e5); }
    function he(n) { return n.toLocaleString('he-IL'); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function plural(n, one, two, many) { return n === 1 ? one : n === 2 ? two : n + ' ' + many; }

    var odo = box.querySelector('[data-cc-days]'), live = box.querySelector('[data-cc-live]'),
        arc = box.querySelector('[data-cc-arc]'), sun = box.querySelector('[data-cc-sun]'),
        left = box.querySelector('[data-cc-left]'), next = box.querySelector('[data-cc-next]'),
        ticks = box.querySelector('.cc-ticks');

    var t0 = il(), days = dayNum(t0.y, t0.m, t0.d) - dayNum(CD[0], CD[1], CD[2]);
    var years = t0.y - CD[0]; if (t0.m < CD[1] || (t0.m === CD[1] && t0.d < CD[2])) years--;

    // שנתות: אחת לכל שנה נקייה, מסביב לשעון
    var NS = 'http://www.w3.org/2000/svg';
    for (var i = 0; i < years; i++) {
      var a = (i / years) * Math.PI * 2 - Math.PI / 2, l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', 120 + Math.cos(a) * 110); l.setAttribute('y1', 120 + Math.sin(a) * 110);
      l.setAttribute('x2', 120 + Math.cos(a) * 116); l.setAttribute('y2', 120 + Math.sin(a) * 116);
      l.style.setProperty('--i', i); ticks.appendChild(l);
    }

    // מונה מתגלגל
    var str = he(days);
    odo.setAttribute('aria-label', str + ' ימים');
    odo.innerHTML = str.split('').map(function (ch, k) {
      if (!/\d/.test(ch)) return '<span class="odo-sep">' + ch + '</span>';
      var col = ''; for (var d = 0; d <= 9; d++) col += '<span>' + d + '</span>';
      return '<span class="odo-col" style="--k:' + k + ';--d:' + ch + '"><span class="odo-strip">' + col + '</span></span>';
    }).join('');
    function roll() { box.classList.add('rolled'); }
    if (still || !('IntersectionObserver' in window)) roll();
    else new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { setTimeout(roll, 250); o.disconnect(); } }, { threshold: .35 }).observe(odo);

    // אבני הדרך הבאות
    var nextYear = new Date(Date.UTC(t0.y + ((t0.m > CD[1] || (t0.m === CD[1] && t0.d >= CD[2])) ? 1 : 0), CD[1] - 1, CD[2]));
    var toYear = Math.round((nextYear - Date.UTC(t0.y, t0.m - 1, t0.d)) / 864e5);
    var round = Math.ceil((days + 1) / 1000) * 1000, toRound = round - days;
    var roundDate = new Date(Date.UTC(t0.y, t0.m - 1, t0.d) + toRound * 864e5);
    var df = new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    next.innerHTML =
      '<div><span class="k">עוד ' + he(toYear) + ' ימים</span><span class="v">' + (years + 1) + ' שנים</span><span class="d">' + df.format(nextYear) + '</span></div>' +
      '<div><span class="k">עוד ' + he(toRound) + ' ימים</span><span class="v">' + he(round) + ' ימים</span><span class="d">' + df.format(roundDate) + '</span></div>' +
      '<div class="cc-only"><span class="k">ובינתיים</span><span class="v">רק היום</span><span class="d">זה הכול</span></div>';

    // שעון חי: השנייה הזאת, והיום הזה
    function tick() {
      var t = il();
      var y = t.y - CD[0], m = t.m - CD[1], d = t.d - CD[2];
      if (d < 0) { m--; d += new Date(Date.UTC(t.y, t.m - 1, 0)).getUTCDate(); }
      if (m < 0) { y--; m += 12; }
      live.innerHTML = '<b>' + y + '</b> שנים · <b>' + m + '</b> חודשים · <b>' + d + '</b> ימים · ' +
        '<b class="clock">' + pad(t.h) + ':' + pad(t.mi) + ':' + pad(t.s) + '</b> של היום ה־' + he(days + 1);
      var f = (t.h * 3600 + t.mi * 60 + t.s) / 86400;
      arc.style.strokeDashoffset = (1000 * (1 - f)).toFixed(1);
      var ang = f * Math.PI * 2 - Math.PI / 2;
      sun.setAttribute('cx', (120 + Math.cos(ang) * 100).toFixed(2));
      sun.setAttribute('cy', (120 + Math.sin(ang) * 100).toFixed(2));
      var rem = 86400 - (t.h * 3600 + t.mi * 60 + t.s), rh = Math.floor(rem / 3600), rm = Math.floor(rem % 3600 / 60);
      left.textContent = 'נשארו ' + rh + ':' + pad(rm) + ' שעות';
    }
    tick(); setInterval(tick, 1000);
  })();

  /* כאבים שאיש אינו רואה: השורות נכנסות אחת אחרי השנייה */
  var alone = document.querySelector('.alone');
  if (alone && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (es, o) { es.forEach(function (e) { if (e.isIntersecting) { alone.classList.add('in'); o.disconnect(); } }); },
      { rootMargin: '0px 0px 10% 0px' }).observe(alone);
  } else if (alone) alone.classList.add('in');

  /* הדרך שלי: המעגל של השלב שקוראים בו נדלק */
  var wayGrid = document.querySelector('.way-grid');
  if (wayGrid && 'IntersectionObserver' in window) {
    var dims = wayGrid.querySelectorAll('[data-dim]');
    var dio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          dims.forEach(function (d) { d.classList.toggle('on', d === e.target); });
          wayGrid.setAttribute('data-on', e.target.getAttribute('data-dim'));
        }
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    dims.forEach(function (d) { dio.observe(d); });
    wayGrid.setAttribute('data-on', '1'); if (dims[0]) dims[0].classList.add('on');
  }

  /* שאלות שנושאים בשקט: לגעת בשאלה */
  var field = document.querySelector('[data-carried]'), answer = document.querySelector('[data-carried-answer]');
  if (field) {
    field.addEventListener('click', function (e) {
      var b = e.target.closest('.carried'); if (!b) return;
      var was = b.classList.contains('mine');
      field.querySelectorAll('.carried').forEach(function (x) { x.classList.remove('mine'); x.setAttribute('aria-pressed', 'false'); });
      field.classList.toggle('chosen', !was);
      if (!was) { b.classList.add('mine'); b.setAttribute('aria-pressed', 'true'); }
      if (answer) answer.classList.toggle('on', !was);
    });
  }

  /* כפתור חזרה למעלה: מופיע אחרי גלילה */
  var toTop = document.querySelector('[data-to-top]');
  if (toTop) {
    var tt = function () { toTop.classList.toggle('on', scrollY > innerHeight * .8); };
    addEventListener('scroll', tt, { passive: true }); tt();
    toTop.addEventListener('click', function () {
      scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
      var m = document.getElementById('main'); if (m) setTimeout(function () { m.focus({ preventScroll: true }); }, still ? 0 : 700);
    });
  }

  /* מחשבות מהדרך: שלושה מאמרים שמתחלפים כל יום */
  var tbox = document.querySelector('[data-thoughts]'), tpool = document.getElementById('thought-pool');
  if (tbox && tpool) {
    try {
      var pool = JSON.parse(tpool.textContent), n = pool.length;
      var dayN = Math.floor(Date.now() / 864e5), start = (dayN * 3) % n;
      var esc = function (t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; };
      tbox.innerHTML = [0, 5, 10].map(function (k) {
        var a = pool[(start + k) % n];
        return '<a class="thought" href="' + esc(a.href) + '" target="_blank" rel="noopener">' +
          '<span class="t-ribbon" aria-hidden="true"></span><span class="t-cap" aria-hidden="true">' + esc(a.cap) + '</span>' +
          '<svg class="t-em" viewBox="0 0 40 40" aria-hidden="true"><circle class="t-ring" cx="20" cy="21" r="17"/>' + a.em + '</svg>' +
          '<span class="t-shelf">' + esc(a.shelf) + '</span><span class="t-title">' + esc(a.title) + '</span><span class="t-blurb">' + esc(a.blurb) +
          '</span><span class="t-go"><span class="t-line"></span>לקריאת המאמר ←</span></a>';
      }).join('');
    } catch (err) {}
  }

  /* שלוש דלתות: הטיה קלה ואור שעוקב אחרי העכבר */
  if (!still && window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.door').forEach(function (d) {
      d.addEventListener('mousemove', function (e) {
        var r = d.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        d.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        d.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        d.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg');
        d.style.setProperty('--rx', ((.5 - y) * 5).toFixed(2) + 'deg');
      });
      d.addEventListener('mouseleave', function () { d.style.setProperty('--rx', '0deg'); d.style.setProperty('--ry', '0deg'); });
    });
  }

  /* ספריית חוכמה: ספר אחד פתוח בכל מדף */
  document.querySelectorAll('[data-shelf]').forEach(function (shelf) {
    var books = shelf.querySelectorAll('.book');
    function open(b) {
      if (b.classList.contains('on')) return;
      books.forEach(function (x) { x.classList.toggle('on', x === b); });
    }
    books.forEach(function (b) {
      b.addEventListener('click', function (e) { if (!b.classList.contains('on')) { e.preventDefault(); open(b); } });
      b.addEventListener('focus', function () { open(b); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && e.target === b) { var a = b.querySelector('h3 a'); if (a) a.click(); }
      });
      if (window.matchMedia('(hover: hover)').matches) {
        var t; b.addEventListener('mouseenter', function () { t = setTimeout(function () { open(b); }, 260); });
        b.addEventListener('mouseleave', function () { clearTimeout(t); });
      }
    });
  });

  function youtube(a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + a.getAttribute('data-yt') + '?autoplay=1&rel=0';
      f.title = a.getAttribute('data-yt-title');
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.allowFullscreen = true;
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      var box = document.createElement('div');
      box.className = 'yt-frame';
      box.appendChild(f);
      a.replaceWith(box);
      f.focus();
    });
  }

  /* ================= 8. מעגל מדבר: אבן דיבור, גלי הקשבה, קולות ================= */
  // משפטים שנאמרים במעגלים כאלה. לא ציטוטים של אנשים מסוימים.
  var VOICES = [
    'היום שלושה חודשים. אמרתי את זה בקול בפעם הראשונה.',
    'חשבתי שרק אני מרגיש ככה.',
    'לא באתי לדבר. באתי רק לשבת. וזה הספיק.',
    'השבוע היה קשה. אבל לא ברחתי.',
    'אני לא צריכה שתתקנו אותי. רק שתשמעו.',
    'רק להיום. ואנחנו כאן, ביחד.',
    'צחקתי פה היום. שכחתי שאני יודע.',
    'מישהו פה אמר את מה שלא העזתי להגיד.',
    'ביקשתי עזרה. זה הדבר הכי קשה שעשיתי השנה.',
    'אני מתגעגעת. וזה בסדר.',
    'עוד יום אחד.'
  ];
  var LAST = 'והכיסא הזה מחכה לך.';

  function talkingCircle(wrap) {
    var svg = wrap.querySelector('svg');
    var stone = svg.querySelector('.stone');
    var ripples = svg.querySelector('.ripples');
    var voice = wrap.querySelector('.circle-voice span');
    var NS = 'http://www.w3.org/2000/svg';
    var chairs = Array.prototype.slice.call(svg.querySelectorAll('.chair'))
      .sort(function (a, b) { return a.dataset.order - b.dataset.order; });
    var host = svg.querySelector('.chair.host');
    var turn = 0, timer = null, running = false, voiceIdx = 0;

    function pos(ch) {
      var x = +ch.dataset.x, y = +ch.dataset.y;
      return { x: x, y: y, sx: 200 + (x - 200) * .72, sy: 200 + (y - 200) * .72 };
    }
    function say(text) {
      voice.classList.remove('on');
      setTimeout(function () { voice.textContent = text; voice.classList.add('on'); }, still ? 0 : 450);
    }
    function speak(k) {
      var ch = chairs[k], p = pos(ch), empty = ch.classList.contains('empty');
      chairs.forEach(function (c) { c.classList.remove('speaking'); });
      ch.classList.add('speaking');
      stone.style.transform = 'translate(' + p.sx.toFixed(1) + 'px, ' + p.sy.toFixed(1) + 'px)';
      if (empty) { say(LAST); wrap.classList.add('waiting'); return; }
      wrap.classList.remove('waiting');
      say(ch === host ? 'רק להיום. ואנחנו כאן, ביחד.' : VOICES[voiceIdx++ % VOICES.length]);
      if (still) return;
      // גל הקשבה: יוצא מהמדבר ומגיע לכל השאר לפי המרחק
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', 30);
      c.setAttribute('class', 'wave');
      ripples.appendChild(c);
      setTimeout(function () { c.remove(); }, 3200);
      chairs.forEach(function (o) {
        if (o === ch) return;
        var q = pos(o), d = Math.hypot(q.x - p.x, q.y - p.y);
        setTimeout(function () {
          o.classList.add('heard');
          setTimeout(function () { o.classList.remove('heard'); }, 1100);
        }, d * 5.5);
      });
    }
    function next() {
      speak(turn);
      var wait = chairs[turn].classList.contains('empty') ? 7000 : 4600;
      turn = (turn + 1) % chairs.length;
      if (running) timer = setTimeout(next, wait);
    }
    function start() { if (running || still) return; running = true; wrap.classList.add('live'); next(); }
    function stop() { running = false; clearTimeout(timer); }

    // מעבר עם העכבר או מקלדת על כיסא: האבן עוברת אליו
    chairs.forEach(function (ch, k) {
      ch.addEventListener('mouseenter', function () { stop(); turn = k; speak(k); });
      ch.addEventListener('mouseleave', function () { if (!still) { turn = (k + 1) % chairs.length; timer = setTimeout(start, 2500); } });
      ch.addEventListener('focus', function () { stop(); turn = k; speak(k); });
    });

    if (still || !('IntersectionObserver' in window)) { speak(chairs.length - 1); return; }
    // מתחילים אחרי שכל הכיסאות התמלאו, ועוצרים כשהמעגל לא על המסך
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) setTimeout(start, running ? 0 : 2600);
      else stop();
    }, { threshold: .3 }).observe(wrap);
  }

  /* ================= הפעלה ================= */
  function init() {
    document.querySelectorAll('[data-sky]').forEach(Sky);
    document.querySelectorAll('canvas[data-mornings]').forEach(mornings);
    document.querySelectorAll('a[data-yt]').forEach(youtube);
    document.querySelectorAll('[data-talking-circle]').forEach(talkingCircle);
    var th = document.querySelector('svg.thread');
    if (th && !still) th && thread(th);
    threshold(inkPage);
    document.addEventListener('dd-time-change', inkPage);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
