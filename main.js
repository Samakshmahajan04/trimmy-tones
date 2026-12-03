/* =========================================================
   TRIMMY TONES — "Issue 01" interactions & animation
   ========================================================= */

// ===== EDIT: salon WhatsApp number (country code, no + or spaces) =====
const WHATSAPP = "919800000000";
// ===== EDIT: opening hours (24h, India time) =====
const OPEN = { from: 10 * 60, to: 20 * 60 + 30 };

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const hasGSAP = !!(window.gsap && window.ScrollTrigger);
const animate = hasGSAP && !reduceMotion;

const waLink = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
$('#waFab').href = waLink("Hi Trimmy Tones! I'd like to book an appointment.");

/* ---------- Live "Open now" status (India time) ---------- */
function updateStatus() {
  const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false })
    .format(new Date()).split(':').map(Number);
  const mins = h * 60 + m, open = mins >= OPEN.from && mins < OPEN.to;
  $$('[data-status]').forEach(el => {
    el.classList.add('status');
    el.classList.toggle('open', open);
    $('span', el).textContent = open ? 'Open now · till 8:30 PM' : 'Closed · opens 10 AM';
  });
}
updateStatus();
setInterval(updateStatus, 60000);

/* ---------- Booking token number ---------- */
$('#tokenNo').textContent = String(Math.floor(1000 + Math.random() * 9000));

/* ---------- Footer wordmark ---------- */
$('#mega').innerHTML = [...'Trimmy'].map(c => `<span>${c}</span>`).join('') + '<span>&nbsp;</span>' +
  [...'Tones'].map(c => `<span><em>${c}</em></span>`).join('');

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (animate && window.Lenis) {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToTarget = target => {
  if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -50, duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
  else (typeof target === 'number' ? scrollTo({ top: target, behavior: 'smooth' }) : target.scrollIntoView({ behavior: 'smooth' }));
};

/* ---------- Mobile menu ---------- */
const body = document.body;
const setMenu = open => {
  body.classList.toggle('menu-open', open);
  $('#burger').setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  if (lenis) open ? lenis.stop() : lenis.start();
};
$('#burger').addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));

/* ---------- Anchor links ---------- */
$$('[data-link]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  if (!id || !id.startsWith('#')) return;
  e.preventDefault();
  setMenu(false);
  if (a.dataset.tab) switchTab(a.dataset.tab);
  scrollToTarget(id === '#top' ? 0 : $(id));
}));

/* ---------- Nav hides on scroll down ---------- */
(() => {
  const nav = $('#nav');
  let last = 0;
  const onScroll = y => {
    nav.classList.toggle('hide', y > last && y > 400 && !body.classList.contains('menu-open'));
    last = y;
  };
  if (lenis) lenis.on('scroll', l => onScroll(l.scroll));
  else addEventListener('scroll', () => onScroll(scrollY), { passive: true });
})();

/* ---------- Rate card tabs ---------- */
const tabs = $$('.tab');
const pill = $('#tabPill');
function placePill(tab, instant) {
  const p = { x: tab.offsetLeft, y: tab.offsetTop, width: tab.offsetWidth, height: tab.offsetHeight };
  if (hasGSAP) gsap.to(pill, { ...p, duration: instant ? 0 : 0.6, ease: 'expo.out' });
  else Object.assign(pill.style, { transform: `translate(${p.x}px,${p.y}px)`, width: p.width + 'px', height: p.height + 'px' });
}
function switchTab(name) {
  const tab = tabs.find(t => t.dataset.t === name);
  const current = $('.menu.active'), next = $('#menu-' + name);
  if (!tab || current === next) return;
  tabs.forEach(t => t.classList.toggle('active', t === tab));
  placePill(tab);
  if (animate) {
    gsap.to($$('.item', current), {
      opacity: 0, x: -14, duration: 0.22, stagger: 0.025, ease: 'power2.in',
      onComplete() {
        current.classList.remove('active');
        gsap.set($$('.item', current), { clearProps: 'all' });
        next.classList.add('active');
        gsap.fromTo($$('.item', next), { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.6, stagger: 0.05, ease: 'expo.out' });
        ScrollTrigger.refresh();
      }
    });
  } else {
    current.classList.remove('active');
    next.classList.add('active');
  }
}
tabs.forEach(t => t.addEventListener('click', () => switchTab(t.dataset.t)));
const pillInit = () => placePill($('.tab.active'), true);
requestAnimationFrame(pillInit);
addEventListener('resize', pillInit);
document.fonts && document.fonts.ready.then(pillInit);

