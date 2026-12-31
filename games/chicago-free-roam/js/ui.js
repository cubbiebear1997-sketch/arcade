'use strict';
/* ============================================================
   UI — HUD, toasts, phone menus, city map, minimap, minigames.
   ============================================================ */
const $ = id => document.getElementById(id);
const fmt = n => (n < 0 ? '−$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const fmtK = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(n >= 1e7 ? 1 : 2) + 'M' : n >= 1e4 ? '$' + Math.round(n / 1e3) + 'K' : fmt(n);
const MS = .4, MX0 = -3500, MX1 = 1700, MY0 = -1750, MY1 = 10950, mapX = x => (x - MX0) * MS, mapY = y => (MY1 - y) * MS;
let BASE = null, toastT = 0, OPEN = null, TAB = 'work';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MDAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function dateStr() { let d = G.doy % 365, m = 0; while (d >= MDAYS[m]) { d -= MDAYS[m]; m++; } return MONTHS[m] + ' ' + (d + 1); }
function clockStr() { const h = Math.floor(G.t / 60), m = Math.floor(G.t % 60); return ((h + 11) % 12 + 1) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); }
function tempF() { const b = { winter: 24, spring: 55, summer: 81, autumn: 57 }[season()]; return Math.round(b + SIM.sunAlt * 9 - WX.cloud * 5 - WX.lake * 4); }
function toast(msg, kind) { const t = $('toast'); t.textContent = msg; t.className = 'glass show ' + (kind || ''); clearTimeout(toastT); toastT = setTimeout(() => t.className = 'glass', 4600); }
function banner(big, small) { const b = $('banner'); b.innerHTML = '<b>' + big + '</b><span>' + (small || '') + '</span>'; b.className = 'glass show'; setTimeout(() => b.className = 'glass', 3800); }

/* ---------- base map bitmap (shared by minimap and city map) ---------- */
function drawBaseMap() {
  BASE = cv((MX1 - MX0) * MS, (MY1 - MY0) * MS); const g = BASE.getContext('2d'), W = BASE.width, H = BASE.height;
  const poly = (pts, fill) => { g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(mapX(p[0]), mapY(p[1])) : g.moveTo(mapX(p[0]), mapY(p[1]))); g.closePath(); g.fillStyle = fill; g.fill(); };
  g.fillStyle = '#a9cfe6'; g.fillRect(0, 0, W, H);
  const land = [[MX0, MY0], [shoreX(MY0), MY0]]; for (const s of SHORE) land.push([s[1], s[0]]); land.push([shoreX(MY1), MY1], [MX0, MY1]); poly(land, '#f0ebdf');
  LANDX.forEach((r, k) => poly(rectPts(r), k < 2 ? '#e6e0d2' : '#c4ddb1'));
  const lp = []; for (let y = 1600; y <= 5700; y += 50) lp.push([lpWest(y), y]); for (let y = 5700; y >= 1600; y -= 50) lp.push([shoreX(y), y]); poly(lp, '#c4ddb1');
  for (const p of PARKS) { const ex = y => Math.min(p.x1, shoreX(y)), pts = [[p.x0, p.y0]]; for (let y = p.y0; y < p.y1; y += 50) pts.push([ex(y), y]); pts.push([ex(p.y1), p.y1], [p.x0, p.y1]); poly(pts, '#c4ddb1'); }
  for (const b of BEACHES) { const pts = []; for (let y = b[0]; y <= b[1]; y += 15) pts.push([shoreX(y) - 26, y]); for (let y = b[1]; y >= b[0]; y -= 15) pts.push([shoreX(y), y]); poly(pts, '#ecdcab'); }
  g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#a9cfe6';
  for (const R of RIVERS) { g.lineWidth = R.hw * 2 * MS; g.beginPath(); R.P.p.forEach((p, k) => k ? g.lineTo(mapX(p[0]), mapY(p[1])) : g.moveTo(mapX(p[0]), mapY(p[1]))); g.stroke(); }
  for (const z of ZONES) poly(rectPts(z), z.id === 'yard' ? '#d5d0c6' : '#dcc9a8');
  g.lineCap = 'butt';
  const roads = (f, col, extra) => { g.strokeStyle = col; for (const axis of ['ns', 'ew']) for (const l of LINES[axis]) { if (!f(l)) continue; g.lineWidth = l.w * MS + extra; for (const s of l.segs) { g.beginPath(); if (axis === 'ns') { g.moveTo(mapX(l.c), mapY(s[0])); g.lineTo(mapX(l.c), mapY(s[1])); } else { g.moveTo(mapX(s[0]), mapY(l.c)); g.lineTo(mapX(s[1]), mapY(l.c)); } g.stroke(); } } };
  roads(l => !l.major, '#ffffff', -1.5); roads(l => l.major && !l.exp, '#d9b65c', 1); roads(l => l.major && !l.exp, '#fbe29a', -1); roads(l => l.exp, '#c9742a', 1); roads(l => l.exp, '#f3a85c', -1.5);
  for (const pass of [0, 1]) for (const d of DIAG) { g.strokeStyle = d.exp ? (pass ? '#f3a85c' : '#c9742a') : (pass ? '#fbe29a' : '#d9b65c'); g.lineWidth = d.w * MS + (pass ? -1.5 : 1); g.lineJoin = 'round'; g.beginPath(); d.p.forEach((p, k) => k ? g.lineTo(mapX(p[0]), mapY(p[1])) : g.moveTo(mapX(p[0]), mapY(p[1]))); g.stroke(); }
  for (const T of TRANSIT) { g.strokeStyle = T.css; g.lineWidth = T.heavy ? 2 : 2.6; g.setLineDash(T.heavy ? [6, 3] : []); g.beginPath(); T.pts.concat(T.loopPts || []).forEach((p, k) => k ? g.lineTo(mapX(p[0]), mapY(p[1])) : g.moveTo(mapX(p[0]), mapY(p[1]))); g.stroke(); g.setLineDash([]); }
}

