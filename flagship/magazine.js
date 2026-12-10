/* =========================================================
   TRIMY TOMEES: magazine pages that follow the blossom-arch intro
   ========================================================= */

// ===== EDIT: salon WhatsApp number (country code, no + or spaces) =====
const WHATSAPP = "916005961356";
// ===== EDIT: opening hours (24h, India time) =====
const OPEN = { from: 9 * 60 + 30, to: 20 * 60, closedDay: 2 };  // closed on Tuesday

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const hasGSAP = !!(window.gsap && window.ScrollTrigger);
const animate = hasGSAP && !reduceMotion;

const waLink = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
$('#waFab').href = waLink("Hi Trimy Tomees! I have a question.");
if (window.ScrollTrigger) ScrollTrigger.create({ trigger: '#cover', start: 'top 60%', onToggle: s => $('#waFab').classList.toggle('on', s.isActive), end: 'max' });
else $('#waFab').classList.add('on');

/* ---------- Live "Open now" status (India time) ---------- */
function updateStatus() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false })
    .formatToParts(new Date()).map(p => [p.type, p.value]));
  const mins = +parts.hour * 60 + +parts.minute, tue = parts.weekday === 'Tue';
  const open = !tue && mins >= OPEN.from && mins < OPEN.to;
  const closedText = tue ? 'Closed today · open Wednesday 9:30 AM' : mins >= OPEN.to && parts.weekday === 'Mon' ? 'Closed · open Wednesday 9:30 AM' : 'Closed · opens 9:30 AM';
  $$('[data-status]').forEach(el => {
    el.classList.add('status');
    el.classList.toggle('open', open);
    $('span', el).textContent = open ? 'Open now · till 8 PM' : closedText;
  });
}
updateStatus();
setInterval(updateStatus, 60000);


/* ---------- Footer wordmark ---------- */
$('#mega').innerHTML = [...'Trimy'].map(c => `<span>${c}</span>`).join('') + '<span>&nbsp;</span>' +
  [...'Tomees'].map(c => `<span><em>${c}</em></span>`).join('');

/* ---------- Smooth scroll: shared with the intro (app.js) ---------- */
let lenis = window.ttLenis || null;
const scrollToTarget = target => {
  if (lenis) lenis.scrollTo(target, { offset: target === 0 ? 0 : -70, duration: 1.6, easing: t => 1 - Math.pow(1 - t, 4) });
  else (typeof target === 'number' ? scrollTo({ top: target, behavior: 'smooth' }) : target.scrollIntoView({ behavior: 'smooth' }));
};

/* ---------- Anchor links ---------- */
$$('[data-link]').forEach(a => a.addEventListener('click', e => {
  const id = a.getAttribute('href');
  if (!id || !id.startsWith('#')) return;
  e.preventDefault();
  if (a.dataset.tab) switchTab(a.dataset.tab);
  scrollToTarget(id === '#top' ? 0 : $(id));
}));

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

/* =========================================================
   Motion. Skipped if GSAP is missing or the visitor
   prefers reduced motion.
   ========================================================= */
if (!animate) {
  document.documentElement.classList.remove('js');
} else {
  initMotion();
}

function initMotion() {
  gsap.set('.cover h1 .line > span', { yPercent: 110 });
  gsap.set('.hero-fade', { opacity: 0, y: 24 });
  gsap.set('.hero-pop', { scale: 0 });
  initScroll();
  // the cover settles in as the intro petals blow away
  if (window.ttIntroDone) heroIntro(); else addEventListener('tt:intro-done', () => heroIntro(), { once: true });
}

function heroIntro() {
  return gsap.timeline({ defaults: { ease: 'expo.out' } })
    .to('.cover h1 .line > span', { yPercent: 0, duration: 1.5 }, 0)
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
    $('#cover').addEventListener('mousemove', e => {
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
  const st = { trigger: '#cover', start: 'top top', end: 'bottom top', scrub: true };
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