/* ---------- Booking token -> WhatsApp ---------- */
(() => {
  const form = $('#bookForm'), date = $('#fDate');
  date.min = new Date().toISOString().split('T')[0];
  const shake = el => {
    el.focus();
    if (hasGSAP) gsap.fromTo(el.closest('.field'), { x: -10 }, { x: 0, duration: 0.6, ease: 'elastic.out(1,0.3)' });
  };
  form.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#fName');
    if (!name.value.trim()) return shake(name);
    if (!date.value) return shake(date);
    const nice = new Date(date.value + 'T00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    const msg = `Hi Trimmy Tones! Token #${$('#tokenNo').textContent}\nI'd like to book:\n\n• Name: ${name.value.trim()}\n• For: ${$('input[name="for"]:checked').value}\n• Service: ${$('#fService').value}\n• Date: ${nice}\n• Time: ${$('#fTime').value}`;
    // A real link the visitor taps (pop-ups opened by script are blocked on many phones and shared pages)
    $('#waGo').href = waLink(msg);
    const sent = $('#sent'), parts = $$('.mono,h3,p,.btn', sent);
    if (hasGSAP) {
      gsap.killTweensOf([sent, ...parts]);
      gsap.set(parts, { clearProps: 'all' });
      gsap.timeline()
        .fromTo(sent, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.9, ease: 'expo.inOut' })
        .from(parts, { y: 24, opacity: 0, stagger: 0.07, duration: 0.6, ease: 'expo.out' }, '-=.35');
    } else sent.style.clipPath = 'inset(0 0 0% 0)';
    $('#waGo').focus({ preventScroll: true });
  });
  $('#editSlip').addEventListener('click', () => {
    const sent = $('#sent');
    if (hasGSAP) gsap.to(sent, { clipPath: 'inset(0 0 100% 0)', duration: 0.7, ease: 'expo.inOut' });
    else sent.style.clipPath = 'inset(0 0 100% 0)';
    $('#fName').focus({ preventScroll: true });
  });
})();

/* =========================================================
   Motion. Skipped if GSAP is missing or the visitor
   prefers reduced motion.
   ========================================================= */
if (!animate) {
  document.documentElement.classList.remove('js');
  $('#loader').remove();
} else {
  gsap.registerPlugin(ScrollTrigger);
  history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  initMotion();
}

function initMotion() {
  gsap.set('.hero h1 .line > span', { yPercent: 110 });
  gsap.set('.hero-fade', { opacity: 0, y: 24 });
  gsap.set('.hero-pop', { scale: 0 });
  lenis && lenis.stop();
  initScroll();
  // wait for fonts so the letters are measured correctly (max 1.5s)
  Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(windowZoom);
}

/* ---------- Opening: Window Zoom ----------
   Huge "TONES" letters are cut out of a plum screen, so the cover
   shows through them like windows. Then the camera dives through
   the stem of the "T" into the site. */