/* ---------- HUD ---------- */
const STAR = '<svg viewBox="-10 -10 20 20"><polygon points="0,-9 2.6,-4.5 7.8,-4.5 5.2,0 7.8,4.5 2.6,4.5 0,9 -2.6,4.5 -7.8,4.5 -5.2,0 -7.8,-4.5 -2.6,-4.5"/></svg>';
function locText(pax, pay) {
  if (P.mode === 'train') return RIDE.tr.T.n; const rd = roadAt(pax, pay), hd = hoodAt(pax, pay).n;
  if (isLake(pax, pay)) return 'Lake Michigan'; if (isRiver(pax, pay) && !rd) return 'Chicago River';
  if (rd) return rd.name + ' · ' + hd; for (const p of PARKS) if (inRect(p, pax, pay)) return p.n; if (pay >= 1600 && pax > lpWest(pay)) return 'Lincoln Park'; return hd;
}
function updateHUD() {
  const pax = P.x / S, pay = -P.z / S;
  $('money').textContent = fmt(G.money); $('nw').textContent = 'Net worth ' + fmtK(netWorth());
  $('clock').textContent = clockStr(); $('date').textContent = dateStr() + ' · Day ' + G.day; $('wx').textContent = WXN[WX.cur] + ' · ' + tempF() + '°F';
  $('loc').textContent = locText(pax, pay); $('en').style.width = G.energy + '%'; $('en').className = G.energy < 20 ? 'low' : '';
  const v = P.veh; $('spd').classList.toggle('hidden', !v); if (v) { $('mph').textContent = Math.round(v.speed * 2.237 * (v.t.kind === 'boat' ? .87 : 1)); $('unit').textContent = v.t.kind === 'boat' ? 'KNOTS' : 'MPH'; $('grip').textContent = v.t.kind === 'boat' ? '' : SIM.grip < .6 ? 'SNOW · LOW GRIP' : SIM.grip < .85 ? 'WET ROAD' : ''; }
  const st = $('stars').children; let next = null; STARS.forEach((s, k) => { st[k].classList.toggle('on', !!G.stars[k]); if (!G.stars[k] && !next) next = s; }); $('goal').textContent = next ? 'Next star: ' + next.d : 'All four stars earned. The city is yours.';
  $('gd').classList.toggle('hidden', !isGameDay()); if (isGameDay()) $('gd').textContent = gameDayActive() ? 'GAME DAY · Wrigleyville is packed' : 'GAME DAY · first pitch 1:20 PM';
  const pr = $('prompt'); if (CTX) { pr.innerHTML = (CTX.key ? '<kbd>' + CTX.key + '</kbd>' : '') + CTX.text + (CTX.alt ? ' &nbsp; <kbd>F</kbd>Get out' : ''); pr.className = 'glass show'; } else pr.className = 'glass';
  const jb = $('job'); let h = '';
  if (MIS) h = '<b>' + MIS.m.n + '</b><span>' + (MIS.m.any ? MIS.got.size + ' of ' + MIS.m.cps.length + ' landmarks' : 'Checkpoint ' + (MIS.idx + 1) + ' of ' + MIS.m.cps.length) + '</span><em>' + Math.ceil(MIS.left) + 's</em>';
  else if (JOB) h = '<b>' + ({ ride: 'Rideshare', courier: 'Courier', water: 'Water taxi' })[JOB.kind] + ' · ' + (JOB.stage ? 'drop off' : 'pick up') + '</b><span>' + JOB.tg.n + '</span><em>' + Math.round(JOB.dist || 0) + ' m' + (JOB.stage ? ' · $' + JOB.pay : '') + '</em>';
  else if (WAY && WAY.r) h = '<b>GPS</b><span>' + WAY.name + '</span><em>' + (WAY.r.len > 1000 ? (WAY.r.len / 1000).toFixed(1) + ' km' : Math.round(WAY.r.len) + ' m') + '</em>';
  jb.innerHTML = h; jb.className = h ? 'glass show' : 'glass';
  drawMini(pax, pay);
}
function drawMini(pax, pay) {
  const c = $('mini'), g = c.getContext('2d'), W = c.width, span = P.veh && P.veh.speed > 14 ? 620 : 420, k = W / span, sx = x => (x - pax) * k + W / 2, sy = y => (pay - y) * k + W / 2;
  g.fillStyle = '#a9cfe6'; g.fillRect(0, 0, W, W); g.drawImage(BASE, mapX(pax - span / 2), mapY(pay + span / 2), span * MS, span * MS, 0, 0, W, W);
  if (WAY && WAY.r) { g.strokeStyle = '#0a84ff'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); WAY.r.path.forEach((p, i) => i ? g.lineTo(sx(p[0]), sy(p[1])) : g.moveTo(sx(p[0]), sy(p[1]))); g.stroke(); const ex = clamp(sx(WAY.x), 8, W - 8), ey = clamp(sy(WAY.y), 8, W - 8); g.fillStyle = '#e4002b'; g.beginPath(); g.arc(ex, ey, 6, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
  for (const m of MARKS) { const x = sx(m.X / S), y = sy(-m.Z / S); if (x < 0 || y < 0 || x > W || y > W) continue; g.fillStyle = m.kind === 'station' ? m.ref.line.css : '#' + MCOL[m.kind].toString(16).padStart(6, '0'); g.strokeStyle = '#0b1626'; g.lineWidth = 1.2; g.beginPath(); if (m.kind === 'station') g.rect(x - 3.5, y - 3.5, 7, 7); else g.arc(x, y, 3.6, 0, 7); g.fill(); g.stroke(); }
  if (MIS) MIS.m.cps.forEach((cp, i) => { if (MIS.m.any ? MIS.got.has(i) : i !== MIS.idx) return; const x = clamp(sx(cp[0]), 8, W - 8), y = clamp(sy(cp[1]), 8, W - 8); g.strokeStyle = '#ff9d00'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 7, 0, 7); g.stroke(); });
  for (const tr of TRAINS) { const p = tr.cars[0].position, x = sx(p.x / S), y = sy(-p.z / S); if (x < 0 || y < 0 || x > W || y > W) continue; g.fillStyle = tr.T.css; g.fillRect(x - 4, y - 4, 8, 8); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.strokeRect(x - 4, y - 4, 8, 8); }
  for (const v of VEH) if (v.owned && v !== P.veh) { const x = sx(v.x / S), y = sy(-v.z / S); g.fillStyle = '#0b1626'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = '#41b6e6'; g.fillRect(x - 2, y - 2, 4, 4); }
  g.save(); g.translate(W / 2, W / 2); g.rotate(Math.PI - P.yaw); g.fillStyle = '#e4002b'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.5); g.lineTo(-6.5, 7); g.closePath(); g.fill(); g.stroke(); g.restore();
  g.fillStyle = 'rgba(11,22,38,.8)'; g.font = '700 11px Figtree, sans-serif'; g.fillText('N', W / 2 - 4, 12);
}

/* ---------- overlays ---------- */
function openOv(id) { closeOv(); OPEN = id; PAUSE = true; $(id).classList.remove('hidden'); for (const k in KEYS) KEYS[k] = false; }
function closeOv() { if (OPEN) { $(OPEN).classList.add('hidden'); OPEN = null; PAUSE = false; save(); last = performance.now(); } }
function modal(title, html, btns) {
  $('mtitle').textContent = title; $('mbody').innerHTML = html; const bb = $('mbtns'); bb.innerHTML = '';
  (btns || [{ t: 'Close' }]).forEach((b, i) => { const e = document.createElement('button'); e.innerHTML = (i < 9 ? '<kbd>' + (i + 1) + '</kbd>' : '') + b.t; e.disabled = !!b.off; if (b.primary) e.className = 'primary'; e.onclick = () => { if (!b.keep) closeOv(); if (b.fn) b.fn(); }; bb.appendChild(e); });
  openOv('modal');
}
function uiKey(c) {
  if (OPEN === 'golf') { if (c === 'Escape') endGolf(true); return; }
  if (EARTH.on && !OPEN) { if (c === 'KeyB' || c === 'Escape') toggleEarth(); else if (c === 'KeyT') earthJump(); else if (c === 'KeyM') openMap(); return; }
  if (c === 'Escape') { OPEN ? closeOv() : openPhone(); return; }
  if (c === 'Tab') { OPEN === 'phone' ? closeOv() : openPhone(); return; }
  if (c === 'KeyM') { OPEN === 'mapov' ? closeOv() : openMap(); return; }
  if (OPEN === 'phone' && /^Digit[1-8]$/.test(c)) { showTab(TABS[+c[5] - 1].id); return; }
  if (OPEN === 'modal' && /^Digit[1-9]$/.test(c)) { const b = $('mbtns').children[+c[5] - 1]; if (b && !b.disabled) b.click(); return; }
  if (OPEN) return;
  if (c === 'KeyF') { CTX = findContext(); if (CTX && CTX.alt) CTX.alt(); else interact(); CTX = findContext(); }
  else if (c === 'KeyE') { CTX = findContext(); if (CTX && CTX.key === 'E') CTX.act(); }
  else if (c === 'KeyV') { CAM.fp = !CAM.fp; CAM.look = 0; if (!CAM.fp) P.mesh.visible = P.mode === 'foot' || (P.veh && !!P.veh.t.kind); toast(CAM.fp ? 'First-person camera' : 'Third-person camera', ''); }
  else if (c === 'KeyB') toggleEarth(); else if (c === 'KeyJ') toggleJob(); else if (c === 'KeyG') deliver(G.active); else if (c === 'KeyR') unstick();
}
function unstick() { const n = nearestNode(P.x / S, -P.z / S); if (!n || P.mode === 'train' || P.mode === 'wait') return; if (P.veh && P.veh.t.kind === 'boat') return; const X = (n.x + 3) * S, Zw = -(n.y + 3) * S; if (P.veh) { P.veh.x = X; P.veh.z = Zw; P.veh.vx = P.veh.vz = 0; } P.x = X; P.z = Zw; toast('Back on the street.', ''); }
function deliver(type) {
  if (P.mode !== 'foot') { toast('Step out first, then call for your ride', 'bad'); return; }
  const t = VT[type]; let X, Zw, ok = false;
  if (t.kind === 'boat') { for (let r = 6; r < 70 && !ok; r += 6) for (let a = 0; a < 16; a++) { X = P.x + Math.cos(a * .3927) * r; Zw = P.z + Math.sin(a * .3927) * r; if (isWater(X / S, -Zw / S, true) && isWater((X + 5) / S, -Zw / S, true) && isWater((X - 5) / S, -Zw / S, true)) { ok = true; break; } } if (!ok) { toast('Walk to the water’s edge to launch your boat', 'bad'); return; } }
  else { const n = nearestNode(P.x / S, -P.z / S); if (!n) return; X = (n.x + 2.6) * S; Zw = -(n.y + 14) * S; }
  let v = VEH.find(q => q.owned && q.type === type); if (!v) v = spawnVeh(type, X, Zw, Math.PI, true); v.x = X; v.z = Zw; v.vx = v.vz = 0; G.active = type; syncVeh(v);
  toast('Your ' + t.n + ' is waiting ' + Math.round(Math.hypot(X - P.x, Zw - P.z)) + ' m away (blue square on the minimap).', 'good');
}

