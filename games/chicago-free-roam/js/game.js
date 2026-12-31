'use strict';
/* ============================================================
   GAME — state, player, vehicles, camera, input, jobs, missions,
   economy, save/load, main loop.
   ============================================================ */
const SAVE_KEY = 'chicago-sandbox-v1';
let G = null, RUN = false, PAUSE = false, last = 0, frameN = 0;
const P = { x: 0, y: 0, z: 0, vy: 0, yaw: Math.PI, mode: 'foot', veh: null, swim: false, walk: 0, speed: 0, ground: true, mesh: null, parts: {} };
const CAM = { yaw: Math.PI, pitch: .3, dist: 7, fp: false, lastMouse: -9, look: 0 };
const KEYS = {}, VEH = [], MARKS = [], TOUCH = { ix: 0, iz: 0, on: false };
let JOB = null, MIS = null, WAY = null, RIDE = null, routeLine = null, cpMesh = [];
const STARS = [
  { n: 'Hustle', d: 'Buy your first business', ok: () => Object.keys(G.biz).length >= 1 },
  { n: 'Homeowner', d: 'Own a home and reach $500K net worth', ok: () => Object.keys(G.props).length >= 1 && netWorth() >= 5e5 },
  { n: 'Lakefront', d: 'Own a lakefront penthouse', ok: () => !!(G.props.pent || G.props.strv) },
  { n: 'Chicago Legend', d: '$10M net worth, 3 businesses, 5 vehicles', ok: () => netWorth() >= 1e7 && Object.keys(G.biz).length >= 3 && G.cars.length >= 5 },
];
function freshGame() {
  const g = { v: 1, money: 2500, day: 1, t: 7.6 * 60, doy: 150, energy: 85, home: 'studio', props: {}, biz: {}, stocks: {}, prices: {}, hist: {}, cars: ['hatch'], active: 'hatch', shifts: 0, workedDay: 0, misDay: {}, stars: [0, 0, 0, 0], snow: 0, wet: 0, lastHour: 7, stats: { km: 0, fares: 0, earned: 0, rides: 0, golf: null, games: 0, visited: {} }, set: { traffic: 1, wx: 'auto', speed: 1 }, ledger: [], pos: null };
  STOCKS.forEach(s => { g.prices[s.s] = s.p; g.hist[s.s] = [s.p]; }); return g;
}
function save() { if (!G) return; G.pos = { x: P.x, z: P.z, yaw: P.yaw }; try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch (e) { } }
function loadSave() { try { const s = localStorage.getItem(SAVE_KEY); if (!s) return null; const g = JSON.parse(s); return g && g.v === 1 ? g : null; } catch (e) { return null; } }

/* ---------- money ---------- */
const propVal = (p, o) => Math.round(p.price * (o.val || 1) * (1 + .12 * (o.reno || 0)) * (1 + .05 * (o.tier || 0)));
const propDaily = (p, o) => Math.round(p.rent / 7 * (1 + .25 * (o.tier || 0)) * (1 + .1 * (o.reno || 0)));
const bizVal = (b, o) => Math.round(b.price * (1 + .4 * ((o.lvl || 1) - 1)));
const bizDaily = (b, o) => { let v = b.inc * (1 + .5 * ((o.lvl || 1) - 1)); const s = season(); if (b.summer) v *= s === 'summer' ? 1.7 : s === 'winter' ? .25 : 1; if (b.game && isGameDay()) v *= b.game; return Math.round(v); };
function netWorth() {
  let n = G.money; for (const id in G.props) n += propVal(PROPS.find(p => p.id === id), G.props[id]);
  for (const id in G.biz) n += bizVal(BIZ.find(b => b.id === id), G.biz[id]);
  for (const s in G.stocks) n += G.stocks[s].n * G.prices[s];
  for (const c of G.cars) n += VT[c].price * .6; return Math.round(n);
}
function earn(n, why) { if (n > 0) chime(); G.money += n; G.stats.earned += Math.max(0, n); if (why) toast((n >= 0 ? '+' : '−') + '$' + Math.abs(Math.round(n)).toLocaleString() + ' · ' + why, n >= 0 ? 'good' : 'bad'); checkStars(); }
function pay(n) { if (G.money < n) { toast('Not enough cash — you need $' + Math.round(n).toLocaleString(), 'bad'); return false; } G.money -= n; return true; }
function checkStars() { STARS.forEach((s, k) => { if (!G.stars[k] && s.ok()) { G.stars[k] = 1; banner('★ ' + s.n, 'Star ' + (k + 1) + ' of 4 earned'); } }); }
function daily() {
  const L = []; let net = 0; const add = (n, v) => { L.push([n, v]); net += v; };
  if (!G.props[G.home]) add('Rent · Lakeview studio', -250);
  for (const id in G.props) { const p = PROPS.find(q => q.id === id), o = G.props[id]; o.val = (o.val || 1) * (1 + (Math.random() - .42) * .012); if (id !== G.home) add('Rent in · ' + p.n, Math.round(propDaily(p, o) * (p.game && isGameDay() ? 1.6 : 1))); add('Taxes & upkeep · ' + p.n, -Math.round(p.price * .0004)); }
  for (const id in G.biz) { const b = BIZ.find(q => q.id === id); add(b.n, Math.round(bizDaily(b, G.biz[id]) * (.8 + Math.random() * .4))); }
  G.money += net; if (net > 0) G.stats.earned += net; G.ledger.unshift({ day: G.day, net, L }); G.ledger.length = Math.min(G.ledger.length, 12);
  toast('Day ' + G.day + ' ledger: ' + (net >= 0 ? '+' : '−') + '$' + Math.abs(net).toLocaleString() + (isGameDay() ? ' · Home game at the ballpark today' : ''), net >= 0 ? 'good' : 'bad'); checkStars();
}
function tickStocks() { for (const s of STOCKS) { const n = (Math.random() + Math.random() + Math.random() - 1.5) * 1.6; G.prices[s.s] = Math.max(1, +(G.prices[s.s] * Math.exp(s.drift + s.vol * n)).toFixed(2)); const h = G.hist[s.s]; h.push(G.prices[s.s]); if (h.length > 48) h.shift(); } }
function advance(min) { // skip game time (sleeping, working, dining)
  G.t += min; while (G.t >= 1440) { G.t -= 1440; G.day++; G.doy += 6; daily(); }
  const hrs = Math.floor(min / 60); for (let k = 0; k < Math.min(hrs, 24); k++) tickStocks(); G.lastHour = Math.floor(G.t / 60);
}

