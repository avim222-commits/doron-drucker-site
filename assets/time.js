/* "רק להיום": האתר משתנה לפי השעה בישראל.
   נטען בראש הדף (בלי defer) כדי שהצבעים ייקבעו לפני שהדף מצויר. */
(function () {
  'use strict';

  /* ===== הגדרות ===== */
  // דורון אישר להזכיר את שנות הניקיון. התאריך המדויק נמסר ע״י אבי, 2026-12-12.
  var CLEAN_DATE = '1989-01-26';

  // TODO: להחליף במשפטים של דורון עצמו. אלה משפטים זמניים לדוגמה.
  var DAILY = [
    'רק להיום. מחר יקבל את התשובה שלו מחר.',
    'לא צריך להיות מוכנים. מספיק להיות כאן.',
    'מה שמסתירים גדל בחושך. מה שנאמר בקול מתחיל להחלים.',
    'בקשת עזרה היא לא סוף הכוח. היא ההתחלה שלו.',
    'אף אחד לא מחלים לבד, ואף אחד לא מחלים במקום מישהו אחר.',
    'לאט זה גם קצב.',
    'כאב לא אומר שמשהו לא בסדר. לפעמים הוא אומר שמשהו חשוב.',
    'הדבר הקטן שנעשה היום נחשב.',
    'אפשר להתחיל מחדש גם באמצע היום.',
    'השקט הוא לא ריק. הוא מקום.',
    'לפעמים הצעד הבא הוא רק לשבת ולהקשיב.',
    'אין צורך לסדר את כל החיים. רק את השעה הקרובה.',
    'מישהו כבר עבר את הדרך הזאת, והוא ישמח ללכת לצדך.',
    'מה שקשה עכשיו יעבור. גם מה שטוב יעבור, ולכן כדאי לשים לב אליו.'
  ];

  // הכותרת הראשית בדף הבית משתנה לפי השעה
  var HERO = {
    dawn: ['בוקר חדש<br>לא שואל מה היה אתמול', 'אפשר להתחיל מכאן. מהיום הזה, ולא מעבר לו.'],
    day: ['מה הביא אותך לכאן,<br>דווקא היום?', 'אולי עייפות. אולי משהו שכבר אי אפשר לשאת לבד. לא צריך לדעת את התשובה כדי להתחיל.'],
    dusk: ['היום כמעט נגמר.<br>מה נשאר ממנו בך?', 'בערב לפעמים הכי קשה להיות לבד עם מה שעלה. אפשר לא להיות לבד.'],
    night: ['הלילה ארוך?<br>אפשר לא לבד.', 'אפשר לכתוב עכשיו, ואחזור אליך בבוקר. ואם קשה מאוד ממש עכשיו, ער"ן זמינים בכל שעה בטלפון 1201.']
  };

  var TIMES = ['dawn', 'day', 'dusk', 'night'];
  var GREET = {
    dawn: 'בוקר. היום עוד לא התחיל לבקש דבר.',
    day: 'צהריים טובים.',
    dusk: 'ערב. אפשר להניח את היום.',
    night: 'לילה. גם עכשיו אפשר.'
  };

  /* ===== השעה בירושלים ===== */
  function jerusalemNow() {
    var parts = {};
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
    return {
      y: +parts.year, m: +parts.month, d: +parts.day,
      h: (+parts.hour) + (+parts.minute) / 60
    };
  }

  // זריחה ושקיעה משוערות לפי עונה (ישראל: כ-10 שעות אור בדצמבר, כ-14 ביוני)
  function sunTimes(now) {
    var start = Date.UTC(now.y, 0, 1);
    var doy = Math.floor((Date.UTC(now.y, now.m - 1, now.d) - start) / 864e5);
    var len = 12 + 2 * Math.sin(2 * Math.PI * (doy - 80) / 365);
    var noon = 12.1;
    return { rise: noon - len / 2, set: noon + len / 2 };
  }

  function timeOfDay(now, sun) {
    var h = now.h;
    if (h >= sun.rise - 0.75 && h < sun.rise + 1.5) return 'dawn';
    if (h >= sun.rise + 1.5 && h < sun.set - 1.25) return 'day';
    if (h >= sun.set - 1.25 && h < sun.set + 0.75) return 'dusk';
    return 'night';
  }

  var now = jerusalemNow();
  var sun = sunTimes(now);
  var natural = timeOfDay(now, sun);

  // אפשר לראות את האתר בשעה אחרת: ?t=night או הבורר בתחתית הדף
  var forced = null;
  try {
    var q = new URLSearchParams(location.search).get('t');
    if (TIMES.indexOf(q) > -1) { forced = q; sessionStorage.setItem('dd-time', q); }
    else forced = sessionStorage.getItem('dd-time');
    if (TIMES.indexOf(forced) < 0) forced = null;
  } catch (e) { /* בלי אחסון: ממשיכים בשעה האמיתית */ }

  // האתר נפתח תמיד בלילה (בקשת אבי, 2026-12-15). הבורר בתחתית מחליף שעה.
  var DEFAULT = 'night';
  var current = forced || DEFAULT;
  document.documentElement.setAttribute('data-time', current);
  document.documentElement.classList.add('js');

  // נשימה אחת לפני הכניסה: רק בדף הבית, פעם אחת בביקור, ולא למי שביקש פחות תנועה
  try {
    if (/(^|\/)(index\.html)?$/.test(location.pathname) && !sessionStorage.getItem('dd-breathed') &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.documentElement.classList.add('breathe');
    }
  } catch (e) {}

  function setHero(t) {
    var h = document.querySelector('[data-hero-h]'), p = document.querySelector('[data-hero-sub]');
    if (h) h.innerHTML = HERO[t][0];
    if (p) p.textContent = HERO[t][1];
  }

  /* ===== מיקום השמש או הירח בשמיים ===== */
  function skyPosition(t) {
    var h = now.h, rise = sun.rise, set = sun.set;
    if (t !== natural) {
      // תצוגה מאולצת: מיקום אופייני לכל שעה
      return { dawn: [0.12, 0.18], day: [0.5, 0.82], dusk: [0.86, 0.16], night: [0.62, 0.66] }[t];
    }
    if (t === 'night') {
      var nightLen = 24 - (set - rise);
      var p = ((h - set + 24) % 24) / nightLen;
      return [p, Math.sin(Math.PI * Math.min(Math.max(p, 0), 1)) * 0.75];
    }
    var pd = (h - rise) / (set - rise);
    pd = Math.min(Math.max(pd, -0.05), 1.05);
    return [pd, Math.max(Math.sin(Math.PI * pd), -0.1) * 0.85];
  }

  function daysClean() {
    var c = CLEAN_DATE.split('-');
    var a = Date.UTC(+c[0], +c[1] - 1, +c[2]);
    var b = Date.UTC(now.y, now.m - 1, now.d);
    return Math.floor((b - a) / 864e5);
  }

  function dailyIndex() {
    return Math.floor(Date.UTC(now.y, now.m - 1, now.d) / 864e5) % DAILY.length;
  }

  function fill() {
    var el;
    var pos = skyPosition(current);
    document.querySelectorAll('[data-sky]').forEach(function (sky) {
      sky.style.setProperty('--az', pos[0].toFixed(3));
      sky.style.setProperty('--alt', pos[1].toFixed(3));
      if (!sky.querySelector('.stars')) {
        var stars = document.createElement('div');
        stars.className = 'stars';
        stars.setAttribute('aria-hidden', 'true');
        // כוכבים קבועים (אותו פיזור בכל ביקור)
        var seed = 7;
        function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
        for (var i = 0; i < 70; i++) {
          var s = document.createElement('i');
          s.style.left = (rnd() * 100).toFixed(2) + '%';
          s.style.top = (rnd() * 92).toFixed(2) + '%';
          s.style.animationDelay = (rnd() * 6).toFixed(2) + 's';
          if (rnd() > 0.85) s.className = 'b';
          stars.appendChild(s);
        }
        sky.insertBefore(stars, sky.firstChild);
      }
    });

    if ((el = document.querySelector('[data-greet]'))) el.textContent = GREET[current];
    setHero(current);
    if ((el = document.querySelector('[data-daily]'))) el.textContent = DAILY[dailyIndex()];

    document.querySelectorAll('[data-years]').forEach(function (d) {
      var c = CLEAN_DATE.split('-'), y = now.y - +c[0];
      if (now.m < +c[1] || (now.m === +c[1] && now.d < +c[2])) y--;
      d.textContent = y;
    });
    document.querySelectorAll('[data-days]').forEach(function (d) {
      d.textContent = daysClean().toLocaleString('he-IL');
    });

    document.querySelectorAll('[data-all-daily]').forEach(function (list) {
      var today = dailyIndex();
      DAILY.forEach(function (txt, i) {
        var li = document.createElement('li');
        li.textContent = txt;
        if (i === today) { li.className = 'today'; li.setAttribute('aria-current', 'date'); }
        list.appendChild(li);
      });
    });

    // בורר השעה בתחתית
    document.querySelectorAll('[data-set-time]').forEach(function (b) {
      var t = b.getAttribute('data-set-time');
      b.setAttribute('aria-pressed', String(t === current));
      if (t === natural) b.setAttribute('title', b.textContent + ' (עכשיו בישראל)');
      b.addEventListener('click', function () {
        try {
          if (t === DEFAULT) sessionStorage.removeItem('dd-time');
          else sessionStorage.setItem('dd-time', t);
        } catch (e) {}
        var u = new URL(location.href); u.searchParams.delete('t');
        history.replaceState(null, '', u);
        current = t;
        document.documentElement.setAttribute('data-time', t);
        document.querySelectorAll('[data-set-time]').forEach(function (o) {
          o.setAttribute('aria-pressed', String(o === b));
        });
        var p = skyPosition(t);
        document.querySelectorAll('[data-sky]').forEach(function (sky) {
          sky.style.setProperty('--az', p[0].toFixed(3));
          sky.style.setProperty('--alt', p[1].toFixed(3));
        });
        var g = document.querySelector('[data-greet]');
        if (g) g.textContent = GREET[t];
        setHero(t);
        document.dispatchEvent(new CustomEvent('dd-time-change', { detail: t }));
      });
    });

    // תפריט בנייד
    var toggle = document.querySelector('.nav-toggle');
    if (toggle) toggle.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', String(open));
    });

    // הכיסא הפנוי בעמוד הקבוצות
    var chair = document.querySelector('[data-empty-chair]');
    if (chair) {
      var openJoin = function (e) {
        if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        document.body.classList.add('chair-taken');
        var target = document.getElementById('join');
        target.removeAttribute('hidden');
        target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
        target.focus({ preventScroll: true });
      };
      chair.addEventListener('click', openJoin);
      chair.addEventListener('keydown', openJoin);
    }

    // הופעה איטית של קטעים בגלילה
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px 25% 0px' });
      document.querySelectorAll('.reveal').forEach(function (r) { io.observe(r); });
    } else {
      document.querySelectorAll('.reveal').forEach(function (r) { r.classList.add('in'); });
    }
  }

  // לשימוש של magic.js
  window.DD = {
    cleanDate: CLEAN_DATE,
    today: Date.UTC(now.y, now.m - 1, now.d),
    current: function () { return current; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill);
  else fill();
})();
