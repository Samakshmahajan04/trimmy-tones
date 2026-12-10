/* =========================================================
   Slot engine. Pure functions, no DOM, so the same rules can move
   to the server (Supabase function) in Phase 2 unchanged.

   Rules
   - A booking holds a team member for the full time of each service.
   - Several services run one after another (hair cut 30 + beard 20). The salon
     times some pairs as one (cut + beard 45, manicure + pedicure 90): see timed().
   - After a booking, the next start time is the minute it ends.
   - Each service goes to someone with the right skill. With a chosen stylist,
     they do every service they are able to; the rest go to whoever is free.
   - Two bookings for the same person may not overlap, with a clean-up
     buffer between them.
   - The whole visit must finish by closing time.
   ========================================================= */

export const toMin = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const toHHMM = min => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
export const label12 = min => {
  const h = Math.floor(min / 60), m = min % 60, ap = h >= 12 ? 'pm' : 'am', h12 = ((h + 11) % 12) + 1;
  return m ? `${h12}:${String(m).padStart(2, '0')} ${ap}` : `${h12} ${ap}`;
};
export const fmtDur = min => {
  const h = Math.floor(min / 60), m = min % 60;
  return h && m ? `${h} h ${m} min` : h ? `${h} h` : `${m} min`;
};

/** Busy intervals per staff on one date: Map(staffId -> [[start,end], ...]) */
export function busyMap(bookings, date) {
  const map = new Map();
  for (const b of bookings) {
    if (b.date !== date || b.status === 'cancelled') continue;
    for (const s of b.segments) {
      if (!map.has(s.staff)) map.set(s.staff, []);
      map.get(s.staff).push([s.start, s.end]);
    }
  }
  return map;
}

function isFree(busy, staffId, start, end, buffer) {
  const list = busy.get(staffId);
  if (!list) return true;
  // conflict if the two intervals, each padded by the clean-up buffer, overlap
  return !list.some(([s, e]) => start < e + buffer && s < end + buffer);
}

/**
 * Try to fit the services, in order, from `start`.
 * Returns segments [{item, staff, start, end}] or null.
 */
export function planAt({ start, items, staff, busy, pref, settings }) {
  const total = items.reduce((a, it) => a + it.dur, 0);
  if (start + total > settings.close) return null;

  const segs = [];
  const dfs = (i, t) => {
    if (i === items.length) return true;
    const it = items[i];
    let cands = staff.filter(p => p.skills.includes(it.skill));
    if (pref && cands.some(p => p.id === pref)) cands = cands.filter(p => p.id === pref);
    // keep the same person across services where possible
    const prev = segs.length ? segs[segs.length - 1].staff : null;
    cands.sort((a, b) => (b.id === prev) - (a.id === prev));
    for (const p of cands) {
      const end = t + it.dur;
      // within one visit, back-to-back services for the same person need no buffer
      const own = segs.filter(s => s.staff === p.id);
      if (!isFree(busy, p.id, t, end, settings.buffer)) continue;
      if (own.some(s => t < s.end && s.start < end)) continue;
      segs.push({ item: it.id, staff: p.id, start: t, end });
      if (dfs(i + 1, end)) return true;
      segs.pop();
    }
    return false;
  };
  return dfs(0, start) ? segs.slice() : null;
}

/** All start times on `date` where the whole visit fits. */
export function availableSlots({ date, items, staff, bookings, pref, settings, now = new Date() }) {
  if (!items.length) return [];
  const d = new Date(date + 'T00:00:00');
  if (settings.closedWeekdays.includes(d.getDay())) return [];
  const busy = busyMap(bookings, date);
  const todayISO = isoDate(now);
  let first = settings.open;
  if (date < todayISO) return [];
  if (date === todayISO) {
    const nowMin = now.getHours() * 60 + now.getMinutes() + settings.leadMinutes;
    first = Math.max(first, Math.ceil(nowMin / settings.step) * settings.step);
  }
  // Start times: the regular grid for an empty diary, plus the exact minute each
  // existing booking ends. So after a 9:30 visit of 50 min, 10:20 is offered,
  // not 10:30: no time is wasted between clients.
  const starts = new Set();
  for (let t = first; t < settings.close; t += settings.step) starts.add(t);
  for (const list of busy.values()) for (const [, e] of list) {
    const t = e + settings.buffer;
    if (t >= first && t < settings.close) starts.add(t);
  }
  const out = [];
  for (const t of [...starts].sort((a, b) => a - b)) {
    const plan = planAt({ start: t, items, staff, busy, pref, settings });
    if (plan) out.push({ start: t, end: plan[plan.length - 1].end, plan });
  }
  return out;
}

/** Re-check right before saving: someone else may have taken the time. */
export function stillFree({ date, start, items, staff, bookings, pref, settings }) {
  return planAt({ start, items, staff, busy: busyMap(bookings, date), pref, settings });
}

export function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