/* ---------- meshes ---------- */
function playerMesh() {
  const g = new THREE.Group(), mk = (geo, c, x, y, z, o) => { const m = new THREE.Mesh(geo, pm(c, o)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }, B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const limb = (w, h, d, c, x, y) => { const piv = new THREE.Group(); piv.position.set(x, y, 0); const m = new THREE.Mesh(B(w, h, d), pm(c)); m.position.y = -h / 2; m.castShadow = true; piv.add(m); g.add(piv); return piv; };
  P.parts.ll = limb(.17, .84, .2, 0x27314a, -.11, .86); P.parts.rl = limb(.17, .84, .2, 0x27314a, .11, .86);
  mk(B(.44, .6, .24), 0xc8102e, 0, 1.16, 0); mk(B(.46, .1, .26), 0x1b2233, 0, .88, 0);
  P.parts.la = limb(.12, .58, .14, 0xc8102e, -.29, 1.44); P.parts.ra = limb(.12, .58, .14, 0xc8102e, .29, 1.44);
  const hd = mk(new THREE.IcosahedronGeometry(.135, 1), 0xe0b795, 0, 1.63, 0); hd.scale.set(.92, 1.08, 1); mk(B(.1, .08, .1), 0xe0b795, 0, 1.49, 0);
  const cap = mk(new THREE.SphereGeometry(.142, 12, 6, 0, 6.3, 0, 1.5), 0x0e3386, 0, 1.67, 0); mk(B(.2, .025, .14), 0x0e3386, 0, 1.69, .15);
  for (const sx of [-1, 1]) mk(B(.16, .08, .28), 0xf2f2f2, sx * .11, .04, .04);
  scene.add(g); return g;
}
function vehMesh(type, col) {
  const t = VT[type], g = new THREE.Group(), mk = (geo, c, x, y, z, o) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? pm(c, o) : c); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  if (t.kind === 'bike') {
    const fr = { roughness: .4, metalness: .6 };
    mk(new THREE.BoxGeometry(.06, .06, 1.05), t.col, 0, .7, 0, fr); mk(new THREE.BoxGeometry(.06, .5, .06), t.col, 0, .52, -.2, fr); mk(new THREE.BoxGeometry(.2, .06, .3), 0x222222, 0, .94, -.3); mk(new THREE.BoxGeometry(.5, .04, .04), 0x222222, 0, 1.02, .45); mk(new THREE.BoxGeometry(.05, .52, .05), t.col, 0, .77, .45, fr);
    for (const z of [-.56, .56]) { const w = mk(new THREE.TorusGeometry(.33, .035, 6, 18), 0x151515, 0, .365, z); w.rotation.y = Math.PI / 2; }
  } else if (t.kind === 'boat') {
    const hull = { roughness: .25, metalness: .1 };
    mk(new THREE.BoxGeometry(t.W, t.H * .6, t.L * .8), t.col, 0, .05, -t.L * .1, hull); const bow = mk(new THREE.CylinderGeometry(.02, t.W * .5, t.L * .28, 4), t.col, 0, .05, t.L * .42, hull); bow.rotation.x = Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, .6 * t.H);
    mk(new THREE.BoxGeometry(t.W * .7, t.H * .55, t.L * .3), 0xf7f7f2, 0, t.H * .55, -t.L * .08, hull); mk(new THREE.BoxGeometry(t.W * .72, t.H * .25, t.L * .2), MAT.cglass, 0, t.H * .62, 0); mk(new THREE.BoxGeometry(t.W + .05, .12, t.L * .8), 0x1e3f66, 0, .3, -t.L * .1);
    mk(new THREE.BoxGeometry(t.W * .9, .06, t.L * .3), 0x9a7b4f, 0, t.H * .31, -t.L * .34);
  } else {
    const C = CARGEO[t.prof || 'car'], body = new THREE.Group(); body.scale.set(t.W, t.H, t.L); g.add(body); g.userData.body = body;
    const paint = pm(col === undefined ? t.col : col, { roughness: type === 'hatch' ? .5 : .22, metalness: type === 'super' || type === 'coupe' ? .35 : .18 });
    for (const [geo, m] of [[C.body, paint], [C.glass, MAT.cglass], [C.lights, MAT.clight]]) { const me = new THREE.Mesh(geo, m); me.castShadow = m === paint; body.add(me); }
    const r = C.wr * t.H; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = mk(CARGEO.wheel, MAT.tire, sx * t.W * .44, r, sz * t.L * C.wz); w.scale.set(.24, r, r); const hub = mk(CARGEO.wheel, pm(0xb9bcc0, { roughness: .3, metalness: .9 }), sx * (t.W * .44 + .06), r, sz * t.L * C.wz); hub.scale.set(.14, r * .55, r * .55); }
    if (type === 'taxi') mk(new THREE.BoxGeometry(.5, .16, .22), 0xffffff, 0, t.H + .08, -t.L * .05);
  }
  scene.add(g); return g;
}
function spawnVeh(type, X, Zw, yaw, owned, col) { const v = { type, t: VT[type], x: X, z: Zw, yaw: yaw || 0, vx: 0, vz: 0, mesh: vehMesh(type, col), owned: !!owned, used: !!owned, speed: 0 }; VEH.push(v); return v; }
function removeVeh(v) { scene.remove(v.mesh); const k = VEH.indexOf(v); if (k >= 0) VEH.splice(k, 1); }
function ambientParked() { // tidy up borrowed cars left far behind
  for (let k = VEH.length - 1; k >= 0; k--) { const v = VEH[k]; if (v.owned || v === P.veh) continue; if (Math.abs(v.x - P.x) + Math.abs(v.z - P.z) > 420) removeVeh(v); }
}
function takeParked(s) { // any car at the curb can be driven: swap the static one for a live one
  TAKEN.add(s.key); SLOTS.set(s.key, null); rebuildChunkAt(s.X, s.Z); const v = spawnVeh(s.type, s.X, s.Z, s.yaw, false, s.col); enterVeh(v);
}

/* ---------- collision ---------- */
const _lots = [];
function pushOut(p, r, x0, x1, z0, z1) {
  const cx = clamp(p.x, x0, x1), cz = clamp(p.z, z0, z1), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz; if (d2 >= r * r) return false;
  if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; p.nx = dx / d; p.nz = dz / d; }
  else { const l = p.x - x0, rr = x1 - p.x, t = p.z - z0, b = z1 - p.z, m = Math.min(l, rr, t, b); if (m === l) { p.x = x0 - r; p.nx = -1; p.nz = 0; } else if (m === rr) { p.x = x1 + r; p.nx = 1; p.nz = 0; } else if (m === t) { p.z = z0 - r; p.nx = 0; p.nz = -1; } else { p.z = z1 + r; p.nx = 0; p.nz = 1; } }
  return true;
}
function resolve(p, r) {
  let hit = false; lotsNear(p.x, p.z, _lots);
  for (const o of _lots) if (pushOut(p, r, o.x0 * S, o.x1 * S, -o.y1 * S, -o.y0 * S)) hit = true;
  for (const c of COLL) if (p.x > c.x0 - r && p.x < c.x1 + r && p.z > c.z0 - r && p.z < c.z1 + r && pushOut(p, r, c.x0, c.x1, c.z0, c.z1)) hit = true;
  parkedNear(p.x / S, -p.z / S, s => { const t = VT[s.type], hw = (s.ns ? t.W : t.L) / 2, hl = (s.ns ? t.L : t.W) / 2; if (pushOut(p, r, s.X - hw, s.X + hw, s.Z - hl, s.Z + hl)) hit = true; });
  for (const v of VEH) if (v !== P.veh && v.t.kind !== 'boat') { const d = Math.max(v.t.L, v.t.W) * .42; if (pushOut(p, r, v.x - d, v.x + d, v.z - d, v.z + d)) hit = true; }
  return hit;
}
const inBounds = (p, boat) => { p.x = clamp(p.x, (WB.x0 + 6) * S, (boat ? 1680 : WB.x1 - 6) * S); p.z = clamp(p.z, -(WB.y1 - 6) * S, -(WB.y0 + 6) * S); };

