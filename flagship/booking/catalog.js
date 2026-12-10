/* =========================================================
   Trimy Tomees service catalogue, typed from the salon's rate card (Dec 2026).
   price: rupees. from: true = "onwards" on the card. dur: minutes.
   Durations: the salon's own timings (Dec 2026) where given; the rest are estimates
   to confirm. advance: true = must be paid in advance (party and bridal makeup).
   skill: which team members can do it (matched against STAFF.skills).
   ========================================================= */

const S = (id, name, price, dur, extra = {}) => ({ id, name, price, dur, ...extra });

export const CATEGORIES = [
  /* ---------------- Women ---------------- */
  { id: 'w-cut', for: 'women', skill: 'hair', name: "Women's hair cut", sub: 'The Diva Edit', items: [
    S('w-cut-signature', 'Signature style cut', 500, 30),
    S('w-cut-princess', 'Princess hair cut', 300, 30),
    S('w-cut-maint', 'Style maintenance cut', 300, 30),
    S('w-wash', 'Wash and hydrate therapy', 200, 20),
    S('w-relax', 'Relaxation therapy', 300, 30),
  ]},
  { id: 'w-colour', for: 'women', skill: 'colour', name: 'Signature colour experience', items: [
    S('w-col-global', 'Global colour', 3500, 90, { from: true }),
    S('w-col-highlights', 'Highlights', 350, 120, { unit: 'per foil', from: true }),
    S('w-col-balayage', 'Balayage', 4500, 90, { from: true }),
    S('w-col-ombre', 'Ombre', 4500, 90, { from: true }),
    S('w-col-keratin', 'Keratin', 5500, 150, { from: true }),
    S('w-col-smooth', 'Hair smoothening', 6500, 180, { from: true }),
    S('w-col-kerasmooth', 'Kera smooth', 12000, 240, { from: true }),
    S('w-col-botox', 'Hair botox', 8500, 120, { from: true }),
  ]},
  { id: 'w-root', for: 'women', skill: 'colour', name: 'Root touch-up', items: [
    S('w-root-wella', 'Root touch-up, Wella', 1200, 50),
    S('w-root-loreal', "Root touch-up, L'Oréal", 1100, 50),
  ]},
  { id: 'w-treat', for: 'women', skill: 'colour', name: 'Royal hair rejuvenation', sub: 'Hair treatment', items: [
    S('w-tr-keratin', 'Keratin treatment', 2500, 150),
    S('w-tr-botox', 'Botox treatment', 4500, 120),
    S('w-tr-highlights', 'Highlights treatment', 3000, 120),
  ]},
  { id: 'w-spa', for: 'women', skill: 'hair', name: 'Hair spa, Hydra Hair', items: [
    S('w-spa-enrich', 'Hair spa, Enrich', 1500, 60),
    S('w-spa-schwarz', 'Hair spa, Schwarzkopf', 1000, 60),
    S('w-spa-elements', 'Hair spa, Elements', 2000, 75),
  ]},
  { id: 'w-style', for: 'women', skill: 'hair', name: 'Styling', items: [
    S('w-sty-iron', 'Hair ironing', 600, 40),
    S('w-sty-do', 'Hair do', 700, 45),
    S('w-sty-curl', 'Hair curl', 600, 40),
    S('w-sty-blow', 'Blow dry', 500, 25),
  ]},
  { id: 'w-cleanup', for: 'women', skill: 'skin', name: 'Quick radiance rituals', sub: 'Cleanup', items: [
    S('w-cl-lotus', 'Lotus cleanup', 900, 45),
    S('w-cl-o3', 'O3+ cleanup', 1500, 45),
    S('w-cl-vlcc', 'VLCC cleanup', 850, 45),
    S('w-cl-nature', 'Nature Essence cleanup', 1000, 45),
  ]},
  { id: 'w-facial', for: 'women', skill: 'skin', name: 'Facial', sub: 'Glow Up Experience', items: [
    S('w-fa-kanpeki', 'Kanpeki facial', 2500, 75),
    S('w-fa-lotus', 'Lotus facial', 1500, 75),
    S('w-fa-o3', 'O3+ facial', 3000, 75),
    S('w-fa-hydra', 'Hydra facial', 4500, 90),
    S('w-fa-agelock', 'Age Lock facial', 5500, 75),
    S('w-fa-o2c2', 'O2C2 facial', 3500, 75),
    S('w-fa-ozone', 'Ozone facial', 3000, 75),
    S('w-fa-korean', 'Korean glass facial', 6000, 75),
    S('w-fa-pearl', 'Aroma Magic pearl facial', 2500, 75),
  ]},
  { id: 'w-bleach', for: 'women', skill: 'skin', name: 'Radiance reset therapy', sub: 'Bleach and D-Tan', items: [
    S('w-bl-oxy', 'Oxy bleach', 400, 30, { from: true }),
    S('w-bl-oxylife', 'Oxy Life bleach', 500, 30, { from: true }),
    S('w-bl-o3dtan', 'O3+ D-Tan', 500, 30, { from: true }),
    S('w-bl-o3bleach', 'O3+ bleach', 500, 30, { from: true }),
    S('w-bl-sara', 'Sara D-Tan', 400, 30, { from: true }),
  ]},
  { id: 'w-body', for: 'women', skill: 'skin', name: 'Head to toe revival', sub: 'Skin Obsession', items: [
    S('w-bo-bleach', 'Full body bleach', 1800, 90),
    S('w-bo-dtan', 'Full body D-Tan', 2200, 90),
    S('w-bo-polish', 'Full body polishing', 2700, 120),
    S('w-bo-back', 'Back clean-up', 800, 40),
    S('w-bo-arms', 'Arms polishing', 1000, 40),
  ]},
  { id: 'w-wax', for: 'women', skill: 'wax', name: 'Skin smooth wax rituals', sub: 'Choose sugar or Rica wax', items: [
    S('w-wx-nose', 'Nose', 100, 10, { variants: [['Sugar', 100], ['Rica', 100]] }),
    S('w-wx-face', 'Face', 400, 20, { variants: [['Sugar', 400], ['Rica', 500]] }),
    S('w-wx-forehead', 'Forehead', 100, 10, { variants: [['Sugar', 100], ['Rica', 150]] }),
    S('w-wx-upperlip', 'Upper lip', 40, 5, { variants: [['Sugar', 40], ['Rica', 60]] }),
    S('w-wx-chin', 'Chin', 100, 10, { variants: [['Sugar', 100], ['Rica', 150]] }),
    S('w-wx-underarm', 'Underarms', 100, 10, { variants: [['Sugar', 100], ['Rica', 150]] }),
    S('w-wx-cheeks', 'Cheeks', 100, 10, { variants: [['Sugar', 100], ['Rica', 200]] }),
    S('w-wx-fullarms', 'Full arms', 300, 20, { variants: [['Sugar', 300], ['Rica', 500]] }),
    S('w-wx-fulllegs', 'Full legs', 800, 30, { variants: [['Sugar', 800], ['Rica', 1000]] }),
    S('w-wx-halflegs', 'Half legs', 400, 30, { variants: [['Sugar', 400], ['Rica', 500]] }),
    S('w-wx-fullback', 'Full back', 500, 25, { variants: [['Sugar', 500], ['Rica', 1000]] }),
    S('w-wx-halfback', 'Half back', 400, 15, { variants: [['Sugar', 400], ['Rica', 600]] }),
    S('w-wx-belly', 'Belly', 200, 15, { variants: [['Sugar', 200], ['Rica', 300]] }),
    S('w-wx-fullbody', 'Full body', 2500, 120, { variants: [['Sugar', 2500], ['Rica', 3500]] }),
    S('w-wx-bikini', 'Brazilian bikini wax', 2500, 30),
  ]},
  { id: 'w-thread', for: 'women', skill: 'wax', name: 'Threading', sub: 'Signature Brow Therapy', items: [
    S('w-th-full', 'Full face threading', 100, 15),
    S('w-th-upperlip', 'Upper lip', 30, 15),
    S('w-th-brows', 'Eyebrows', 50, 15),
    S('w-th-browsfh', 'Eyebrows and forehead', 70, 15),
  ]},
  { id: 'w-handfoot', for: 'women', skill: 'nails', name: 'Signature head and foot therapy', sub: 'Pedicure and manicure', items: [
    S('w-pe-basic', 'Basic pedicure', 650, 60),
    S('w-pe-adv', 'Advance pedicure', 1300, 60),
    S('w-pe-lux', 'Luxury pedicure', 2200, 60),
    S('w-ma-basic', 'Basic manicure', 550, 60),
    S('w-ma-adv', 'Advance manicure', 1000, 60),
    S('w-ma-lux', 'Luxury manicure', 1500, 60),
  ]},
  { id: 'w-nails', for: 'women', skill: 'nails', name: 'Nail lounge', items: [
    S('w-na-acrylic', 'Acrylic extensions', 1500, 90),
    S('w-na-bridal', 'Bridal nails', 2000, 120),
    S('w-na-polish', 'Polish change, hands or feet', 700, 20),
    S('w-na-remove', 'Polish removal', 400, 15),
    S('w-na-extremove', 'Extension removal', 700, 30),
  ]},
  { id: 'w-makeup', for: 'women', skill: 'makeup', name: 'Glam artistry', sub: 'Makeup', items: [
    S('w-mu-party', 'Party makeup', 3000, 60, { advance: true }),
    S('w-mu-hd', 'HD makeup', 3500, 75, { advance: true }),
    S('w-mu-sighd', 'Signature HD makeup', 4500, 90, { advance: true }),
  ]},

  /* ---------------- Men ---------------- */
  { id: 'm-cut', for: 'men', skill: 'men', name: "Men's hair cut", sub: 'Signature Style', items: [
    S('m-cut-signature', 'Signature style cut', 200, 30),
    S('m-beard', 'Beard or shave', 150, 20),
    S('m-beardcolor', 'Beard colour', 450, 30),
    S('m-headmassage', 'Head massage', 250, 20),
  ]},
  { id: 'm-trim', for: 'men', skill: 'men', name: 'Trimming', sub: 'Signature Finish', items: [
    S('m-tr-front', 'Full front', 200, 20),
    S('m-tr-back', 'Full back', 200, 20),
    S('m-tr-legs', 'Full legs', 200, 20),
    S('m-tr-arms', 'Full arms', 200, 15),
    S('m-tr-body', 'Full body', 700, 60),
  ]},
  { id: 'm-cleanup', for: 'men', skill: 'skin', name: 'Instant skin refresh', sub: 'Cleanup', items: [
    S('m-cl-lotus', 'Lotus cleanup', 900, 45),
    S('m-cl-o3', 'O3+ cleanup', 1500, 45),
    S('m-cl-dtan', 'O3+ Age Lock D-Tan', 3000, 45),
    S('m-cl-glow', 'O3+ Age Lock Power Glow', 3500, 45),
  ]},
  { id: 'm-facial', for: 'men', skill: 'skin', name: 'Facial', sub: 'Skin Obsession', items: [
    S('m-fa-lotus', 'Lotus facial', 1500, 75),
    S('m-fa-o3', 'O3+ facial', 3000, 75),
    S('m-fa-hydra', 'Hydra facial', 4500, 90),
    S('m-fa-agelock', 'Age Lock facial', 5500, 75),
    S('m-fa-o2c2', 'O2C2 facial', 3500, 75),
  ]},
  { id: 'm-dtan', for: 'men', skill: 'skin', name: 'Even tone rituals', sub: 'D-Tan', items: [
    S('m-dt-o3', 'O3+ D-Tan', 500, 30),
    S('m-dt-sara', 'Sara D-Tan', 400, 30),
  ]},
  { id: 'm-wax', for: 'men', skill: 'wax', name: 'Royal skin smoothing', sub: 'Waxing', items: [
    S('m-wx-nose', 'Nose', 100, 10),
    S('m-wx-ear', 'Ear', 150, 10),
    S('m-wx-face', 'Face', 500, 20),
    S('m-wx-forehead', 'Forehead', 150, 10),
    S('m-wx-underarm', 'Underarms', 200, 10),
    S('m-wx-cheeks', 'Cheeks', 200, 10),
    S('m-wx-fullarms', 'Full arms', 500, 25),
    S('m-wx-fulllegs', 'Full legs', 700, 40),
    S('m-wx-halflegs', 'Half legs', 500, 25),
    S('m-wx-fullback', 'Full back', 1000, 30),
    S('m-wx-fullfront', 'Full front', 1000, 30),
    S('m-wx-halffront', 'Half front', 500, 20),
    S('m-wx-fullbody', 'Full body', 3300, 120),
  ]},
  { id: 'm-body', for: 'men', skill: 'skin', name: 'Head to toe revival', sub: 'Skin Obsession', items: [
    S('m-bo-bleach', 'Full body bleach', 1800, 90),
    S('m-bo-dtan', 'Full body D-Tan', 2200, 90),
    S('m-bo-polish', 'Full body polishing', 2700, 120),
    S('m-bo-back', 'Back clean-up', 800, 40),
    S('m-bo-arms', 'Arms polishing', 1000, 40),
  ]},
  { id: 'm-handfoot', for: 'men', skill: 'nails', name: 'Signature head and foot therapy', sub: 'Pedicure and manicure', items: [
    S('m-pe-basic', 'Basic pedicure', 650, 60),
    S('m-pe-adv', 'Advance pedicure', 1300, 60),
    S('m-pe-lux', 'Luxury pedicure', 2200, 60),
    S('m-ma-basic', 'Basic manicure', 550, 60),
    S('m-ma-adv', 'Advance manicure', 1000, 60),
    S('m-ma-lux', 'Luxury manicure', 1500, 60),
  ]},
];