function windowZoom() {
  const loader = $('#loader');
  const W = innerWidth, H = innerHeight, cx = W / 2, cy = H / 2;
  const fs = Math.min(W * 0.25, H * 0.42);
  loader.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}">
      <defs><mask id="wzMask">
        <rect width="${W}" height="${H}" fill="#fff"/>
        <text id="wzText" x="${cx}" y="${cy + fs * 0.35}" text-anchor="middle" font-family="Bodoni Moda" font-weight="900" font-size="${fs}" letter-spacing="${-fs * 0.04}" fill="#000">TONES</text>
      </mask></defs>
      <rect width="${W}" height="${H}" fill="#3B1424" mask="url(#wzMask)"/>
      <text class="wz-lbl" x="${cx}" y="${cy - fs * 0.6}" text-anchor="middle" font-family="Bodoni Moda" font-style="italic" font-size="${Math.max(30, fs * 0.26)}" fill="#F4CFD9">Trimmy</text>
      <text class="wz-lbl" x="${cx}" y="${cy + fs * 0.82}" text-anchor="middle" font-family="IBM Plex Mono" font-size="${Math.max(10, fs * 0.06)}" letter-spacing="${Math.max(3, fs * 0.03)}" fill="#F4CFD9">UNISEX SALON · UDHAMPUR</text>
    </svg>`;
  loader.classList.add('ready');

  const svg = $('svg', loader), text = $('#wzText');
  const b = text.getExtentOfChar(0);
  const ox = b.x + b.width / 2, oy = b.y + b.height * 0.6;
  const zoom = (Math.max(W, H) / (b.width * 0.2)) * 2.4;

  gsap.set('#hero', { scale: 1.3 });
  gsap.timeline()
    .from(text, { opacity: 0, scale: 0.75, svgOrigin: `${cx} ${cy}`, duration: 1.4, ease: 'expo.out' })
    .from('.wz-lbl', { opacity: 0, y: 30, stagger: 0.15, duration: 1, ease: 'expo.out' }, 0.3)
    .to('#hero', { scale: 1.18, duration: 2.2, ease: 'none' }, 0)
    .to('.wz-lbl', { opacity: 0, duration: 0.4 }, 1.9)
    .to(svg, { scale: zoom, transformOrigin: `${ox}px ${oy}px`, duration: 1.5, ease: 'expo.in' }, 2.1)
    .to('#hero', { scale: 1, duration: 1.5, ease: 'expo.out', clearProps: 'transform' }, 3.45)
    .add(() => { loader.remove(); lenis && lenis.start(); }, 3.6)
    .add(heroIntro(), 3.5)
    .add(() => ScrollTrigger.refresh(), 5);
}

function heroIntro() {
  return gsap.timeline({ defaults: { ease: 'expo.out' } })
    .to('.hero h1 .line > span', { yPercent: 0, duration: 1.5 }, 0)
    .to('.hero-fade', { opacity: 1, y: 0, duration: 1.2, stagger: 0.08 }, 0.25)
    .to('.hero-pop', { scale: 1, duration: 1.1, stagger: 0.15, ease: 'back.out(1.7)' }, 0.7);
}

function initScroll() {
  /* ---------- Desktop mouse effects ---------- */
  if (finePointer) {
    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.6, ease: 'power3.out' });
      });
      el.addEventListener('mouseleave', () => gsap.to(el, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1,0.35)' }));
    });

    // cover: inset photo and sticker drift with the mouse
    const layers = $$('[data-depth]').map(el => ({ d: +el.dataset.depth, x: gsap.quickTo(el, 'x', { duration: 1, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 1, ease: 'power3' }) }));
    $('#hero').addEventListener('mousemove', e => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      layers.forEach(l => { l.x(nx * 26 * l.d); l.y(ny * 26 * l.d); });
    });

    // contents: floating photo follows the cursor
    if (innerWidth > 1000) {
      const box = $('#hoverImg'), imgs = $$('img', box), list = $('#svList');
      const hx = gsap.quickTo(box, 'x', { duration: 0.7, ease: 'power3' });
      const hy = gsap.quickTo(box, 'y', { duration: 0.7, ease: 'power3' });
      const hr = gsap.quickTo(box, 'rotation', { duration: 0.8, ease: 'power3' });
      let lastX = 0;
      list.addEventListener('mousemove', e => {
        hx(e.clientX); hy(e.clientY);
        hr(gsap.utils.clamp(-12, 12, (e.clientX - lastX) * 0.5));
        lastX = e.clientX;
      });
      list.addEventListener('mouseenter', () => gsap.to(box, { opacity: 1, scale: 1, duration: 0.6, ease: 'expo.out' }));
      list.addEventListener('mouseleave', () => gsap.to(box, { opacity: 0, scale: 0.6, duration: 0.5, ease: 'expo.out' }));
      $$('.sv', list).forEach(row => row.addEventListener('mouseenter', () => {
        imgs.forEach((im, i) => im.classList.toggle('on', i === +row.dataset.img));
      }));
    }
  }

  /* ---------- Cover on scroll: masthead lifts, photo drifts, sticker spins ---------- */
  const st = { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to('.masthead', { yPercent: -35, ease: 'none', scrollTrigger: st });
  gsap.to('#heroArch img', { yPercent: 12, scale: 1.08, ease: 'none', scrollTrigger: st });
  gsap.to('.sticker', { rotation: '+=160', ease: 'none', scrollTrigger: st });

  /* ---------- Headlines: masked line reveal ---------- */
  $$('.h2').forEach(h => {
    gsap.from($$('.line > span', h), {
      yPercent: 110, duration: 1.3, stagger: 0.1, ease: 'expo.out',
      scrollTrigger: { trigger: h, start: 'top 88%' }
    });
  });

  /* ---------- Fade-ups ---------- */
  ScrollTrigger.batch('.reveal-up', {
    start: 'top 90%',
    onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out', overwrite: true })
  });

  /* ---------- Paper items that keep their tilt ---------- */
  [['.paper', 0], ['.feature-inset', 0.2]].forEach(([sel, d]) => {
    gsap.fromTo(sel, { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: 1.3, delay: d, ease: 'expo.out', scrollTrigger: { trigger: sel, start: 'top 90%' } });
  });
  gsap.fromTo('.clip', { opacity: 0, y: 80 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.letters-grid', start: 'top 85%' } });

  /* ---------- Photo reveals + parallax ---------- */
  $$('.img-reveal').forEach(el => {
    gsap.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  $$('[data-parallax]').forEach(img => {
    gsap.fromTo(img, { yPercent: -8, scale: 1.2 }, { yPercent: 8, scale: 1.2, ease: 'none', scrollTrigger: { trigger: img.parentElement, scrub: true } });
  });

  /* ---------- Ticker reacts to scroll speed ---------- */
  loopRow($('#marquee'), 0.9, -1);

  /* ---------- Pull quote lights up word by word ---------- */
  (() => {
    const p = $('#manifesto');
    p.innerHTML = p.textContent.split(/(\s+)/).map(w => /^\s+$/.test(w) ? ' ' : `<span class="word">${w}</span>`).join('');
    gsap.to($$('.word', p), { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: p, start: 'top 80%', end: 'bottom 50%', scrub: true } });
  })();

  /* ---------- Rate card rows ---------- */
  gsap.from('#menu-women .item', { opacity: 0, x: 20, stagger: 0.06, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '#menu-women', start: 'top 85%' } });


  /* ---------- Street Style: horizontal pinned scroll (desktop) ---------- */
  ScrollTrigger.matchMedia({
    '(min-width: 769px)': () => {
      const track = $('#lbTrack');
      const dist = () => track.scrollWidth - innerWidth;
      gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: '#lookbook', start: 'top top', end: () => '+=' + dist(),
          pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
          onUpdate: s => gsap.set('#lbBar', { scaleX: s.progress })
        }
      });
      gsap.fromTo($$('.lb-card', track), { y: 120, opacity: 0 }, {
        y: 0, opacity: 1, stagger: 0.08, duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: '#lookbook', start: 'top 70%' }
      });
    }
  });

  /* ---------- Back cover wordmark ---------- */
  gsap.from('#mega > span', { yPercent: 110, stagger: 0.04, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '#mega', start: 'top 95%' } });

  addEventListener('load', () => ScrollTrigger.refresh());
}

/* Infinite ticker that speeds up and flips with scroll */
function loopRow(row, base, dir) {
  let x = 0, d = dir;
  const half = () => row.scrollWidth / 2;
  const setX = gsap.quickSetter(row, 'x', 'px');
  gsap.ticker.add((t, dt) => {
    const v = lenis ? lenis.velocity : 0;
    if (Math.abs(v) > 0.5) d = v > 0 ? dir : -dir;
    x += d * base * (1 + Math.min(Math.abs(v) * 0.25, 6)) * (dt / 16.67);
    const h = half();
    if (x <= -h) x += h;
    if (x > 0) x -= h;
    setX(x);
  });
}