/* ---------- driving ---------- */
function driveVeh(v, dt, thr, steer, brake) {
  const t = v.t, boat = t.kind === 'boat', bike = t.kind === 'bike';
  v.st = (v.st || 0) + clamp(steer - (v.st || 0), -dt * (steer ? 3.2 : 6), dt * (steer ? 3.2 : 6));        // the wheel takes time to turn
  let fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), vf = v.vx * fx + v.vz * fz, vl = -v.vx * fz + v.vz * fx; const vf0 = vf;
  const g = boat ? .8 : t.grip * SIM.grip, off = !boat && !roadAt(v.x / S, -v.z / S), vmax = t.vmax * (off ? (bike ? .8 : .35) : 1);
  if (thr > 0) { const u = Math.max(0, vf) / vmax; vf += t.acc * Math.max(0, 1 - u * u) * (.55 + .45 * Math.max(0, 1 - u * 2.2)) * thr * dt * (g < .7 && !boat ? .65 : 1) * (boat ? 1.4 : bike ? 1.3 : 1); }
  else if (thr < 0) { if (vf > .6) vf -= 8.5 * dt * Math.min(1, g + .1); else vf -= t.acc * .7 * dt * Math.max(0, 1 + vf / 9); }
  vf -= (vf * (boat ? .4 : off ? .7 : .012) + vf * Math.abs(vf) * (boat ? .01 : .00045)) * dt; if (!thr) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (boat ? .7 : bike ? 1.2 : .9) * dt);
  if (brake) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 9.5 * dt * Math.min(1, g + .1));
  const sp = Math.abs(vf), slide = brake && sp > 6 ? .22 : 1;
  vl *= Math.exp(-(boat ? 1.5 : 9 * g * g * slide) * dt);
  // steering: tight at parking speeds, limited by tyre grip (about 0.85 g dry) as speed builds
  const tr = boat ? 1.05 * clamp(sp / 3, 0, 1) : Math.min((bike ? 2.9 : 2.5) * clamp(sp / 4, 0, 1), (bike ? 7 : 8.6) * g / Math.max(sp, 1));
  const yr = v.st * tr * Math.sign(vf || 1); v.yaw += yr * dt;
  if (!boat && sp > 3) vl -= yr * sp * dt * (1 - Math.min(1, g * (brake ? .5 : 1.08)));                      // rear steps out when grip runs short
  fx = Math.sin(v.yaw); fz = Math.cos(v.yaw); v.vx = fx * vf - fz * vl; v.vz = fz * vf + fx * vl;
  const p = { x: v.x + v.vx * dt, z: v.z + v.vz * dt, nx: 0, nz: 0 }, w = isWater(p.x / S, -p.z / S, boat);
  if (boat ? !w : w) { p.x = v.x; p.z = v.z; v.vx *= -.3; v.vz *= -.3; if (sp > 6) toast(boat ? 'That’s the shore — boats stay in the water' : 'Careful — that’s the water', 'bad'); }
  if (!boat && resolve(p, t.W * .5 + .45)) { const vn = v.vx * p.nx + v.vz * p.nz; if (vn < 0) { if (vn < -5) { beep(70, .25, .25, 'square'); SHAKE = Math.min(1, -vn / 18); } v.vx -= vn * 1.3 * p.nx; v.vz -= vn * 1.3 * p.nz; v.vx *= .8; v.vz *= .8; } }
  inBounds(p, boat); v.x = p.x; v.z = p.z; v.speed = Math.hypot(v.vx, v.vz); if (!thr && v.speed < .08) { v.vx = v.vz = 0; v.speed = 0; }
  v.lat = lerp(v.lat || 0, yr * vf, Math.min(1, dt * 6)); v.lon = lerp(v.lon || 0, (vf - vf0) / dt, Math.min(1, dt * 6));
}
let SHAKE = 0;
function syncVeh(v) {
  const boat = v.t.kind === 'boat'; v.mesh.position.set(v.x, boat ? WL + .1 + Math.sin(SIM.t * 1.7 + v.x) * .06 : 0, v.z); v.mesh.rotation.y = v.yaw;
  if (boat) { v.mesh.rotation.z = Math.sin(SIM.t * 1.3) * .03 - clamp((v.lat || 0) * .012, -.25, .25); v.mesh.rotation.x = -clamp((v.speed || 0) * .006, 0, .12); }
  else if (v.t.kind === 'bike') v.mesh.rotation.z = -clamp((v.lat || 0) * .045, -.5, .5);
  else { const b = v.mesh.userData.body; if (b) { b.rotation.z = clamp((v.lat || 0) * .0075, -.075, .075); b.rotation.x = clamp(-(v.lon || 0) * .0055, -.045, .045); } }
}

