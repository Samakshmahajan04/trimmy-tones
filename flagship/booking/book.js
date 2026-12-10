import { CATEGORIES, STAFF, SETTINGS, ITEMS, timed } from './catalog.js?v=2';
import { availableSlots, stillFree, label12, fmtDur, isoDate } from './slots.js?v=2';

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rupees = n => '₹' + n.toLocaleString('en-IN');
const STAFF_BY_ID = new Map(STAFF.map(s => [s.id, s]));
const KEY = 'tt-bookings-v2';

/* ---------------- storage (Phase 2 swaps this for the database) ---------------- */
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; } };
const save = list => localStorage.setItem(KEY, JSON.stringify(list));
function seedDemo() {
  // A few bookings so the blocking can be seen, on the next open day.
  // 9:30 am: Person A, men's hair cut + beard (45 min together), so the
  // men's stylist is next free at 10:15.
  const t = new Date(); t.setDate(t.getDate() + 1);
  while (SETTINGS.closedWeekdays.includes(t.getDay())) t.setDate(t.getDate() + 1);
  const d = isoDate(t);
  const seg = (item, staff, start, dur = ITEMS.get(item).dur) => ({ item, staff, start, end: start + dur });
  return [
    { id: 'TT-DEMO1', date: d, status: 'booked', name: 'Person A', segments: [seg('m-cut-signature', 'st1', 570), seg('m-beard', 'st1', 600, 15)] },
    { id: 'TT-DEMO2', date: d, status: 'booked', name: 'Demo', segments: [seg('w-col-global', 'st2', 660)] },
    { id: 'TT-DEMO3', date: d, status: 'booked', name: 'Demo', segments: [seg('w-fa-hydra', 'st3', 720), seg('w-fa-hydra', 'st4', 720)] },
  ];
}
let bookings = load() ?? (() => { const s = seedDemo(); save(s); return s; })();

/* ---------------- state ---------------- */
const state = { who: 'women', picked: new Map(), pref: null, date: null, start: null, plan: null, q: '' };

const chosen = () => timed([...state.picked.entries()].map(([id, v]) => {
  const it = ITEMS.get(id);
  const price = it.variants ? it.variants[v][1] : it.price;
  return { ...it, price, variantLabel: it.variants ? it.variants[v][0] : null };
}));
const priceText = it => it.unit ? `${rupees(it.price)} ${it.unit}` : (it.from ? `from ${rupees(it.price)}` : rupees(it.price));

/* ---------------- who for ---------------- */
document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
  if (state.who === b.dataset.for) return;
  state.who = b.dataset.for;
  document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-checked', x === b));
  state.picked.clear(); resetTime(); state.pref = null;
  renderAll();
}));

/* ---------------- services ---------------- */
$('#q').addEventListener('input', e => { state.q = e.target.value.trim().toLowerCase(); renderCats(); });