/* ---------- interactions with places ---------- */
function useMark(m) {
  const r = m.ref, h = G.t / 60;
  switch (m.kind) {
    case 'station': { if (!pay(r.line.heavy ? 5 : 2.5)) return; RIDE = { st: r, tr: null }; summonTrain(r); setMode('wait'); P.mesh.visible = false; toast('Fare paid. A ' + r.line.n + ' train is pulling in.', ''); break; }
    case 'food': case 'bar': { if (!pay(r.cost)) return; G.energy = Math.min(100, G.energy + r.en); advance(m.kind === 'bar' ? 40 : 25); toast((m.kind === 'bar' ? 'A cold one at ' : 'A good meal at ') + r.n + '. Energy +' + r.en, 'good'); break; }
    case 'store': modal(r.n, '<p>Gear for getting around the city.</p>', [{ t: 'City bike · $450', off: G.cars.includes('bike'), fn: () => buyVeh('bike') }, { t: 'Lakefront picnic basket · $20 (energy +50)', fn: () => { if (pay(20)) { G.energy = Math.min(100, G.energy + 50); toast('Picnic packed and eaten.', 'good'); } } }, { t: 'Leave' }]); break;
    case 'office': workShift(); break;
    case 'dealer': openPhone('gar'); break;
    case 'garage': modal(r.n, '<p>Pull any vehicle you own out of storage here. Parking is $12.</p>', G.cars.filter(c => VT[c].kind !== 'boat').map(c => ({ t: VT[c].n, fn: () => { if (!pay(12)) return; let v = VEH.find(q => q.owned && q.type === c); if (!v) v = spawnVeh(c, 0, 0, 0, true); v.x = m.X + 2.5; v.z = m.Z + 2.5; v.vx = v.vz = 0; G.active = c; toast(VT[c].n + ' is at the curb.', 'good'); } })).concat([{ t: 'Leave' }])); break;
    case 'boat': { const X = r.w[0] * S, Zw = -r.w[1] * S, go = (type, own) => { let v = own ? VEH.find(q => q.owned && q.type === type) : null; if (!v) { v = spawnVeh(type, X, Zw, Math.PI / 2, own); v.rental = !own; } v.x = X; v.z = Zw; v.vx = v.vz = 0; enterVeh(v); };
      modal(r.n, '<p>Lake Michigan and the river are open water. Press <kbd>J</kbd> aboard to run water-taxi fares.</p>', [{ t: 'Rent a harbor skiff · $60', fn: () => { if (pay(60)) go('skiff', false); } }].concat(G.cars.filter(c => VT[c].kind === 'boat').map(c => ({ t: 'Launch your ' + VT[c].n, fn: () => go(c, true) }))).concat([{ t: 'Not now' }])); break; }
    case 'bikes': { if (!pay(3)) return; const v = spawnVeh('bike', P.x, P.z, P.yaw, false); v.rental = true; enterVeh(v); break; }
    case 'golf': if (pay(60)) startGolf(); break;
    case 'game': ballgame(); break;
    case 'prop': if (G.props[r.id]) { const night = h >= 20 || h < 6; modal(r.n, '<p>' + (G.home === r.id ? 'Home sweet home.' : 'One of your properties.') + ' Resting restores energy and saves the game.</p>', [{ t: night ? 'Sleep until 7:00 AM' : 'Nap for two hours', primary: 1, fn: () => { advance(night ? ((7 * 60 - G.t + 1440) % 1440) : 120); G.energy = night ? 100 : Math.min(100, G.energy + 35); save(); toast(night ? 'Good morning, Chicago.' : 'Rested.', 'good'); } }, { t: 'Manage property', fn: () => openPhone('re') }, { t: 'Leave' }]); } else openPhone('re'); break;
    case 'biz': openPhone('biz'); break;
    case 'mission': startMission(r); break;
  }
}
const TITLES = ['Analyst', 'Associate', 'Vice President', 'Director', 'Managing Director'], TSHIFT = [0, 3, 8, 15, 25];
const jobLevel = () => { let l = 0; TSHIFT.forEach((t, k) => { if (G.shifts >= t) l = k; }); return l; };
function workShift() {
  const h = G.t / 60, l = jobLevel(), wage = Math.round(650 * (1 + .7 * l));
  if (G.workedDay === G.day) return toast('You already worked today. The office reopens tomorrow.', 'bad');
  if (h < 7 || h > 17) return toast('The office takes shifts between 7 AM and 5 PM.', 'bad');
  if (G.energy < 35) return toast('Too tired to work. Eat something first.', 'bad');
  G.workedDay = G.day; G.shifts++; G.energy -= 30; advance(240); earn(wage, 'Shift as ' + TITLES[l]); if (jobLevel() > l) banner('Promoted', TITLES[jobLevel()] + ' · $' + Math.round(650 * (1 + .7 * jobLevel())) + ' a shift');
}
function buyVeh(type) { const t = VT[type]; if (G.cars.includes(type)) return; if (!pay(t.price)) return; G.cars.push(type); G.active = type; banner('New ' + (t.kind === 'boat' ? 'boat' : t.kind === 'bike' ? 'bike' : 'car'), t.n); checkStars(); if (OPEN === 'phone') showTab(TAB); else if (t.kind !== 'boat') deliver(type); }