/* ---------- player ---------- */
function setMode(m) { P.mode = m; P.mesh.visible = m === 'foot' || (m === 'veh' && !!P.veh.t.kind); }
function enterVeh(v) { P.veh = v; v.used = true; setMode('veh'); CAM.lastMouse = -9; toast(v.t.n + (v.owned ? ' · yours' : v.rental ? ' · rental' : ' · borrowed') + '   W/S drive · A/D steer · Space brake', ''); }
function exitVeh() {
  const v = P.veh; if (!v) return; if (v.speed > 4) { toast('Slow down before you hop out', 'bad'); return; }
  const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); let best = null;
  for (const s of [1, -1, 1.6, -1.6]) { const p = { x: v.x + fz * s * (v.t.W / 2 + 1.1), z: v.z - fx * s * (v.t.W / 2 + 1.1) }; const q = { x: p.x, z: p.z }; if (!resolve(q, .4)) { best = p; break; } best = best || q; }
  if (v.t.kind === 'boat') { // step onto land if any is close
    for (let r = 3; r <= 12 && v.t.kind === 'boat'; r += 3) for (let a = 0; a < 12; a++) { const x = v.x + Math.cos(a * .5236) * r, z = v.z + Math.sin(a * .5236) * r; if (!isWater(x / S, -z / S)) { best = { x, z }; r = 99; break; } }
  }
  P.x = best.x; P.z = best.z; P.yaw = v.yaw; v.vx = v.vz = 0; P.veh = null; setMode('foot'); P.mesh.visible = true;
}
function updateFoot(dt) {
  const run = (KEYS.ShiftLeft || KEYS.ShiftRight || TOUCH.run) && G.energy > 12;
  let iz = (KEYS.KeyW || KEYS.ArrowUp ? 1 : 0) - (KEYS.KeyS || KEYS.ArrowDown ? 1 : 0) + TOUCH.iz, turn = (KEYS.KeyA || KEYS.ArrowLeft ? 1 : 0) - (KEYS.KeyD || KEYS.ArrowRight ? 1 : 0) - TOUCH.ix, ix = (KEYS.KeyE ? 1 : 0) - (KEYS.KeyQ ? 1 : 0);
  CAM.yaw += turn * 2.1 * dt;
  const fx = Math.sin(CAM.yaw), fz = Math.cos(CAM.yaw); let mx = fx * iz - fz * ix, mz = fz * iz + fx * ix; const ml = Math.hypot(mx, mz);
  const ax = P.x / S, ay = -P.z / S;
  const sp = P.swim ? 2.7 : run ? 8.6 : 4.7;
  if (ml > .05) {
    mx /= ml; mz /= ml; const k = Math.min(1, ml); const p = { x: P.x + mx * sp * k * dt, z: P.z + mz * sp * k * dt }; resolve(p, .42); inBounds(p); P.x = p.x; P.z = p.z;
    let dy = Math.atan2(mx, mz) - P.yaw; while (dy > Math.PI) dy -= 6.2832; while (dy < -Math.PI) dy += 6.2832; P.yaw += dy * Math.min(1, dt * 11);
    P.walk += dt * (run ? 13 : 8.5); P.speed = sp * k; if (run) G.energy = Math.max(0, G.energy - dt * .4);
  } else { P.speed = 0; P.walk = 0; }
  const inW = isWater(ax, ay), gy = inW ? WL - .85 : 0; P.swim = inW && P.y <= WL - .5;
  if (KEYS.Space && P.ground && !P.swim) { P.vy = 5.6; P.ground = false; }
  P.vy -= 16 * dt; P.y += P.vy * dt; if (P.y <= gy) { P.y = gy; P.vy = 0; P.ground = true; }
  const sw = Math.sin(P.walk) * (P.speed > 0 ? (P.speed > 6 ? .95 : .6) : 0); P.parts.ll.rotation.x = sw; P.parts.rl.rotation.x = -sw; P.parts.la.rotation.x = -sw * .8; P.parts.ra.rotation.x = sw * .8;
  P.mesh.position.set(P.x, P.y, P.z); P.mesh.rotation.y = P.yaw; P.mesh.rotation.x = P.swim ? 1.2 : 0;
}
function updateDrive(dt) {
  const v = P.veh, thr = (KEYS.KeyW || KEYS.ArrowUp ? 1 : 0) - (KEYS.KeyS || KEYS.ArrowDown ? 1 : 0) + TOUCH.iz, st = (KEYS.KeyA || KEYS.ArrowLeft ? 1 : 0) - (KEYS.KeyD || KEYS.ArrowRight ? 1 : 0) - TOUCH.ix;
  const ox = v.x, oz = v.z; driveVeh(v, dt, clamp(thr, -1, 1), clamp(st, -1, 1), KEYS.Space || TOUCH.brake);
  if (v.t.kind !== 'boat') for (const c of SIM.cars) { const dx = v.x - c.X, dz = v.z - c.Z, d = Math.hypot(dx, dz); if (d < 2.7 && d > .01) { v.x += dx / d * (2.7 - d); v.z += dz / d * (2.7 - d); v.vx *= .6; v.vz *= .6; c.hold = 1.2; c.v = 0; } }
  G.stats.km += Math.hypot(v.x - ox, v.z - oz) / 1000; P.x = v.x; P.z = v.z; P.yaw = v.yaw; P.speed = v.speed; P.y = 0;
  if (P.mesh.visible) { P.mesh.position.set(v.x, v.t.kind === 'bike' ? .25 : .1, v.z); P.mesh.rotation.y = v.yaw; P.mesh.rotation.x = 0; }
}
function updateRide(dt) {
  const r = RIDE; if (!r) return;
  if (P.mode === 'wait') {
    P.x = r.st.gx; P.z = r.st.gz;
    for (const tr of TRAINS) if (tr.T === r.st.line && tr.atStop === r.st && tr.dwell > 1) { r.tr = tr; P.mode = 'train'; G.stats.rides++; G.stats.visited[r.st.n] = 1; toast('Doors closing. ' + tr.T.n + ' toward ' + trainToward(tr) + (SIM.crowd || isGameDay() && gameDayActive() ? ' · standing room only, it’s game day' : ''), ''); break; }
  } else {
    const c = r.tr.cars[1].position; P.x = c.x; P.z = c.z; P.y = c.y;
    if (r.tr.atStop && r.tr.atStop !== r.last) { r.last = r.tr.atStop; G.stats.visited[r.last.n] = 1; if (MIS && MIS.m.id === 'tour') { } }
  }
}
function leaveTrain() { const st = RIDE.tr.atStop; if (!st) { toast('Wait for the next station', 'bad'); return; } P.x = st.gx; P.z = st.gz + 1.5; P.y = 0; RIDE = null; setMode('foot'); P.mesh.visible = true; toast('This is ' + st.n + '.', ''); }