function renderCats() {
  const q = state.q;
  const cats = CATEGORIES.filter(c => c.for === state.who);
  const html = cats.map(c => {
    const items = c.items.filter(it => !q || it.name.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || (c.sub || '').toLowerCase().includes(q));
    if (!items.length) return '';
    const count = c.items.filter(it => state.picked.has(it.id)).length;
    const open = q || count ? ' open' : '';
    return `<details class="cat"${open} data-cat="${c.id}">
      <summary><span><span class="cat-name">${esc(c.name)}</span>${c.sub ? `<span class="cat-sub">${esc(c.sub)}</span>` : ''}</span>${count ? `<span class="cat-count">${count}</span>` : ''}</summary>
      <ul class="items">${items.map(it => {
        const on = state.picked.has(it.id);
        const vars = on && it.variants ? `<li class="variants" role="group" aria-label="Wax type for ${esc(it.name)}">${it.variants.map(([l], i) =>
          `<button type="button" data-var="${it.id}" data-i="${i}" aria-pressed="${state.picked.get(it.id) === i}">${esc(l)}</button>`).join('')}</li>` : '';
        return `<li><label class="item${on ? ' on' : ''}"><input type="checkbox" data-id="${it.id}"${on ? ' checked' : ''}>
          <span class="item-name">${esc(it.name)}</span><span class="item-dur">${fmtDur(it.dur)}</span></label></li>${vars}`;
      }).join('')}</ul></details>`;
  }).join('');
  $('#cats').innerHTML = html || `<p class="none">No service matches "${esc(state.q)}". Try another word.</p>`;
}
$('#cats').addEventListener('change', e => {
  const id = e.target.dataset.id; if (!id) return;
  if (e.target.checked) state.picked.set(id, 0); else state.picked.delete(id);
  afterPick();
});
$('#cats').addEventListener('click', e => {
  const b = e.target.closest('[data-var]'); if (!b) return;
  state.picked.set(b.dataset.var, Number(b.dataset.i)); afterPick();
});
function afterPick() {
  // keep the open/closed state of each category while re-rendering
  const open = new Set([...document.querySelectorAll('.cat[open]')].map(d => d.dataset.cat));
  resetTime(); renderAll();
  document.querySelectorAll('.cat').forEach(d => { if (open.has(d.dataset.cat)) d.open = true; });
}
function resetTime() { state.start = null; state.plan = null; }

/* ---------------- staff ---------------- */
function renderStaff() {
  const items = chosen();
  const skills = new Set(items.map(i => i.skill));
  const able = STAFF.filter(s => s.skills.some(k => skills.has(k)));
  if (state.pref && !able.some(s => s.id === state.pref)) state.pref = null;
  const btn = (id, name, role) => `<button type="button" class="who" data-staff="${id}" aria-pressed="${state.pref === id}"><strong>${esc(name)}</strong><span>${esc(role)}</span></button>`;
  $('#staff').innerHTML = items.length
    ? btn('', 'Any available', 'Earliest free times') .replace('aria-pressed="false"', `aria-pressed="${!state.pref}"`) + able.map(s => btn(s.id, s.name, s.role)).join('')
    : '<p class="muted">Choose a service first.</p>';
}
$('#staff').addEventListener('click', e => {
  const b = e.target.closest('[data-staff]'); if (!b) return;
  state.pref = b.dataset.staff || null; resetTime(); renderStaff(); renderDays(); renderCard();
});

/* ---------------- days and times ---------------- */
const slotsFor = date => availableSlots({ date, items: chosen(), staff: STAFF, bookings, pref: state.pref, settings: SETTINGS });
const DAY = new Intl.DateTimeFormat('en-IN', { weekday: 'short' }), MON = new Intl.DateTimeFormat('en-IN', { month: 'short' });
const LONG = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

function renderDays() {
  const items = chosen();
  if (!items.length) { $('#days').innerHTML = ''; $('#times').innerHTML = '<p class="muted">Choose a service to see free times.</p>'; return; }
  const out = [];
  let firstOpen = null;
  for (let i = 0; i < SETTINGS.daysAhead; i++) {
    const d = new Date(); d.setDate(d.getDate() + i); const iso = isoDate(d);
    const n = slotsFor(iso).length;
    if (n && !firstOpen) firstOpen = iso;
    out.push({ iso, d, n });
  }
  if (!state.date || !out.find(x => x.iso === state.date)?.n) state.date = firstOpen;
  $('#days').innerHTML = out.map(({ iso, d, n }, i) =>
    `<button type="button" class="day" role="option" data-date="${iso}" aria-selected="${iso === state.date}" ${n ? '' : 'disabled'}>
      <small>${i === 0 ? 'Today' : i === 1 ? 'Tmrw' : DAY.format(d)}</small><b>${d.getDate()}</b><small>${n ? MON.format(d) : 'Full'}</small></button>`).join('');
  renderTimes();
}
$('#days').addEventListener('click', e => {
  const b = e.target.closest('[data-date]'); if (!b || b.disabled) return;
  state.date = b.dataset.date; resetTime();
  document.querySelectorAll('.day').forEach(x => x.setAttribute('aria-selected', x === b));
  renderTimes(); renderCard();
});