/* ---------- phone ---------- */
const TABS = [{ id: 'work', n: 'Work' }, { id: 're', n: 'Real estate' }, { id: 'biz', n: 'Businesses' }, { id: 'mkt', n: 'Markets' }, { id: 'gar', n: 'Garage' }, { id: 'led', n: 'Ledger' }, { id: 'city', n: 'Free roam' }, { id: 'help', n: 'Controls' }];
function openPhone(tab) { openOv('phone'); showTab(tab || TAB); }
function showTab(id) {
  TAB = id; $('tabs').innerHTML = TABS.map((t, k) => '<button data-a="tab" data-v="' + t.id + '" class="' + (t.id === id ? 'on' : '') + '"><kbd>' + (k + 1) + '</kbd>' + t.n + '</button>').join('');
  $('pcash').textContent = fmt(G.money) + ' cash · ' + fmtK(netWorth()) + ' net worth'; $('pbody').innerHTML = RENDER[id](); $('pbody').scrollTop = 0;
}
const btn = (label, a, v, off, cls) => '<button data-a="' + a + '" data-v="' + v + '"' + (off ? ' disabled' : '') + (cls ? ' class="' + cls + '"' : '') + '>' + label + '</button>';
const wayBtn = (p, n) => p ? btn('Set GPS', 'way', p[0] + ',' + p[1] + ',' + n.replace(/,/g, '')) : '';
const RENDER = {
  work() {
    const l = jobLevel();
    return '<h3>Pick up work</h3><div class="card"><b>Gig driving</b><p>In any car press <kbd>J</kbd> for rideshare fares. On a bike, <kbd>J</kbd> runs courier orders. In a boat, water-taxi calls. Rain, snow, rush hour and game days pay surge rates.</p><p class="dim">' + G.stats.fares + ' jobs completed</p></div>'
      + '<div class="card"><b>LaSalle Tower Offices · ' + TITLES[l] + '</b><p>One four-hour shift a day between 7 AM and 5 PM pays ' + fmt(650 * (1 + .7 * l)) + '. ' + (l < 4 ? (TSHIFT[l + 1] - G.shifts) + ' more shifts to ' + TITLES[l + 1] + '.' : 'Top of the ladder.') + '</p>' + wayBtn(POIS.find(p => p.t === 'office').p, 'LaSalle Tower Offices') + '</div>'
      + '<h3>Missions</h3>' + MISSIONS.map(m => '<div class="card"><b>' + m.n + '</b><em>' + fmt(m.pay) + '</em><p>' + m.d + '</p><p class="dim">' + (m.need ? 'Needs a ' + m.need : 'Any way you like') + ' · ' + m.time + ' s' + (G.misDay[m.id] === G.day ? ' · done today' : '') + '</p>' + wayBtn(m.start, m.n) + '</div>').join('');
  },
  re() {
    return '<h3>Chicago listings</h3>' + PROPS.map(p => {
      const o = G.props[p.id]; if (p.locked) return '<div class="card lock"><b>' + p.n + '</b><em>' + fmtK(p.price) + '</em><p>' + p.locked + '.</p></div>';
      if (!o) return '<div class="card"><b>' + p.n + '</b><em>' + fmtK(p.price) + '</em><p>' + p.hood + ' · rents for about ' + fmt(propDaily(p, {})) + ' a day' + (p.start && G.home === 'studio' ? ' · you rent this one for $250 a day' : '') + '</p>' + btn('Buy', 'buyProp', p.id, G.money < p.price, 'primary') + wayBtn(p.p, p.n) + '</div>';
      const fc = Math.round(p.price * (o.tier ? .09 : .05)), rc = Math.round(p.price * .08);
      return '<div class="card own"><b>' + p.n + '</b><em>' + fmtK(propVal(p, o)) + '</em><p>' + (G.home === p.id ? 'You live here' : 'Rented out · ' + fmt(propDaily(p, o)) + ' a day') + ' · ' + ['unfurnished', 'furnished', 'designer interior'][o.tier || 0] + ' · ' + (o.reno || 0) + '/3 renovations</p>'
        + btn(G.home === p.id ? 'Home' : 'Move in', 'home', p.id, G.home === p.id) + btn(['Furnish', 'Designer interior', 'Fully furnished'][o.tier || 0] + ((o.tier || 0) < 2 ? ' · ' + fmtK(fc) : ''), 'furnish', p.id, (o.tier || 0) >= 2 || G.money < fc) + btn('Renovate' + ((o.reno || 0) < 3 ? ' · ' + fmtK(rc) : ''), 'reno', p.id, (o.reno || 0) >= 3 || G.money < rc) + btn('Sell · ' + fmtK(propVal(p, o) * .94), 'sellProp', p.id) + wayBtn(p.p, p.n) + '</div>';
    }).join('');
  },
  biz() {
    return '<h3>Businesses for sale</h3>' + BIZ.map(b => {
      const o = G.biz[b.id]; if (!o) return '<div class="card"><b>' + b.n + '</b><em>' + fmtK(b.price) + '</em><p>' + b.where + ' · earns about ' + fmt(b.inc) + ' a day' + (b.game ? ' · booms on game days' : '') + (b.summer ? ' · seasonal' : '') + '</p>' + btn('Buy', 'buyBiz', b.id, G.money < b.price, 'primary') + wayBtn(b.p, b.n) + '</div>';
      const uc = Math.round(b.price * .4 * o.lvl);
      return '<div class="card own"><b>' + b.n + '</b><em>' + fmt(bizDaily(b, o)) + ' / day</em><p>' + b.where + ' · level ' + o.lvl + ' of 3 · worth ' + fmtK(bizVal(b, o)) + '</p>' + btn('Expand' + (o.lvl < 3 ? ' · ' + fmtK(uc) : ''), 'upBiz', b.id, o.lvl >= 3 || G.money < uc) + btn('Sell · ' + fmtK(bizVal(b, o) * .9), 'sellBiz', b.id) + wayBtn(b.p, b.n) + '</div>';
    }).join('');
  },
  mkt() {
    return '<h3>Chicago exchange</h3><p class="dim">Prices move every game hour. All companies are fictional.</p><table><tr><th>Ticker</th><th>Price</th><th>Day</th><th>You hold</th><th></th></tr>' + STOCKS.map(s => {
      const p = G.prices[s.s], h = G.hist[s.s], o = G.stocks[s.s], lo = Math.min(...h), hi = Math.max(...h), pts = h.map((v, i) => (i * 80 / Math.max(1, h.length - 1)).toFixed(1) + ',' + (22 - (v - lo) / (hi - lo || 1) * 20).toFixed(1)).join(' '), ch = (p / h[Math.max(0, h.length - 24)] - 1) * 100;
      return '<tr><td><b>' + s.s + '</b><br><span class="dim">' + s.n + '</span></td><td>$' + p.toFixed(2) + '<br><svg class="spark" viewBox="0 0 80 24"><polyline points="' + pts + '"/></svg></td><td class="' + (ch >= 0 ? 'up' : 'dn') + '">' + (ch >= 0 ? '+' : '') + ch.toFixed(1) + '%</td><td>' + (o ? o.n + ' sh<br><span class="dim">' + fmt(o.n * p) + '</span>' : '—') + '</td><td>' + btn('Buy 10', 'buy', s.s + ',10', G.money < p * 10) + btn('Buy 100', 'buy', s.s + ',100', G.money < p * 100) + btn('Sell all', 'sell', s.s, !o) + '</td></tr>';
    }).join('') + '</table>';
  },
  gar() {
    return '<h3>Your garage · ' + G.cars.length + ' vehicles</h3>' + G.cars.map(c => '<div class="card own"><b>' + VT[c].n + '</b><em>' + Math.round(VT[c].vmax * 2.237) + (VT[c].kind === 'boat' ? ' kn' : ' mph') + '</em><p>' + (VT[c].kind === 'boat' ? 'Launch from any harbor, or call it at the water’s edge.' : 'Press <kbd>G</kbd> any time on foot to have your active vehicle brought round.') + '</p>' + btn(G.active === c ? 'Active · bring it here' : 'Make active and bring here', 'deliver', c) + '</div>').join('')
      + '<h3>Clark Street Motors</h3>' + Object.keys(VT).filter(k => !VT[k].hide && !G.cars.includes(k)).map(k => '<div class="card"><b>' + VT[k].n + '</b><em>' + fmtK(VT[k].price) + '</em><p>Top speed ' + Math.round(VT[k].vmax * 2.237) + (VT[k].kind === 'boat' ? ' knots' : ' mph') + ' · ' + (VT[k].kind || 'car') + '</p>' + btn('Buy', 'buyCar', k, G.money < VT[k].price, 'primary') + '</div>').join('');
  },
  led() {
    const nw = netWorth(); let h = '<h3>The four stars</h3><div class="starrow">' + STARS.map((s, k) => '<div class="' + (G.stars[k] ? 'on' : '') + '">' + STAR + '<b>' + s.n + '</b><span>' + s.d + '</span></div>').join('') + '</div>';
    h += '<h3>Net worth ' + fmt(nw) + '</h3><p class="dim">Cash ' + fmt(G.money) + ' · ' + Object.keys(G.props).length + ' properties · ' + Object.keys(G.biz).length + ' businesses · ' + G.cars.length + ' vehicles</p>';
    h += '<h3>Daily ledger</h3>' + (G.ledger.length ? G.ledger.map(d => '<div class="card"><b>Day ' + d.day + '</b><em class="' + (d.net >= 0 ? 'up' : 'dn') + '">' + fmt(d.net) + '</em>' + d.L.map(l => '<p class="row"><span>' + l[0] + '</span><span>' + fmt(l[1]) + '</span></p>').join('') + '</div>').join('') : '<p class="dim">Your first ledger posts at midnight.</p>');
    h += '<h3>Odometer</h3><p class="dim">' + G.stats.km.toFixed(1) + ' km driven · ' + G.stats.rides + ' train rides · ' + Object.keys(G.stats.visited).length + ' stations visited · ' + G.stats.games + ' ballgames' + (G.stats.golf !== null ? ' · best round ' + (G.stats.golf > 0 ? '+' : '') + G.stats.golf : '') + '</p>'; return h;
  },
  city() {
    const sel = (a, cur, opts) => '<select data-c="' + a + '">' + opts.map(o => '<option value="' + o[0] + '"' + (String(o[0]) === String(cur) ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>';
    return '<h3>Free roam controls</h3><p class="dim">No storyline, no restrictions. Set the city up however you want to explore it.</p><div class="grid">'
      + '<label>Time of day' + sel('hour', Math.floor(G.t / 60), [[6, 'Dawn · 6 AM'], [8, 'Morning rush · 8 AM'], [12, 'Noon'], [13, 'First pitch · 1 PM'], [17, 'Evening rush · 5 PM'], [19, 'Dusk · 7 PM'], [22, 'Night · 10 PM'], [2, 'Small hours · 2 AM']].concat([[Math.floor(G.t / 60), 'Now · ' + clockStr()]])) + '</label>'
      + '<label>Season' + sel('season', season(), [['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'], ['winter', 'Winter']]) + '</label>'
      + '<label>Weather' + sel('wx', G.set.wx, [['auto', 'Let it change'], ['clear', 'Clear'], ['cloudy', 'Overcast'], ['rain', 'Rain'], ['storm', 'Thunderstorm'], ['fog', 'Lake fog'], ['snow', 'Snow']]) + '</label>'
      + '<label>Traffic' + sel('traffic', G.set.traffic, [[.4, 'Light'], [1, 'Normal'], [1.7, 'Heavy'], [2.6, 'Gridlock']]) + '</label>'
      + '<label>Clock speed' + sel('speed', G.set.speed, [[0, 'Frozen'], [.5, 'Slow'], [1, 'Normal · 24 min days'], [4, 'Fast']]) + '</label>'
      + '<label>Graphics' + sel('gfx', G.set.gfx, [['low', 'Low · no shadows'], ['high', 'High'], ['ultra', 'Ultra · sharper']]) + '</label>'
      + '<label>Sound' + sel('snd', G.set.snd === 0 ? 0 : 1, [[1, 'On'], [0, 'Off']]) + '</label>'
      + '<label>Game day' + sel('gd', isGameDay() ? 1 : 0, [[0, 'No game today'], [1, 'Home game today']]) + '</label></div>'
      + '<h3>Fast travel</h3><div class="chips">' + LANDMARKS.map((l, k) => btn(l[0], 'tp', k)).join('') + '</div>'
      + '<h3>Sandbox</h3>' + btn('Add $1,000,000 sandbox cash', 'cash', 1) + btn('Start a new game', 'newgame', 1);
  },
  help() {
    return '<h3>Controls</h3><table class="keys"><tr><td><kbd>W</kbd><kbd>S</kbd></td><td>Walk · accelerate and reverse</td></tr><tr><td><kbd>A</kbd><kbd>D</kbd></td><td>Turn · steer</td></tr><tr><td><kbd>Q</kbd><kbd>E</kbd></td><td>Sidestep on foot</td></tr><tr><td><kbd>Shift</kbd></td><td>Run</td></tr><tr><td><kbd>Space</kbd></td><td>Jump · handbrake</td></tr><tr><td><kbd>F</kbd></td><td>Get in or out · use a place · board a train</td></tr><tr><td><kbd>J</kbd></td><td>Start or stop gig work in a vehicle</td></tr><tr><td><kbd>G</kbd></td><td>Bring your active vehicle to you</td></tr><tr><td><kbd>V</kbd></td><td>First-person camera</td></tr><tr><td><kbd>M</kbd></td><td>City map · click to drop a GPS waypoint</td></tr><tr><td><kbd>Tab</kbd></td><td>Phone · number keys switch tabs</td></tr><tr><td><kbd>R</kbd></td><td>Unstick: jump to the nearest street</td></tr><tr><td>Mouse</td><td>Drag to look around · wheel to zoom</td></tr><tr><td><kbd>B</kbd></td><td>Earth view: fly over the whole map (WASD pan, wheel zoom, Q/E rotate, R/F tilt, T drop in)</td></tr></table>'
      + '<h3>How the city works</h3><p>Streets follow Chicago’s address grid: State and Madison are zero, every hundred is a block. Signals cycle, one-way streets carry one-way traffic, rush hours clog the Loop, and home games fill Wrigleyville. Rain and snow cut your grip. Swim, bike the Lakefront Trail, rent a boat at any harbor, or ride the Red, Brown and commuter lines.</p>';
  },
};
const ACT = {
  tab: v => showTab(v),
  way: v => { const [x, y, n] = v.split(','); setWaypoint(+x, +y, n); closeOv(); toast('GPS set: ' + n, 'good'); },
  buyProp(id) { const p = PROPS.find(q => q.id === id); if (!pay(p.price)) return; G.props[id] = { tier: 0, reno: 0, val: 1 }; if (!G.props[G.home]) G.home = id; banner('Keys in hand', p.n); checkStars(); },
  sellProp(id) { const p = PROPS.find(q => q.id === id), v = propVal(p, G.props[id]) * .94; delete G.props[id]; if (G.home === id) G.home = Object.keys(G.props)[0] || 'studio'; earn(v, 'Sold ' + p.n); },
  home(id) { G.home = id; toast('You live at the ' + PROPS.find(q => q.id === id).n + ' now.', 'good'); },
  furnish(id) { const p = PROPS.find(q => q.id === id), o = G.props[id]; if (pay(Math.round(p.price * (o.tier ? .09 : .05)))) { o.tier++; toast('Interior upgraded.', 'good'); } },
  reno(id) { const p = PROPS.find(q => q.id === id), o = G.props[id]; if (pay(Math.round(p.price * .08))) { o.reno++; toast('Renovation complete. Value and rent are up.', 'good'); } },
  buyBiz(id) { const b = BIZ.find(q => q.id === id); if (!pay(b.price)) return; G.biz[id] = { lvl: 1 }; banner('Open for business', b.n); checkStars(); },
  upBiz(id) { const b = BIZ.find(q => q.id === id), o = G.biz[id]; if (pay(Math.round(b.price * .4 * o.lvl))) { o.lvl++; toast(b.n + ' expanded to level ' + o.lvl + '.', 'good'); } },
  sellBiz(id) { const b = BIZ.find(q => q.id === id), v = bizVal(b, G.biz[id]) * .9; delete G.biz[id]; earn(v, 'Sold ' + b.n); },
  buy(v) { const [s, n] = v.split(','), p = G.prices[s] * +n; if (!pay(p)) return; const o = G.stocks[s] || (G.stocks[s] = { n: 0, cost: 0 }); o.n += +n; o.cost += p; },
  sell(s) { const o = G.stocks[s]; if (!o) return; const v = o.n * G.prices[s]; delete G.stocks[s]; earn(v, 'Sold ' + s + ' (' + (v >= o.cost ? '+' : '−') + '$' + Math.abs(Math.round(v - o.cost)).toLocaleString() + ')'); },
  buyCar: k => buyVeh(k),
  deliver(c) { closeOv(); deliver(c); },
  tp(k) { const l = LANDMARKS[k]; if (P.mode !== 'foot') { if (P.mode === 'veh') { P.veh.vx = P.veh.vz = 0; P.veh.speed = 0; exitVeh(); } else { RIDE = null; setMode('foot'); P.mesh.visible = true; } } const n = nearestNode(l[1], l[2]); P.x = (n.x + 4) * S; P.z = -(n.y + 4) * S; P.y = 0; for (let q = 0; q < 30; q++) if (!updateChunks(P.x, P.z, 4)) break; closeOv(); toast('Fast travel: ' + l[0], 'good'); },
  cash() { earn(1e6, 'Sandbox cash'); },
  newgame() { modal('Start over?', '<p>This erases your current save.</p>', [{ t: 'Yes, start a new game', fn: () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } startGame(freshGame()); } }, { t: 'Keep playing' }]); },
};
const CTRL = {
  hour: v => { G.t = +v * 60; G.lastHour = +v; }, season: v => { G.doy = { spring: 100, summer: 190, autumn: 285, winter: 20 }[v]; if (v !== 'winter') G.snow = 0; }, wx: v => { G.set.wx = v; pickWeather(); },
  traffic: v => { G.set.traffic = +v; }, gfx: v => { G.set.gfx = v; G.set.gfxSet = 1; setGfx(v); }, snd: v => { G.set.snd = +v; SND.on = +v !== 0; }, speed: v => { G.set.speed = +v; }, gd: v => { if ((+v === 1) !== isGameDay()) { if (season() === 'winter') G.doy = 190; if ((+v === 1) !== isGameDay()) G.day++; } },
};