/* ---------- camera ---------- */
const _tv = new THREE.Vector3();
function updateCamera(dt) {
  let tx = P.x, ty = P.y + 1.5, tz = P.z, dist = CAM.dist;
  if (P.mode === 'train' || P.mode === 'wait') {
    const tr = RIDE.tr || TRAINS.find(t => t.T === RIDE.st.line);
    if (P.mode === 'train') { const a = tr.cars[0].position, b = tr.cars[1].position, dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx, dz) + CAM.look, cx = a.x + dx / l * (tr.L / 2 + .6), cz = a.z + dz / l * (tr.L / 2 + .6); camera.position.set(cx, a.y + .55, cz); camera.lookAt(cx + Math.sin(yaw) * 30, a.y - 1.2 - (CAM.pitch - .3) * 20, cz + Math.cos(yaw) * 30); return; }
    const st = RIDE.st; camera.position.set(st.gx + 6, Math.max(3, st.Y + 4.5), st.gz + 10); camera.lookAt(st.X, Math.max(1, st.Y + 1.5), st.Z); return;
  }
  const v = P.veh;
  if (v) { dist = v.t.kind === 'boat' ? 10 + v.t.L * .7 : v.t.kind === 'bike' ? 5.5 : 7.2 + v.speed * .045; camera.fov = lerp(camera.fov, 60 + Math.min(16, v.speed * .32), Math.min(1, dt * 3)); camera.updateProjectionMatrix(); dist *= CAM.dist / 7; ty = 1.6; if (SIM.t - CAM.lastMouse > 1.3) { let dy = v.yaw - CAM.yaw; while (dy > Math.PI) dy -= 6.2832; while (dy < -Math.PI) dy += 6.2832; CAM.yaw += dy * (1 - Math.exp(-4 * dt)); } }
  if (CAM.fp) {
    const yaw = v ? v.yaw + CAM.look : CAM.yaw, h = v ? (v.t.kind === 'boat' ? 2.2 : v.t.kind === 'bike' ? 1.5 : 1.2) : P.y + 1.66, fwd = v ? .3 : .12;
    camera.position.set(P.x + Math.sin(yaw) * fwd, h, P.z + Math.cos(yaw) * fwd); camera.lookAt(P.x + Math.sin(yaw) * 20, h - Math.sin(CAM.pitch - .3) * 20, P.z + Math.cos(yaw) * 20);
    P.mesh.visible = false; if (v && v.t.kind !== 'bike') v.mesh.visible = v.t.kind === 'boat'; return;
  }
  if (v) v.mesh.visible = true; if (P.mode === 'foot' || (v && v.t.kind)) P.mesh.visible = true;
  if (!v && camera.fov !== 60) { camera.fov = 60; camera.updateProjectionMatrix(); }
  const cp = Math.cos(CAM.pitch), sp = Math.sin(CAM.pitch);
  SHAKE = Math.max(0, SHAKE - dt * 3); const sh = SHAKE * .5;
  _tv.set(tx - Math.sin(CAM.yaw) * cp * dist + (Math.random() - .5) * sh, Math.max(.7, ty + sp * dist + (Math.random() - .5) * sh), tz - Math.cos(CAM.yaw) * cp * dist);
  camera.position.lerp(_tv, 1 - Math.exp(-14 * dt)); camera.lookAt(tx + Math.sin(CAM.yaw) * 2, ty + .3, tz + Math.cos(CAM.yaw) * 2);
}

/* ---------- markers & interaction ---------- */
const MCOL = { food: 0xf2c230, bar: 0xb86bff, store: 0x41b6e6, office: 0xaab3bd, dealer: 0xf07a1a, garage: 0x4a7dff, boat: 0x2fd3c9, golf: 0x86d46f, game: 0xe4002b, bikes: 0x41b6e6, prop: 0x2fa36b, biz: 0xd9a441, mission: 0xff5d8f };
function initMarkers() {
  const beam = new THREE.CylinderGeometry(.8, .8, 12, 10, 1, true), gem = new THREE.OctahedronGeometry(.7);
  const add = (kind, ref, ax, ay, name) => {
    const X = ax * S, Zw = -ay * S, g = new THREE.Group(), c = MCOL[kind];
    const b = new THREE.Mesh(beam, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide })); b.position.y = 6; g.add(b);
    const o = new THREE.Mesh(gem, new THREE.MeshBasicMaterial({ color: c })); o.position.y = 2.7; g.add(o); g.position.set(X, 0, Zw); scene.add(g);
    const lb = label(name, X, 4.4, Zw, 1.05, '#' + c.toString(16).padStart(6, '0')); lb.userData.near = 90;
    MARKS.push({ kind, ref, X, Z: Zw, g, gem: o, name });
  };
  for (const p of POIS) add(p.t, p, p.p[0], p.p[1], p.n);
  for (const p of PROPS) if (p.p) add('prop', p, p.p[0], p.p[1], p.n);
  for (const b of BIZ) add('biz', b, b.p[0], b.p[1], b.n);
  for (const m of MISSIONS) add('mission', m, m.start[0], m.start[1], 'Mission · ' + m.n);
  for (const T of TRANSIT) for (const st of T.stations) MARKS.push({ kind: 'station', ref: st, X: st.gx, Z: st.gz, name: st.n });
  const ring = new THREE.TorusGeometry(7, .5, 6, 28);
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: .85 })); m.rotation.x = Math.PI / 2; m.visible = false; scene.add(m); cpMesh.push(m); }
  routeLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x41e0ff })); routeLine.frustumCulled = false; routeLine.visible = false; scene.add(routeLine);
}
let CTX = null;
function findContext() {
  if (P.mode === 'train') return { text: RIDE.tr.atStop ? 'Get off at ' + RIDE.tr.atStop.n : 'Next stop: ' + RIDE.tr.T.stops[RIDE.tr.ni].st.n + ' · toward ' + trainToward(RIDE.tr), act: leaveTrain, key: RIDE.tr.atStop ? 'F' : '' };
  if (P.mode === 'wait') return { text: 'Waiting on the platform at ' + RIDE.st.n + ' — leave the station', act: () => { RIDE = null; setMode('foot'); P.mesh.visible = true; }, key: 'F' };
  if (P.mode === 'veh') { let m = nearMark(P.veh.t.kind === 'boat' ? 18 : 10, k => k === 'mission'); if (m && m.kind === 'mission' && !MIS) return { text: 'Start mission: ' + m.ref.n, act: () => startMission(m.ref), key: 'E', alt: exitVeh }; return { text: 'Get out of the ' + P.veh.t.n, act: exitVeh, key: 'F' }; }
  let bv = null, bd = 4.6; for (const v of VEH) { const d = Math.hypot(v.x - P.x, v.z - P.z) - v.t.L * .3; if (d < bd) { bd = d; bv = v; } }
  if (bv) return { text: (bv.t.kind === 'bike' ? 'Ride the ' : bv.t.kind === 'boat' ? 'Board the ' : 'Drive the ') + bv.t.n, act: () => enterVeh(bv), key: 'F' };
  let ps = null, pd = 3.4; parkedNear(P.x / S, -P.z / S, s => { const d = Math.hypot(s.X - P.x, s.Z - P.z) - 1; if (d < pd) { pd = d; ps = s; } });
  if (ps) return { text: 'Borrow the parked ' + VT[ps.type].n, act: () => takeParked(ps), key: 'F' };
  const m = nearMark(7.5); if (!m) return null;
  return { text: markText(m), act: () => useMark(m), key: 'F' };
}
function nearMark(r, f) { let b = null, bd = r; for (const m of MARKS) { if (f && !f(m.kind)) continue; const d = Math.hypot(m.X - P.x, m.Z - P.z); if (d < bd) { bd = d; b = m; } } return b; }
function markText(m) {
  const r = m.ref;
  switch (m.kind) {
    case 'station': return 'Ride the ' + r.line.n + ' from ' + r.n + ' · $' + (r.line.heavy ? '5.00' : '2.50');
    case 'food': return 'Eat at ' + r.n + ' · $' + r.cost; case 'bar': return 'Have a drink at ' + r.n + ' · $' + r.cost;
    case 'store': return 'Shop at ' + r.n; case 'office': return 'Work a shift at ' + r.n; case 'dealer': return 'Browse ' + r.n; case 'garage': return 'Use ' + r.n;
    case 'boat': return r.n; case 'golf': return 'Play ' + r.n.replace(' clubhouse', '') + ' · $60 green fee'; case 'game': return 'Ballpark box office'; case 'bikes': return 'Unlock a city bike · $3';
    case 'prop': return G.props[r.id] ? (G.home === r.id ? 'Go home · ' : 'Visit your property · ') + r.n : 'View listing · ' + r.n; case 'biz': return (G.biz[r.id] ? 'Manage ' : 'For sale · ') + r.n; case 'mission': return 'Start mission: ' + r.n;
  }
}
function interact() { if (CTX && CTX.act && CTX.key) CTX.act(); }