/* Team: SAMPLE ONLY until the salon sends the real staff list.
   skills decide who can be booked for what. */
export const STAFF = [
  { id: 'st1', name: 'Stylist 1', role: "Men's grooming", skills: ['men', 'wax'] },
  { id: 'st2', name: 'Stylist 2', role: 'Hair and colour', skills: ['hair', 'colour'] },
  { id: 'st3', name: 'Stylist 3', role: 'Skin, wax and threading', skills: ['skin', 'wax'] },
  { id: 'st4', name: 'Stylist 4', role: 'Nails, makeup and skin', skills: ['nails', 'makeup', 'skin', 'hair'] },
];

/* Combinations the salon times as one service.
   Hair cut 30 + beard 20 would be 50, but together they take 45.
   Manicure 60 + pedicure 60 would be 120, but together they take 90. */
export const COMBOS = [
  { name: 'Hair cut and beard', a: ['m-cut-signature'], b: ['m-beard'], total: 45 },
  { name: 'Manicure and pedicure', a: ['w-pe-basic', 'w-pe-adv', 'w-pe-lux'], b: ['w-ma-basic', 'w-ma-adv', 'w-ma-lux'], total: 90 },
  { name: 'Manicure and pedicure', a: ['m-pe-basic', 'm-pe-adv', 'm-pe-lux'], b: ['m-ma-basic', 'm-ma-adv', 'm-ma-lux'], total: 90 },
];