/* ---------- city map ---------- */
const MAPV = { s: .5, cx: -500, cy: 1500, layers: { transit: 1, places: 1, property: 1, missions: 1, parking: 1, names: 1 } };
function openMap() { openOv('mapov'); MAPV.cx = P.x / S; MAPV.cy = -P.z / S; MAPV.s = Math.max(MAPV.s, .9); drawMap(); }
function drawMap() {
  const c = $('mapc'), dpr = Math.min(2, window.devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; if (c.width !== W * dpr) { c.width = W * dpr; c.height = H * dpr; }
  const g = c.getContext('2d'), s = MAPV.s, sx = x => W / 2 + (x - MAPV.cx) * s, sy = y => H / 2 - (y - MAPV.cy) * s, L = MAPV.layers;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#a9cfe6'; g.fillRect(0, 0, W, H); g.fillStyle = '#e4dfd3'; g.fillRect(0, 0, sx(shoreX(MY1)), sy(MY1) + 1); g.fillRect(0, 0, sx(MX0) + 1, H); g.fillRect(0, sy(MY0) - 1, sx(shoreX(MY0)), H); g.fillStyle = 'rgba(11,22,38,.45)'; g.font = '700 15px "Big Shoulders Display", sans-serif'; g.textAlign = 'center';  const k = s / MS; g.imageSmoothingEnabled = true; g.drawImage(BASE, W / 2 - mapX(MAPV.cx) * k, H / 2 - mapY(MAPV.cy) * k, BASE.width * k, BASE.height * k);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // neighborhood boundaries and names
  if (L.names) { g.setLineDash([6, 5]); g.strokeStyle = 'rgba(11,22,38,.28)'; g.lineWidth = 1; for (const h of HOODS) g.strokeRect(sx(h.x0), sy(h.y1), (Math.min(h.x1, shoreX((h.y0 + h.y1) / 2)) - h.x0) * s, (h.y1 - h.y0) * s); g.setLineDash([]);
    if (s < 1.7) { g.font = '700 ' + Math.max(11, 15 * Math.min(1.4, s * 1.4)) + 'px "Big Shoulders Display", sans-serif'; g.fillStyle = 'rgba(11,22,38,.62)'; for (const h of HOODS) g.fillText(h.n.toUpperCase(), sx((h.x0 + Math.min(h.x1, shoreX((h.y0 + h.y1) / 2) - 20)) / 2), sy((h.y0 + h.y1) / 2)); }
    if (s >= .85) { g.fillStyle = '#3a3f46'; for (const axis of ['ns', 'ew']) for (const l of LINES[axis]) { if (!l.major && s < 1.7) continue; g.font = (l.major ? '600 ' : '500 ') + (l.major ? 11.5 : 10) + 'px Figtree, sans-serif'; for (const sg of l.segs) for (let t = Math.ceil((sg[0] + 80) / 500) * 500 - 250; t < sg[1] - 60; t += 500) { const x = axis === 'ns' ? sx(l.c) : sx(t), y = axis === 'ns' ? sy(t) : sy(l.c); if (x < -50 || y < -20 || x > W + 50 || y > H + 20) continue; g.save(); g.translate(x, y); if (axis === 'ns') g.rotate(-Math.PI / 2); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(l.name, 0, 0); g.fillText(l.name, 0, 0); g.restore(); } }
      for (const d of DIAG) for (let q = 1; q < d.p.length; q += 2) { const a = d.p[q - 1], b = d.p[q]; g.save(); g.translate(sx((a[0] + b[0]) / 2), sy((a[1] + b[1]) / 2)); let an = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); if (an > Math.PI / 2 || an < -Math.PI / 2) an += Math.PI; g.rotate(an); g.font = '600 11.5px Figtree, sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.85)'; g.strokeText(d.name, 0, 0); g.fillText(d.name, 0, 0); g.restore(); } }
    if (s >= .6) { g.font = '700 12px Figtree, sans-serif'; for (const l of LANDMARKS) { const x = sx(l[1]), y = sy(l[2]); g.fillStyle = '#e4002b'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(l[0], x, y - 11); g.fillStyle = '#7a0f22'; g.fillText(l[0], x, y - 11); } }
  }
  if (L.transit) for (const T of TRANSIT) for (const st of T.stations) { const x = sx(st.x), y = sy(st.y); g.fillStyle = '#fff'; g.strokeStyle = T.css; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.stroke(); if (s >= 1.1) { g.font = '600 10.5px Figtree, sans-serif'; g.fillStyle = T.css; g.textAlign = 'left'; g.fillText(st.n, x + 9, y); g.textAlign = 'center'; } }
  const pin = (x, y, col, ch, txt) => { g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.font = '800 11px Figtree, sans-serif'; g.fillText(ch, x, y + .5); if (txt && s >= 1) { g.font = '600 10.5px Figtree, sans-serif'; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.9)'; g.strokeText(txt, x, y + 17); g.fillStyle = '#0b1626'; g.fillText(txt, x, y + 17); } };
  const IC = { food: 'F', bar: 'B', store: 'S', office: 'W', dealer: 'C', boat: '⚓', golf: 'G', game: '⚾', bikes: 'b' };
  for (const m of MARKS) { const x = sx(m.X / S), y = sy(-m.Z / S); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
    if (m.kind === 'prop') { if (L.property) pin(x, y, G.props[m.ref.id] ? '#12804f' : '#2fa36b', '$', (G.props[m.ref.id] ? 'Yours · ' : fmtK(m.ref.price) + ' · ') + m.ref.n); }
    else if (m.kind === 'biz') { if (L.property) pin(x, y, '#b9851f', '$', (G.biz[m.ref.id] ? 'Yours · ' : fmtK(m.ref.price) + ' · ') + m.ref.n); }
    else if (m.kind === 'mission') { if (L.missions) pin(x, y, '#e0447a', '★', m.ref.n); }
    else if (m.kind === 'garage') { if (L.parking) pin(x, y, '#2f5fd0', 'P', m.name); }
    else if (m.kind !== 'station' && L.places) pin(x, y, '#' + MCOL[m.kind].toString(16).padStart(6, '0'), IC[m.kind] || '•', m.name); }
  if (WAY && WAY.r) { g.strokeStyle = '#0a84ff'; g.lineWidth = 5; g.lineJoin = 'round'; g.globalAlpha = .85; g.beginPath(); WAY.r.path.forEach((p, i) => i ? g.lineTo(sx(p[0]), sy(p[1])) : g.moveTo(sx(p[0]), sy(p[1]))); g.stroke(); g.globalAlpha = 1; pin(sx(WAY.x), sy(WAY.y), '#e4002b', '◎', WAY.name); }
  g.save(); g.translate(sx(P.x / S), sy(-P.z / S)); g.rotate(Math.PI - P.yaw); g.fillStyle = '#e4002b'; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.fill(); g.stroke(); g.restore();
  $('mapinfo').textContent = WAY ? 'Waypoint: ' + WAY.name + (WAY.r ? ' · ' + (WAY.r.len / 1000).toFixed(1) + ' km' : '') + ' · right-click to clear' : 'Click anywhere to drop a GPS waypoint · drag to pan · wheel to zoom';
}
function initMap() {
  const c = $('mapc'); let down = null, moved = false;
  c.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, cx: MAPV.cx, cy: MAPV.cy }; moved = false; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.abs(dx) + Math.abs(dy) > 5) moved = true; MAPV.cx = clamp(down.cx - dx / MAPV.s, MX0, MX1); MAPV.cy = clamp(down.cy + dy / MAPV.s, MY0, MY1); drawMap(); });
  c.addEventListener('pointerup', e => { if (down && !moved && e.button === 0) { const r = c.getBoundingClientRect(), ax = MAPV.cx + (e.clientX - r.left - r.width / 2) / MAPV.s, ay = MAPV.cy - (e.clientY - r.top - r.height / 2) / MAPV.s; let name = null, bx = ax, by = ay, bd = 14 / MAPV.s; for (const m of MARKS) { const d = Math.hypot(m.X / S - ax, -m.Z / S - ay); if (d < bd) { bd = d; name = m.name; bx = m.X / S; by = -m.Z / S; } } if (!name) { const rd = roadAt(ax, ay); name = rd ? rd.name : hoodAt(ax, ay).n; } if (!isLake(bx, by) || (P.veh && P.veh.t.kind === 'boat')) setWaypoint(bx, by, name); drawMap(); } down = null; });
  c.addEventListener('contextmenu', e => { e.preventDefault(); if (!JOB && !MIS) clearWaypoint(); drawMap(); });
  c.addEventListener('wheel', e => { e.preventDefault(); MAPV.s = clamp(MAPV.s * (e.deltaY > 0 ? .85 : 1.18), .14, 4); drawMap(); }, { passive: false });
  $('layers').innerHTML = Object.keys(MAPV.layers).map(k => '<button data-l="' + k + '" class="on">' + ({ transit: 'Transit', places: 'Places', property: 'Listings', missions: 'Missions', parking: 'Parking', names: 'Names & boundaries' })[k] + '</button>').join('') + '<button data-z="1.3">Zoom in</button><button data-z=".77">Zoom out</button>';
  $('layers').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.l) { MAPV.layers[b.dataset.l] = MAPV.layers[b.dataset.l] ? 0 : 1; b.classList.toggle('on'); } else MAPV.s = clamp(MAPV.s * +b.dataset.z, .14, 4); drawMap(); });
}