/* ---------- waypoint / GPS ---------- */
function setWaypoint(ax, ay, name, keep) { WAY = { x: ax, y: ay, name: name || 'Waypoint', keep: !!keep, t: 0, r: null }; reroute(); }
function clearWaypoint() { WAY = null; routeLine.visible = false; }
function reroute() {
  if (!WAY) return; const boat = P.veh && P.veh.t.kind === 'boat', ax = P.x / S, ay = -P.z / S;
  WAY.r = boat ? { path: [[ax, ay], [WAY.x, WAY.y]], len: Math.hypot(WAY.x - ax, WAY.y - ay) * S } : route(ax, ay, WAY.x, WAY.y);
  if (!WAY.r) { routeLine.visible = false; return; }
  const pts = WAY.r.path.map(p => new THREE.Vector3(p[0] * S, .9, -p[1] * S)); routeLine.geometry.dispose(); routeLine.geometry = new THREE.BufferGeometry().setFromPoints(pts); routeLine.visible = true;
}

/* ---------- jobs ---------- */
const DOCKS = POIS.filter(p => p.t === 'boat').map(p => ({ n: p.n.replace(' boat rental', ''), p: p.w })).concat([{ n: 'North Avenue Beach', p: [200, 1700] }, { n: 'Oak Street Beach', p: [275, 1050] }, { n: 'Wolf Point', p: [-380, 340] }, { n: 'Shedd Aquarium steps', p: [600, -1245] }]);
function randCorner(ax, ay, dmin, dmax) { for (let k = 0; k < 60; k++) { const it = INTERS[Math.floor(Math.random() * INTERS.length)], d = Math.hypot(it.x - ax, it.y - ay) * S; if (d >= dmin && d <= dmax && !it.ns.exp && !it.ew.exp) return { x: it.x + it.ns.w / 2 - 2, y: it.y + it.ew.w / 2 - 2, n: it.ns.name + ' & ' + it.ew.name }; } return null; }
function toggleJob() {
  if (JOB) { JOB = null; clearWaypoint(); toast('Off the clock.', ''); return; }
  if (MIS) { toast('Finish the mission first', 'bad'); return; }
  if (P.mode !== 'veh') { toast('Get in a car, on a bike or in a boat, then press J to pick up work', ''); return; }
  const k = P.veh.t.kind; JOB = { kind: k === 'boat' ? 'water' : k === 'bike' ? 'courier' : 'ride', stage: 0, n: 0 }; jobLeg(true);
}
function jobLeg(pick) {
  const ax = P.x / S, ay = -P.z / S, j = JOB; let tg;
  if (j.kind === 'water') { const c = DOCKS.filter(d => Math.hypot(d.p[0] - ax, d.p[1] - ay) > 120); const d = c[Math.floor(Math.random() * c.length)]; tg = { x: d.p[0], y: d.p[1], n: d.n }; }
  else if (j.kind === 'courier' && pick) { const f = POIS.filter(p => p.t === 'food').sort((a, b) => Math.hypot(a.p[0] - ax, a.p[1] - ay) - Math.hypot(b.p[0] - ax, b.p[1] - ay))[Math.floor(Math.random() * 3)]; tg = { x: f.p[0], y: f.p[1], n: f.n }; }
  else tg = pick ? randCorner(ax, ay, 200, 650) : randCorner(ax, ay, j.kind === 'courier' ? 350 : 650, j.kind === 'courier' ? 1000 : 2300);
  if (!tg) { JOB = null; return; }
  j.stage = pick ? 0 : 1; j.tg = tg; j.t0 = SIM.t; j.d0 = Math.hypot(tg.x - ax, tg.y - ay) * S; setWaypoint(tg.x, tg.y, tg.n, true);
  const surge = (WX.rain > .3 || WX.snow > .3 ? 1.5 : 1) * (gameDayActive() ? 1.4 : 1) * (SIM.rush ? 1.2 : 1); if (!pick) j.pay = Math.round(((j.kind === 'water' ? 220 : j.kind === 'courier' ? 140 : 150) + j.d0 * (j.kind === 'water' ? .6 : j.kind === 'courier' ? .55 : .45)) * surge * (1 + Math.min(2, G.stats.fares / 25))), j.surge = surge;
  toast(pick ? ({ ride: 'Fare request', courier: 'Order ready', water: 'Water taxi call' })[j.kind] + ' · pick up at ' + tg.n : 'Drop off at ' + tg.n + ' · pays about $' + j.pay + (surge > 1.1 ? ' (surge ×' + surge.toFixed(1) + ')' : ''), '');
}
function updateJob() {
  const j = JOB; if (!j) return; if (P.mode !== 'veh') { JOB = null; clearWaypoint(); toast('Job dropped — you left the vehicle.', 'bad'); return; }
  const d = Math.hypot(j.tg.x * S - P.x, -j.tg.y * S - P.z); j.dist = d;
  if (d < (j.kind === 'water' ? 20 : 11) && P.speed < 3) {
    if (j.stage === 0) jobLeg(false);
    else { const quick = clamp(1.3 - (SIM.t - j.t0) / (j.d0 / 9 + 20), 0, .5), tip = Math.round(j.pay * quick * .6); G.stats.fares++; earn(j.pay + tip, ({ ride: 'Fare', courier: 'Delivery', water: 'Water taxi' })[j.kind] + (tip ? ' + $' + tip + ' tip' : '')); j.n++; jobLeg(true); }
  }
}

