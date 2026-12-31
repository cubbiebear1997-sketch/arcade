/* Saturday Dynasty — simulation engine. No DOM access in this file.
   Everything this module produces (results, recruits, coaches, donors, finances) is SIMULATED. */
(function (R) {
  const SD = R.SD, D = SD.data, E = (SD.eng = {});
  let G = null;
  E.get = () => G;
  E.set = (g) => { G = g; if (g) { D.setEra(g.start || 2026); if (g.active) D.setActive(g.active); E.syncConfs(); } };
  E.nilOn = () => G.year >= 2021;

  // ---------- helpers ----------
  const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  const ri = (a, b) => Math.floor(rnd(a, b + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const miles = (a, b) => { const r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 7918 * Math.asin(Math.sqrt(h)); };
  const phi = (z) => 1 / (1 + Math.exp(-1.702 * z));
  const S = (id) => D.byId[id], T = (id) => G.teams[id];
  Object.assign(E, { rnd, ri, pick, clamp, miles, S });
  E.T = T;
  const news = (t, k) => { G.news.unshift({ y: G.year, p: E.when(), t, k: k || '' }); if (G.news.length > 70) G.news.length = 70; };
  E.news = news;
  E.money = (m) => (Math.abs(m) >= 1000 ? '$' + (m / 1000).toFixed(2) + 'B' : Math.abs(m) >= 10 ? '$' + m.toFixed(0) + 'M' : Math.abs(m) >= 1 ? '$' + m.toFixed(1) + 'M' : '$' + Math.round(m * 1000) + 'K');
  E.conf = (id) => D.confs[T(id).conf];
  E.members = (c) => D.schools.filter((s) => T(s.id).conf === c).map((s) => s.id);

  // ---------- calendar ----------
  E.kick = (y) => { const d = new Date(y, 7, 29); while (d.getDay() !== 6) d.setDate(d.getDate() + 1); return d; };
  E.weekDate = (w) => { const d = E.kick(G.year); d.setDate(d.getDate() + 7 * w); return d; };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  E.fmtDate = (d) => MON[d.getMonth()] + ' ' + d.getDate();
  E.when = () => {
    if (G.phase === 'offseason') return 'Feb–Jul ' + G.year;
    if (G.phase === 'preseason') return 'August ' + G.year;
    if (G.phase === 'season') return 'Week ' + (G.week + 1) + ' · ' + E.fmtDate(E.weekDate(G.week));
    if (G.phase === 'ccg') return 'Championship Week · ' + E.fmtDate(E.weekDate(14));
    if (G.phase === 'an') return 'Army–Navy Saturday · ' + E.fmtDate(E.weekDate(15));
    if (G.phase === 'post') return 'Bowl season · Dec ' + G.year;
    return 'January ' + (G.year + 1);
  };

  // ---------- stadium ----------
  const SEG = ['W', 'E', 'N', 'S', 'NW', 'NE', 'SW', 'SE'];
  const BASE = { side: [9500, 7500, 6500, 5000], end: [6000, 4500, 4000, 3000], cor: [2800, 2200, 1800, 1400] };
  const segType = (s) => (s.length === 2 ? 'cor' : s === 'W' || s === 'E' ? 'side' : 'end');
  const SEGNAME = { W: 'West sideline', E: 'East sideline', N: 'North end zone', S: 'South end zone', NW: 'Northwest corner', NE: 'Northeast corner', SW: 'Southwest corner', SE: 'Southeast corner' };
  const TIERNAME = ['lower bowl', 'second deck', 'upper deck', 'fourth deck'];
  E.SEG = SEG; E.SEGNAME = SEGNAME; E.TIERNAME = TIERNAME;
  E.AMEN = {
    board: ['Scoreboards & video', 9], conc: ['Concessions', 7], course: ['Concourses', 16], locker: ['Locker rooms', 8],
    gates: ['Entrances & gates', 6], plaza: ['Plazas & fan zones', 10], park: ['Parking & transit', 14], lights: ['Lighting & sound', 5],
  };
  E.FAC = {
    ops: ['Football Operations Center', 45, 'Recruiting and player development'],
    indoor: ['Indoor Practice Facility', 28, 'Development; bad-weather prep'],
    perf: ['Performance & Sports Science Center', 20, 'Development; fewer injuries'],
    acad: ['Academic Success Center', 14, 'Eligibility; recruits who value academics'],
    village: ['Athlete Residence Village', 34, 'Retention and recruiting'],
    brand: ['NIL & Brand Studio', 8, 'Stretches every NIL dollar'],
    hall: ['Hall of Champions', 12, 'Donations and tradition'],
    table: ['Training Table', 9, 'Development and retention'],
  };
  E.seats = (st, seg, t) => Math.round(BASE[segType(seg)][t] * st.k * ((st.mult && st.mult[seg] && st.mult[seg][t]) || 1));
  // Customization: deck sizes, canopies, the student section, and the look of the building.
  E.DSIZE = { compact: ['Compact', 0.7, 0.66, -2, 'Fewer seats, cheaper and quicker'], standard: ['Standard', 1, 1, 0, 'The normal deck for this stand'], grand: ['Grand', 1.3, 1.42, 3, 'More seats, costs more per seat'] };
  E.LOOK = {
    turf: ['Field', { green: ['Natural green', '#2f7a3b'], team: ['School color', null], blue: ['Blue', '#1f4fa3'], red: ['Red', '#a8262b'], black: ['Black', '#23272e'], gray: ['Gray', '#7c848e'] }],
    ez: ['End zones', { solid: ['Solid school color'], checker: ['Checkerboard'], stripes: ['Diagonal stripes'], plain: ['Plain turf'] }],
    seat: ['Seats', { gray: ['Bare aluminum'], team: ['School color'], alt: ['Alternating sections'], stripe: ['Striped'] }],
    mid: ['Midfield', { badge: ['Round logo'], block: ['Block letters'], none: ['Nothing'] }],
  };
  E.cx = (st) => { st = st || G.st; if (!st.cx) st.cx = { turf: 'green', ez: 'solid', seat: 'gray', mid: 'badge' }; return st.cx; };
  E.setLook = (k, val) => { if (E.LOOK[k] && E.LOOK[k][1][val]) E.cx()[k] = val; };
  E.setStudent = (seg) => { const st = G.st; if (seg && !st.tiers[seg]) return 'That stand has no seats yet.'; st.student = st.student === seg ? null : seg; return ''; };
  E.studentSeats = () => { const st = G.st; return st.student && st.tiers[st.student] ? E.seats(st, st.student, 0) : 0; };
  E.roofN = () => Object.keys(G.st.roof || {}).filter((k) => G.st.roof[k] && G.st.tiers[k]).length;
  E.renameStadium = (name) => { name = String(name || '').replace(/[<>]/g, '').trim().slice(0, 40); if (!name) return 'Type a name first.'; if (G.naming && G.naming.left > 0) return 'A sponsor owns the name for ' + G.naming.left + ' more years.'; G.st.name = name; news('The stadium is renamed ' + name + '.', 'build'); return ''; };
  E.tierOpt = (seg, size) => { const o = E.options().find((x) => x.key === 'tier:' + seg), z = E.DSIZE[size] || E.DSIZE.standard; if (!o) return null; const seats = Math.round(o.seats * z[1]); return Object.assign({}, o, { m: z[1], seats, cost: +(o.cost * z[2]).toFixed(1), months: Math.max(4, o.months + z[3]), label: o.label + (size && size !== 'standard' ? ' (' + z[0].toLowerCase() + ')' : ''), fx: '+' + seats.toLocaleString() + ' seats' }); };
  E.cap = (st) => { st = st || G.st; let c = st.suites * 16 + st.club; SEG.forEach((s) => { for (let t = 0; t < st.tiers[s]; t++) c += E.seats(st, s, t); }); return c; };
  E.infra = (st) => { st = st || G.st; return 45000 + (st.lv.park + st.lv.course + st.lv.gates) * 9000; };
  function mkStadium(name, cap, pres, lvlBoost, prof) {
    const st = { name, k: 1, tiers: {}, suites: Math.round(pres / 2.6), club: Math.round(pres * 38 / 100) * 100, lv: {}, orig: cap };
    SEG.forEach((s) => (st.tiers[s] = 0));
    const bowl = cap - st.suites * 16 - st.club;
    const order = [];
    for (let t = 0; t < 4; t++) SEG.forEach((s) => order.push([s, t]));
    let sum = 0;
    if (prof) { SEG.forEach((x, i) => { st.tiers[x] = +prof[i]; for (let t = 0; t < st.tiers[x]; t++) sum += BASE[segType(x)][t]; }); st.tuned = 1; }
    else for (const [s, t] of order) { if (sum >= bowl * 0.93) break; st.tiers[s] = t + 1; sum += BASE[segType(s)][t]; }
    st.k = bowl / sum;
    { let c = st.suites * 16 + st.club; SEG.forEach((x) => { for (let t = 0; t < st.tiers[x]; t++) c += Math.round(BASE[segType(x)][t] * st.k); }); st.club += cap - c; }
    const base = clamp(Math.round(pres / 24 + (lvlBoost || 0)), 1, 5);
    Object.keys(E.AMEN).forEach((k) => (st.lv[k] = clamp(base + (Math.random() < 0.3 ? -1 : 0), 1, 5)));
    const need = Math.ceil((cap - 45000) / 27000);
    ['park', 'course', 'gates'].forEach((k) => (st.lv[k] = clamp(Math.max(st.lv[k], need), 1, 5)));
    return st;
  }
  E.amenAvg = () => { const v = Object.values(G.st.lv); return v.reduce((a, b) => a + b, 0) / v.length; };
  E.facScore = () => { const f = G.fac; return clamp(18 + f.ops * 7 + f.indoor * 3 + f.perf * 3 + f.village * 3 + f.table * 1.5 + f.brand * 1.5 + G.st.lv.locker * 3 + G.st.lv.board, 0, 100); };
  E.acadScore = () => clamp((D.elite.includes(G.me) ? 80 : 50) + G.fac.acad * 5, 0, 100);

  // ---------- projects ----------
  const TIERCOST = [5500, 10500, 15000, 19000], TIERMO = [9, 13, 17, 21];
  E.options = () => {
    const st = G.st, o = [], busy = (k) => G.proj.some((p) => p.key === k);
    const scale = 0.6 + E.cap() / 100000;
    SEG.forEach((s) => {
      const t = st.tiers[s]; if (t >= 4) return;
      const key = 'tier:' + s; let block = '';
      if (busy(key)) block = 'Under construction';
      else if (s.length === 2) { const adj = [s[0], s[1]]; if (adj.some((a) => st.tiers[a] < t + 1)) block = 'Needs the ' + TIERNAME[t] + ' on both adjoining stands first'; }
      else if (t === 3 && st.lv.course < 3) block = 'A fourth deck needs level 3 concourses to carry the load';
      const seats = E.seats(st, s, t);
      o.push({ kind: 'tier', key, seg: s, t, label: SEGNAME[s] + ' — ' + TIERNAME[t], seats, cost: +(seats * TIERCOST[t] / 1e6).toFixed(1), months: TIERMO[t] + (s.length === 2 ? -3 : 0), block, fx: '+' + seats.toLocaleString() + ' seats' });
    });
    Object.keys(E.AMEN).forEach((k) => {
      const L = st.lv[k]; if (L >= 5) return;
      o.push({ kind: 'amen', key: 'amen:' + k, a: k, label: E.AMEN[k][0] + ' → level ' + (L + 1), cost: +(E.AMEN[k][1] * (L + 1) * scale * 0.5).toFixed(1), months: 5 + L, block: busy('amen:' + k) ? 'Under construction' : '', fx: AMENFX[k] });
    });
    SEG.forEach((s) => { if (!st.tiers[s] || (st.roof && st.roof[s])) return; const key = 'roof:' + s; o.push({ kind: 'roof', key, seg: s, label: SEGNAME[s] + ' — canopy roof', cost: +({ side: 16, end: 10, cor: 5 }[segType(s)] * scale).toFixed(1), months: 7, block: busy(key) ? 'Under construction' : '', fx: 'Traps the noise: more atmosphere on game day' }); });
    o.push({ kind: 'suite', key: 'suite', label: 'Luxury suites — add 12', cost: 26, months: 9, block: busy('suite') ? 'Under construction' : st.suites >= 140 ? 'No room left on the suite level' : '', fx: '+12 suites of premium revenue' });
    o.push({ kind: 'club', key: 'club', label: 'Club seating — add 1,500', cost: 22, months: 9, block: busy('club') ? 'Under construction' : st.club >= 15000 ? 'Club level is built out' : '', fx: '+1,500 premium seats' });
    Object.keys(E.FAC).forEach((k) => {
      const L = G.fac[k]; if (L >= 5) return;
      o.push({ kind: 'fac', key: 'fac:' + k, f: k, label: E.FAC[k][0] + (L ? ' → level ' + (L + 1) : ' — build'), cost: +(E.FAC[k][1] * (L + 1) * 0.8).toFixed(1), months: 8 + 3 * L, block: busy('fac:' + k) ? 'Under construction' : '', fx: E.FAC[k][2] });
    });
    return o;
  };
  const AMENFX = { board: 'Atmosphere, sponsorship value', conc: 'More concession revenue per fan', course: 'Raises the crowd the building can handle', locker: 'Recruiting and player morale', gates: 'Raises the crowd the building can handle', plaza: 'Atmosphere and non-game events', park: 'Raises the crowd the building can handle; parking revenue', lights: 'Night games, atmosphere, concerts' };
  E.newStadiumQuote = (cap) => ({ kind: 'newstad', key: 'newstad', cap, label: 'New ' + cap.toLocaleString() + '-seat stadium', cost: +(cap * 9800 / 1e6 + 60).toFixed(0), months: 32, block: G.proj.some((p) => p.key === 'newstad') ? 'Already under construction' : '', fx: 'Replaces the current building. All amenities open at level 4.' });
  E.debtRoom = () => { const f = E.fin(); return Math.max(0, (f.rev * 0.14) / 0.0745 - G.debt); };
  E.askDonor = (i, opt) => {
    const d = G.donors[i]; if (d.cool > 0) return { ok: false, msg: d.n + ' gave recently and is not ready for another ask.' };
    const fit = d.love === opt.kind || (d.love === 'tier' && opt.kind === 'newstad') || (d.love === 'tier' && (opt.kind === 'suite' || opt.kind === 'club')) ? 0.25 : 0;
    const p = clamp(d.conf / 110 + fit - 0.15, 0.05, 0.92);
    d.cool = 1;
    if (Math.random() < p) { const gift = +Math.min(d.cap, opt.cost * rnd(0.25, 0.6)).toFixed(1); d.cool = 3; d.given += gift; return { ok: true, gift, msg: d.n + ' pledges ' + E.money(gift) + ' as the lead gift.' }; }
    d.conf = clamp(d.conf - 4, 0, 100);
    return { ok: false, msg: d.n + ' declines. "Show me a winner first."' };
  };
  E.startProject = (opt, fund, gift) => {
    gift = gift || 0; const need = Math.max(0, opt.cost - gift);
    let cash = fund === 'cash' ? need : fund === 'mix' ? need / 2 : 0, bond = need - cash;
    if (cash > G.cash + 1e-6) return 'Not enough cash on hand. You have ' + E.money(G.cash) + '.';
    if (bond > E.debtRoom() + 1e-6) return 'The bond market will not lend that much. Borrowing room is ' + E.money(E.debtRoom()) + '.';
    if (G.frozen) return 'The president has frozen new construction until the department is back in the black.';
    G.cash -= cash; G.debt += bond; G.capex += need;
    G.proj.push({ m: opt.m, kind: opt.kind, key: opt.key, seg: opt.seg, t: opt.t, a: opt.a, f: opt.f, cap: opt.cap, label: opt.label, cost: opt.cost, total: opt.months, left: opt.months, pin: opt.pin || null });
    news('Ground broken: ' + opt.label + ' (' + E.money(opt.cost) + ', ' + opt.months + ' months).', 'build');
    return '';
  };
  function projTick(m) {
    G.proj.forEach((p) => (p.left -= m));
    G.proj.filter((p) => p.left <= 0).forEach((p) => {
      const st = G.st;
      if (p.kind === 'tier') { if (p.m && p.m !== 1) { st.mult = st.mult || {}; st.mult[p.seg] = st.mult[p.seg] || [1, 1, 1, 1]; st.mult[p.seg][p.t] = p.m; } st.tiers[p.seg] = Math.max(st.tiers[p.seg], p.t + 1); }
      else if (p.kind === 'roof') { st.roof = st.roof || {}; st.roof[p.seg] = 1; }
      else if (p.kind === 'amen') st.lv[p.a]++;
      else if (p.kind === 'suite') st.suites += 12;
      else if (p.kind === 'club') st.club += 1500;
      else if (p.kind === 'fac') { G.fac[p.f]++; if (p.pin) G.pins[p.f] = p.pin; }
      else if (p.kind === 'newstad') { const oldCx = st.cx; G.st = mkStadium('New ' + S(G.me).name + ' Stadium', p.cap, 80, 1); Object.keys(G.st.lv).forEach((k) => (G.st.lv[k] = Math.max(4, G.st.lv[k]))); if (oldCx) G.st.cx = oldCx; G.fan *= 1.06; }
      news('Ribbon cut: ' + p.label + ' is open.', 'build');
      G.donor = clamp(G.donor + 2, 0, 100); G.built++;
      G.rec.maxCap = Math.max(G.rec.maxCap || 0, E.cap());
    });
    G.proj = G.proj.filter((p) => p.left > 0);
  }

  // ---------- people ----------
  const POS = { QB: [1, 3], RB: [1, 4], WR: [3, 7], TE: [1, 3], OL: [5, 10], DL: [4, 9], LB: [3, 7], CB: [2, 6], S: [2, 5], K: [1, 2] };
  E.POS = POS;
  const POSW = { QB: 3, K: 0.5 };
  const pname = () => pick(D.first) + ' ' + pick(D.last);
  const askOf = (p) => Math.round((p.ovr >= 60 ? 22 + Math.pow(p.ovr - 58, 2.3) * 0.22 : 4 + Math.max(0, p.ovr - 40)) * (p.pos === 'QB' ? 1.6 : p.pos === 'K' ? 0.3 : 1));
  E.askOf = askOf;
  function mkPlayer(pos, ovr, yr, st) { const p = { n: pname(), pos, ovr: Math.round(clamp(ovr, 40, 99)), yr, st: st || S(G.me).st, out: '' }; p.pot = Math.round(clamp(p.ovr + (4 - yr) * rnd(1, 4.5) + rnd(0, 3), p.ovr, 99)); return p; }
  function mkRoster(target) {
    const r = [];
    Object.keys(POS).forEach((pos) => { for (let i = 0; i < POS[pos][1]; i++) { const yr = ri(1, 4), starter = i < POS[pos][0]; r.push(mkPlayer(pos, target + (starter ? 2 : -7) + (yr - 2.5) * 2.2 + gauss() * 3, yr)); } });
    return r;
  }
  E.OFFS = { 'Pro-style': { QB: 1, RB: 1, WR: 2, TE: 2, OL: 5 }, 'Air Raid': { QB: 1, RB: 1, WR: 4, TE: 0, OL: 5 }, 'Power run': { QB: 1, RB: 2, WR: 2, TE: 1, OL: 5 } };
  E.DEFS = [['4-3', { DL: 4, LB: 3, CB: 2, S: 2 }], ['3-4', { DL: 3, LB: 4, CB: 2, S: 2 }], ['4-2-5 nickel', { DL: 4, LB: 2, CB: 3, S: 2 }], ['3-3-5 stack', { DL: 3, LB: 3, CB: 3, S: 2 }]];
  // The coordinators decide who is on the field: the offense follows the OC's philosophy, the defense the DC's front.
  E.scheme = () => { const st = G.staff || {}, oc = st.OC || st.HC, dc = st.DC || st.HC, on = oc ? oc.phil : 'Balanced', h = dc ? [...dc.n].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 4 : 0; return { off: on, offN: E.OFFS[on] || { QB: 1, RB: 1, WR: 3, TE: 1, OL: 5 }, def: E.DEFS[h][0], defN: E.DEFS[h][1], oc: st.OC, dc: st.DC }; };
  // Depth order: best first, unless you have named starters yourself (G.dcPin).
  E.depth = (pos) => { const d = G.roster.filter((p) => p.pos === pos && !p.out).sort((a, b) => b.ovr - a.ovr), pin = (G.dcPin && G.dcPin[pos]) || []; if (!pin.length) return d; const f = pin.map((n) => d.find((p) => p.n === n)).filter(Boolean); return f.concat(d.filter((p) => !f.includes(p))); };
  E.needOf = (pos) => { const sc = E.scheme(); return pos === 'K' ? 1 : Object.assign({}, sc.offN, sc.defN)[pos] || 0; };
  E.dcStart = (pos, name) => { const need = E.needOf(pos), d = E.depth(pos), cur = d.slice(0, need), p = d.find((x) => x.n === name); if (!p || !need || cur.includes(p)) return; const out = cur.slice().sort((a, b) => a.ovr - b.ovr)[0]; G.dcPin = G.dcPin || {}; G.dcPin[pos] = cur.map((x) => (x === out ? p.n : x.n)); };
  E.dcReset = (pos) => { if (G.dcPin) delete G.dcPin[pos]; };
  E.starters = () => { const sc = E.scheme(), need = Object.assign({ K: 1 }, sc.offN, sc.defN), out = []; Object.keys(POS).forEach((pos) => { E.depth(pos).slice(0, need[pos]).forEach((p) => out.push(p)); }); return out; };
  E.rosterRating = () => { let s = 0, w = 0; E.starters().forEach((p) => { const k = POSW[p.pos] || 1; s += p.ovr * k; w += k; }); return w ? s / w : 40; };
  E.myRating = () => { const sf = G.staff; return E.rosterRating() + (sf.HC ? (sf.HC.ov - 65) * 0.1 : -5) + (sf.OC ? (sf.OC.ov - 65) * 0.05 : -2) + (sf.DC ? (sf.DC.ov - 65) * 0.05 : -2); };
  E.unit = (id) => { if (id === G.me) { const st = E.starters(), av = (ps) => { const v = st.filter((p) => ps.includes(p.pos)); return v.length ? v.reduce((a, p) => a + p.ovr * (p.pos === 'QB' ? 3 : 1), 0) / v.reduce((a, p) => a + (p.pos === 'QB' ? 3 : 1), 0) : 40; }; return { off: av(['QB', 'RB', 'WR', 'TE', 'OL']), def: av(['DL', 'LB', 'CB', 'S']) }; } const k = (id.charCodeAt(0) * 7 + id.charCodeAt(id.length - 1) * 13 + G.year * 3) % 9 - 4, r = E.rate(id); return { off: r + k, def: r - k }; };
  E.bigGames = (w) => G.sched.filter((g) => g.w === w && !g.post && !g.fcs && g.h !== G.me && g.a !== G.me).map((g) => [g, (T(g.h).rank || 99) + (T(g.a).rank || 99)]).sort((a, b) => a[1] - b[1]).slice(0, 5).map((x) => x[0]);
  E.rate = (id) => (id === G.me ? E.myRating() : T(id).tal);
  const ROLE = { HC: ['Head Coach', 1], OC: ['Offensive Coordinator', 0.22], DC: ['Defensive Coordinator', 0.22], ST: ['Strength & Conditioning', 0.07], RD: ['Recruiting Director', 0.05], PD: ['Player Development', 0.04] };
  E.ROLE = ROLE;
  const salOf = (role, ov) => +((0.3 + Math.pow(clamp((ov - 40) / 50, 0, 1.2), 3) * 11) * ROLE[role][1]).toFixed(2);
  function mkCoach(role, lvl, at) {
    const a = () => Math.round(clamp(lvl + gauss() * 7, 30, 99));
    const c = { n: pick(D.cfirst) + ' ' + pick(D.clast), role, age: ri(34, 64), off: a(), def: a(), rec: a(), dev: a(), rep: Math.round(clamp(lvl + gauss() * 5, 25, 99)), phil: pick(D.phil), amb: ri(1, 5), yrs: ri(3, 5), w: 0, l: 0, at: at || '' };
    c.ov = Math.round(role === 'HC' ? (c.off + c.def + c.dev + c.rep) / 4 : role === 'OC' ? c.off : role === 'DC' ? c.def : role === 'RD' ? c.rec : c.dev);
    c.sal = salOf(role, c.ov);
    return c;
  }
  E.coachAsk = (c) => { const implied = (c.ov - 45) / 0.42; return +(c.sal * clamp(1 + (implied - T(G.me).pres) / 110, 0.9, 1.6) * (c.at ? 1.15 : 1)).toFixed(2); };
  E.buyout = (c) => +(c.sal * c.yrs * 0.75).toFixed(1);
  function mkMarket() {
    const pres = T(G.me).pres, m = [];
    const pool = D.schools.filter((s) => s.id !== G.me);
    for (let i = 0; i < 4; i++) { const s = pick(pool); m.push(mkCoach('HC', 45 + T(s.id).pres * 0.42 + rnd(0, 6), s.id)); }
    for (let i = 0; i < 4; i++) m.push(mkCoach('HC', 44 + pres * 0.4 + gauss() * 6, ''));
    ['OC', 'DC', 'ST', 'RD', 'PD'].forEach((r) => { for (let i = 0; i < 4; i++) m.push(mkCoach(r, 46 + pres * 0.42 + gauss() * 7, '')); });
    m.forEach((c, i) => (c.id = i));
    G.market = m;
  }
  E.hire = (id, deal) => {
    const c = G.market.find((x) => x.id === id); if (!c) return 'That candidate is off the board.';
    const cur = G.staff[c.role]; if (cur) return 'Release the current ' + ROLE[c.role][0] + ' before hiring a replacement.';
    const ask = E.coachAsk(c); let sal = ask;
    if (deal === 'low') { sal = +(ask * 0.88).toFixed(2); if (Math.random() < 0.6) { G.market = G.market.filter((x) => x.id !== id); news(c.n + ' turned down the offer and took his name out of the search.', 'staff'); return c.n + ' walked away from the low offer.'; } }
    if (deal === 'high') sal = +(ask * 1.15).toFixed(2);
    const poach = c.at ? +(c.sal * 1.0).toFixed(1) : 0;
    if (poach > G.cash) return 'Buying him out of ' + S(c.at).name + ' costs ' + E.money(poach) + ' in cash you do not have.';
    G.cash -= poach; G.oneoff += poach;
    c.sal = sal; c.yrs = deal === 'high' ? 6 : 5; c.loyal = deal === 'high' ? 1 : 0; c.w = 0; c.l = 0;
    const from = c.at; c.at = '';
    G.staff[c.role] = c; G.market = G.market.filter((x) => x.id !== id);
    news('Hired: ' + c.n + ' as ' + ROLE[c.role][0] + (from ? ', pried away from ' + S(from).name : '') + ' (' + E.money(sal) + '/yr, ' + c.yrs + ' years).', 'staff');
    if (c.role === 'HC') { G.donor = clamp(G.donor + (c.rep - 60) / 6, 0, 100); G.coachYears = 0; }
    return '';
  };
  E.fire = (role) => {
    const c = G.staff[role]; if (!c) return '';
    const b = E.buyout(c); if (b > G.cash + E.debtRoom()) return 'The buyout is ' + E.money(b) + '. You cannot cover it.';
    const fromCash = Math.min(G.cash, b); G.cash -= fromCash; G.debt += b - fromCash; G.oneoff += b;
    G.staff[role] = null;
    news('Dismissed: ' + c.n + ', ' + ROLE[role][0] + '. Buyout ' + E.money(b) + '.', 'staff');
    if (role === 'HC') { const pop = c.w - c.l; G.donor = clamp(G.donor + (pop < 0 ? 6 : -8), 0, 100); G.roster.forEach((p) => (p.flight = (p.flight || 0) + 0.04)); }
    return '';
  };

  // ---------- new game ----------
  E.GOALS = {
    natty: ['Win a national championship', 'Lift the trophy once.'],
    conf: ['Win your conference', 'Take a league title.'],
    party: ['Crash the party', 'Reach the title game or the playoff.'],
    bowl: ['Win a bowl game', 'Get to six wins, then win the bowl.'],
    ranked: ['Finish in the Top 25', 'End a season ranked.'],
    bigHouse: ['Build the largest stadium in college football', 'Pass 110,000 seats.'],
    rise: ['Turn a small program into a power', 'Reach 85 prestige from below 60.'],
    dynasty: ['Hold a dynasty', 'Ten straight seasons of 10 or more wins.'],
    profit: ['Run the richest department', 'Reach $400M in annual revenue.'],
    trophies: ['Own every rivalry trophy', 'Hold all of your rivalry trophies at once.'],
  };
  E.TWISTS = {
    none: ['Standard', 'A normal 30-year career.'],
    hot: ['Hot seat', 'The board wanted someone else. Confidence starts at 22 and donors are cool. Win now.'],
    red: ['Deep in the red', 'You inherit debt worth most of a year of revenue and an empty account.'],
    sprint: ['Ten-year sprint', 'Ten seasons, then the leaderboard is final.'],
    lifer: ['Lifer', 'No job board. You finish where you start.'],
  };
  E.applyTwist = (k) => {
    if (!E.TWISTS[k] || k === 'none') return;
    G.twist = k;
    if (k === 'hot') { G.board = 22; G.donor = 42; }
    if (k === 'red') { G.debt = +(E.fin().rev * 0.8).toFixed(1); G.cash = 0; }
    if (k === 'sprint') G.limit = 10;
    news('Twist: ' + E.TWISTS[k][0] + '. ' + E.TWISTS[k][1], 'you');
  };
  function seatAD(id) {
    const s = S(id), t = T(id);
    G.me = id;
    G.st = mkStadium(s.stadium, s.cap, t.pres, 0, D.shape[id]); if (D.turf && D.turf[id]) G.st.cx = { turf: D.turf[id], ez: 'solid', seat: 'gray', mid: 'badge' }; if (D.roofed && D.roofed[id]) { G.st.roof = {}; D.roofed[id].split('').forEach((k) => { if (G.st.tiers[k]) G.st.roof[k] = 1; }); }
    G.fac = {}; Object.keys(E.FAC).forEach((k) => (G.fac[k] = clamp(Math.round(t.pres / 25 + rnd(-0.6, 0.4)), 0, 4)));
    G.fac.ops = Math.max(1, G.fac.ops);
    G.roster = mkRoster(t.tal); const d0 = t.tal - E.rosterRating(); G.roster.forEach((p) => { p.ovr = Math.round(clamp(p.ovr + d0, 40, 99)); p.pot = Math.max(p.pot, p.ovr); });
    G.staff = {}; Object.keys(ROLE).forEach((r) => { G.staff[r] = mkCoach(r, 65 + (r === 'HC' ? 0 : gauss() * 4) + (t.pres - 60) * 0.3, ''); });
    G.staff.HC.ov = Math.round(clamp(65 + gauss() * 3, 55, 75)); G.staff.HC.rep = Math.round(clamp(30 + t.pres * 0.65 + gauss() * 3, 25, 97)); G.staff.HC.rec = Math.round(clamp(30 + t.pres * 0.62 + gauss() * 5, 25, 97)); G.staff.RD.ov = Math.round(clamp(32 + t.pres * 0.6 + gauss() * 4, 25, 97)); G.staff.HC.sal = salOf('HC', 45 + t.pres * 0.42);
    Object.keys(ROLE).forEach((r) => { if (r !== 'HC') G.staff[r].sal = salOf(r, 45 + t.pres * 0.42); });
    G.incoming = []; G.recruits = []; G.portal = []; G.cls = { mine: [], ai: {} }; G.proj = []; G.pins = {}; G.pending = null; G.jobs = []; G.openings = []; G.applied = {};
    G.pipe = {}; D.states.forEach((x) => { const mi = miles(s, x); G.pipe[x.st] = x.st === s.st ? 3 : mi < 300 ? 2 : mi < 550 ? 1 : 0; });
    G.fan = s.cap * (0.55 + t.pres / 160);
    G.donor = 55; G.board = 60; G.sell = 0; G.streak = 0; G.coachYears = 0; G.tenure = 0;
    const cap$ = Math.max(4, t.pres * t.pres / 55);
    const loves = shuffle(['tier', 'fac', 'nil', 'tier', 'fac']);
    G.donors = loves.map((love, i) => ({ n: pick(D.dfirst) + ' ' + D.dlast[(i * 5 + ri(0, 4)) % D.dlast.length], biz: pick(D.dbiz), cap: +(cap$ * rnd(0.3, 1) * (i === 0 ? 1.6 : 1)).toFixed(0), love, conf: ri(45, 70), cool: 0, given: 0 })); if (E.dressDonors) E.dressDonors();
    const totalAsk = G.roster.reduce((a, p) => a + askOf(p), 0) / 1000;
    G.bud = { nil: E.nilOn() ? +(totalAsk * 0.95 / 0.75).toFixed(1) : 0, share: 25, rec: +(0.3 + t.pres / 40).toFixed(1), asst: +(1 + t.pres / 14).toFixed(1), price: 30, sched: 'balanced' }; G.bud.price = Math.round(E.fairPrice());
    G.support = E.conf(id).tier >= 3 ? clamp(38 - t.pres * 0.3, 6, 30) : 4;
    G.endow = 0; G.naming = null; G.camp = null; G.campCool = 0;
    G.cash = 0; G.debt = 0; G.overhead = 0; G.rev0 = 0; G.oneoff = 0; G.capex = 0; G.postRev = 0; G.warSpent = 0;
    makeSchedule();
    const f = E.fin();
    G.overhead = +Math.max(f.rev * 0.3, f.rev - f.exp - f.rev * 0.012).toFixed(1);
    G.cash = +(f.rev * 0.05 + 2).toFixed(1); G.rev0 = +(f.rev / Math.pow(1.03, G.year - 2026)).toFixed(1);
    mkMarket(); mkDilemmas();
    D.rivOf(id).forEach((r) => { if (!G.riv[r.i]) G.riv[r.i] = { mw: 0, ow: 0, streak: 0 }; });
    G.startPres = t.pres; G.cap0 = s.cap; G.stops.push({ id, from: G.year });
  }
  E.newGame = (id, goal, start) => {
    start = start || 2026; D.setEra(start);
    const s = S(id);
    G = { v: 3, start, cc: {}, year: start, phase: 'offseason', week: 0, me: id, goal, teams: {}, sched: [], news: [], hist: [], champs: [], rec: {}, ach: {}, riv: {}, troph: {}, built: 0, yrs: 0, auto: true, dil: [], over: null, tenWin: 0, titles: 0, ctitles: 0, cfps: 0, bank: 0, stops: [], ads: {}, pledges: [], riseFrom: s.pres };
    D.schools.forEach((x) => { G.teams[x.id] = { id: x.id, conf: x.conf, pres: x.pres, tal: 38 + x.pres * 0.58 + rnd(-3, 3), w: 0, l: 0, cw: 0, cl: 0, pf: 0, pa: 0, rank: 0, tvs: 1, cls: 0 }; G.ads[x.id] = { n: pick(D.cfirst) + ' ' + pick(D.clast), sc: Math.round(x.pres * 2.2 + rnd(0, 70)) }; });
    D.fcs.forEach((x) => (G.teams[x.id] = { id: x.id, conf: 'FCS', pres: 8, tal: rnd(33, 50), w: 0, l: 0, cw: 0, cl: 0, pf: 0, pa: 0, rank: 999, tvs: 0, cls: 0 }));
    G.real = !!(SD.real && SD.real.y[start]); G.active = D.schools.map((x) => x.id); E.syncConfs();
    seatAD(id);
    news('You are introduced as Director of Athletics at ' + s.name + '. ' + s.stadium + ' seats ' + s.cap.toLocaleString() + '.', 'you');
    return G;
  };
  // ---------- career: job market, rival ADs ----------
  E.adBoard = () => { const a = D.schools.filter((x) => x.id !== G.me).map((x) => ({ id: x.id, n: G.ads[x.id].n, sc: G.ads[x.id].sc })); a.push({ id: G.me, n: 'You', sc: E.legacy(), me: 1 }); return a.sort((x, y) => y.sc - x.sc); };
  E.adRank = () => E.adBoard().findIndex((x) => x.me) + 1;
  // Reputation is on the same 0-100 scale as school prestige. One formula drives the watch list, the job board and the offers.
  E.repParts = () => {
    const t = T(G.me); let perf;
    if (G.phase === 'season' || G.phase === 'ccg') perf = t.w + E.myGames().filter((g) => !g.done).reduce((a, g) => a + E.winProb(g), 0) - G.exp;
    else if (G.phase === 'post' || G.phase === 'carousel') perf = t.w - G.exp;
    else perf = G.hist[0] && G.hist[0].sch === G.me ? G.hist[0].w - G.hist[0].exp : 0;
    return { base: 30, legacy: E.legacy() / 9, season: perf * 2.5, board: G.board / 8 };
  };
  E.rep = () => { const p = E.repParts(); return p.base + p.legacy + p.season + p.board; };
  E.wouldCall = (id) => { const t = T(G.me), o = T(id); return o.pres > t.pres + 4 && o.pres <= Math.min(E.rep(), t.pres + 22); };
  E.jobOdds = (id) => { const gap = T(id).pres - E.rep(); return gap <= 0 ? 1 : clamp(0.5 - gap * 0.07, 0, 0.5); };
  function mkJobs(fired) {
    if (G.twist === 'lifer' && !fired) { G.jobs = []; G.openings = []; G.applied = {}; return; }
    const t = T(G.me), others = D.schools.filter((x) => x.id !== G.me);
    let open = shuffle(others.filter((x) => { const l = T(x.id).l; return Math.random() < (l >= 7 ? 0.5 : l >= 5 ? 0.25 : 0.05); }).map((x) => x.id)).slice(0, 14);
    while (open.length < 6) { const c = pick(others).id; if (!open.includes(c)) open.push(c); }
    G.applied = {};
    if (fired) { let c = others.filter((x) => T(x.id).pres < t.pres - 8 && T(x.id).pres > t.pres - 40); if (!c.length) c = others.slice().sort((a, b) => T(a.id).pres - T(b.id).pres).slice(0, 6); G.jobs = shuffle(c).slice(0, 3).map((x) => x.id); G.jobs.forEach((id) => { if (!open.includes(id)) open.push(id); }); }
    else { G.jobs = open.filter((id) => E.wouldCall(id)).sort((a, b) => T(b).pres - T(a).pres).slice(0, 3); if (G.jobs.length) news(G.jobs.map((j) => S(j).name).join(', ') + (G.jobs.length > 1 ? ' have' : ' has') + ' called about the athletic director job.', 'you'); }
    G.openings = open.sort((a, b) => T(b).pres - T(a).pres);
  }
  E.applyJob = (id) => {
    if (!(G.openings || []).includes(id)) return { ok: false, msg: S(id).name + ' is not hiring.' };
    if (G.jobs.includes(id)) return { ok: true };
    if (G.applied[id]) return { ok: false, msg: S(id).name + ' already passed on you this year.' };
    G.applied[id] = 1;
    if (Math.random() < E.jobOdds(id)) { G.jobs.push(id); news(S(id).name + ' offers you the job after your interview.', 'you'); return { ok: true }; }
    news('You interviewed at ' + S(id).name + '. They hired someone else.', 'you'); return { ok: false, msg: S(id).name + ' went another direction.' };
  };
  E.watchers = () => {
    const t = T(G.me), rep = E.rep();
    return D.schools.filter((x) => x.id !== G.me && T(x.id).pres > t.pres + 4 && T(x.id).pres <= t.pres + 22).map((x) => { const o = T(x.id), gp = o.w + o.l, pl = gp >= 3 ? o.l / gp * 12 : 12 - (3 + o.pres * 0.07); return { id: x.id, gap: o.pres - rep, shaky: pl >= 5 }; }).sort((a, b) => a.gap - b.gap || (b.shaky ? 1 : 0) - (a.shaky ? 1 : 0)).slice(0, 5);
  };
  E.takeJob = (id) => {
    const old = G.me, wasOver = G.over;
    if (G.phase === 'carousel') closeYear();
    T(old).tal = clamp(E.myRating(), 38, 97);
    G.ads[old] = { n: pick(D.cfirst) + ' ' + pick(D.clast), sc: Math.round(T(old).pres * 2) };
    G.bank += Math.max(0, E.cap() - G.cap0) / 1000 + Math.max(0, T(old).pres - G.startPres) * 3;
    G.over = null; G.stops[G.stops.length - 1].to = G.year;
    seatAD(id);
    news((wasOver ? 'A fresh start: you' : 'You') + ' leave ' + S(old).name + ' to run athletics at ' + S(id).name + '.', 'you');
  };


  // ---------- real history: membership and schedules from the data file ----------
  E.syncConfs = () => {
    if (!G.cp0) G.cp0 = {};
    D.confs.P12.name = G.year < 2011 ? 'Pac-10' : 'Pac-12';
    Object.keys(D.confs).forEach((c) => { if (c === 'IND' || c === 'FCS') return; const m = E.members(c); if (!m.length) return; const avg = m.reduce((a, id) => a + T(id).pres, 0) / m.length, cf = D.confs[c]; cf.pres = Math.round(clamp(avg * 1.9 - 48, 15, 100)); cf.tier = cf.pres >= 72 ? 1 : cf.pres >= 55 ? 2 : cf.pres >= 33 ? 3 : 4; if (G.cp0[c] === undefined) G.cp0[c] = +avg.toFixed(1); cf.tvf = +clamp(Math.pow(avg / G.cp0[c], 4), 0.12, 1.6).toFixed(3); });
  };
  E.realYear = (y) => (G.real && !G.diverged && SD.real && SD.real.y[y === undefined ? G.year : y]) || null;
  function syncYear() {
    const R = E.realYear();
    if (!R) { if (G.real && !G.diverged && !G.endNote && SD.real && G.year > Math.max(...D.years)) { G.endNote = 1; news('The published schedules end here. From now on the schedule and realignment are the game’s own.', 'conf'); } return; }
    if (!R.conf[G.me]) { G.diverged = 1; news(S(G.me).name + ' is not on the real FBS schedule for ' + G.year + '. Your program stays, and history is now the game’s own.', 'conf'); return; }
    const mv = [];
    Object.keys(R.conf).forEach((id) => { const nc = R.conf[id];
      if (!G.teams[id]) { const pr = Math.round(D.presAt(id, G.year)); G.teams[id] = { id, conf: nc, pres: pr, tal: 38 + pr * 0.58 + rnd(-3, 3), w: 0, l: 0, cw: 0, cl: 0, pf: 0, pa: 0, rank: 0, tvs: 1, cls: 0 }; mv.push(S(id).name + ' moves up to FBS (' + D.confs[nc].name + ')'); }
      else { const t = G.teams[id]; if (!D.act[id]) mv.push(S(id).name + ' returns to FBS'); else if (t.conf !== nc) mv.push(S(id).name + (nc === 'IND' ? ' goes independent' : ' joins the ' + (nc === 'P12' && G.year >= 2011 ? 'Pac-12' : D.confs[nc].name))); t.conf = nc; if (id === G.me) t.tvs = 1; }
      if (!G.ads[id]) G.ads[id] = { n: pick(D.cfirst) + ' ' + pick(D.clast), sc: Math.round(G.teams[id].pres * 2) }; });
    D.schools.forEach((x) => { if (!R.conf[x.id]) mv.push(x.name + ' leaves FBS'); });
    G.active = Object.keys(R.conf); D.setActive(G.active); E.syncConfs();
    if (mv.length) news(G.year + ' realignment: ' + mv.slice(0, 12).join('; ') + (mv.length > 12 ? '; and ' + (mv.length - 12) + ' more' : '') + '.', 'conf');
  }
  function realSchedule(R) {
    const t = SD.real.t, ri2 = {}; D.rivs.forEach((r) => (ri2[r.a < r.b ? r.a + '-' + r.b : r.b + '-' + r.a] = r.i));
    G.sched = R.g.map((x, i) => { const h = t[x[1]], a = t[x[2]];
      [h, a].forEach((id) => { if (!G.teams[id]) G.teams[id] = { id, conf: 'FCS', pres: 8, tal: rnd(33, 50), w: 0, l: 0, cw: 0, cl: 0, pf: 0, pa: 0, rank: 999, tvs: 0, cls: 0 }; });
      const fc = !D.act[h] || !D.act[a], k = h < a ? h + '-' + a : a + '-' + h;
      return { id: i, h, a, w: x[0], conf: !fc && !!(x[3] & 2) && T(h).conf === T(a).conf, riv: !fc && ri2[k] !== undefined ? ri2[k] : -1, neu: !!(x[3] & 1), fcs: fc ? 1 : 0, real: 1, done: false, hs: 0, as: 0 }; });
  }
  // ---------- Army–Navy: its own Saturday in December, after the title games ----------
  const AN_SITE = { 1997: 'East Rutherford, N.J.', 2000: 'Baltimore', 2002: 'East Rutherford, N.J.', 2007: 'Baltimore', 2011: 'Landover, Md.', 2014: 'Baltimore', 2016: 'Baltimore', 2020: 'West Point, N.Y.', 2021: 'East Rutherford, N.J.', 2023: 'Foxborough, Mass.', 2024: 'Landover, Md.', 2025: 'Baltimore', 2026: 'East Rutherford, N.J.' };
  const anPair = (x, p, q) => (x.h === p && x.a === q) || (x.h === q && x.a === p);
  E.anSite = (y) => AN_SITE[y] || 'Philadelphia';
  E.anGame = () => G.sched.find((x) => x.an);
  function anFix() { if (!D.byId.ARMY || !D.byId.NAVY) return; let g = G.sched.find((x) => !x.post && anPair(x, 'ARMY', 'NAVY')); const r = D.rivs.find((x) => anPair({ h: x.a, a: x.b }, 'ARMY', 'NAVY')), home = G.year === 2020 ? 'ARMY' : G.year % 2 ? 'NAVY' : 'ARMY';
    if (!g) { g = { id: G.sched.length, done: false, hs: 0, as: 0 }; G.sched.push(g); }
    Object.assign(g, { h: home, a: home === 'ARMY' ? 'NAVY' : 'ARMY', w: 15, conf: false, riv: r ? r.i : -1, neu: G.year !== 2020, an: 1, site: E.anSite(G.year) });
    if (G.cic === undefined) G.cic = G.year < 2003 ? 'AFA' : G.year < 2016 ? 'NAVY' : G.year < 2024 ? 'ARMY' : 'NAVY'; }
  function anPlay(g) { simGame(g); rankAll(); const w = g.hs > g.as ? g.h : g.a, l = w === g.h ? g.a : g.h, tri = ['ARMY', 'NAVY', 'AFA'], wins = { ARMY: 0, NAVY: 0, AFA: 0 }; let n = 0;
    G.sched.forEach((x) => { if (x.done && !x.post && tri.includes(x.h) && tri.includes(x.a)) { wins[x.hs > x.as ? x.h : x.a]++; n++; } });
    const sweep = tri.find((k) => wins[k] >= 2 && n >= 3), prev = G.cic; if (sweep) G.cic = sweep;
    G.an = { y: G.year, w, l, ws: Math.max(g.hs, g.as), ls: Math.min(g.hs, g.as), site: g.site, cic: G.cic, kept: !sweep };
    (G.anHist = G.anHist || []).push(G.an);
    news(S(w).name + ' ' + G.an.ws + ', ' + S(l).name + ' ' + G.an.ls + ' in the Army–Navy Game at ' + g.site + '. ' + S(w).name + ' sings second. ' + (sweep ? S(G.cic).name + (prev === G.cic ? ' keeps' : ' takes') + ' the Commander-in-Chief’s Trophy.' : 'The academies split, so ' + S(G.cic).name + ' keeps the Commander-in-Chief’s Trophy.'), w === G.me || l === G.me ? 'you' : 'nat'); }
  function anStep() { const g = G.sched.find((x) => x.an && !x.done); if (!g) { G.phase = 'post'; return; } if (g.h === G.me || g.a === G.me) { G.phase = 'an'; return; } anPlay(g); G.phase = 'post'; }
  function schedTail() { anFix();
    D.schools.forEach((x) => Object.assign(T(x.id), { w: 0, l: 0, cw: 0, cl: 0, pf: 0, pa: 0 }));
    rankAll(true);
    const home = E.myGames().filter((g) => g.h === G.me && !g.neu);
    const oct = home.filter((g) => g.w >= 5 && g.w <= 9).sort((a, b) => T(a.a).pres - T(b.a).pres)[0]; if (oct) oct.hc = 1;
    const big = home.slice().sort((a, b) => T(b.a).pres + (b.riv >= 0 ? 15 : 0) - T(a.a).pres - (a.riv >= 0 ? 15 : 0))[0]; if (big) big.theme = 1;
    const last = home.slice().sort((a, b) => b.w - a.w)[0]; if (last) last.senior = 1;
    G.exp = E.myGames().reduce((s, g) => s + E.winProb(g), 0);
  }
  // ---------- schedule ----------
  function makeSchedule() {
    const RY = E.realYear(); if (RY && RY.g && RY.conf[G.me]) { realSchedule(RY); return schedTail(); }
    const games = [], cnt = {}, has = {};
    D.schools.forEach((s) => (cnt[s.id] = 0));
    const key = (a, b) => (a < b ? a + '-' + b : b + '-' + a);
    const add = (a, b, conf, riv) => { const k = key(a, b); if (a === b || has[k]) return false; has[k] = 1; cnt[a]++; cnt[b]++; games.push({ h: a, a: b, conf, riv: riv === undefined ? -1 : riv, w: -1 }); return true; };
    const rivIdx = {}; D.rivs.forEach((r) => (rivIdx[key(r.a, r.b)] = r.i));
    D.confOrder.forEach((c) => {
      if (c === 'IND') return;
      const mem = shuffle(E.members(c)), n = mem.length; if (n < 2) return;
      const k = Math.min(D.confs[c].games, n - 1), reach = Math.floor(k / 2);
      D.rivs.forEach((r) => { const i = mem.indexOf(r.a), j = mem.indexOf(r.b); if (i < 0 || j < 0) return; const d = Math.min(Math.abs(i - j), n - Math.abs(i - j)); if (d > reach) { mem.splice(j, 1); mem.splice(mem.indexOf(r.a) + 1, 0, r.b); } });
      for (let i = 0; i < n; i++) for (let d = 1; d <= reach; d++) add(mem[i], mem[(i + d) % n], true, rivIdx[key(mem[i], mem[(i + d) % n])]);
      if (k % 2 === 1 && n % 2 === 0) for (let i = 0; i < n / 2; i++) add(mem[i], mem[i + n / 2], true, rivIdx[key(mem[i], mem[i + n / 2])]);
    });
    D.rivs.forEach((r) => { if (!T(r.a) || !T(r.b)) return; const same = T(r.a).conf === T(r.b).conf && T(r.a).conf !== 'IND'; if (has[key(r.a, r.b)]) return; if (same) { const cg = (id) => games.filter((x) => x.conf && x.riv < 0 && (x.h === id || x.a === id)); let done = false; for (const ga of shuffle(cg(r.a))) { const x = ga.h === r.a ? ga.a : ga.h; for (const gb of shuffle(cg(r.b))) { const y = gb.h === r.b ? gb.a : gb.h; if (x === y || x === r.b || y === r.a || has[key(x, y)]) continue; [ga, gb].forEach((q) => { games.splice(games.indexOf(q), 1); has[key(q.h, q.a)] = 0; cnt[q.h]--; cnt[q.a]--; }); add(r.a, r.b, true, r.i); add(x, y, true, rivIdx[key(x, y)]); done = true; break; } if (done) break; } if (!done) add(r.a, r.b, true, r.i); } else if (cnt[r.a] < 12 && cnt[r.b] < 12) add(r.a, r.b, false, r.i); });
    // one FCS home game for nearly everyone
    D.schools.forEach((x) => { if (x.id === 'ND' || cnt[x.id] >= 12) return; const st = D.stById[x.st] || x; const c = shuffle(D.fcs.filter((f) => f.st)).slice(0, 7).sort((a, b) => miles(st, D.stById[a.st]) - miles(st, D.stById[b.st]))[0]; if (add(x.id, c.id, false)) games[games.length - 1].fcs = 1; });
    // non-conference fill
    const ids = D.schools.map((s) => s.id); let guard = 0;
    const style = G.bud ? G.bud.sched : 'balanced';
    while (guard++ < 4000) {
      const need = ids.filter((i) => cnt[i] < 12); if (need.length < 2) break;
      need.sort((a, b) => cnt[a] - cnt[b] + rnd(-0.5, 0.5)); const a = need[0];
      let c = need.filter((b) => b !== a && !has[key(a, b)] && (T(a).conf !== T(b).conf || T(a).conf === 'IND'));
      if (!c.length) c = need.filter((b) => b !== a && !has[key(a, b)]);
      if (!c.length) { cnt[a] = 12.5; continue; }
      let b;
      if (a === G.me || c.includes(G.me)) { const me = a === G.me ? null : G.me; const cand = me ? [me] : c; const sorted = cand.slice().sort((x, y) => T(x).pres - T(y).pres); b = me || (style === 'cupcake' ? sorted[ri(0, Math.min(8, sorted.length - 1))] : style === 'marquee' ? sorted[sorted.length - 1 - ri(0, Math.min(8, sorted.length - 1))] : pick(c)); }
      else b = pick(c);
      add(a, b, false);
    }
    // weeks
    const busy = {}; ids.forEach((i) => (busy[i] = {})); D.fcs.forEach((x) => (busy[x.id] = {}));
    const place = (g, prefs) => { for (const w of prefs) if (!busy[g.h][w] && (g.fcs || !busy[g.a][w])) { g.w = w; busy[g.h][w] = 1; if (!g.fcs) busy[g.a][w] = 1; return true; } return false; };
    const all = [...Array(14).keys()];
    games.filter((g) => g.riv >= 0 && D.rivs[g.riv].fin).forEach((g) => place(g, [13, 12, 11, ...shuffle(all.slice(2, 11))]));
    // league games go on the calendar first so none is ever dropped; every member plays the same number
    shuffle(games.filter((g) => g.w < 0 && g.conf)).forEach((g) => place(g, [...shuffle(all.slice(4)), 3, 2, 1, 0]));
    shuffle(games.filter((g) => g.w < 0 && g.fcs)).forEach((g) => place(g, T(g.h).conf === 'SEC' ? [11, 1, 2, 3, ...shuffle(all.slice(4))] : [...shuffle([1, 2, 3]), ...shuffle(all.slice(4)), 0]));
    shuffle(games.filter((g) => g.w < 0 && !g.conf)).forEach((g) => place(g, [...shuffle([1, 2, 3]), ...(Math.random() < 0.12 ? [0] : []), ...shuffle(all.slice(4)), 0]));
    games.filter((g) => g.w < 0 && g.conf).forEach((g) => { for (const w of shuffle(all.slice())) { const bl = games.filter((x) => x.w === w && (x.h === g.h || x.a === g.h || x.h === g.a || x.a === g.a)); if (bl.some((x) => x.conf || x.riv >= 0)) continue; bl.forEach((x) => { x.w = -1; busy[x.h][w] = 0; if (!x.fcs) busy[x.a][w] = 0; }); place(g, [w]); break; } });
    let out = games.filter((g) => g.w >= 0);
    const gc = {}; ids.forEach((i) => (gc[i] = 0)); out.forEach((g) => { gc[g.h]++; gc[g.a]++; });
    const hasW = {}; out.forEach((g) => (hasW[key(g.h, g.a)] = 1));
    const short = () => ids.filter((i) => gc[i] < 12).sort((a, b) => (a === G.me ? -1 : b === G.me ? 1 : gc[a] - gc[b]));
    for (let pass = 0; pass < 3; pass++) for (const a of short()) for (const b of shuffle(short())) { if (gc[a] >= 12) break; if (a === b || hasW[key(a, b)] || gc[b] >= 12) continue; const g = { h: a, a: b, conf: false, riv: -1, w: -1 }; if (place(g, shuffle(all.slice(1)))) { out.push(g); gc[a]++; gc[b]++; hasW[key(a, b)] = 1; } }
    if (gc[G.me] < 12) for (const b of shuffle(ids.slice())) { if (gc[G.me] >= 12) break; if (b === G.me || hasW[key(G.me, b)] || gc[b] >= 13) continue; const g = { h: G.me, a: b, conf: false, riv: -1, w: -1 }; if (place(g, shuffle(all.slice()))) { out.push(g); gc[G.me]++; gc[b]++; hasW[key(G.me, b)] = 1; } }
    // home / away
    const hc = {}; ids.forEach((i) => (hc[i] = 0));
    out.forEach((g) => {
      if (g.fcs) { hc[g.h]++; g.neu = false; return; }
      let h = g.h, a = g.a;
      const hk = (h.charCodeAt(0) + a.charCodeAt(0) + h.length) % 2;
      if (g.riv >= 0 || g.conf) { if ((G.year + hk) % 2) [h, a] = [a, h]; }
      else { const dt = E.conf(h).tier - E.conf(a).tier; if (dt >= 2 && Math.random() < 0.8) [h, a] = [a, h]; else if (dt > -2 && hc[a] < hc[h]) [h, a] = [a, h]; }
      g.h = h; g.a = a; hc[h]++; g.neu = g.riv >= 0 && D.rivs[g.riv].neu;
    });
    // keep the player near 6+ home games
    const mine = out.filter((g) => (g.h === G.me || g.a === G.me) && !g.neu);
    let mh = mine.filter((g) => g.h === G.me).length;
    mine.filter((g) => g.a === G.me && !g.conf && g.riv < 0).forEach((g) => { if (mh < 6) { [g.h, g.a] = [g.a, g.h]; mh++; } });
    mine.filter((g) => g.a === G.me && g.riv < 0).forEach((g) => { if (mh < 6) { [g.h, g.a] = [g.a, g.h]; mh++; } });
    mine.filter((g) => g.h === G.me && g.riv < 0 && g.conf).forEach((g) => { if (mh > 7) { [g.h, g.a] = [g.a, g.h]; mh--; } });
    out.forEach((g, i) => { g.id = i; g.done = false; g.hs = 0; g.as = 0; });
    G.sched = out;
    schedTail();
  }
  E.makeSchedule = makeSchedule;
  E.myGames = () => G.sched.filter((g) => g.h === G.me || g.a === G.me).sort((a, b) => a.w - b.w);
  E.winProb = (g, edge) => { const home = g.h === G.me; const m = (E.rate(g.h) - E.rate(g.a)) * 0.8 + (g.neu ? 0 : 3); return phi(((home ? m : -m) + (edge || 0)) / 12); };

  // ---------- games ----------
  function fbScore(x) { x = Math.max(0, Math.round(x)); if ([1, 4, 5, 8, 11].includes(x)) x += 2; return x; }
  E.atmosphere = (fill) => clamp(28 + fill * 42 + G.st.lv.board * 2 + G.st.lv.lights * 2 + G.st.lv.plaza * 1.5 + (D.trad[G.me] ? 8 : 0) + Math.min(8, E.roofN() * 1.5) + (E.studentSeats() ? 4 : 0), 0, 100);
  // What fans will pay: the brand sets the base, and recent winning moves it up or down by about a fifth.
  E.fairPrice = () => { const t = T(G.me), gp = t.w + t.l, last = G.lastWp === undefined ? 0.5 : G.lastWp, now = gp ? (t.w + 1.5) / (gp + 3) : last; return (18 + 0.1 * Math.pow(t.pres, 1.5)) * (0.8 + 0.4 * (0.5 * last + 0.5 * now)); };
  // Below the fair price a cut buys only a few more fans. Above it, each extra dollar drives more of them away.
  E.priceMult = (price) => { const x = Math.max(5, price) / E.fairPrice(); return Math.pow(1 / x, x <= 1 ? 0.45 : 0.6 + 1.5 * (x - 1)); };
  E.demand = (g, price) => {
    const opp = g.h === G.me ? g.a : g.h, t = T(G.me), o = T(opp);
    const wp = t.w + t.l ? (t.w + 1.5) / (t.w + t.l + 3) : G.lastWp || 0.5;
    return G.fan * (0.78 + 0.44 * wp) * (0.9 + o.pres / 400) * (g.riv >= 0 ? 1.14 : 1) * (g.hc ? 1.05 : 1) * E.priceMult(price === undefined ? G.bud.price : price) * (1 + (E.amenAvg() - 2.5) * 0.03);
  };
  // The yearly goodwill effect of the ticket price: gouging shrinks the fan base, a bargain grows it a little.
  E.priceGoodwill = (price) => { const over = (price === undefined ? G.bud.price : price) / E.fairPrice() - 1; return over > 0.1 ? -Math.min(0.08, (over - 0.1) * 0.12) : over < -0.1 ? Math.min(0.015, (-over - 0.1) * 0.05) : 0; };
  E.priceInfo = () => { const fair = E.fairPrice(), home = E.myGames().filter((g) => g.h === G.me && !g.neu), lim = Math.min(E.cap(), E.infra()); const gate = (p) => home.reduce((a, g) => a + Math.min(lim, E.demand(g, p)) * p, 0) / 1e6; let best = Math.round(fair), bg = -1; for (let p = 10; p <= 250; p++) { const v = gate(p) * (1 + 4 * Math.min(0, E.priceGoodwill(p))); if (v > bg) { bg = v; best = p; } } const fillAt = (p) => (home.length ? home.reduce((a, g) => a + Math.min(lim, E.demand(g, p)), 0) / (home.length * E.cap()) : 0); return { fair: Math.round(fair), best, over: G.bud.price / fair - 1, gate: gate(G.bud.price), gateBest: gate(best), fill: fillAt(G.bud.price), good: E.priceGoodwill() }; };
  E.expAtt = (g) => Math.round(Math.min(E.cap(), E.infra(), E.demand(g)));
  function weather(g, home) {
    const s = S(home), d = E.weekDate(Math.min(g.w, 17)), m = d.getMonth();
    const night = g.slot === 'night';
    if (D.domes.includes(home)) return { temp: 70, sky: 'Indoors', f: 1 };
    const base = { 7: 88, 8: 82, 9: 69, 10: 56, 11: 46, 0: 42 }[m] || 60;
    let temp = Math.round(base - (s.lat - 31) * (m >= 9 || m === 0 ? 1.7 : 0.9) - (night ? 8 : 0) + gauss() * 6);
    if (home === 'HAW') temp = ri(78, 86);
    const wet = Math.random() < 0.18;
    const sky = wet ? (temp <= 33 ? 'Snow' : 'Rain') : night ? 'Clear night' : pick(['Sunny', 'Sunny', 'Partly cloudy', 'Overcast']);
    return { temp, sky, f: wet ? 0.95 : temp < 25 ? 0.96 : 1 };
  }
  function chunks(n, ot) { let opt = null, best = 1e9; for (const x of [0, 8, 6, 2]) { const rem = n - x; if (rem < 0) continue; for (let b = 0; 3 * b <= rem; b++) if ((rem - 3 * b) % 7 === 0) { const cost = b + (x === 2 ? 3 : x ? 1.6 : 0) + Math.random() * 0.8; if (cost < best) { best = cost; opt = Array((rem - 3 * b) / 7).fill(7).concat(Array(b).fill(3), x ? [x] : []); } break; } } if (!opt) { opt = []; let left = n; while (left > 0) { const k = [7, 3, 2].find((v) => left - v >= 0 && left - v !== 1) || left; opt.push(k); left -= k; } } const out = shuffle(opt).map((pts) => ({ q: ri(0, 3), pts, m: ri(0, 14), s: ri(0, 59) })); if (ot && out.length) { const last = out[out.length - 1]; last.q = 4; last.m = 0; last.s = 0; } return out; }
  function playText(pts, mineSide, opp) {
    if (!mineSide) return opp + ': ' + (pts >= 6 ? pick([ri(4, 48) + '-yard touchdown pass', ri(1, 30) + '-yard touchdown run', 'touchdown on a busted coverage', 'short-field touchdown after a turnover']) + (pts === 6 ? ', extra point no good' : pts === 8 ? ', two-point try is good' : '') : pts === 3 ? ri(24, 51) + '-yard field goal' : 'safety');
    const st = E.starters(), nm = (pos) => { const c = st.filter((p) => p.pos === pos); return c.length ? pick(c).n.split(' ').pop() : 'the offense'; };
    return pts >= 6 ? pick([nm('QB') + ' finds ' + nm('WR') + ' for a ' + ri(6, 62) + '-yard touchdown', nm('RB') + ' runs it in from ' + ri(1, 28), nm('QB') + ' to ' + nm('TE') + ' on third and goal', nm('CB') + ' takes an interception back ' + ri(20, 75) + ' yards', nm('RB') + ' breaks one for ' + ri(30, 78) + ' yards and the score']) + (pts === 6 ? '. Extra point no good' : pts === 8 ? '. Two-point try is good' : '') : pts === 3 ? nm('K') + ' is good from ' + ri(23, 52) : 'Safety. ' + nm('DL') + ' gets home in the end zone';
  }
  function simGame(g) {
    const mine = g.h === G.me || g.a === G.me, homeMine = g.h === G.me && !g.neu;
    let hfa = g.neu ? 0 : 2.2 + T(g.h).pres / 60, gd = null;
    if (mine) {
      const big = g.riv >= 0 || T(g.h).rank && T(g.h).rank <= 25 && T(g.a).rank && T(g.a).rank <= 25 || g.post;
      g.slot = big && G.st.lv.lights >= 2 ? (Math.random() < 0.6 ? 'night' : 'afternoon') : pick(['noon', 'noon', 'afternoon', 'night']);
      const wx = weather(g, g.h);
      gd = { slot: g.slot, temp: wx.temp, sky: wx.sky };
      if (homeMine) {
        const big2 = !!g.show; const cap = E.cap(), att = Math.round(Math.min(cap, E.infra(), E.demand(g) * wx.f * (G.wxHit || 1) * (big2 ? 1.1 : 1) * rnd(0.96, 1.04))); G.wxHit = 0; gd.gotw = big2;
        g.att = att; gd.att = att; gd.fill = att / cap; gd.atm = clamp(E.atmosphere(gd.fill) + (big2 ? 8 : 0), 0, 100);
        gd.db = Math.round(92 + gd.fill * 18 + (g.riv >= 0 ? 4 : 0) + (g.slot === 'night' ? 3 : 0));
        hfa = 1.5 + gd.atm / 25;
        G.rec.maxAtt = Math.max(G.rec.maxAtt || 0, att);
        if (att >= cap) { G.sell = (G.sell || 0) + 1; G.rec.sell = Math.max(G.rec.sell || 0, G.sell); } else G.sell = 0;
      } else if (g.neu) { g.att = 70000; gd.att = 70000; }
    }
    const gp = mine ? G.gdPick || '' : ''; if (mine && gp === 'crowd') hfa += (g.h === G.me ? 1 : -1) * (homeMine ? 1.4 : 0.8);
    const rh = E.rate(g.h), ra = E.rate(g.a);
    const m = (rh - ra) * 0.8 + hfa + gauss() * 12;
    const tot = clamp(50 + gauss() * 10 + (rh + ra - 130) * 0.05, 17, 98);
    let hs = fbScore((tot + m) / 2), as = fbScore((tot - m) / 2);
    if (hs === as) { if (m >= 0) hs += 3; else as += 3; gd && (gd.ot = 1); }
    g.hs = hs; g.as = as; g.done = true;
    const th = T(g.h), ta = T(g.a), hw = hs > as;
    th.pf += hs; th.pa += as; ta.pf += as; ta.pa += hs;
    (hw ? th : ta).w++; (hw ? ta : th).l++;
    if (g.conf && !g.post) { (hw ? th : ta).cw++; (hw ? ta : th).cl++; }
    if (g.riv >= 0) { const r = D.rivs[g.riv]; const win = hw ? g.h : g.a; const prev = G.troph[r.i]; G.troph[r.i] = win; if (mine && G.riv[r.i]) { const rr = G.riv[r.i], iw = win === G.me; iw ? rr.mw++ : rr.ow++; rr.streak = iw ? Math.max(1, rr.streak + 1) : Math.min(-1, rr.streak - 1); gd.riv = { name: r.name, trophy: r.trophy, won: iw, changed: prev && prev !== win, streak: rr.streak }; } }
    if (mine) {
      const iw = (g.h === G.me) === hw, opp = g.h === G.me ? g.a : g.h, my = g.h === G.me ? hs : as, op = g.h === G.me ? as : hs;
      const ch = chunks(hs, gd.ot && hw), ca = chunks(as, gd.ot && !hw); gd.qh = [0, 1, 2, 3, 4].map((q) => ch.filter((c) => c.q === q).reduce((x, c) => x + c.pts, 0)); gd.qa = [0, 1, 2, 3, 4].map((q) => ca.filter((c) => c.q === q).reduce((x, c) => x + c.pts, 0));
      gd.plays = ch.map((c) => Object.assign(c, { side: 'h' })).concat(ca.map((c) => Object.assign(c, { side: 'a' }))).sort((x, y) => x.q - y.q || y.m - x.m || y.s - x.s).map((c) => ({ q: c.q, clk: c.q === 4 ? 'OT' : c.m + ':' + String(c.s).padStart(2, '0'), side: c.side, pts: c.pts, txt: playText(c.pts, (c.side === 'h') === (g.h === G.me), S(opp).name) }));
      gd.won = iw; gd.pick = gp;
      const tr = D.trad[g.h]; if (tr && !g.neu) gd.trad = tr;
      const lines = [];
      if (g.show) { const pk = E.showPicks(g), right = pk.filter((x) => x.t === (hw ? g.h : g.a)).length, forMe = pk.filter((x) => x.t === G.me).length; gd.show = { picks: pk, right, forMe };
        if (homeMine) { const merch = +(1 + T(G.me).pres / 40).toFixed(1); G.cash += merch; G.fan *= 1.005; T(G.me).pres = clamp(T(G.me).pres + 0.3, 0, 99); G.rec.shows = (G.rec.shows || 0) + 1; G.recruits.forEach((p) => { if (p.visit === 1) p.xb = (p.xb || 0) + 3; }); gd.show.merch = merch; lines.push(E.SHOW + ' broadcast from the quad this morning, signs as far back as you could see. ' + E.money(merch) + ' in merchandise, a bigger fan base, and every recruit on campus saw it.'); }
        else { T(G.me).pres = clamp(T(G.me).pres + 0.1, 0, 99); lines.push(E.SHOW + ' was on site this morning. The whole country watched this one.'); }
        lines.push('The panel picked ' + (forMe === 3 ? 'you, all three of them' : forMe === 0 ? 'against you, all three of them' : forMe === 2 ? 'you, two to one' : 'against you, two to one') + '. ' + (right === 3 ? 'They were right.' : right === 0 ? 'They were all wrong.' : right + ' of 3 had it right.')); }
      if (homeMine) { lines.push(tailgate(gd)); if (g.hc) lines.push('Homecoming. Alumni fill the quad and the parade runs down the main drag before kickoff.'); if (g.senior) lines.push('Senior Day. ' + G.roster.filter((p) => p.yr === 4).length + ' seniors are introduced with their families.'); if (g.theme) lines.push('Theme game: the whole building is dressed in ' + (pick(['a single color', 'stripes by section', 'throwback colors'])) + '.'); }
      const orank = T(opp).rank;
      if (iw && orank && orank <= 10 && homeMine) { lines.push('Final gun. The students are over the wall and the field disappears under them.'); gd.storm = 1; G.donor = clamp(G.donor + 2, 0, 100); }
      else if (iw && my - op <= 3) lines.push('It comes down to the last possession. The band plays the fight song for ten minutes after the clock runs out.');
      else if (iw) lines.push('The alma mater plays with the scoreboard still lit. Fans stay for the band’s postgame show.');
      else if (op - my >= 21) lines.push('The stands empty in the third quarter. The message boards will be rough tonight.');
      else lines.push('A quiet walk back to the tailgate lots.');
      if (g.post && g.w >= 15) lines.push(iw ? (/Championship$/.test(g.post) ? 'Confetti in your colors. The trophy is on the stage and the seniors will not let go of it.' : 'The ' + g.post.split(' · ')[0] + ' trophy goes in the case. The band plays through the presentation.') : 'A long flight home from the ' + g.post.split(' · ')[0] + '.');
      if (gp === 'donor') { const dn = pick(G.donors); if (iw) { dn.conf = clamp(dn.conf + 5, 0, 100); G.donor = clamp(G.donor + 1.5, 0, 100); const gift = g.post || g.riv >= 0 ? +Math.max(0.1, dn.cap * 0.02).toFixed(1) : 0; G.cash += gift; dn.given += gift; lines.push('You watched from ' + dn.n + '’s suite. A win makes the conversation easy' + (gift ? ', and a ' + E.money(gift) + ' check follows on Monday.' : '.')); } else { dn.conf = clamp(dn.conf - 2, 0, 100); lines.push('You watched from ' + dn.n + '’s suite. It got quiet in there.'); } }
      else if (gp === 'recruit') { G.recruits.forEach((p) => { if (p.visit === 1 && homeMine) p.xb = 3; }); const stt = S(G.me).st; G.pipe[stt] = clamp((G.pipe[stt] || 0) + 0.15, 0, 5); if (!homeMine) { const st2 = pick(D.states.slice(0, 8)).st; G.pipe[st2] = clamp((G.pipe[st2] || 0) + 0.3, 0, 5); lines.push('You spent the week with high school coaches near the game site. The ' + st2 + ' pipeline gets stronger.'); } else lines.push('You walked the recruits and their families down the sideline before kickoff.'); }
      else if (gp === 'crowd') lines.push(homeMine ? 'Your student push worked: the student section was full an hour early.' : 'You chartered buses and papered the lower bowl with your colors.');
      { const mg = my - op, vis = G.recruits.filter((p) => p.visit === 2 && p.xb).length;
        gd.impact = gp === 'crowd' ? ['With the students', 'Your push was worth about ' + (homeMine ? '1.4' : '0.8') + ' points. ' + (iw ? (mg <= 3 ? 'You won by ' + mg + '. In a game that close it may have been the difference.' : 'You won by ' + mg + ', so it was insurance this time.') : mg >= -3 ? 'You lost by ' + -mg + '. It kept you in it, and it was not enough.' : 'You lost by ' + -mg + '. No crowd was fixing that.')]
          : gp === 'donor' ? ['In a donor’s suite', iw ? 'That donor’s confidence rose 5 points and overall donor confidence rose 1.5.' + (g.post || g.riv >= 0 ? ' A check followed.' : ' Checks only follow rivalry and postseason wins.') : 'That donor’s confidence fell 2 points. Suite days only pay when you win.']
          : gp === 'recruit' ? ['With the recruits', homeMine ? (vis ? vis + ' official visitor' + (vis > 1 ? 's' : '') + ' got an extra 3-point bump toward committing' + (iw ? ', on top of the bump for seeing a win.' : '. The loss took some of it back.') : 'No recruits were on official visits today, so only your home-state pipeline moved.') : 'A new pipeline is forming near the game site.']
          : null; }
      G.gdPick = '';
      gd.lines = lines; g.gd = gd; G.lastGame = g.id;
      G.h2h = G.h2h || {}; const hh = G.h2h[opp] || (G.h2h[opp] = { w: 0, l: 0 }); iw ? hh.w++ : hh.l++; hh.last = (iw ? 'W ' : 'L ') + my + '-' + op + ' in ' + G.year;
      const hcx = G.staff.HC; if (hcx) iw ? hcx.w++ : hcx.l++;
      // official visits
      if (homeMine) G.recruits.forEach((p) => { if (p.visit === 1) { p.visit = 2; p.vb = 6 + (iw ? 3 : -1) + (gd.fill > 0.97 ? 2 : 0) + gd.atm / 40 + (p.xb || 0); } });
      G.streak = iw ? (G.streak || 0) + 1 : 0; G.rec.streak = Math.max(G.rec.streak || 0, G.streak);
    }
    return g;
  }
  function tailgate(gd) {
    const t = gd.temp;
    const lot = t >= 85 ? 'Tents and misting fans in every lot' : t >= 60 ? 'Grills going since breakfast in the lots' : t >= 40 ? 'Sweatshirt weather. Chili and smoke over the lots' : 'Breath in the air and propane heaters under every tent';
    return lot + '. The band marches to the stadium two hours before kickoff.';
  }
  function rankAll(pre) {
    // Committee-style resume: who you beat and who beat you, with a small eye-test term for talent.
    const sc = {}, R = {}, rt = (id) => R[id] || (R[id] = E.rate(id));
    D.schools.forEach((x) => { sc[x.id] = pre ? rt(x.id) * 0.4 + T(x.id).pres * 0.25 : rt(x.id) * 0.12; });
    if (!pre) {
      G.sched.forEach((g) => { if (!g.done) return; const w = g.hs > g.as ? g.h : g.a, l = w === g.h ? g.a : g.h, m = Math.abs(g.hs - g.as);
        if (sc[w] !== undefined) sc[w] += Math.max(0.25, 1.2 + (rt(l) - 60) / 18) + Math.min(m, 24) * 0.012 + (w === g.a && !g.neu ? 0.15 : 0);
        if (sc[l] !== undefined) sc[l] -= Math.max(0.5, 1.6 + (75 - rt(w)) / 15); });
      Object.values(G.cc || {}).forEach((id) => { if (sc[id] !== undefined) sc[id] += 1.5; });
    }
    Object.keys(sc).sort((a, b) => sc[b] - sc[a]).forEach((id, i) => (T(id).rank = i + 1));
  }
  E.rankAll = rankAll;
  E.top = (n) => D.schools.map((s) => s.id).sort((a, b) => T(a).rank - T(b).rank).slice(0, n);
  E.standings = (c) => E.members(c).sort((a, b) => { const x = T(a), y = T(b); const px = x.cw + x.cl ? x.cw / (x.cw + x.cl) : 0, py = y.cw + y.cl ? y.cw / (y.cw + y.cl) : 0; return py - px || y.cw - x.cw || E.h2h(b, a) || y.w - x.w || x.rank - y.rank; });
  E.h2h = (a, b) => { const gm = G.sched.find((x) => x.done && !x.post && ((x.h === a && x.a === b) || (x.h === b && x.a === a))); return gm ? ((gm.hs > gm.as ? gm.h : gm.a) === a ? 1 : -1) : 0; };
  // The national pregame show. The name is this game's own; it goes to the week's best matchup.
  E.SHOW = 'Kickoff Live';
  E.showGame = (w) => { let best = null, bs = -1; G.sched.forEach((g) => { if (g.w !== w || g.post || g.fcs || S(g.h).fcs || S(g.a).fcs) return; const rh = T(g.h).rank || 99, ra = T(g.a).rank || 99; const sc = 120 - Math.min(rh, 60) - Math.min(ra, 60) + (g.riv >= 0 ? 10 : 0) + (rh <= 10 && ra <= 10 ? 15 : 0) - (g.neu ? 6 : 0); if (sc > bs) { bs = sc; best = g; } }); return best; };
  E.homeProb = (g) => phi(((E.rate(g.h) - E.rate(g.a)) * 0.8 + (g.neu ? 0 : 3)) / 12);
  E.showPicks = (g) => { const p = E.homeProb(g); return ['The old coach', 'The former quarterback', 'The guest picker'].map((n, i) => { const r = Math.abs(Math.sin(g.id * 12.9898 + G.year * 78.233 + i * 37.719) * 43758.5453) % 1; return { n, t: r < p * 0.8 + 0.1 ? g.h : g.a }; }); };
  function playWeek(w) { const sg = E.showGame(w); if (sg) { sg.show = 1; if (sg.h === G.me || sg.a === G.me) news(E.SHOW + ' sets up ' + (sg.h === G.me && !sg.neu ? 'on your campus' : sg.neu ? 'at the neutral site' : 'at ' + S(sg.h).name) + ' for ' + S(sg.a).name + (sg.neu ? ' vs ' : ' at ') + S(sg.h).name + '.', 'you'); } if (w === 0 || !G.rkHist) G.rkHist = [T(G.me).rank]; G.sched.filter((g) => g.w === w && !g.done).forEach(simGame); rankAll(); G.rkHist.push(T(G.me).rank); }
  function postGame(h, a, label, neu, w) { const g = { id: G.sched.length, h, a, w, conf: T(h).conf === T(a).conf, riv: -1, neu, post: label, done: false, hs: 0, as: 0 }; G.sched.push(g); simGame(g); return g; }
  const winner = (g) => (g.hs > g.as ? g.h : g.a);

  // ---------- recruiting ----------
  const PREF = ['Playing time', 'Coaching staff', 'Facilities', 'NIL', 'Winning tradition', 'Academics', 'Close to home', 'Conference'];
  E.PREF = PREF;
  function mkClass() {
    const list = [], tw = D.states.reduce((a, s) => a + s.w, 0), posBag = [];
    Object.keys(POS).forEach((p) => { for (let i = 0; i < POS[p][1]; i++) posBag.push(p); });
    const mk = (stars) => {
      let r = rnd(tw), st = D.states[0]; for (const s of D.states) { r -= s.w; if (r <= 0) { st = s; break; } }
      const rng = { 5: [72, 80, 90, 99], 4: [64, 72, 82, 93], 3: [54, 64, 70, 85], 2: [46, 54, 58, 74] }[stars];
      const p = { id: list.length, n: pname(), pos: pick(posBag), st: st.st, town: pick(st.towns), stars, ovr: ri(rng[0], rng[1]), pot: ri(rng[2], rng[3]), com: '', tg: false, visit: 0, vb: 0 };
      p.pot = Math.max(p.pot, p.ovr + 2);
      p.ask = Math.max(2, Math.round({ 5: rnd(380, 900), 4: rnd(80, 300), 3: rnd(10, 60), 2: rnd(2, 8) }[stars] * (p.pos === 'QB' ? 1.4 : 1)));
      p.offer = p.ask;
      const w = PREF.map(() => Math.pow(Math.random(), 2) + 0.05), sw = w.reduce((a, b) => a + b, 0); p.w = w.map((x) => +(x / sw).toFixed(3));
      const floor = { 5: 72, 4: 48, 3: 0, 2: 0 }[stars], ceil = stars === 2 ? 55 : 101;
      const pool = D.schools.filter((s) => s.id !== G.me && T(s.id).pres >= floor && T(s.id).pres < ceil).map((s) => [s.id, (T(s.id).pres + 10) / (150 + miles(s, st))]);
      p.suit = [];
      for (let i = 0; i < 3 && pool.length; i++) { let tot = pool.reduce((a, x) => a + x[1], 0), q = rnd(tot), j = 0; for (; j < pool.length - 1; j++) { q -= pool[j][1]; if (q <= 0) break; } p.suit.push({ t: pool[j][0], pt: ri(45, 95), z: +(gauss() * 4).toFixed(1) }); pool.splice(j, 1); }
      list.push(p);
    };
    for (let i = 0; i < 8; i++) mk(5); for (let i = 0; i < 62; i++) mk(4); for (let i = 0; i < 150; i++) mk(3); for (let i = 0; i < 60; i++) mk(2);
    G.recruits = list; G.cls = { mine: [], ai: {} }; G.visitsLeft = 12; G.warSpent = 0;
  }
  const scoreOf = (p, f) => p.w[0] * f[0] + p.w[1] * f[1] + p.w[2] * f[2] + p.w[3] * f[3] + p.w[4] * f[4] + p.w[5] * f[5] + p.w[6] * f[6] + p.w[7] * f[7];
  E.factors = (p) => {
    const s = S(G.me), t = T(G.me), sf = G.staff, st = D.stById[p.st];
    const ahead = Math.max(0, G.roster.filter((x) => x.pos === p.pos && x.yr <= 2).length - POS[p.pos][0]);
    return [clamp(100 - 14 * ahead, 25, 100), sf.HC ? (sf.HC.rep * 0.6 + sf.HC.rec * 0.4) * 0.7 + (sf.RD ? sf.RD.ov : 40) * 0.3 : 30, E.facScore(), E.nilOn() ? clamp(p.offer / Math.max(1, p.ask) * 75 * (1 + G.fac.brand * 0.03), 0, 100) : 60, t.pres, E.acadScore(), clamp(100 - miles(s, st) / 12, 0, 100), E.conf(G.me).pres];
  };
  E.myScore = (p) => {
    const t = T(G.me), norm = 0.3 + t.pres / 40;
    return scoreOf(p, E.factors(p)) + (G.pipe[p.st] || 0) * 2.5 + (p.visit === 2 ? p.vb : 0) + clamp((G.bud.rec / norm - 1) * 6, -6, 6) + clamp((t.w - t.l) * 0.4, -3, 4) + (G.heisBoost || 0);
  };
  E.aiScore = (su, p) => {
    const s = S(su.t), t = T(su.t), st = D.stById[p.st], mi = miles(s, st);
    return scoreOf(p, [su.pt, t.pres * 0.8 + 15, 25 + t.pres * 0.75, E.nilOn() ? clamp(55 + t.pres * 0.3, 0, 100) : 60, t.pres, D.elite.includes(su.t) ? 85 : 55, clamp(100 - mi / 12, 0, 100), E.conf(su.t).pres]) + (mi < 250 ? 5 : 0) + su.z;
  };
  E.leader = (p) => { let b = null, bs = -1; p.suit.forEach((su) => { const v = E.aiScore(su, p); if (v > bs) { bs = v; b = su.t; } }); return { t: b, s: bs }; };
  E.warChest = () => (E.nilOn() ? G.bud.nil * G.bud.share / 100 - G.warSpent : 1e9);
  E.committedCost = () => G.recruits.filter((p) => p.com === G.me).reduce((a, p) => a + p.offer, 0) / 1000;
  const STARPTS = { 5: 17, 4: 11, 3: 6, 2: 2.5 };
  function commit(p, final) {
    const lead = E.leader(p); let me = -1;
    if (p.tg && G.cls.mine.length < 25 && p.offer / 1000 <= E.warChest() + 1e-9) me = E.myScore(p) + gauss() * 3;
    if (me > lead.s + gauss() * 3) { p.com = G.me; G.cls.mine.push(p.id); if (E.nilOn()) G.warSpent += p.offer / 1000; news(p.stars + '★ ' + p.pos + ' ' + p.n + ' (' + p.town + ', ' + p.st + ') commits to ' + S(G.me).name + '.', 'rec'); }
    else if (lead.t) { p.com = lead.t; G.cls.ai[lead.t] = (G.cls.ai[lead.t] || 0) + STARPTS[p.stars]; if (p.tg && p.stars >= 4) news(p.stars + '★ ' + p.pos + ' ' + p.n + ' picks ' + S(lead.t).name + ' over you.', 'rec'); }
    else if (final) p.com = 'x';
  }
  E.autoRecruit = () => {
    const rd = G.staff.RD ? G.staff.RD.ov : 40, noise = (100 - rd) / 6;
    G.recruits.forEach((p) => { if (!p.com) { p.tg = false; p.offer = p.ask; } });
    const rs = G.rstrat || 'bal', sw = { stars: 20, bal: 12, fit: 5 }[rs], key = (x) => x[0].stars * sw + x[1] + (rs === 'fit' ? (G.pipe[x[0].st] || 0) * 3 : 0);
    const open = G.recruits.filter((p) => !p.com).map((p) => { const gap = E.myScore(p) - E.leader(p).s + gauss() * noise; return [p, gap]; }).filter((x) => x[1] > (rs === 'stars' ? -13 : rs === 'fit' ? -4 : -9)).sort((a, b) => key(b) - key(a));
    let chest = E.warChest(), n = 0; const slots = 25 - G.cls.mine.length;
    for (const [p, gap] of open) { if (n >= Math.min(35, slots * 2)) break; if (p.ask / 1000 > chest / Math.max(1, slots) * 2.5) continue; p.tg = true; if (gap < 0 && p.ask * 1.25 / 1000 < chest / 6) p.offer = Math.round(p.ask * 1.25); n++; if (gap < 4 && gap > -8 && G.visitsLeft > 0 && p.visit === 0 && p.stars >= 3) { p.visit = 1; G.visitsLeft--; } }
  };
  function recruitTick(w) {
    if (G.auto) E.autoRecruit();
    G.recruits.forEach((p) => { if (!p.com && Math.random() < 0.025 + w * 0.012) commit(p); });
  }
  function signingDay() {
    if (G.auto) E.autoRecruit();
    G.recruits.forEach((p) => { if (!p.com) commit(p, true); });
    let late = 0; while (G.cls.mine.length < 18) { const pos = pick(Object.keys(POS)); const st = S(G.me).st; const p = { id: G.recruits.length, n: pname(), pos, st: D.stById[st] ? st : 'TX', town: 'unranked', stars: 2, ovr: ri(45, 53), pot: ri(56, 72), com: G.me, tg: true, visit: 0, vb: 0, ask: 2, offer: 0, w: PREF.map(() => 0.125), suit: [] }; G.recruits.push(p); G.cls.mine.push(p.id); late++; }
    if (late) news('The staff rounds out the class with ' + late + ' unranked prospects.', 'rec');
    const mine = G.recruits.filter((p) => p.com === G.me);
    const pts = mine.reduce((a, p) => a + STARPTS[p.stars], 0);
    const all = D.schools.map((s) => [s.id, s.id === G.me ? pts : 20 + T(s.id).pres * 2.6 + gauss() * 14 + (G.cls.ai[s.id] || 0) * 0.5]).sort((a, b) => b[1] - a[1]);
    all.forEach((x, i) => (T(x[0]).cls = i + 1));
    G.clsTop = all.slice(0, 10).map((x) => x[0]);
    mine.forEach((p) => { G.incoming.push({ n: p.n, pos: p.pos, ovr: p.ovr, pot: p.pot, yr: 0, st: p.st, out: '', stars: p.stars }); G.pipe[p.st] = clamp((G.pipe[p.st] || 0) + 0.5, 0, 5); });
    G.heisBoost = 0;
    G.rec.bestClass = Math.min(G.rec.bestClass || 999, T(G.me).cls);
    news('Signing Day: ' + mine.length + ' signees, class ranked No. ' + T(G.me).cls + ' nationally.', 'rec');
    // portal
    const pres = T(G.me).pres, lvl = 38 + pres * 0.58; G.portal = [];
    for (let i = 0; i < (G.year >= 2018 ? 22 : 0); i++) { const pos = pick(Object.keys(POS)); const p = mkPlayer(pos, lvl + rnd(-4, 12), ri(2, 4), pick(D.states).st); p.id = i; p.price = Math.max(5, Math.round(askOf(p) * clamp(1.5 - pres / 120, 0.85, 1.45))); G.portal.push(p); }
  }
  E.autoPortal = () => { Object.keys(POS).forEach((pos) => { const have = G.roster.filter((p) => p.pos === pos && p.yr < 4).length + G.incoming.filter((p) => p.pos === pos).length; if (have >= POS[pos][0] + 1) return; const c = G.portal.filter((p) => p.pos === pos).sort((a, b) => b.ovr - a.ovr)[0]; if (c) E.signPortal(c.id); }); const best = G.portal.slice().sort((a, b) => b.ovr - a.ovr); for (const p of best.slice(0, 3)) if (p.ovr > E.rosterRating() && p.price / 1000 < E.warChest() / 2) E.signPortal(p.id); };
  E.signPortal = (id) => { const p = G.portal.find((x) => x.id === id); if (!p) return ''; if (p.price / 1000 > E.warChest() + 1e-9) return 'Your recruiting pool has ' + E.money(Math.max(0, E.warChest())) + ' left. ' + p.n + ' wants ' + E.money(p.price / 1000) + '.'; if (E.nilOn()) G.warSpent += p.price / 1000; G.incoming.push({ n: p.n, pos: p.pos, ovr: p.ovr, pot: p.pot, yr: p.yr - 1, st: p.st, out: '', portal: 1 }); G.portal = G.portal.filter((x) => x.id !== id); news('Portal: ' + p.pos + ' ' + p.n + ' (' + p.ovr + ' overall) transfers in.', 'rec'); return ''; };

  // ---------- finance ----------
  E.fin = () => {
    const s = S(G.me), t = T(G.me), st = G.st, cap = E.cap(), pres = t.pres, gms = E.myGames();
    let tix = 0, conc = 0, homeN = 0, awayMi = 0, attSum = 0;
    gms.forEach((g) => {
      if (g.h === G.me && !g.neu) { const att = g.done ? g.att || 0 : E.expAtt(g); homeN++; attSum += att; tix += (att - Math.min(att, E.studentSeats()) * 0.5) * G.bud.price / 1e6; conc += att * ((5 + 2.2 * st.lv.conc) * 0.55 + st.lv.park * 0.6) / 1e6; }
      else if (g.neu) tix += 35000 * G.bud.price / 1e6;
      else if (!S(g.h).fcs) awayMi += miles(s, S(g.h));
    });
    const gp = t.w + t.l, wp = gp ? t.w / gp : 0.5;
    const rev = {
      'Season tickets': tix * 0.65, 'Single-game tickets': tix * 0.35,
      'Premium seating': (st.suites * (40 + pres * 0.9) + st.club * (1.2 + pres * 0.035)) / 1000,
      'Concessions & parking': conc,
      'Merchandise': pres * pres / 900 * (0.7 + 0.6 * wp), 'Licensing': pres * pres / 2600,
      'Sponsorships': pres * pres / 650 * (1 + st.lv.board * 0.04),
      'Conference & TV distribution': (t.conf === 'IND' ? t.indTv || D.indTv[G.me] || 1 : D.confs[t.conf].tv * (D.confs[t.conf].tvf || 1)) * t.tvs * Math.pow(D.tvG || 1.03, G.year - (G.start || 2026)),
      'Donations': pres * pres / 260 * (G.donor / 65) * (1 + G.fac.hall * 0.05),
      'Stadium events': ((st.lv.lights >= 3 ? 1 : 0) + (st.lv.plaza >= 3 ? 1 : 0) + (st.lv.board >= 4 ? 1 : 0)) * 0.9 * cap / 60000,
      'Postseason': G.postRev,
      'University support & fees': G.support,
      'Naming rights': G.naming && G.naming.left > 0 ? G.naming.amt : 0,
      'Endowment income': (G.endow || 0) * 0.05,
    };
    const sal = Object.values(G.staff).reduce((a, c) => a + (c ? c.sal : 0), 0);
    const exp = {
      'Coaching salaries': sal + G.bud.asst,
      'Player compensation': E.nilOn() ? G.bud.nil * (1 - G.bud.share / 100) + G.warSpent : 0,
      'Recruiting': G.bud.rec, 'Scholarships': 4.7,
      'Facility maintenance': cap * 28 / 1e6 + Object.values(G.fac).reduce((a, b) => a + b, 0) * 0.45 + Object.values(st.lv).reduce((a, b) => a + b, 0) * 0.15,
      'Game-day operations': homeN * (0.2 + cap / 1e5 * 0.55),
      'Team travel': awayMi * 2 * 0.00018 + 0.3,
      'Debt service': G.debt * 0.0745,
      'Buyouts & one-time costs': G.oneoff,
      'Other sports & administration': G.overhead,
    };
    const R = Object.values(rev).reduce((a, b) => a + b, 0); if (G.rev0) exp['Other sports & administration'] += 0.4 * Math.max(0, R - G.rev0 * Math.pow(1.03, G.year - 2026)); const X = Object.values(exp).reduce((a, b) => a + b, 0);
    return { rev: R, exp: X, net: R - X + G.oneoff, lines: { rev, exp }, avgAtt: homeN ? attSum / homeN : 0, homeN };
  };
  // ---------- treasury ----------
  E.payDebt = (x) => { x = Math.min(x, G.cash, G.debt); if (x <= 0.05) return G.debt <= 0.05 ? 'There is no debt to pay down.' : 'There is no cash on hand to send to the bondholders.'; G.cash -= x; G.debt -= x; news('Paid down ' + E.money(x) + ' of debt. That saves ' + E.money(x * 0.0745) + ' a year in payments.', 'you'); return ''; };
  E.borrow = (x) => { if (x > E.debtRoom() + 1e-6) return 'Lenders will only go another ' + E.money(E.debtRoom()) + '.'; G.cash += x; G.debt += x; news('Borrowed ' + E.money(x) + ' against future revenue.', 'you'); return ''; };
  E.campaignQuote = () => +(Math.pow(T(G.me).pres, 2) / 110 * (G.donor / 60)).toFixed(1);
  E.campaign = () => { if ((G.campCool || 0) > 0) return 'Donors need ' + G.campCool + ' more year' + (G.campCool > 1 ? 's' : '') + ' before another campaign.'; const tot = +(E.campaignQuote() * rnd(0.8, 1.25)).toFixed(1); G.camp = { left: 3, per: +(tot / 3).toFixed(1) }; G.campCool = 6; G.donors.forEach((d) => (d.conf = clamp(d.conf - 4, 0, 100))); G.donor = clamp(G.donor - 3, 0, 100); news('Capital campaign launched. Pledges total ' + E.money(tot) + ', paid over three Januaries.', 'you'); return ''; };
  E.namingQuote = () => +(Math.pow(T(G.me).pres, 2) / 900 + E.cap() / 40000).toFixed(1);
  E.naming = () => { if (G.naming && G.naming.left > 0) return 'The current naming deal has ' + G.naming.left + ' years to run.'; const co = pick(['Great Lakes Credit Union', 'Summit Freight', 'Heartland Mutual', 'Ironwood Energy', 'Cobalt Wireless', 'Prairie State Bank', 'Northline Health']); const amt = E.namingQuote(); G.naming = { left: 10, amt, co, old: G.st.name }; G.st.name = co + ' Field at ' + G.st.name.replace(/^.* Field at /, ''); G.donor = clamp(G.donor - 5, 0, 100); G.fan *= 0.985; news('Naming rights sold: ' + G.st.name + '. ' + E.money(amt) + ' a year for ten years. Traditionalists are furious.', 'you'); return ''; };
  E.endowIn = (x) => { x = Math.min(x, G.cash); if (x <= 0.05) return 'There is no cash on hand to invest.'; G.cash -= x; G.endow = (G.endow || 0) + x; G.board = clamp(G.board + 1, 0, 100); news('Moved ' + E.money(x) + ' into the athletics endowment. It pays 5% a year.', 'you'); return ''; };
  E.endowOut = (x) => { x = Math.min(x, G.endow || 0); if (x <= 0.05) return 'The endowment is empty.'; G.endow -= x; G.cash += x * 0.9; G.board = clamp(G.board - 3, 0, 100); news('Pulled ' + E.money(x) + ' out of the endowment. After the 10% penalty, ' + E.money(x * 0.9) + ' reaches the operating account.', 'you'); return ''; };
  E.coverage = () => { if (!E.nilOn()) return 1; const ask = G.roster.reduce((a, p) => a + askOf(p), 0) / 1000; return ask ? G.bud.nil * (1 - G.bud.share / 100) / ask : 1; };

  // ---------- dilemmas ----------
  const DIL = {
    neutral: { t: 'An NFL stadium offers $6M to host your biggest home game next season.', o: [['Take the money', 'Cash now. Season-ticket holders will be furious.', (g) => { g.cash += 6; g.donor -= 6; g.fan *= 0.985; }], ['Keep it on campus', 'The game stays in your building.', (g) => { g.donor += 3; }]] },
    beer: { t: 'Concessions wants to sell beer and wine throughout the stadium.', o: [['Approve sales', 'Roughly $2M a year. Some older donors object.', (g) => { g.support += 2; g.donor -= 2; }], ['Keep it dry', 'No new revenue. The president appreciates it.', (g) => { g.board += 3; }]] },
    students: { t: 'Your premium-seating consultant wants to move the student section from the sideline to the end zone and sell the seats.', o: [['Move the students', '+800 club seats. The building gets quieter.', (g) => { g.st.club += 800; g.fan *= 0.98; g.donor -= 2; }], ['Students stay', 'Atmosphere over revenue.', (g) => { g.fan *= 1.01; }]] },
    academics: { t: 'The university president asks athletics to send $5M to the library renovation.', o: [['Write the check', 'The president remembers.', (g) => { g.cash -= 5; g.board += 8; }], ['Decline', 'You keep the cash and lose some goodwill.', (g) => { g.board -= 6; }]] },
    apparel: { t: 'Your apparel contract is up. One brand offers more cash, the other has the look recruits want.', o: [['Take the cash deal', '+$3M a year.', (g) => { g.support += 3; }], ['Take the brand deal', 'Recruits notice.', (g) => { Object.keys(g.pipe).forEach((k) => (g.pipe[k] = Math.min(5, g.pipe[k] + 0.3))); }]] },
    booster: { t: 'Your biggest donor wants a say in the next coaching hire in exchange for a $10M gift.', o: [['Accept the gift', 'Cash now. The board notices who is running the department.', (g) => { g.cash += 10; g.board -= 7; g.donors[0].conf += 10; }], ['Keep him at arm’s length', 'He is offended.', (g) => { g.donors[0].conf -= 12; g.board += 3; }]] },
    tuesday: { t: 'A TV partner will pay $1.5M to move two home games to weeknights.', o: [['Take the TV slots', 'Money and exposure. Fans hate weeknight kickoffs.', (g) => { g.cash += 1.5; g.fan *= 0.985; }], ['Saturdays only', 'Tradition holds.', (g) => { g.donor += 2; }]] },
    walkon: { t: 'The faculty senate wants a public report on athlete graduation rates.', o: [['Publish it and fund tutoring', 'Costs $1M. Academics improve.', (g) => { g.cash -= 1; g.board += 4; g.fac.acad = Math.min(5, g.fac.acad + 0.5); }], ['Stall', 'It goes away for now.', (g) => { g.board -= 3; }]] },
  };
  E.DIL = DIL;
  function mkDilemmas() {
    G.dil = shuffle(Object.keys(DIL)).slice(0, 2).map((id) => ({ id, done: false }));
    const pr = D.rivOf(G.me)[0], kinds = shuffle(['wins', 'top25', 'bowl'].concat(pr ? ['rival', 'rival'] : []));
    G.pledges = [0, 1].map((k) => { const i = ri(0, G.donors.length - 1), d = G.donors[i], type = kinds[k], n = Math.min(12, Math.round(G.exp) + 2); return { i, type, n, amt: +Math.max(0.2, d.cap * rnd(0.05, 0.14)).toFixed(1), t: { wins: 'win ' + n + ' regular-season games', top25: 'finish in the Top 25', bowl: 'win your bowl or a playoff game', rival: pr ? 'beat ' + S(pr.a === G.me ? pr.b : pr.a).name : '' }[type] }; });
  }
  E.decide = (i, o) => { const d = G.dil[i]; if (!d || d.done) return; const opt = DIL[d.id].o[o]; opt[2](G); d.done = true; d.pick = o; G.donor = clamp(G.donor, 0, 100); G.board = clamp(G.board, 0, 100); news('Decision: ' + opt[0] + '.', 'you'); };

  // ---------- in-season storylines ----------
  const STORY = {
    susp: { ok: () => !!E.myNext(), mk: () => { const p = pick(E.starters().filter((x) => x.pos !== 'K')), nx = E.myNext(), hc = G.staff.HC; return { pi: G.roster.indexOf(p), until: nx.w + 1, t: 'Starting ' + p.pos + ' ' + p.n + ' broke team rules on Thursday night. ' + (hc ? hc.n : 'The staff') + ' wants your call before ' + S(nx.h === G.me ? nx.a : nx.h).name + '.', o: [['Sit him one game', 'The locker room sees the standard. You play short-handed.'], ['Let him play', 'If it leaks, the board will ask why you looked away.']] }; },
      fx: [(c) => { const p = G.roster[c.pi]; if (p) { p.out = 'Suspended'; p.until = c.until; } G.board = clamp(G.board + 2, 0, 100); }, () => { if (Math.random() < 0.35) { G.board = clamp(G.board - 7, 0, 100); G.donor = clamp(G.donor - 4, 0, 100); news('The suspension you waved off is on the front page.', 'you'); } }] },
    inj: { ok: () => !!E.myNext() && G.roster.some((p) => p.pos === 'QB' && !p.out), mk: () => { const p = G.roster.filter((x) => x.pos === 'QB' && !x.out).sort((a, b) => b.ovr - a.ovr)[0]; return { pi: G.roster.indexOf(p), t: 'Quarterback ' + p.n + ' left practice with a shoulder sprain. The trainers say two weeks. He says he can go.', o: [['Sit him two weeks', 'The backup starts. He comes back healthy.'], ['Let him play through it', 'Four chances in ten he is lost for the season.']] }; },
      fx: [(c) => { const p = G.roster[c.pi]; if (p) { p.out = 'Shoulder sprain'; p.until = G.week + 2; } }, (c) => { const p = G.roster[c.pi]; if (p && Math.random() < 0.4) { p.out = 'Season-ending injury'; news(p.n + ' is done for the year. The shoulder did not hold.', 'team'); } }] },
    raise: { ok: () => { const t = T(G.me), h = G.staff.HC; return h && !h.loyal && t.w >= 5 && t.w >= t.l + 3; }, mk: () => { const h = G.staff.HC; return { t: 'An NFL team has asked about ' + h.n + '. His agent says a new deal now would end the conversation.', o: [['Extend him now', 'A 15% raise and another year. He stops listening to offers.'], ['Wait until January', 'Save the money. He will have options.']] }; },
      fx: [() => { const h = G.staff.HC; if (h) { h.sal = +(h.sal * 1.15).toFixed(2); h.yrs++; h.loyal = 1; } }, () => { const h = G.staff.HC; if (h) h.amb = 6; }] },
    jet: { ok: () => true, mk: () => { const d = G.donors[ri(0, G.donors.length - 1)]; return { di: G.donors.indexOf(d), t: d.n + ' offers the staff his jet for recruiting trips for the rest of the fall.', o: [['Take the plane', 'More living rooms in more states. The optics are not great.'], ['Politely decline', 'He will remember it.']] }; },
      fx: [() => { D.states.slice(0, 8).forEach((x) => (G.pipe[x.st] = clamp((G.pipe[x.st] || 0) + 0.3, 0, 5))); G.board = clamp(G.board - 3, 0, 100); }, (c) => { const d = G.donors[c.di]; if (d) d.conf = clamp(d.conf - 5, 0, 100); }] },
    friday: { ok: () => E.myGames().some((g) => !g.done && g.h === G.me), mk: () => ({ t: 'The network will pay $800K to move your next home game to Friday night.', o: [['Take the Friday slot', 'Cash and a national window. Season-ticket holders hate it.'], ['Keep it on Saturday', 'Tradition holds.']] }),
      fx: [() => { G.cash += 0.8; G.fan *= 0.99; }, () => { G.donor = clamp(G.donor + 1, 0, 100); }] },
    talk: { ok: () => { const r = D.rivOf(G.me)[0]; return r && G.sched.some((g) => g.riv === r.i && !g.done); }, mk: () => { const r = D.rivOf(G.me)[0], o = r.a === G.me ? r.b : r.a; return { t: G.ads[o].n + ', the athletic director at ' + S(o).name + ', tells a booster club that your program "peaked a long time ago." It is on every message board.', o: [['Fire back in the press', 'Your donors love it. Lose the game and the board will not.'], ['Say nothing', 'Let the game answer.']] }; },
      fx: [() => { G.talk = 1; G.donor = clamp(G.donor + 3, 0, 100); }, () => { G.board = clamp(G.board + 1, 0, 100); }] },
    rumor: { ok: () => true, mk: () => ({ t: 'Compliance has found a tutor who wrote papers for a reserve player. Nobody outside the building knows.', o: [['Self-report it', 'You lose the player. The president respects it.'], ['Handle it quietly', 'Three chances in ten it comes out later, and worse.']] }),
      fx: [() => { const st = E.starters(), b = G.roster.filter((p) => !st.includes(p)).sort((x, y) => x.ovr - y.ovr)[0]; if (b) G.roster.splice(G.roster.indexOf(b), 1); G.board = clamp(G.board + 4, 0, 100); }, () => { if (Math.random() < 0.3) { G.board = clamp(G.board - 12, 0, 100); G.donor = clamp(G.donor - 6, 0, 100); news('A reporter has the tutoring story, and the part where you sat on it.', 'you'); } }] },
    nilwar: { ok: () => E.nilOn(), mk: () => { const p = E.starters().sort((a, b) => b.ovr - a.ovr)[0], x = +(askOf(p) * 0.6 / 1000).toFixed(2); return { pi: G.roster.indexOf(p), x, t: 'Another school’s collective has offered ' + p.pos + ' ' + p.n + ' a raise to transfer in January. Matching it costs ' + E.money(x) + ' now.', o: [['Match it', 'He stays. It comes out of this year’s pool.'], ['Let him think about it', 'Better than even odds he leaves after the season.']] }; },
      fx: [(c) => { G.warSpent += c.x; }, (c) => { const p = G.roster[c.pi]; if (p) p.flight = 0.6; }] },
    snow: { ok: () => { const nx = E.myGames().find((g) => !g.done && g.h === G.me); return nx && nx.w >= 9 && S(G.me).lat > 38 && !D.domes.includes(G.me); }, mk: () => ({ t: 'A foot of snow is forecast for your next home game. Crews and field heaters cost $400K.', o: [['Pay for the crews', 'The stands are clear by kickoff.'], ['Let it snow', 'A fifth of the crowd stays home.']] }),
      fx: [() => { G.cash -= 0.4; }, () => { G.wxHit = 0.8; }] },
    legend: { ok: () => true, mk: () => ({ t: G.donors[0].n + ' wants a statue of an old coach outside the stadium. The coach left under a cloud.', o: [['Build the statue', 'Your biggest donor is delighted. The faculty is not.'], ['Decline', 'He takes it personally.']] }),
      fx: [() => { G.donors[0].conf = clamp(G.donors[0].conf + 8, 0, 100); G.board = clamp(G.board - 3, 0, 100); }, () => { G.donors[0].conf = clamp(G.donors[0].conf - 5, 0, 100); }] },
  };
  function mkStory() { const ids = shuffle(Object.keys(STORY)).filter((id) => id !== G.lastStory && STORY[id].ok()); if (!ids.length) return; const c = STORY[ids[0]].mk(); c.id = ids[0]; G.story = c; G.lastStory = c.id; G.storyN = (G.storyN || 0) + 1; }
  E.storyPick = (i) => { const c = G.story; if (!c) return; G.story = null; STORY[c.id].fx[i](c); news('Your call: ' + c.o[i][0] + '.', 'you'); };
  // ---------- Heisman watch ----------
  function mkHeis() {
    const top = D.schools.map((x) => x.id).filter((id) => id !== G.me).sort((a, b) => E.rate(b) - E.rate(a)).slice(0, 14);
    G.heis = shuffle(top).slice(0, 8).map((id) => ({ n: pname(), t: id, pos: pick(['QB', 'QB', 'QB', 'RB', 'WR']), pts: rnd(0, 8) + (E.rate(id) - 82) }));
    const p = E.starters().filter((x) => x.pos === 'QB' || x.pos === 'RB').sort((a, b) => b.ovr - a.ovr)[0];
    if (p && p.ovr >= 78) G.heis.push({ n: p.n, t: G.me, pos: p.pos, pts: rnd(0, 6) + (p.ovr - 84) * 1.2, mine: 1 });
  }
  function heisTick(w) { (G.heis || []).forEach((c) => { const g = G.sched.find((x) => x.w === w && x.done && (x.h === c.t || x.a === c.t)); if (!g) return; const won = (g.hs > g.as ? g.h : g.a) === c.t; c.pts += won ? rnd(5, 13) : rnd(-6, 2); if (c.mine) { const p = G.roster.find((x) => x.n === c.n); if (!p || p.out) c.pts -= 6; } }); }
  E.heisTop = () => (G.heis || []).slice().sort((a, b) => b.pts - a.pts);
  function heisAward() { const w = E.heisTop()[0]; if (!w) return; G.heisWin = w; news(w.pos + ' ' + w.n + ' of ' + S(w.t).name + ' wins the Heisman Trophy.', 'title'); if (w.mine) { G.heisN = (G.heisN || 0) + 1; G.donor = clamp(G.donor + 5, 0, 100); T(G.me).pres = clamp(T(G.me).pres + 1, 0, 99);
      const merch = +(Math.pow(T(G.me).pres, 2) / 1800).toFixed(1); G.postRev += merch; G.fan *= 1.01;
      (G.heisList = G.heisList || []).push({ y: G.year, n: w.n, pos: w.pos, sch: G.me }); G.heisCele = { n: w.n, pos: w.pos, merch }; } }
  E.heisQuote = () => ({ statue: 2, gift: +Math.max(0.3, Math.max(...G.donors.map((d) => d.cap)) * 0.08).toFixed(1) });
  E.heisPick = (i) => { const c = G.heisCele; if (!c) return; G.heisCele = null; const q = E.heisQuote();
    if (i === 0) { G.cash -= q.statue; G.fan *= 1.02; T(G.me).pres = clamp(T(G.me).pres + 1, 0, 99); G.statues = (G.statues || 0) + 1; news('A bronze of ' + c.n + ' goes up outside ' + G.st.name + '. Fans take pictures with it for the next fifty years.', 'title'); }
    else if (i === 1) { G.cash += q.gift; G.donor = clamp(G.donor + 4, 0, 100); G.donors.forEach((d) => (d.conf = clamp(d.conf + 4, 0, 100))); news('The Heisman dinner raises ' + E.money(q.gift) + ' in one night.', 'title'); }
    else { G.heisBoost = 6; D.states.slice(0, 10).forEach((x) => (G.pipe[x.st] = clamp((G.pipe[x.st] || 0) + 0.3, 0, 5))); news(c.n + ' and the trophy go on a recruiting tour. Every prospect on your board takes notice.', 'title'); } };
  // ---------- program valuations ----------
  E.value = (id) => { const t = T(id), s = S(id); if (id === G.me) { const f = E.fin(); return f.rev * (1.6 + t.pres / 40) + E.cap() * 0.004 + G.cash + (G.endow || 0) - G.debt; } const tv = (t.conf === 'IND' ? D.indTv[id] || 1 : D.confs[t.conf].tv * (D.confs[t.conf].tvf || 1)) * Math.pow(D.tvG || 1.03, G.year - (G.start || 2026)); return (t.pres * t.pres / 45 + tv * 1.3 + 10) * (1.6 + t.pres / 40) + s.cap * 0.004; };
  E.valueBoard = () => D.schools.map((x) => ({ id: x.id, v: E.value(x.id) })).sort((a, b) => b.v - a.v);
  const GR = ['F', 'D', 'C', 'C+', 'B', 'B+', 'A', 'A+'], GP = [0, 1, 2, 2.3, 3, 3.3, 4, 4.3];
  const band = (v, cuts) => { let i = 0; cuts.forEach((c, k) => { if (v >= c) i = k + 1; }); return i; };
  function reportCard(f) {
    const me = G.me, t = T(me), post = G.sched.filter((g) => g.post && (g.h === me || g.a === me) && winner(g) === me).length, c = {};
    c.Football = G.cfp.champ === me ? 7 : band(t.w - post - G.exp, [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5]);
    c.Money = band((f.net - G.oneoff) / Math.max(1, f.rev) * 100, [-4, -1, 0, 1, 4, 8, 14]);
    const pr = D.schools.map((x) => x.id).sort((a, b) => T(b).pres - T(a).pres).indexOf(me) + 1;
    c.Recruiting = band(pr - t.cls, [-20, -8, -2, 3, 12, 25, 40]);
    c.Fans = band(f.avgAtt / Math.max(1, E.cap()) * 100, [65, 78, 84, 88, 95, 99.5, 101]);
    const rv = D.rivOf(me)[0], rg = rv && G.sched.find((x) => x.riv === rv.i && x.done);
    if (rg) { const rs = (G.riv[rv.i] || {}).streak || 0; c.Rivalry = winner(rg) === me ? (rs >= 3 ? 7 : 6) : rs <= -3 ? 0 : 1; }
    const k = Object.keys(c); G.card = { g: {}, gpa: +(k.reduce((a, x) => a + GP[c[x]], 0) / k.length).toFixed(2) }; k.forEach((x) => (G.card.g[x] = GR[c[x]]));
  }

  // ---------- conference moves ----------
  E.confOptions = () => {
    const t = T(G.me), cur = t.conf, out = [];
    const curTv = cur === 'IND' ? t.indTv || D.indTv[G.me] || 1 : D.confs[cur].tv;
    D.confOrder.forEach((c) => {
      if (c === cur) return; const cf = D.confs[c]; let ok = true, why = '';
      const need = c === 'IND' ? 82 : { 1: 74, 2: 58, 3: 40, 4: 0 }[cf.tier];
      if (t.pres < need) { ok = false; why = 'Needs ' + need + ' prestige. You have ' + Math.round(t.pres) + '.'; }
      else if (cf.tier === 1 && G.fan < 55000) { ok = false; why = 'Needs a 55,000 fan base.'; }
      else if (c !== 'IND' && E.members(c).length >= 20) { ok = false; why = 'The league is full.'; }
      const tv = c === 'IND' ? +(8 + (t.pres - 78) * 1.6 + G.fan / 9000).toFixed(1) : cf.tv;
      out.push({ c, ok, why, tv, exit: +Math.max(1, curTv * 1.5).toFixed(1) });
    });
    return out;
  };
  E.moveConf = (c) => {
    const o = E.confOptions().find((x) => x.c === c); if (!o || !o.ok) return 'That league is not interested yet.';
    if (G.phase !== 'offseason') return 'Conference moves are announced in the offseason.';
    if (o.exit > G.cash + E.debtRoom()) return 'The exit fee is ' + E.money(o.exit) + '. You cannot cover it.';
    if (E.realYear()) { G.diverged = 1; news('You have left the real timeline. From here, conferences and schedules are the game’s own.', 'conf'); }
    const t = T(G.me), old = t.conf; const fromCash = Math.min(G.cash, o.exit); G.cash -= fromCash; G.debt += o.exit - fromCash; G.oneoff += o.exit;
    t.conf = c; if (c === 'IND') { t.indTv = o.tv; t.tvs = 1; } else { t.tvs = D.confs[c].tier < D.confs[old].tier ? 0.5 : 1; G.tvYears = 3; }
    G.board = clamp(G.board + (D.confs[c].tier < D.confs[old].tier ? 10 : -4), 0, 100);
    news(S(G.me).name + ' will leave the ' + D.confs[old].name + ' for ' + (c === 'IND' ? 'independence' : 'the ' + D.confs[c].name) + '. Exit fee ' + E.money(o.exit) + '. Protected rivalries stay on the schedule as non-conference games.', 'conf');
    makeSchedule(); return '';
  };
  function aiRealign() {
    if (E.realYear() || Math.random() > 0.14) return;
    const tiers = [[2, 3], [3, 4], [1, 2]][ri(0, 2)];
    const dest = pick(D.confOrder.filter((c) => c !== 'IND' && D.confs[c].tier === tiers[0] && E.members(c).length < 18)); if (!dest) return;
    const cand = D.schools.filter((s) => s.id !== G.me && T(s.id).conf !== 'IND' && D.confs[T(s.id).conf].tier === tiers[1] && E.members(T(s.id).conf).length > 8).sort((a, b) => T(b.id).pres - T(a.id).pres)[0];
    if (!cand || T(cand.id).pres < { 1: 78, 2: 60, 3: 44 }[tiers[0]]) return;
    news('Realignment: ' + cand.name + ' leaves the ' + D.confs[T(cand.id).conf].name + ' for the ' + D.confs[dest].name + '.', 'conf'); T(cand.id).conf = dest;
  }

  // ---------- season flow ----------
  function preseason() {
    G.roster.forEach((p) => { p.out = ''; const r = Math.random(); if (r < Math.max(0.005, 0.045 - G.fac.acad * 0.009)) p.out = 'Academically ineligible'; else if (r < 0.085 - (G.staff.ST ? (G.staff.ST.ov - 50) / 1500 : 0) - G.fac.perf * 0.006) p.out = 'Season-ending injury'; });
    const lost = G.roster.filter((p) => p.out);
    if (lost.length) news('Camp report: ' + lost.length + ' players are out for the season (' + lost.filter((p) => p.out[0] === 'A').length + ' academic, ' + lost.filter((p) => p.out[0] === 'S').length + ' injury).', 'team');
    mkClass(); rankAll(true); mkHeis(); G.storyN = 0; G.story = null; G.talk = 0; G.wxHit = 0;
    G.exp = E.myGames().reduce((s, g) => s + E.winProb(g), 0);
    news('Media days: ' + S(G.me).name + ' is picked No. ' + (E.standings(T(G.me).conf).indexOf(G.me) + 1) + ' in the ' + E.conf(G.me).name + '. Preseason rank No. ' + T(G.me).rank + '. The board expects about ' + Math.round(G.exp) + ' wins.', 'team');
  }
  // Title-game matchups go on the schedule as soon as the regular season ends, before they are played.
  function ccgSetup() { G.ccgs = {}; D.confOrder.forEach((c) => { if (c === 'IND' || !E.hasCCG(c)) return; const s = E.standings(c); if (s.length < 2) return; const g = { id: G.sched.length, h: s[0], a: s[1], w: 14, conf: true, riv: -1, neu: true, post: D.confs[c].name + ' Championship', done: false, hs: 0, as: 0 }; G.sched.push(g); G.ccgs[c] = g.id; if (s[0] === G.me || s[1] === G.me) news(S(G.me).name + ' will play ' + S(s[0] === G.me ? s[1] : s[0]).name + ' for the ' + D.confs[c].name + ' championship.', 'title'); }); }
  function confChamps() {
    G.cc = {};
    D.confOrder.forEach((c) => { if (c === 'IND') return; const s = E.standings(c); if (s.length < 2) return; if (!E.hasCCG(c)) { G.cc[c] = s[0]; if (s[0] === G.me) { G.ctitles++; G.postRev += 1; news(S(G.me).name + ' wins the ' + D.confs[c].name + ' title on the regular-season standings.', 'title'); } return; } let g = G.ccgs && G.ccgs[c] !== undefined ? G.sched[G.ccgs[c]] : null; if (g && !g.done) simGame(g); else g = postGame(s[0], s[1], D.confs[c].name + ' Championship', true, 14); G.cc[c] = winner(g); if (G.cc[c] === G.me) { G.ctitles++; G.postRev += 1.5; news(S(G.me).name + ' wins the ' + D.confs[c].name + ' championship!', 'title'); } });
    rankAll();
  }
  // Championship format by season. 24 teams from 2030 is this game's assumption, not an announced format.
  E.cfpSize = (y) => (y < 2014 ? 2 : y < 2024 ? 4 : y < 2027 ? 12 : 24);
  // Title games: before 2018 a league needed 12 members; from 2027 this game drops them and the 24-team playoff takes the week.
  E.hasCCG = (c) => c !== 'IND' && G.year < 2027 && E.members(c).length >= (G.year >= 2018 ? 8 : 12);
  E.anyCCG = () => D.confOrder.some((c) => E.hasCCG(c));
  const LINES = { 2: [0, 1], 4: [0, 3, 1, 2], 12: [0, [7, 8], 3, [4, 11], 2, [5, 10], 1, [6, 9]], 24: [0, [15, 16], 7, [8, 23], 3, [12, 19], 4, [11, 20], 2, [13, 18], 5, [10, 21], 1, [14, 17], 6, [9, 22]] };
  function buildCfp(field, size) {
    const rounds = []; let cur;
    if (LINES[size].some(Array.isArray)) { const r0 = { name: 'First Round', home: 1, m: [] }; cur = LINES[size].map((l) => { if (Array.isArray(l)) { r0.m.push({ a: field[l[0]], b: field[l[1]] }); return { src: r0.m.length - 1 }; } return { t: field[l] }; }); rounds.push(r0); }
    else cur = LINES[size].map((l) => ({ t: field[l] }));
    while (cur.length > 1) { const n = cur.length / 2, r = { name: n === 8 ? 'Second Round' : n === 4 ? 'Quarterfinal' : n === 2 ? 'Semifinal' : 'National Championship', home: n === 8 ? 1 : 0, m: [] }, nxt = []; for (let k = 0; k < n; k++) { const A = cur[2 * k], B = cur[2 * k + 1]; r.m.push({ a: A.t || null, b: B.t || null, sa: A.t ? null : A.src, sb: B.t ? null : B.src }); nxt.push({ src: k }); } rounds.push(r); cur = nxt; }
    return rounds;
  }
  function cfpRound() {
    const c = G.cfp, f = c.seeds, me = G.me, r = c.rounds[c.round], nm = r.m.length;
    r.m.forEach((m, k) => { const hi = f.indexOf(m.a) < f.indexOf(m.b) ? m.a : m.b, lo = hi === m.a ? m.b : m.a; const label = nm === 1 ? (c.size === 2 ? (G.year < 1998 ? 'Bowl Alliance National Championship' : 'BCS National Championship') : 'CFP National Championship') : nm === 2 ? c.nb[4 + k] + ' Bowl · CFP Semifinal' : nm === 4 && !r.home ? c.nb[k] + ' Bowl · CFP Quarterfinal' : 'CFP ' + r.name; const g = postGame(hi, lo, label, !r.home, 15 + c.round); m.g = g.id; m.w = winner(g); c.games.push(g.id); });
    const nx = c.rounds[c.round + 1];
    if (nx) nx.m.forEach((m) => { if (m.sa !== null && m.sa !== undefined) m.a = r.m[m.sa].w; if (m.sb !== null && m.sb !== undefined) m.b = r.m[m.sb].w; }); else c.champ = r.m[0].w;
    c.round++; c.alive = !!nx && nx.m.some((m) => m.a === me || m.b === me);
    if (c.alive) news(S(me).name + (r.m.some((m) => m.w === me) ? ' advances to the ' : ' is waiting in the ') + nx.name.toLowerCase() + '.', 'title');
    rankAll();
  }
  function postseason() {
    const me = G.me;
    if (G.cfp && !G.cfp.rounds) G.cfp = null;
    if (!G.cfp) {
      const order = E.top(D.schools.length), champs = Object.values(G.cc), size = E.cfpSize(G.year);
      const auto = size >= 12 ? order.filter((id) => champs.includes(id)).slice(0, 5) : [];
      const field = size >= 12 ? order.slice(0, size).filter((id) => !auto.includes(id)).slice(0, size - auto.length).concat(auto).sort((a, b) => T(a).rank - T(b).rank) : order.slice(0, size);
      G.cfp = { size, seeds: field.slice(), games: [], round: 0, rounds: buildCfp(field, size), nb: shuffle(D.nyBowls.slice()), champ: '', alive: field.includes(me), auto, out: order.filter((id) => !field.includes(id)).slice(0, 4), rk: field.map((id) => T(id).rank) };
      if (field.includes(me)) { G.cfps++; const sd = field.indexOf(me), bye = !G.cfp.rounds[0].m.some((m) => m.a === me || m.b === me); news('Selection Day: ' + S(me).name + (size === 2 ? ' is No. ' + (sd + 1) + ' in the final BCS standings and will play for the national championship.' : ' is the No. ' + (sd + 1) + ' seed in the ' + size + '-team College Football Playoff' + (size < 12 ? '.' : bye ? ', with a first-round bye.' : G.cfp.rounds[0].m.some((m) => m.a === me) ? ', and hosts a first-round game on campus.' : '.')), 'title'); }
      else if (G.cfp.out.includes(me)) news('Selection Day: ' + S(me).name + ' is left out. You are ' + ['first', 'second', 'third', 'fourth'][G.cfp.out.indexOf(me)] + ' among the teams that missed.', 'title');
      const pool = order.filter((id) => !field.includes(id) && T(id).w >= 6), names = (size === 2 ? ['Rose', 'Sugar', 'Orange', 'Fiesta'] : size === 4 ? G.cfp.nb.slice(0, 4) : []).concat(D.bowls); G.bowls = []; G.bowlPairs = [];
      const met = (a, b) => G.sched.some((g) => (g.h === a && g.a === b) || (g.h === b && g.a === a));
      for (let i = 0; i < names.length && pool.length >= 2; i++) { const a = pool.shift(); let j = pool.findIndex((b) => T(b).conf !== T(a).conf && !met(a, b)); if (j < 0) j = 0; const b = pool.splice(j, 1)[0]; G.bowlPairs.push([a, b, names[i] + ' Bowl']); }
      const mb = G.bowlPairs.find((p) => p[0] === me || p[1] === me);
      if (mb) news('Bowl invitation: ' + S(me).name + ' will play ' + S(mb[0] === me ? mb[1] : mb[0]).name + ' in the ' + mb[2] + '.', 'title');
      if (field.includes(me) || mb) return false;
    }
    if (G.bowlPairs) { G.bowlPairs.forEach((p) => { const g = postGame(p[0], p[1], p[2], true, 15); G.bowls.push(g.id); }); G.bowlPairs = null; }
    cfpRound();
    while (G.cfp.round < G.cfp.rounds.length && !G.cfp.alive) cfpRound();
    if (G.cfp.round < G.cfp.rounds.length) return false;
    const champ = G.cfp.champ, field = G.cfp.seeds;
    G.champs.unshift({ y: G.year, t: champ });
    let res = 'No bowl';
    const mine = G.sched.filter((g) => g.post && g.w >= 15 && (g.h === me || g.a === me));
    if (field.includes(me)) { G.postRev += 4 + mine.length * 2; res = champ === me ? 'National champions' : G.cfp.size === 2 ? 'Lost the BCS title game' : 'CFP: ' + (mine.length ? mine[mine.length - 1].post.replace(/.*CFP /, '').replace('National Championship', 'runner-up') : 'First Round'); if (champ === me) { G.titles++; news(S(me).name.toUpperCase() + ' WINS THE NATIONAL CHAMPIONSHIP.', 'title'); } }
    else if (mine.length) { G.postRev += 1.2; res = (winner(mine[0]) === me ? 'Won ' : 'Lost ') + mine[0].post; if (winner(mine[0]) === me) G.bowlW = (G.bowlW || 0) + 1; }
    if (T(me).rank <= 25) G.rankFin = (G.rankFin || 0) + 1;
    G.postRes = res;
    news(S(champ).name + ' wins the ' + G.year + ' national championship.', 'title');
    evaluate();
    signingDay(); if (G.auto) E.autoPortal(); mkMarket(); carousel();
    return true;
  }
  function evaluate() {
    const t = T(G.me), me = G.me, dW = t.w - G.exp - (G.sched.filter((g) => g.post && (g.h === me || g.a === me) && winner(g) === me).length);
    let b = dW * 3 - 2 + (55 - G.board) * 0.12, d = dW * 2 - 1 + (55 - G.donor) * 0.12;
    if (G.cc[T(me).conf] === me) { b += 8; d += 6; }
    if (G.cfp.seeds.includes(me)) { b += 8; d += 6; }
    if (G.cfp.champ === me) { b += 25; d += 20; }
    const pr = D.rivOf(me)[0];
    if (pr && G.riv[pr.i]) { const rr = G.riv[pr.i]; const g = G.sched.find((x) => x.riv === pr.i && x.done); if (g) { if (winner(g) === me) { b += 3; d += 4; } else { const k = Math.abs(Math.min(0, rr.streak)); b -= 3 + k; d -= 3 + 2 * k; if (k >= 3) news('Donors are openly angry: ' + k + ' straight losses in the ' + pr.name + '.', 'you'); } } }
    if (pr && G.talk) { const g2 = G.sched.find((x) => x.riv === pr.i && x.done); if (g2) { if (winner(g2) === me) d += 3; else b -= 5; } }
    const f = E.fin(); reportCard(f); b += f.net - G.oneoff < -f.rev * 0.02 ? -6 - (G.red || 0) * 5 : 2;
    (G.pledges || []).forEach((pl) => { const dn = G.donors[pl.i]; if (!dn) return; const postW = G.sched.some((g) => g.post && g.w >= 15 && (g.h === me || g.a === me) && winner(g) === me); const rg = pr && G.sched.find((x) => x.riv === pr.i && x.done);
      const hit = { wins: G.sched.filter((g) => !g.post && g.done && (g.h === me || g.a === me) && winner(g) === me).length >= pl.n, top25: t.rank <= 25, bowl: postW, rival: !!rg && winner(rg) === me }[pl.type];
      pl.hit = hit; if (hit) { G.cash += pl.amt; dn.given += pl.amt; dn.conf = clamp(dn.conf + 6, 0, 100); news(dn.n + ' pays up: ' + E.money(pl.amt) + ' for the promise to ' + pl.t + '.', 'you'); } else dn.conf = clamp(dn.conf - 3, 0, 100); });
    G.board = clamp(G.board + b, 0, 100); G.donor = clamp(G.donor + d, 0, 100);
    G.donors.forEach((x) => { x.conf = clamp(x.conf + d * 0.8 * (x.temper || 1) + gauss() * 3, 0, 100); x.cool = Math.max(0, x.cool - 1); });
    G.tenWin = t.w >= 10 ? G.tenWin + 1 : 0; G.rec.tenWin = Math.max(G.rec.tenWin || 0, G.tenWin);
    G.rec.bestRank = Math.min(G.rec.bestRank || 999, t.rank);
  }
  function carousel() {
    const hc = G.staff.HC, t = T(G.me); G.pending = null;
    if (hc && hc.ov >= 68 && t.w >= G.exp + 1.5 && !hc.loyal && Math.random() < 0.3 + hc.amb * 0.08) {
      const big = D.schools.filter((s) => s.id !== G.me && T(s.id).pres > t.pres + 6 && T(s.id).l >= 6); if (big.length) { const s = pick(big); G.pending = { type: 'poach', school: s.id, raise: +(hc.sal * 0.3).toFixed(2) }; news(hc.n + ' is a finalist for the ' + s.name + ' job.', 'staff'); }
    }
    mkJobs(G.board < 12 && G.yrs >= 1);
    if (hc && t.w <= 4 && G.coachYears >= 2 && G.donors[0].conf < 45) news(G.donors[0].n + ' wants ' + hc.n + ' gone. The buyout is ' + E.money(E.buyout(hc)) + '.', 'staff');
  }
  E.resolvePoach = (match) => {
    const p = G.pending, hc = G.staff.HC; if (!p || !hc) return; G.pending = null;
    if (match) { hc.sal = +(hc.sal + p.raise).toFixed(2); hc.yrs += 2; news(hc.n + ' signs an extension and stays (' + E.money(hc.sal) + '/yr).', 'staff'); }
    else { news(hc.n + ' leaves for ' + S(p.school).name + '.', 'staff'); T(p.school).tal += 3; G.staff.HC = null; G.donor = clamp(G.donor - 5, 0, 100); }
  };
  function closeYear() {
    const me = G.me, t = T(me), s = S(me), f = E.fin();
    G.cash += f.net - G.oneoff; G.debt = Math.max(0, G.debt * (1 - 0.0195));
    if (G.camp && G.camp.left > 0) { G.cash += G.camp.per; G.camp.left--; news('Campaign pledges received: ' + E.money(G.camp.per) + '.', 'you'); }
    if (G.campCool > 0) G.campCool--;
    if (G.naming && G.naming.left > 0 && --G.naming.left === 0) { G.st.name = G.naming.old; news('The naming deal has expired. The old name is back on the building.', 'you'); }
    if (G.cash < 0) { const hole = -G.cash; G.debt += hole * 1.08; G.cash = 0; G.red = (G.red || 0) + 1; G.redTotal = (G.redTotal || 0) + 1; news('The department ended the year ' + E.money(hole) + ' short. The university covers it with an emergency loan at an 8% penalty. That is ' + G.red + ' straight year' + (G.red > 1 ? 's' : '') + ' in the red.', 'you'); }
    else { G.red = 0; if (f.net - G.oneoff > 0) G.black = (G.black || 0) + 1; }
    if (G.red >= 2) { G.frozen = 1; G.bud.nil = +(G.bud.nil * 0.8).toFixed(1); news('The president steps in: construction is frozen and the player compensation pool is cut 20% until the books balance.', 'you'); } else G.frozen = 0;
    if (G.debt * 0.0745 > f.rev * 0.2 && G.tenure >= 1 && !G.over) G.over = { y: G.year, why: 'Debt payments have passed a fifth of revenue. The trustees will not let a winning record cover for an insolvent department.' };
    G.rec.bestRev = Math.max(G.rec.bestRev || 0, f.rev);
    G.hist.unshift({ y: G.year, w: t.w, l: t.l, rank: t.rank, post: G.postRes, cls: t.cls, att: Math.round(f.avgAtt), rev: +f.rev.toFixed(1), net: +(f.net - G.oneoff).toFixed(1), cap: E.cap(), conf: t.conf, pres: Math.round(t.pres), coach: G.staff.HC ? G.staff.HC.n : '—', champ: G.cfp.champ, exp: +G.exp.toFixed(1), sch: me, adr: E.adRank(), cash: +G.cash.toFixed(1), debt: +G.debt.toFixed(1), xp: +f.exp.toFixed(1), gpa: G.card ? G.card.gpa : null, val: +E.value(me).toFixed(0), heis: G.heisWin && G.heisWin.mine ? 1 : 0, ct: G.cc && G.cc[t.conf] === me ? 1 : 0, shows: (G.rec.shows || 0) - (G.showsPrev || 0), cn: D.confs[t.conf].name });
    G.showsPrev = G.rec.shows || 0;
    D.schools.forEach((x) => { if (x.id === me) return; const tt = T(x.id), a = G.ads[x.id]; a.sc += tt.w + (G.cfp.seeds.includes(x.id) ? 15 : 0) + (G.cfp.champ === x.id ? 100 : 0) + (Object.values(G.cc).includes(x.id) ? 30 : 0); if (Math.random() < 0.07) G.ads[x.id] = { n: pick(D.cfirst) + ' ' + pick(D.clast), sc: Math.round(tt.pres * 1.2) }; });
    D.fcs.forEach((x) => (T(x.id).tal = clamp(T(x.id).tal + gauss() * 3, 30, 54)));
    { const gw = E.priceGoodwill(); if (gw) { G.fan *= 1 + gw; if (gw < -0.01) { G.donor = clamp(G.donor - 2, 0, 100); news('Fans are angry about ticket prices: $' + G.bud.price + ' against the $' + Math.round(E.fairPrice()) + ' they think is fair. The fan base shrinks ' + Math.round(-gw * 100) + '% and season-ticket holders are walking away.', 'you'); } else if (gw > 0) news('Affordable tickets are winning people over. The fan base grows ' + (gw * 100).toFixed(1) + '%.', 'you'); } }
    G.lastWp = t.w / Math.max(1, t.w + t.l);
    // prestige and AI talent
    D.schools.forEach((x) => { const tt = T(x.id); const ex = 3 + tt.pres * 0.07; let d = (tt.w - ex) * 0.5; if (G.cfp.seeds.includes(x.id)) d += 1.5; if (G.cfp.champ === x.id) d += 3; tt.pres = clamp(tt.pres + clamp(d, -4, 5), 5, 99); if (x.id !== me) { const target = 38 + tt.pres * 0.58; tt.tal = clamp(tt.tal + (target - tt.tal) * 0.35 + gauss() * 2.6, 38, 97); } });
    G.fan = Math.max(s.cap * 0.35, G.fan * (1 + clamp((t.w - 6) * 0.012 + (G.cfp.champ === me ? 0.04 : 0), -0.05, 0.08)));
    // roster
    const sf = G.staff, devB = (sf.ST ? (sf.ST.ov - 60) / 400 : -0.03) + (sf.PD ? (sf.PD.ov - 60) / 600 : -0.02) + (sf.HC ? (sf.HC.dev - 60) / 600 : -0.03) + G.fac.perf * 0.012 + G.fac.indoor * 0.006 + G.fac.table * 0.006 + clamp((G.bud.asst / (1 + t.pres / 14) - 1) * 0.05, -0.05, 0.05);
    const cov = E.coverage(); let grads = 0, draft = 0, xfer = 0; const keep = [];
    G.roster.forEach((p) => {
      if (p.yr >= 4) { grads++; return; }
      if (p.yr === 3 && p.ovr >= 86 && Math.random() < 0.6) { draft++; return; }
      const starter = E.starters().includes(p);
      let pr = 0.03 + Math.max(0, 1 - cov) * 0.45 * (p.ovr > 70 ? 1.3 : 0.7) + (!starter && p.yr >= 2 && p.ovr > t.tal - 6 ? 0.1 : 0) + (p.flight || 0) - G.fac.village * 0.008;
      if (Math.random() < pr) { xfer++; return; }
      p.ovr = Math.round(clamp(p.ovr + (p.pot - p.ovr) * (0.38 + devB + (starter ? 0.1 : 0)) + rnd(-1, 1.5), 40, p.pot)); p.yr++; p.out = ''; p.flight = 0; keep.push(p);
    });
    G.incoming.forEach((p) => { p.yr = Math.max(1, p.yr + 1); keep.push(p); });
    G.incoming = [];
    Object.keys(POS).forEach((pos) => { let n = keep.filter((p) => p.pos === pos).length; while (n < POS[pos][0] + 1) { keep.push(mkPlayer(pos, rnd(46, 56), 1)); n++; } });
    keep.sort((a, b) => b.ovr + b.pot * 0.3 - a.ovr - a.pot * 0.3); let cut = 0; while (keep.length > 85) { keep.pop(); cut++; }
    G.roster = keep; if (cut) news(cut + ' players are squeezed off the 85-man roster.', 'team');
    news('Roster turnover: ' + grads + ' graduate, ' + draft + ' leave early for the draft, ' + xfer + ' enter the portal.', 'team');
    // staff contracts
    Object.keys(ROLE).forEach((r) => { const c = sf[r]; if (!c) return; c.yrs--; c.age++; if (c.yrs <= 0) { c.yrs = 2; c.sal = +(c.sal * 1.08).toFixed(2); news(c.n + ' (' + ROLE[r][0] + ') is extended two years with a raise.', 'staff'); } });
    if (G.pending) E.resolvePoach(false);
    Object.keys(G.pipe).forEach((k) => (G.pipe[k] = Math.max(k === s.st ? 3 : 0, G.pipe[k] - 0.15)));
    if (t.tvs < 1 && --G.tvYears <= 0) { t.tvs = 1; news('Full conference revenue share begins.', 'conf'); }
    G.overhead *= 1.025; G.support *= 1.02;
    G.oneoff = 0; G.capex = 0; G.postRev = 0; G.warSpent = 0; G.yrs++; G.coachYears++; G.tenure = (G.tenure || 0) + 1; G.jobs = []; G.openings = []; G.applied = {};
    checkAch();
    if (G.board < 12 && G.tenure >= 2 && !G.over) { G.over = { y: G.year, why: 'The board of trustees has voted to make a change.' }; }
    G.year++; G.phase = 'offseason';
    if (G.year === 2018) news('The NCAA opens the transfer portal. Players can now leave, and arrive, every January.', 'conf');
    if (G.year === 2021) { G.bud.nil = +(G.roster.reduce((a, p) => a + askOf(p), 0) / 1000 * 0.95 / 0.75).toFixed(1); news('Name, image and likeness money is legal. You now have a player compensation pool to fund: ' + E.money(G.bud.nil) + ' to keep this roster whole.', 'conf'); }
    if (G.year === 2014) news('The BCS is gone. A selection committee now picks four teams for the first College Football Playoff.', 'conf');
    if (G.year === 2024) news('The College Football Playoff expands to 12 teams, with automatic bids for the five best conference champions.', 'conf');
    if (G.year === 1998) news('The Bowl Championship Series begins: a formula picks the top two for one title game.', 'conf');
    if (G.year === 2027) news('Conference championship games are gone. The playoff expands to 24 teams, with eight byes and two rounds on campus, and league titles go to the regular-season winner.', 'conf'); G.week = 0; G.cfp = null; G.cc = {}; G.bowls = [];
    G.sched = []; syncYear(); aiRealign(); makeSchedule(); mkDilemmas(); if (G.over && !G.over.ack) mkJobs(true); G.recruits = []; G.portal = [];
    if (E.nilOn() && G.bud.nil * (1 - G.bud.share / 100) < 0.01) G.bud.nil = 0.1;
  }
  E.ACH = [
    ['bowl', 'Bowl eligible', 'Win six games in a season.', () => G.hist[0] && G.hist[0].w >= 6],
    ['ten', 'Ten-win season', 'Win ten games in a season.', () => G.hist[0] && G.hist[0].w >= 10],
    ['conf', 'Conference champions', 'Win your conference.', () => G.ctitles >= 1],
    ['cfp', 'Playoff program', 'Reach the College Football Playoff.', () => G.cfps >= 1],
    ['natty', 'National champions', 'Win it all.', () => G.titles >= 1],
    ['three', 'Three rings', 'Win three national championships.', () => G.titles >= 3],
    ['rival3', 'Bragging rights', 'Beat your primary rival three straight times.', () => { const r = D.rivOf(G.me)[0]; return r && G.riv[r.i] && G.riv[r.i].streak >= 3; }],
    ['troph', 'Trophy room', 'Hold every one of your rivalry trophies at once.', () => { const r = D.rivOf(G.me).filter((x) => x.trophy); return r.length > 0 && r.every((x) => G.troph[x.i] === G.me); }],
    ['build', 'Master builder', 'Finish ten construction projects.', () => G.built >= 10],
    ['cap90', 'Cathedral', 'Reach 90,000 seats.', () => E.cap() >= 90000],
    ['cap110', 'Biggest house', 'Reach 110,000 seats.', () => E.cap() >= 110000],
    ['top5', 'Blue-chip factory', 'Sign a top-five recruiting class.', () => G.rec.bestClass <= 5],
    ['rev200', 'Big business', 'Reach $200M in annual revenue.', () => G.rec.bestRev >= 200],
    ['rev400', 'Richest in the land', 'Reach $400M in annual revenue.', () => G.rec.bestRev >= 400],
    ['sell', 'Tough ticket', 'Sell out 20 straight home games.', () => (G.rec.sell || 0) >= 20],
    ['dyn', 'Dynasty', 'Ten straight ten-win seasons.', () => (G.rec.tenWin || 0) >= 10],
    ['rise', 'Program builder', 'Raise prestige by 25 points.', () => T(G.me).pres - G.startPres >= 25],
    ['ten yrs', 'Institution', 'Serve ten years as athletic director.', () => G.yrs >= 10],
    ['heis', 'Heisman house', 'One of your players wins the Heisman Trophy.', () => (G.heisN || 0) >= 1],
    ['honor', 'Honor roll', 'Earn a 3.7 or better on a season report card.', () => G.card && G.card.gpa >= 3.7],
    ['val1', 'Billion-dollar brand', 'Reach a $1B program valuation.', () => E.value(G.me) >= 1000],
    ['hof', 'Hall of Fame', 'Reach a legacy score of 600.', () => E.legacy() >= 600],
    ['no1', 'Top of the profession', 'Reach No. 1 on the athletic director leaderboard.', () => E.adRank() === 1],
    ['climb', 'Moving up', 'Take a job at a bigger program.', () => G.stops.length >= 2],
  ];
  function checkAch() { E.ACH.forEach((a) => { if (!G.ach[a[0]] && a[3]()) { G.ach[a[0]] = G.year; news('Milestone reached: ' + a[1] + '.', 'title'); } }); }
  E.goalDone = () => ({ natty: G.titles >= 1, conf: G.ctitles >= 1, party: G.cfps >= 1, bowl: (G.bowlW || 0) >= 1, ranked: (G.rankFin || 0) >= 1, bigHouse: E.cap() >= 110000, rise: T(G.me).pres >= 85 && G.startPres < 60, dynasty: (G.rec.tenWin || 0) >= 10, profit: (G.rec.bestRev || 0) >= 400, trophies: !!G.ach.troph }[G.goal]);
  E.legacy = () => { const w = G.hist.reduce((a, h) => a + h.w, 0); const rw = Object.values(G.riv).reduce((a, r) => a + r.mw, 0); return Math.round(G.titles * 100 + G.ctitles * 30 + G.cfps * 15 + w + rw * 4 + G.built * 3 + (G.bank || 0) + Math.round(G.legacyBonus || 0) + Math.max(0, E.cap() - G.cap0) / 1000 + Math.max(0, T(G.me).pres - G.startPres) * 3 + Object.keys(G.ach).length * 10 - (G.redTotal || 0) * 15 + (G.black || 0) * 3 + (G.heisN || 0) * 25); };
  // Career summary for the trophy case and the end-of-career reel.
  E.eraName = (y) => (y < 1998 ? 'Bowl Alliance era' : y < 2014 ? 'BCS era' : y < 2024 ? 'Four-team playoff' : y < 2027 ? '12-team playoff' : '24-team playoff');
  E.career = () => {
    const h = G.hist.slice().reverse(), eras = [], eraOf = {}, confs = [], confOf = {};
    const era = (y) => { const n = E.eraName(y); if (!eraOf[n]) { eraOf[n] = { n, titles: [], apps: [], seasons: 0, w: 0, l: 0 }; eras.push(eraOf[n]); } return eraOf[n]; };
    let w = 0, l = 0, ten = 0, ranked = 0, top5 = 0, bowlW = 0, bowls = 0, shows = 0, best = null, ctKnown = 0;
    h.forEach((x) => { const e = era(x.y), post = x.post || ''; w += x.w; l += x.l; e.w += x.w; e.l += x.l; e.seasons++;
      if (x.w >= 10) ten++; if (x.rank <= 25) ranked++; if (x.rank <= 5) top5++; shows += x.shows || 0;
      const natl = post === 'National champions'; if (natl) e.titles.push({ y: x.y, sch: x.sch, rec: x.w + '-' + x.l });
      if (natl || /^CFP|^Lost the BCS|title game/i.test(post)) e.apps.push(x.y);
      if (/^Won /.test(post)) { bowlW++; bowls++; } else if (/^Lost /.test(post) && !/BCS title/.test(post)) bowls++;
      if (x.ct) { ctKnown++; const cn = x.cn || (D.confs[x.conf] ? D.confs[x.conf].name : x.conf); if (!confOf[cn]) { confOf[cn] = { n: cn, list: [] }; confs.push(confOf[cn]); } confOf[cn].list.push({ y: x.y, sch: x.sch }); }
      if (!best || x.w - x.l + (natl ? 20 : 0) > best.s) best = { s: x.w - x.l + (natl ? 20 : 0), y: x.y, sch: x.sch, rec: x.w + '-' + x.l, post, rank: x.rank }; });
    const riv = Object.values(G.riv || {}).reduce((a, r) => { a.w += r.mw || 0; a.l += r.ow || 0; return a; }, { w: 0, l: 0 });
    const stops = (G.stops || []).map((s) => { const hh = h.filter((x) => x.sch === s.id && x.y >= s.from && (s.to === undefined || x.y < s.to)); return { id: s.id, from: s.from, to: hh.length ? hh[hh.length - 1].y : s.from, w: hh.reduce((a, x) => a + x.w, 0), l: hh.reduce((a, x) => a + x.l, 0), n: hh.length }; });
    return { seasons: h.length, w, l, ten, ranked, top5, bowlW, bowls, best, eras, confs, ctOther: Math.max(0, G.ctitles - ctKnown), titles: G.titles, ctitles: G.ctitles, cfps: G.cfps, heis: G.heisList || [], shows: Math.max(shows, G.rec.shows || 0), riv, stops, built: G.built, maxAtt: G.rec.maxAtt || 0, cap: E.cap(), legacy: E.legacy(), tier: E.legacyTier(E.legacy()), rank: E.adRank(), from: h.length ? h[0].y : G.year, to: h.length ? h[h.length - 1].y : G.year };
  };
  // "If the season ended today": the same selection rules Selection Day uses, run on the current rankings.
  E.picture = () => { const order = E.top(D.schools.length), size = E.cfpSize(G.year), me = G.me;
    const champs = D.confOrder.filter((c) => c !== 'IND').map((c) => (G.cc && G.cc[c] && G.phase !== 'season') ? G.cc[c] : E.standings(c)[0]).filter(Boolean);
    const auto = size >= 12 ? order.filter((id) => champs.includes(id)).slice(0, 5) : [];
    const field = size >= 12 ? order.slice(0, size).filter((id) => !auto.includes(id)).slice(0, size - auto.length).concat(auto).sort((a, b) => T(a).rank - T(b).rank) : order.slice(0, size);
    const out = order.filter((id) => !field.includes(id)).slice(0, 6), si = field.indexOf(me), oi = out.indexOf(me);
    const bubble = field.length ? T(field.filter((id) => !auto.includes(id) || size < 12).slice(-1)[0] || field[field.length - 1]).rank : size;
    return { size, field, auto, out, seed: si + 1, outPos: oi + 1, bubble, rank: T(me).rank, real: !!(G.cfp && G.cfp.rounds) }; };
  E.outlook = () => { const t = T(G.me), left = E.myGames().filter((g) => !g.done && !g.post), c = t.conf, st = c === 'IND' ? [] : E.standings(c), lead = st.length ? T(st[0]) : null;
    return { w: t.w, l: t.l, proj: t.w + left.reduce((a, g) => a + E.winProb(g), 0), exp: G.exp || 0, left: left.length, need: Math.max(0, 6 - t.w), place: st.indexOf(G.me) + 1, of: st.length, gb: lead ? ((lead.cw - t.cw) + (t.cl - lead.cl)) / 2 : 0, confLeft: left.filter((g) => g.conf).length, hist: G.rkHist || [] }; };
  E.legacyTier = (n) => (n >= 1000 ? 'Name on the building' : n >= 600 ? 'Hall of Fame AD' : n >= 300 ? 'Program builder' : n >= 150 ? 'Respected administrator' : n >= 60 ? 'Getting established' : 'New in the chair');

  E.advance = () => {
    if (G.over && !G.over.ack) return;
    if (G.phase === 'offseason') { Object.keys(ROLE).forEach((r) => { if (!G.staff[r]) { G.staff[r] = mkCoach(r, r === 'HC' ? 52 : 50, ''); G.staff[r].sal = salOf(r, 50); G.staff[r].yrs = 1; news('No ' + ROLE[r][0] + ' was hired. ' + G.staff[r].n + ' takes the job on an interim basis.', 'staff'); } }); projTick(6); G.phase = 'preseason'; }
    else if (G.phase === 'preseason') { preseason(); projTick(1); G.phase = 'season'; G.week = 0; }
    else if (G.phase === 'season') { G.roster.forEach((p) => { if (p.until !== undefined && G.week >= p.until) { p.out = ''; delete p.until; } }); playWeek(G.week); heisTick(G.week); recruitTick(G.week); projTick(0.25); G.week++; G.story = null; if (G.week > 13) { if (E.anyCCG()) { G.phase = 'ccg'; ccgSetup(); } else { G.roster.forEach((p) => { if (p.until !== undefined) { p.out = ''; delete p.until; } }); confChamps(); heisAward(); projTick(0.25); anStep(); } } }
    else if (G.phase === 'an') { const ag = G.sched.find((x) => x.an && !x.done); if (ag) anPlay(ag); G.phase = 'post'; }
    else if (G.phase === 'ccg') { G.story = null; G.roster.forEach((p) => { if (p.until !== undefined) { p.out = ''; delete p.until; } }); confChamps(); heisAward(); projTick(0.25); anStep(); }
    else if (G.phase === 'post') { if (postseason()) { projTick(1.25); G.phase = 'carousel'; } }
    else if (G.phase === 'carousel') closeYear();
  };
  // Scenarios run on a clock: finish the goal inside the window for silver, in half the time for gold.
  E.scenSet = (name, n, diff) => { G.scen = { name, n, diff, start: G.year, by: G.year + n - 1, res: null }; };
  E.scenLeft = () => (G.scen ? G.scen.by - G.year + (G.phase === 'carousel' ? 0 : 1) : 0);
  E.scenCheck = () => { const sc = G.scen; if (!sc || sc.res) return; if (E.goalDone()) { const used = G.year - sc.start + 1; sc.res = used <= Math.ceil(sc.n / 2) ? 'gold' : 'silver'; sc.used = used; G.legacyBonus = (G.legacyBonus || 0) + (sc.res === 'gold' ? 60 : 35) * (0.6 + sc.diff * 0.2); news('Scenario complete: ' + sc.name + ', in ' + used + ' season' + (used > 1 ? 's' : '') + '.', 'title'); } else if (G.phase === 'carousel' && G.year >= sc.by) { sc.res = 'fail'; sc.used = sc.n; news('Scenario failed: ' + sc.name + '. The window closed after ' + sc.by + '.', 'you'); } };
  { const adv0 = E.advance; E.advance = () => { adv0(); if (G) E.scenCheck(); }; }
  E.nextLabel = () => ({ an: 'Play the Army–Navy Game', offseason: 'Open fall camp', preseason: 'Kick off the season', season: 'Play week ' + (G.week + 1), ccg: (() => { const c = T(G.me).conf, n = D.confs[c].name; if (c === 'IND') return 'Sim championship week'; if (!E.hasCCG(c)) return 'Sim title week: no ' + n + ' title game'; return E.standings(c).slice(0, 2).includes(G.me) ? 'Play the ' + n + ' Championship' : 'Sim title week: you missed the ' + n + ' game'; })(), post: (() => { if (!G.cfp || !G.cfp.rounds) return 'Go to Selection Day'; if (G.bowlPairs && !G.cfp.alive) { const mb = G.bowlPairs.find((p) => p[0] === G.me || p[1] === G.me); return mb ? 'Play the ' + mb[2] : 'Sim the bowls and playoff'; } const r = G.cfp.rounds[G.cfp.round]; return !r ? 'Finish the postseason' : r.m.length === 1 ? 'Play for the national title' : 'Play the ' + r.name.toLowerCase(); })(), carousel: 'Close the books on ' + G.year }[G.phase]);
  E.myNext = () => E.myGames().find((g) => !g.done);
  E.simTo = (what) => {
    let n = 0;
    while (n++ < 40) {
      if (G.over && !G.over.ack) break;
      if (G.story) E.storyPick(1);
      if (G.heisCele) E.heisPick(1);
      if (what === 'season' && G.phase !== 'season' && G.phase !== 'preseason' && G.phase !== 'offseason') break;
      if (what === 'year' && G.phase === 'carousel') break;
      if (what === 'home' || what === 'rival') { const nx = G.phase === 'season' && G.sched.find((g) => g.w === G.week && (g.h === G.me || g.a === G.me)); if (nx && n > 1 && (what === 'home' ? nx.h === G.me : nx.riv >= 0)) break; if (G.phase !== 'season' && n > 1) break; }
      E.advance();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