/* ---------- Lakefront Links: a three-hole golf round ---------- */
const HOLES = [
  { par: 4, tee: [260, 590], pin: [300, 78], fair: [[215, 610], [305, 610], [330, 430], [370, 250], [345, 60], [255, 60], [270, 250], [225, 430]], bunk: [[352, 150, 20], [240, 118, 16]], water: [[150, 330, 62, 95]] },
  { par: 3, tee: [270, 520], pin: [262, 205], fair: [[235, 540], [305, 540], [300, 260], [315, 180], [215, 180], [235, 260]], bunk: [[212, 232, 20], [322, 226, 17]], water: [[270, 380, 100, 38]] },
  { par: 5, tee: [130, 600], pin: [410, 82], fair: [[95, 615], [170, 615], [215, 430], [330, 330], [395, 220], [455, 60], [360, 60], [330, 200], [270, 290], [150, 400]], bunk: [[300, 372, 20], [455, 150, 18], [352, 96, 15]], water: [[420, 420, 78, 70]] },
];
let GF = null;
function startGolf() { GF = { h: 0, score: [], strokes: 0, ball: null, anim: null, wind: null, drag: null, msg: '' }; openOv('golf'); golfHole(); }
function golfHole() { const H = HOLES[GF.h]; GF.ball = H.tee.slice(); GF.prev = H.tee.slice(); GF.strokes = 0; const a = Math.random() * 6.283, w = Math.random() * 14; GF.wind = [Math.cos(a) * w, Math.sin(a) * w, w]; GF.msg = 'Drag back from the ball and release. Longer pull, longer shot.'; drawGolf(); }
function inPoly(pts, x, y) { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i][1] > y) !== (pts[j][1] > y) && x < (pts[j][0] - pts[i][0]) * (y - pts[i][1]) / (pts[j][1] - pts[i][1]) + pts[i][0]) c = !c; return c; }
function golfLie(x, y) { const H = HOLES[GF.h]; if (Math.hypot(x - H.pin[0], y - H.pin[1]) < 30) return 'green'; for (const w of H.water) if (((x - w[0]) / w[2]) ** 2 + ((y - w[1]) / w[3]) ** 2 < 1) return 'water'; for (const b of H.bunk) if (Math.hypot(x - b[0], y - b[1]) < b[2]) return 'bunker'; if (x < 20 || x > 500 || y < 20 || y > 630) return 'ob'; return inPoly(H.fair, x, y) ? 'fairway' : 'rough'; }
function drawGolf() {
  const c = $('golfc'), g = c.getContext('2d'), H = HOLES[GF.h]; g.fillStyle = '#3f7d3a'; g.fillRect(0, 0, 520, 650);
  g.fillStyle = '#356d33'; for (let k = 0; k < 60; k++) { const x = hash(k, GF.h, 81) * 520, y = hash(k, GF.h, 83) * 650; if (!inPoly(H.fair, x, y)) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } }
  g.fillStyle = '#62ad52'; g.beginPath(); H.fair.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill();
  for (const w of H.water) { g.fillStyle = '#4a9bd0'; g.beginPath(); g.ellipse(w[0], w[1], w[2], w[3], 0, 0, 7); g.fill(); }
  for (const b of H.bunk) { g.fillStyle = '#ecdcab'; g.beginPath(); g.arc(b[0], b[1], b[2], 0, 7); g.fill(); }
  g.fillStyle = '#8fdc7a'; g.beginPath(); g.arc(H.pin[0], H.pin[1], 30, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(H.pin[0], H.pin[1], 3.5, 0, 7); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(H.pin[0], H.pin[1]); g.lineTo(H.pin[0], H.pin[1] - 26); g.stroke(); g.fillStyle = '#e4002b'; g.beginPath(); g.moveTo(H.pin[0], H.pin[1] - 26); g.lineTo(H.pin[0] + 14, H.pin[1] - 21); g.lineTo(H.pin[0], H.pin[1] - 16); g.fill();
  g.fillStyle = '#d9d2c0'; g.fillRect(H.tee[0] - 9, H.tee[1] - 5, 18, 10);
  const b = GF.anim ? GF.anim.p : GF.ball; if (GF.anim) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(b[0], b[1], 4, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(b[0], b[1] - GF.anim.h, 4 + GF.anim.h * .05, 0, 7); g.fill(); } else { g.fillStyle = '#fff'; g.strokeStyle = '#222'; g.lineWidth = 1; g.beginPath(); g.arc(b[0], b[1], 4.5, 0, 7); g.fill(); g.stroke(); }
  if (GF.drag) { const d = GF.drag, dx = b[0] - d[0], dy = b[1] - d[1], l = Math.hypot(dx, dy) || 1, pw = golfPower(l), on = golfLie(b[0], b[1]) === 'green'; g.strokeStyle = 'rgba(255,255,255,.9)'; g.setLineDash([7, 6]); g.lineWidth = 2.5; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[0] + dx / l * pw, b[1] + dy / l * pw); g.stroke(); g.setLineDash([]); g.fillStyle = '#fff'; g.font = '700 14px Figtree, sans-serif'; g.fillText(on ? Math.round(pw * .75) + ' ft putt' : Math.round(pw * .72) + ' yds', b[0] + 12, b[1] - 12); }
  g.fillStyle = 'rgba(11,22,38,.82)'; g.fillRect(0, 0, 520, 44); g.fillStyle = '#fff'; g.font = '700 20px "Big Shoulders Display", sans-serif'; g.textAlign = 'left'; g.fillText('HOLE ' + (GF.h + 1) + ' · PAR ' + H.par + ' · ' + Math.round(Math.hypot(H.pin[0] - H.tee[0], H.pin[1] - H.tee[1]) * .72) + ' YDS', 12, 28); g.textAlign = 'right'; g.fillText('STROKES ' + GF.strokes, 508, 28); g.textAlign = 'left';
  g.save(); g.translate(470, 80); g.fillStyle = 'rgba(11,22,38,.7)'; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill(); g.rotate(Math.atan2(GF.wind[1], GF.wind[0])); g.strokeStyle = '#41b6e6'; g.lineWidth = 3; g.beginPath(); g.moveTo(-13, 0); g.lineTo(13, 0); g.lineTo(6, -6); g.moveTo(13, 0); g.lineTo(6, 6); g.stroke(); g.restore(); g.fillStyle = '#fff'; g.font = '600 12px Figtree, sans-serif'; g.fillText(Math.round(GF.wind[2]) + ' mph', 452, 122);
  $('golfmsg').textContent = GF.msg + '  Card: ' + (GF.score.length ? GF.score.map((s, k) => s - HOLES[k].par).map(v => v === 0 ? 'E' : (v > 0 ? '+' : '') + v).join(' · ') : '—');
}
function golfPower(l) { const lie = golfLie(GF.ball[0], GF.ball[1]); if (lie === 'green') return Math.min(l * .9, 70); return Math.min(l * 2.4, 400) * (lie === 'rough' ? .78 : lie === 'bunker' ? .58 : 1); }
function golfShot(dx, dy, l) {
  const b = GF.ball, lie = golfLie(b[0], b[1]), pw = golfPower(l), green = lie === 'green'; if (pw < 4) return;
  const sp = green ? .012 : (lie === 'rough' ? .1 : lie === 'bunker' ? .12 : .045) * (pw / 400 + .35), an = Math.atan2(dy, dx) + (Math.random() - .5) * 2 * sp, dist = pw * (green ? 1 : .94 + Math.random() * .12);
  const tx = b[0] + Math.cos(an) * dist + (green ? 0 : GF.wind[0] * dist / 190), ty = b[1] + Math.sin(an) * dist + (green ? 0 : GF.wind[1] * dist / 190);
  GF.prev = b.slice(); GF.strokes++; const t0 = performance.now(), dur = green ? 500 + dist * 8 : 700 + dist * 2.2, H = HOLES[GF.h];
  const step = now => {
    if (!GF) return; const u = Math.min(1, (now - t0) / dur), e = green ? 1 - (1 - u) * (1 - u) : u; GF.anim = { p: [lerp(b[0], tx, e), lerp(b[1], ty, e)], h: green ? 0 : Math.sin(u * Math.PI) * dist * .22 };
    if (green && Math.hypot(GF.anim.p[0] - H.pin[0], GF.anim.p[1] - H.pin[1]) < 5 && (1 - u) * dist < 26) { GF.anim = null; return golfHoled(); }
    drawGolf(); if (u < 1) return requestAnimationFrame(step);
    GF.anim = null; GF.ball = [tx, ty]; const nl = golfLie(tx, ty);
    if (!green && Math.hypot(tx - H.pin[0], ty - H.pin[1]) < 5) return golfHoled();
    if (nl === 'water' || nl === 'ob') { GF.strokes++; GF.ball = GF.prev.slice(); GF.msg = nl === 'water' ? 'Splash. One-stroke penalty, replay from the last spot.' : 'Out of bounds. One-stroke penalty.'; }
    else GF.msg = { green: 'On the dance floor. Short drags putt.', fairway: 'Fairway.', rough: 'In the rough: shots fly shorter and wilder.', bunker: 'Bunker. It only comes out about half as far.' }[nl];
    if (GF.strokes >= H.par + 5) { GF.msg = 'Pick it up. Maximum score on this hole.'; return golfHoled(true); } drawGolf();
  }; requestAnimationFrame(step);
}
function golfHoled(max) { GF.score.push(GF.strokes + (max ? 0 : 0)); const d = GF.strokes - HOLES[GF.h].par; if (!max) GF.msg = (d <= -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par.' : d === 1 ? 'Bogey.' : 'In the hole.'); GF.h++; if (GF.h >= HOLES.length) return endGolf(); setTimeout(() => { if (GF) golfHole(); }, 900); drawGolf(); }
function endGolf(quit) {
  if (!GF) return; const done = GF.score.length === HOLES.length, tot = GF.score.reduce((a, b) => a + b, 0) - 12; GF = null; closeOv(); advance(150);
  if (!done || quit) return toast('You walked off the course.', '');
  const prize = tot < 0 ? 400 - tot * 700 : tot === 0 ? 400 : tot <= 2 ? 120 : 0; if (G.stats.golf === null || tot < G.stats.golf) G.stats.golf = tot;
  banner('Lakefront Links', (tot === 0 ? 'Even par' : (tot > 0 ? '+' : '') + tot) + (prize ? ' · skins money ' + fmt(prize) : ' · no skins today')); if (prize) earn(prize, 'Golf skins');
}
function initGolf() {
  const c = $('golfc'), pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 520 / r.width, (e.clientY - r.top) * 650 / r.height]; };
  c.addEventListener('pointerdown', e => { if (!GF || GF.anim) return; GF.drag = pos(e); c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (GF && GF.drag && !GF.anim) { GF.drag = pos(e); drawGolf(); } });
  c.addEventListener('pointerup', e => { if (!GF || !GF.drag) return; const d = GF.drag, b = GF.ball; GF.drag = null; const dx = b[0] - d[0], dy = b[1] - d[1], l = Math.hypot(dx, dy); if (l > 6) golfShot(dx, dy, l); else drawGolf(); });
  $('golfquit').onclick = () => endGolf(true);
}