/* ---------- missions ---------- */
function startMission(m) {
  if (MIS) return; if (JOB) { JOB = null; }
  const k = P.veh ? (P.veh.t.kind || 'car') : 'foot';
  if (m.need && m.need !== k) { toast('This one needs a ' + m.need + '. ' + (m.need === 'boat' ? 'Rent one at a harbor.' : m.need === 'bike' ? 'Unlock one at a bike share dock.' : 'Pull up in a car.'), 'bad'); return; }
  if (G.misDay[m.id] === G.day) { toast('Already run today — come back tomorrow', 'bad'); return; }
  MIS = { m, idx: 0, got: new Set(), left: m.time }; banner(m.n, m.d); nextCp();
}
function nextCp() { const M = MIS, m = M.m; cpMesh.forEach(c => c.visible = false); if (m.any) { m.cps.forEach((c, k) => { if (!M.got.has(k)) { cpMesh[k].visible = true; cpMesh[k].position.set(c[0] * S, 3, -c[1] * S); } }); clearWaypoint(); } else { const c = m.cps[M.idx]; cpMesh[0].visible = true; cpMesh[0].position.set(c[0] * S, 3, -c[1] * S); cpMesh[0].scale.setScalar(m.need === 'boat' ? 2.4 : 1); setWaypoint(c[0], c[1], 'Checkpoint ' + (M.idx + 1) + '/' + m.cps.length, true); } }
function endMission(win) { const m = MIS.m; cpMesh.forEach(c => c.visible = false); clearWaypoint(); MIS = null; if (win) { G.misDay[m.id] = G.day; banner('Mission complete', m.n); earn(m.pay, m.n); } else toast('Mission failed: ' + m.n + '. Try again any time.', 'bad'); }
function updateMission(dt) {
  const M = MIS; if (!M) return; const m = M.m; M.left -= dt; if (M.left <= 0) return endMission(false);
  if (m.need && (!P.veh || (P.veh.t.kind || 'car') !== m.need)) { if (P.mode !== 'veh') { M.out = (M.out || 0) + dt; if (M.out > 12) return endMission(false); } } else M.out = 0;
  const R = m.need === 'boat' ? 22 : 12;
  if (m.any) { m.cps.forEach((c, k) => { if (!M.got.has(k) && Math.hypot(c[0] * S - P.x, -c[1] * S - P.z) < R + 4) { M.got.add(k); toast('Landmark ' + M.got.size + ' of ' + m.cps.length, 'good'); nextCp(); } }); if (M.got.size === m.cps.length) endMission(true); }
  else { const c = m.cps[M.idx]; if (Math.hypot(c[0] * S - P.x, -c[1] * S - P.z) < R) { M.idx++; if (M.idx >= m.cps.length) endMission(true); else nextCp(); } }
}

/* ---------- input ---------- */
function initInput() {
  addEventListener('keydown', e => {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (!RUN) return; const c = e.code; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
    if (e.repeat) return; KEYS[c] = true; uiKey(c);
  });
  addEventListener('keyup', e => { KEYS[e.code] = false; });
  addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; });
  const el = renderer.domElement; let drag = false, lx = 0, ly = 0;
  el.addEventListener('mousedown', e => { drag = true; lx = e.clientX; ly = e.clientY; });
  addEventListener('mouseup', () => drag = false);
  addEventListener('mousemove', e => { if (!drag || PAUSE) return; const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; if (P.mode === 'train' || (CAM.fp && P.veh)) CAM.look = clamp(CAM.look - dx * .005, -2.6, 2.6); else CAM.yaw -= dx * .0055; CAM.pitch = clamp(CAM.pitch + dy * .004, .04, 1.25); CAM.lastMouse = SIM.t; });
  el.addEventListener('wheel', e => { if (EARTH.on) { EARTH.d = clamp(EARTH.d * (e.deltaY > 0 ? 1.14 : .88), 25, 5200); e.preventDefault(); return; } CAM.dist = clamp(CAM.dist * (e.deltaY > 0 ? 1.1 : .9), 3.5, 26); e.preventDefault(); }, { passive: false });
  el.addEventListener('contextmenu', e => e.preventDefault());
  initTouch();
}

/* ---------- Earth view: a free aerial camera over the whole map ---------- */
const EARTH = { on: false, x: 0, z: 0, d: 650, yaw: 0, tilt: .9 };
function toggleEarth() {
  EARTH.on = !EARTH.on;
  if (EARTH.on) { EARTH.x = P.x; EARTH.z = P.z; EARTH.d = 650; EARTH.yaw = 0; EARTH.tilt = .9; toast('Earth view — WASD pan · wheel or Z/X zoom · Q/E rotate · R/F tilt · T jump here · B back', ''); }
  else { camera.near = .4; camera.far = 7000; camera.updateProjectionMatrix(); toast('Back on the ground.', ''); }
  if (EARTH.on) { EARTH.vis = P.mesh.visible; P.mesh.visible = true; } else P.mesh.visible = EARTH.vis !== false;
}
function updateEarth(dt) {
  const E = EARTH, k = c => KEYS[c] ? 1 : 0, f = k('KeyW') + k('ArrowUp') - k('KeyS') - k('ArrowDown'), r = k('KeyD') + k('ArrowRight') - k('KeyA') - k('ArrowLeft'), fx = -Math.sin(E.yaw), fz = -Math.cos(E.yaw), sp = (E.d * .9 + 30) * dt * (KEYS.ShiftLeft ? 2.5 : 1);
  E.x = clamp(E.x + (fx * f - fz * r) * sp, (WB.x0 - 300) * S, 1700 * S); E.z = clamp(E.z + (fz * f + fx * r) * sp, -(WB.y1 + 300) * S, -(WB.y0 - 300) * S);
  E.yaw += (k('KeyQ') - k('KeyE')) * dt * .9; E.tilt = clamp(E.tilt + (k('KeyR') - k('KeyF')) * dt * .6, .1, 1.54); E.d = clamp(E.d * Math.pow(1.9, (k('KeyX') - k('KeyZ')) * dt), 25, 5200);
  const ch = Math.cos(E.tilt) * E.d; camera.position.set(E.x - fx * ch, Math.max(3, Math.sin(E.tilt) * E.d), E.z - fz * ch); camera.lookAt(E.x, 0, E.z);
  const nr = clamp(E.d * .02, .4, 45); if (Math.abs(camera.near - nr) > nr * .15) { camera.near = nr; camera.far = 9000; camera.updateProjectionMatrix(); }
}
function earthJump() { // drop the player at the spot under the crosshair
  if (P.mode !== 'foot') { toast('Get out of the vehicle first.', 'bad'); return; }
  const n = nearestNode(EARTH.x / S, -EARTH.z / S); if (!n) return; P.x = (n.x + 9) * S; P.z = -(n.y + 9) * S; P.y = 0; toggleEarth(); toast('Dropped in at ' + locText(n.x, n.y), 'good');
}