/** Durations for the chosen services, after combinations. The time of
    the visit is the sum of these; the next free slot starts when it ends. */
export function timed(items) {
  const out = items.map(it => ({ ...it }));
  for (const c of COMBOS) {
    const x = out.find(it => c.a.includes(it.id) && !it.combo), y = out.find(it => c.b.includes(it.id) && !it.combo);
    if (!x || !y) continue;
    const yDur = Math.max(5, c.total - x.dur);
    if (x.dur + y.dur <= c.total) continue;
    y.dur = yDur; x.combo = y.combo = c.name;
  }
  return out;
}

/* Salon settings, from the salon (Dec 2026). Editable from admin in Phase 2. */
export const SETTINGS = {
  open: 9 * 60 + 30,    // 9:30 am
  close: 20 * 60,       // 8:00 pm
  step: 15,             // empty-day slot grid, minutes; after a booking the next slot starts the minute it ends
  buffer: 0,            // optional clean-up after each booking, minutes
  leadMinutes: 30,      // earliest booking from now
  daysAhead: 14,
  closedWeekdays: [2],  // closed on Tuesday
  stations: 5,          // chairs / stations
  staffAtOnce: 4,       // team members working at the same time
  cancelHours: 1,       // cancel or reschedule up to 1 hour before
  gst: true,            // GST registered: bills are tax invoices
  whatsapp: '916005961356',
  address: 'Golmela Chowk, National Highway, Udhampur',
};

export const ITEMS = new Map();
for (const c of CATEGORIES) for (const it of c.items) ITEMS.set(it.id, { ...it, skill: c.skill, cat: c.id, for: c.for });