/* ---------- a simulated afternoon at the ballpark ---------- */
function ballgame() {
  const h = G.t / 60, own = !!G.props.rooftop;
  if (!isGameDay()) return modal('Ballpark box office', '<p>No home game today. The North Siders play at home every other day from spring through autumn, first pitch 1:20 PM.</p>');
  if (h < 11 || h > 15.5) return modal('Ballpark box office', '<p>Gates are open from 11 AM until the middle innings. First pitch is 1:20 PM.</p>');
  const play = (cost, seat) => {
    if (!pay(cost)) return; const opp = ['St. Louis Rivermen', 'Milwaukee Brewmasters', 'Cincinnati Queens', 'Pittsburgh Ironworks', 'New York Boroughs'][Math.floor(Math.random() * 5)], a = [], b = []; let ta = 0, tb = 0;
    const r = p => { const x = Math.random(); return x < p ? (Math.random() < .25 ? 3 : Math.random() < .5 ? 2 : 1) : 0; };
    for (let i = 0; i < 9; i++) { const x = r(.26), y = (i === 8 && tb > ta) ? null : r(.3); a.push(x); b.push(y); ta += x; tb += y || 0; } if (ta === tb) { tb++; b[8] = (b[8] || 0) + 1; }
    const hl = ['A two-run shot lands on Waveland Avenue.', 'Diving stop at third ends the inning.', 'The bleachers throw the visitors’ home run ball back.', 'Seventh-inning stretch: 40,000 people sing along.', 'Ivy swallows a double in left-center.', 'Bases loaded, strikeout looking. The park erupts.'].sort(() => Math.random() - .5).slice(0, 3);
    const row = (n, arr, t) => '<tr><td>' + n + '</td>' + arr.map(v => '<td>' + (v === null ? 'x' : v) + '</td>').join('') + '<td><b>' + t + '</b></td></tr>';
    G.stats.games++; G.energy = Math.min(100, G.energy + 10); advance(Math.max(30, 16.2 * 60 - G.t));
    modal(tb > ta ? 'North Siders win!' : 'Tough loss at the ballpark', '<p class="dim">' + seat + ' · ' + opp + ' at Chicago North Siders</p><table class="line"><tr><th></th>' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => '<th>' + i + '</th>').join('') + '<th>R</th></tr>' + row(opp.split(' ').pop(), a, ta) + row('Chicago', b, tb) + '</table>' + hl.map(x => '<p>' + x + '</p>').join('') + '<p class="dim">Both clubs are fictional. The crowd spills out onto Clark and Sheffield.</p>', [{ t: 'Head out into Wrigleyville' }]);
  };
  modal('Ballpark box office', '<p>Today’s home game is under way at 1:20 PM. Pick a seat.</p>', [{ t: 'Bleachers · $35', fn: () => play(35, 'Left-field bleachers') }, { t: 'Club box behind the dugout · $140', fn: () => play(140, 'Club box') }].concat(own ? [{ t: 'Watch from your Waveland rooftop · free', primary: 1, fn: () => play(0, 'Your rooftop deck') }] : []).concat([{ t: 'Not today' }]));
}