/* ---------- boot + loop ---------- */
function placePlayer() {
  if (G.pos) { P.x = G.pos.x; P.z = G.pos.z; P.yaw = G.pos.yaw || Math.PI; } else { const h = PROPS[0].p; P.x = (h[0] - 3.5) * S; P.z = -(h[1] + 9) * S; P.yaw = Math.PI; }
  CAM.yaw = P.yaw; P.y = 0; P.mode = 'foot'; P.veh = null; RIDE = null;
  const p = { x: P.x, z: P.z }; resolve(p, .5); P.x = p.x; P.z = p.z;
  if (!VEH.some(v => v.owned)) { const t = G.active && VT[G.active].kind !== 'boat' ? G.active : 'hatch'; if (G.pos) { const n = nearestNode(P.x / S, -P.z / S); spawnVeh(t, (n.x + 3.5) * S, -(n.y + 10) * S, Math.PI, true); } else spawnVeh(t, -1094.45 * S, -3447 * S, Math.PI, true); for (const l of LMAP.ns[-1100]) if (segOf(l, 3447)) for (let q = Math.floor(3438 / SLOT); q <= Math.floor(3456 / SLOT); q++) { const k = slotKey(l, q, 1); TAKEN.add(k); SLOTS.set(k, null); } }
}
function startGame(g) {
  G = g; if (!G.set.gfx) G.set.gfx = 'high'; setGfx(G.set.gfx); initAudio(); SND.on = G.set.snd !== 0; for (const v of VEH.slice()) removeVeh(v); JOB = MIS = WAY = null; placePlayer(); pickWeather(); WX.until = SIM.t + 200;
  for (let k = 0; k < 40; k++) if (!updateChunks(P.x, P.z, 4)) break;
  document.getElementById('start').classList.add('hidden'); document.getElementById('hud').classList.remove('hidden'); RUN = true; PAUSE = false; checkStars();
  FPSW.t = performance.now(); FPSW.n = 0;
  toast('Welcome to Chicago. Your hatchback is parked just up Seminary — press F next to it, or borrow any car at the curb. Tab opens your phone, M the map.', '');
}
let HEAD = null; const FPSW = { t: 0, n: 0 };
function updateHeadlights() {
  const v = P.veh, on = v && v.t.kind !== 'boat' && SIM.night > .35; HEAD.intensity = on ? (v.t.kind === 'bike' ? 1.2 : 3.2) * SIM.night : 0; if (!on) return;
  const fx = Math.sin(v.yaw), fz = Math.cos(v.yaw); HEAD.position.set(v.x + fx * v.t.L * .45, 1, v.z + fz * v.t.L * .45); HEAD.target.position.set(v.x + fx * 26, 0, v.z + fz * 26); HEAD.target.updateMatrixWorld();
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; frameN++;
  if (!RUN) { const a = now / 9000; camera.position.set(-860 + Math.cos(a) * 190, 95, -2925 + Math.sin(a) * 190); camera.lookAt(-845, 8, -2922); if (frameN % 4 === 0) updateChunks(-845, -2922, 1); SIM.t += dt; updateSky(dt, -1050, 3650); skyMesh.position.copy(camera.position); for (const f of ANIM) f(now / 1000); renderer.render(scene, camera); return; }
  if (PAUSE) { renderer.render(scene, camera); return; }
  SIM.t += dt; G.t += dt * G.set.speed; if (G.t >= 1440) { G.t -= 1440; G.day++; G.doy += 6; daily(); }
  const hr = Math.floor(G.t / 60); if (hr !== G.lastHour) { G.lastHour = hr; tickStocks(); }
  G.energy = Math.max(0, G.energy - dt * .045);
  if (EARTH.on) { updateEarth(dt); if (P.mode !== 'foot' && P.mode !== 'veh') updateRide(dt); } else if (P.mode === 'foot') updateFoot(dt); else if (P.mode === 'veh') updateDrive(dt); else updateRide(dt);
  for (const v of VEH) { if (v !== P.veh && (v.vx || v.vz)) driveVeh(v, dt, 0, 0, true); syncVeh(v); }
  const pax = P.x / S, pay = -P.z / S;
  updateSky(dt, pax, pay); MAT.sigNS.color.setHex(SIGC[sig('ns')]).convertSRGBToLinear(); MAT.sigEW.color.setHex(SIGC[sig('ew')]).convertSRGBToLinear();
  if (EARTH.on) { updateCars(dt, EARTH.x, EARTH.z, EARTH.x / S, -EARTH.z / S); updatePeds(dt, EARTH.x, EARTH.z, EARTH.x / S, -EARTH.z / S, 0); } else { updateCars(dt, P.x, P.z, pax, pay); updatePeds(dt, P.x, P.z, pax, pay, P.speed); } updateTrains(dt); updateJob(); updateMission(dt);
  for (const f of ANIM) f(SIM.t);
  if (EARTH.on) { if (frameN % 2 === 0) updateChunks(EARTH.x, EARTH.z, 2); } else if (frameN % 5 === 0) updateChunks(P.x, P.z, 1);
  if (frameN % 240 === 0) ambientParked();
  if (WAY) { WAY.t += dt; if (WAY.t > 2.5) { WAY.t = 0; reroute(); } if (!WAY.keep && Math.hypot(WAY.x - pax, WAY.y - pay) < 16) { toast('You have arrived: ' + WAY.name, 'good'); clearWaypoint(); } }
  if (!EARTH.on) updateCamera(dt); skyMesh.position.copy(camera.position); updatePrecip(dt); updateAudio(); updateHeadlights();
  for (const m of MARKS) if (m.gem) m.gem.rotation.y = SIM.t * 1.5;
  for (const c of cpMesh) if (c.visible) c.rotation.z = SIM.t;
  if (frameN % 8 === 0) { CTX = findContext(); updateHUD(); const cx = camera.position.x, cz = camera.position.z; for (const l of LABELS) { const d = Math.abs(l.position.x - cx) + Math.abs(l.position.z - cz); l.visible = d < (l.userData.near || (l.scale.y > 10 ? 3200 : 520)); } }
  if (frameN % 1200 === 0) save();
  if (FPSW.n >= 0) { FPSW.n++; if (now - FPSW.t > 7000) { const fps = FPSW.n / ((now - FPSW.t) / 1000); FPSW.n = -1; if (fps < 26 && G.set.gfx !== 'low' && !G.set.gfxSet) { G.set.gfx = 'low'; setGfx('low'); toast('Graphics set to Low to keep things smooth. Change it under Phone › Free roam.', ''); } } }
  renderer.render(scene, camera);
}
async function boot() {
  const ld = document.getElementById('load'); try { await Promise.race([document.fonts.load('700 40px "Big Shoulders Display"'), new Promise(r => setTimeout(r, 1500))]); } catch (e) { }
  initWorld(); initRender(); buildGround(); buildRoads(); buildTransit(); buildLandmarks(); initSim(); P.mesh = playerMesh(); P.mesh.visible = false; initMarkers(); drawBaseMap(); initInput(); initUI();
  HEAD = new THREE.SpotLight(0xfff0d0, 0, 70, .55, .7, 1.4); scene.add(HEAD); scene.add(HEAD.target);
  G = freshGame(); P.x = -845; P.z = -2922; updateSky(.5, -1050, 3650); updateChunks(-845, -2922, 30);
  ld.classList.add('hidden'); document.getElementById('startbtns').classList.remove('hidden');
  if (window.claude && window.claude.hot) { try { window.claude.hot.snapshot(() => { save(); return { ok: 1 }; }); } catch (e) { } }
  requestAnimationFrame(frame);
}