function renderTimes() {
  if (!state.date) { $('#times').innerHTML = `<p class="muted">No day in the next ${SETTINGS.daysAhead} days has ${fmtDur(total())} free in a row. Remove a service or call the salon.</p>`; return; }
  const slots = slotsFor(state.date);
  const groups = [['Morning', s => s.start < 720], ['Afternoon', s => s.start >= 720 && s.start < 1020], ['Evening', s => s.start >= 1020]];
  $('#times').innerHTML = `<p class="muted">${esc(LONG.format(new Date(state.date + 'T00:00')))}: your visit takes ${fmtDur(total())}.</p>` +
    groups.map(([name, f]) => {
      const list = slots.filter(f); if (!list.length) return '';
      return `<div class="tgroup"><h3>${name}</h3><div class="tgrid">${list.map(s =>
        `<button type="button" class="time" data-start="${s.start}" aria-pressed="${state.start === s.start}" aria-label="${label12(s.start)} to ${label12(s.end)}">${label12(s.start)}</button>`).join('')}</div></div>`;
    }).join('');
}
$('#times').addEventListener('click', e => {
  const b = e.target.closest('[data-start]'); if (!b) return;
  const start = Number(b.dataset.start);
  const slot = slotsFor(state.date).find(s => s.start === start);
  if (!slot) return renderTimes();
  state.start = start; state.plan = slot.plan;
  document.querySelectorAll('.time').forEach(x => x.setAttribute('aria-pressed', x === b));
  renderCard(); lock();
  if (matchMedia('(min-width: 901px)').matches) $('#stepDetails').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* ---------------- the appointment card ---------------- */
const total = () => chosen().reduce((a, i) => a + i.dur, 0);
function renderCard() {
  const items = chosen();
  const mins = total();
  const sum = items.reduce((a, i) => a + i.price, 0);
  const anyFrom = items.some(i => i.from || i.unit);
  const seg = id => state.plan?.find(s => s.item === id);
  const colours = ['var(--blossom)', 'var(--gold)', 'var(--baby)', '#D98C6B'];

  $('#ribbon').innerHTML = items.map(i => `<i style="flex:${i.dur}"></i>`).join('');
  $('#lines').innerHTML = items.length ? items.map((i, n) => {
    const s = seg(i.id);
    const meta = [fmtDur(i.dur), i.combo && `${i.combo} together`, i.variantLabel && `${i.variantLabel} wax`, s && `${label12(s.start)}, ${STAFF_BY_ID.get(s.staff).name}`].filter(Boolean).join(' · ');
    return `<li><span class="dot" style="background:${colours[n % 4]}"></span><span class="nm">${esc(i.name)}</span><span class="pr">${priceText(i)}</span>
      <button type="button" class="x" data-remove="${i.id}" aria-label="Remove ${esc(i.name)}">×</button><span class="meta">${esc(meta)}</span></li>`;
  }).join('') : '<li class="empty">Your services and prices appear here.</li>';

  $('#tTime').textContent = fmtDur(mins);
  $('#tPrice').textContent = (anyFrom ? 'from ' : '') + rupees(sum);
  $('#fromNote').hidden = !anyFrom;
  $('#when').textContent = state.start != null
    ? `${LONG.format(new Date(state.date + 'T00:00'))}, ${label12(state.start)} to ${label12(state.start + mins)}`
    : items.length ? 'Pick a day and time' : 'Choose services to begin';
  const named = !!$('#details').name.value.trim();
  $('#book').disabled = state.start == null || !named || !otp.verified;
  $('#hint').textContent = !items.length ? 'Add a service to see your price.'
    : state.start == null ? 'Pick a time to continue.'
    : !named ? 'Add your name to continue.'
    : !otp.verified ? 'Verify your WhatsApp number to confirm.'
    : 'All set. Confirm your booking.';
  $('#advNote').hidden = !items.some(i => i.advance);
  $('#peekText').textContent = items.length ? `${items.length} service${items.length > 1 ? 's' : ''} · ${fmtDur(mins)} · ${(anyFrom ? 'from ' : '') + rupees(sum)}` : 'No services yet';
}
$('#lines').addEventListener('click', e => {
  const b = e.target.closest('[data-remove]'); if (!b) return;
  state.picked.delete(b.dataset.remove); afterPick();
});
$('#peek').addEventListener('click', () => {
  const open = $('#card').classList.toggle('open'); $('#peek').setAttribute('aria-expanded', open);
  $('#peek .peek-cta').textContent = open ? 'Close' : 'View';
});

function lock() {
  const has = state.picked.size > 0;
  $('#stepStaff').classList.toggle('locked', !has);
  $('#stepTime').classList.toggle('locked', !has);
  $('#stepDetails').classList.toggle('locked', state.start == null);
}
function renderAll() { renderCats(); renderStaff(); renderDays(); renderCard(); lock(); }

/* ---------------- confirm ---------------- */
$('#book').addEventListener('click', () => {
  const f = $('#details');
  const name = f.name.value.trim();
  const phone = f.phone.value.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0/, '');
  f.name.setAttribute('aria-invalid', !name); f.phone.setAttribute('aria-invalid', !/^[6-9]\d{9}$/.test(phone));
  if (!name || !/^[6-9]\d{9}$/.test(phone) || !otp.verified || otp.phone !== phone) {
    if (name && /^[6-9]\d{9}$/.test(phone)) { $('#err').textContent = 'Verify your WhatsApp number with the code first.'; $('#sendCode').focus(); return; }
    $('#err').textContent = !name ? 'Add your name so we know who to expect.' : 'Enter a 10-digit mobile number, for example 98765 43210.';
    $('#card').classList.remove('open');
    (!name ? f.name : f.phone).focus(); return;
  }
  // someone else may have taken the time while this page was open
  bookings = load() || [];
  const plan = stillFree({ date: state.date, start: state.start, items: chosen(), staff: STAFF, bookings, pref: state.pref, settings: SETTINGS });
  if (!plan) {
    $('#err').textContent = 'That time was just taken. Please pick another time.';
    resetTime(); renderDays(); renderCard(); lock(); $('#stepTime').scrollIntoView({ behavior: 'smooth' }); return;
  }
  $('#err').textContent = '';
  const id = 'TT-' + [...crypto.getRandomValues(new Uint8Array(5))].map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
  const items = chosen();
  const booking = {
    id, date: state.date, status: 'booked', created: new Date().toISOString(), source: 'website',
    name, phone, phoneVerified: true, notes: f.notes.value.trim(), optin: true,
    payment: { mode: f.pay.value, status: f.pay.value === 'online' ? 'paid' : items.some(i => i.advance) ? 'advance due' : 'due' },
    items: items.map(i => ({ id: i.id, name: i.name, variant: i.variantLabel, price: i.price, from: !!(i.from || i.unit), dur: i.dur, advance: !!i.advance })),
    segments: plan, start: plan[0].start, end: plan[plan.length - 1].end,
  };
  bookings.push(booking); save(bookings);
  showDone(booking);
});

function showDone(b) {
  const when = `${LONG.format(new Date(b.date + 'T00:00'))}, ${label12(b.start)} to ${label12(b.end)}`;
  const sum = b.items.reduce((a, i) => a + i.price, 0), anyFrom = b.items.some(i => i.from);
  const lines = b.items.map(i => {
    const s = b.segments.find(x => x.item === i.id);
    return `<li><span>${esc(i.name)}${i.variant ? `, ${esc(i.variant)} wax` : ''}<small>${label12(s.start)} · ${fmtDur(i.dur)} · ${esc(STAFF_BY_ID.get(s.staff).name)}</small></span><span>${i.from ? 'from ' : ''}${rupees(i.price)}</span></li>`;
  }).join('');
  const paid = b.payment?.mode === 'online';
  $('#done').innerHTML = `<div class="done-inner">
    <svg class="tick" viewBox="0 0 120 120" aria-hidden="true"><circle class="tick-ring" cx="60" cy="60" r="52"/><path class="tick-mark" d="M38 62 l15 15 l30 -34"/></svg>
    <h1>Your visit is booked</h1>
    <p class="done-sub">${esc(b.name.split(' ')[0])}, the salon has your booking.</p>
    <p class="ref">Booking ${esc(b.id)}</p>
    <div class="ticket"><p style="font-weight:600;margin-bottom:6px">${esc(when)}</p><ul>${lines}</ul>
      <div class="tot"><span>Total</span><span>${anyFrom ? 'from ' : ''}${rupees(sum)}</span></div>
      <p class="paybadge ${paid ? 'is-paid' : ''}">${paid ? 'Paid online' : b.payment?.status === 'advance due' ? 'Advance payment needed: the salon will send a payment link' : 'Pay at the salon: cash, UPI or card'}</p></div>
    <p class="wa-sent">Confirmation and reminders will come on WhatsApp to +91 ${esc(b.phone.slice(0, 5) + ' ' + b.phone.slice(5))}.</p>
    <div class="actions">
      <button type="button" class="ghost" id="ics">Add to calendar</button>
      <a class="ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Trimy Tomees, ' + SETTINGS.address)}" target="_blank" rel="noopener">Get directions</a>
    </div>
    <button type="button" class="cancel" id="cancelB">Cancel this booking</button>
    <p class="muted" style="font-size:.85rem;margin-top:6px">You can cancel or change up to ${SETTINGS.cancelHours} hour before your time.</p>
    <p style="margin-top:14px"><a href="book.html">Book another visit</a></p>
  </div>`;
  $('#app').hidden = true; $('#done').hidden = false; window.scrollTo(0, 0);
  $('#ics').addEventListener('click', () => downloadIcs(b));
  $('#cancelB').addEventListener('click', () => {
    bookings = (load() || []).map(x => x.id === b.id ? { ...x, status: 'cancelled' } : x); save(bookings);
    $('#done').innerHTML = `<div class="done-inner"><h1>Booking cancelled</h1><p class="muted">The time is free again for others.</p><p style="margin-top:20px"><a href="book.html">Book a new time</a></p></div>`;
  });
}

function downloadIcs(b) {
  const dt = m => b.date.replace(/-/g, '') + 'T' + String(Math.floor(m / 60)).padStart(2, '0') + String(m % 60).padStart(2, '0') + '00';
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Trimy Tomees//Booking//EN', 'BEGIN:VEVENT', `UID:${b.id}@trimytomees`,
    `DTSTART;TZID=Asia/Kolkata:${dt(b.start)}`, `DTEND;TZID=Asia/Kolkata:${dt(b.end)}`, `SUMMARY:Trimy Tomees, ${b.items.map(i => i.name).join(', ')}`,
    `LOCATION:Trimy Tomees, ${SETTINGS.address}`, `DESCRIPTION:Booking ${b.id}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = `trimy-tomees-${b.id}.ics`; a.click();
}


/* ---------------- phone check with a one-time code ----------------
   Demo: the code is made here and shown on screen. In Phase 2 a server
   function sends it on WhatsApp (Meta authentication template) and checks it;
   the code never reaches the browser. Same limits apply there. */
const otp = { phone: null, code: null, expires: 0, tries: 0, sends: [], verified: false, timer: null };
const OTP_TTL = 5 * 60 * 1000, OTP_MAX_TRIES = 5, OTP_MAX_SENDS = 3, OTP_WINDOW = 10 * 60 * 1000, RESEND_AFTER = 30;
const cleanPhone = v => v.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').replace(/^0/, '');
function otpMsg(text, bad) { const m = $('#otpMsg'); m.textContent = text; m.classList.toggle('bad', !!bad); }
function setVerified(on) {
  otp.verified = on;
  $('#verified').hidden = !on; $('#sendCode').hidden = on; if (on) $('#codeRow').hidden = true;
  $('#otpDemo').hidden = true; renderCard();
}
function startResendTimer() {
  clearInterval(otp.timer); let left = RESEND_AFTER; const b = $('#resendCode');
  b.disabled = true; b.textContent = `Resend in ${left}s`;
  otp.timer = setInterval(() => { left--; if (left <= 0) { clearInterval(otp.timer); b.disabled = false; b.textContent = 'Resend'; } else b.textContent = `Resend in ${left}s`; }, 1000);
}
function sendCode() {
  const f = $('#details'), phone = cleanPhone(f.phone.value);
  if (!/^[6-9]\d{9}$/.test(phone)) { f.phone.setAttribute('aria-invalid', true); otpMsg('Enter a 10-digit mobile number first, for example 98765 43210.', true); f.phone.focus(); return; }
  f.phone.setAttribute('aria-invalid', false);
  const now = Date.now(); otp.sends = otp.sends.filter(t => now - t < OTP_WINDOW);
  if (otp.sends.length >= OTP_MAX_SENDS) { otpMsg('Too many codes asked for. Please try again in 10 minutes, or call the salon.', true); return; }
  otp.sends.push(now);
  otp.phone = phone; otp.tries = 0; otp.expires = now + OTP_TTL;
  otp.code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
  $('#codeRow').hidden = false; $('#sendCode').textContent = 'Send a new code';
  f.code.value = ''; f.code.focus();
  otpMsg(`Code sent to +91 ${phone.slice(0, 5)} ${phone.slice(5)} on WhatsApp. It works for 5 minutes.`);
  const demo = $('#otpDemo'); demo.hidden = false;
  demo.innerHTML = `Demo only: your code is <b>${otp.code}</b>. On the live site it arrives on WhatsApp.`;
  startResendTimer();
}
function verifyCode() {
  const f = $('#details'), code = f.code.value.replace(/\D/g, '');
  if (!otp.code) return otpMsg('Send a code first.', true);
  if (Date.now() > otp.expires) { otp.code = null; return otpMsg('That code has expired. Send a new one.', true); }
  if (otp.tries >= OTP_MAX_TRIES) { otp.code = null; return otpMsg('Too many wrong tries. Send a new code.', true); }
  otp.tries++;
  if (code.length !== 6 || code !== otp.code) {
    f.code.setAttribute('aria-invalid', true);
    const left = OTP_MAX_TRIES - otp.tries;
    return otpMsg(left ? `That code doesn't match. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many wrong tries. Send a new code.', true);
  }
  f.code.setAttribute('aria-invalid', false); otp.code = null;
  otpMsg('Number verified.'); setVerified(true);
}
$('#sendCode').addEventListener('click', sendCode);
$('#resendCode').addEventListener('click', sendCode);
$('#verifyCode').addEventListener('click', verifyCode);
$('#details').code.addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); if (e.target.value.length === 6) verifyCode(); });
$('#details').code.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); verifyCode(); } });
$('#details').phone.addEventListener('input', e => {
  // a different number needs a new check
  if (otp.verified && cleanPhone(e.target.value) !== otp.phone) { setVerified(false); otpMsg(''); $('#sendCode').textContent = 'Send code to WhatsApp'; }
});
$('#details').name.addEventListener('input', () => renderCard());
$('#details').addEventListener('submit', e => e.preventDefault());

$('#reset').addEventListener('click', () => { localStorage.removeItem(KEY); location.reload(); });
renderAll();