/* ---------- touch controls ---------- */
function initTouch() {
  if (!('ontouchstart' in window)) return; $('touch').classList.remove('hidden');
  const st = $('stick'), nub = $('nub'); let id = null, ox = 0, oy = 0;
  st.addEventListener('touchstart', e => { const t = e.changedTouches[0]; id = t.identifier; const r = st.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2; e.preventDefault(); }, { passive: false });
  addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === id) { const dx = clamp((t.clientX - ox) / 46, -1, 1), dy = clamp((t.clientY - oy) / 46, -1, 1); TOUCH.ix = Math.abs(dx) > .18 ? dx : 0; TOUCH.iz = Math.abs(dy) > .18 ? -dy : 0; nub.style.transform = 'translate(' + dx * 34 + 'px,' + dy * 34 + 'px)'; } }, { passive: true });
  addEventListener('touchend', e => { for (const t of e.changedTouches) if (t.identifier === id) { id = null; TOUCH.ix = TOUCH.iz = 0; nub.style.transform = ''; } });
  const el = renderer.domElement; let cid = null, lx = 0, ly = 0;
  el.addEventListener('touchstart', e => { const t = e.changedTouches[0]; cid = t.identifier; lx = t.clientX; ly = t.clientY; }, { passive: true });
  el.addEventListener('touchmove', e => { for (const t of e.changedTouches) if (t.identifier === cid) { CAM.yaw -= (t.clientX - lx) * .007; CAM.pitch = clamp(CAM.pitch + (t.clientY - ly) * .005, .04, 1.25); lx = t.clientX; ly = t.clientY; CAM.lastMouse = SIM.t; } }, { passive: true });
  for (const b of $('touch').querySelectorAll('button')) { const k = b.dataset.k; b.addEventListener('touchstart', e => { e.preventDefault(); if (k === 'brake') { TOUCH.brake = true; KEYS.Space = true; } else if (k === 'run') TOUCH.run = !TOUCH.run; else uiKey(k); }, { passive: false }); b.addEventListener('touchend', () => { if (k === 'brake') { TOUCH.brake = false; KEYS.Space = false; } }); }
}
function initUI() {
  $('stars').innerHTML = STAR.repeat(4);
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const f = ACT[b.dataset.a]; if (f) { f(b.dataset.v); if (OPEN === 'phone' && b.dataset.a !== 'tab') showTab(TAB); } });
  document.addEventListener('change', e => { const s = e.target.closest('[data-c]'); if (s) { CTRL[s.dataset.c](s.value); updateSky(.5, P.x / S, -P.z / S); showTab(TAB); } });
  for (const x of document.querySelectorAll('[data-close]')) x.onclick = closeOv;
  initMap(); initGolf();
  const sv = loadSave(); $('continue').classList.toggle('hidden', !sv);
  $('continue').onclick = () => startGame(loadSave() || freshGame()); $('newgame').onclick = () => startGame(freshGame());
  addEventListener('beforeunload', save);
}
