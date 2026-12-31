'use strict';
/* ============================================================
   SIMULATION — clock, seasons, weather and sky lighting,
   traffic signals, AI traffic, pedestrians, trains, sound.
   ============================================================ */
const SIM = { t: 0, cars: [], peds: [], grip: 1, night: 0, sunAlt: 1 };
const WX = { cur: 'clear', until: 0, cloud: 0, rain: 0, snow: 0, fog: 0, flash: 0, nextFlash: 8, lake: 0 };
const CARN = 96, PEDN = 190;
const CT = [
  { L: 4.5, W: 1.85, H: 1.45, p: 'car', cols: [0xd9d9d9, 0x2b2b2b, 0x8b1e1e, 0x1e3f66, 0x9aa3ab, 0xf2f2f2, 0x3f5a3f, 0x6b4a2f, 0x101214, 0xb9bcc0] },
  { L: 4.8, W: 2, H: 1.78, p: 'suv', cols: [0x1d1f22, 0xe8e8e8, 0x5a6672, 0x7a1f1f, 0x23415c] },
  { L: 4.6, W: 1.85, H: 1.48, p: 'car', cols: [0xf2c230] },
  { L: 6.8, W: 2.3, H: 2.8, p: 'van', cols: [0xf4f4f4, 0x7a5a2a, 0x4a2f6b, 0xd98e1f, 0xe9e2d0] },
  { L: 12, W: 2.6, H: 3.1, p: 'van', cols: [0xeef2f5, 0xdfe7ee] },
  { L: 6, W: 2.15, H: 2.5, p: 'van', cols: [0xf4f4f4] },
];
const CONS = [{ axis: 'ns', c: -800, a: 2510, b: 2590 }, { axis: 'ew', c: 800, a: -190, b: -110 }, { axis: 'ns', c: -1600, a: 3310, b: 3390 }, { axis: 'ew', c: 3200, a: -1390, b: -1310 }, { axis: 'ew', c: 5200, a: -1490, b: -1410 }];
const IC = {}; let iWheel, iTorso, iHead, iLeg, iArm, iDog, rainFx, snowFx, carGlow, TRAIL;
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v3 = new THREE.Vector3(), _s3 = new THREE.Vector3(), _c = new THREE.Color(), _o = {};
const UP = new THREE.Vector3(0, 1, 0), LDIR = new THREE.Vector3(.4, .8, .3);
function setInst(im, k, x, y, z, yaw, sx, sy, sz) { _q.setFromAxisAngle(UP, yaw); _m4.compose(_v3.set(x, y, z), _q, _s3.set(sx, sy, sz)); im.setMatrixAt(k, _m4); }
function setInstP(im, k, x, y, z, yaw, pitch, sx, sy, sz) { _e.set(pitch, yaw, 0); _q.setFromEuler(_e); _m4.compose(_v3.set(x, y, z), _q, _s3.set(sx, sy, sz)); im.setMatrixAt(k, _m4); }
const colL = h => _c.setHex(h).convertSRGBToLinear();

function season() { const d = G.doy % 365; return d < 60 || d >= 335 ? 'winter' : d < 152 ? 'spring' : d < 244 ? 'summer' : 'autumn'; }
function isGameDay() { const s = season(); return s !== 'winter' && G.day % 2 === 0; }
function gameDayActive() { const h = G.t / 60; return isGameDay() && h >= 10.5 && h < 17; }
function nearWrigley(ax, ay) { return Math.hypot(ax + 1060, ay - 3650) < 520; }

function initSim() {
  const box = new THREE.BoxGeometry(1, 1, 1), inst = (geo, mat, n, shadow) => { const m = new THREE.InstancedMesh(geo, mat, n); for (let k = 0; k < n; k++) m.setColorAt(k, _c.setHex(0xffffff)); m.frustumCulled = false; m.count = 0; m.castShadow = !!shadow; scene.add(m); return m; };
  for (const p of ['car', 'suv', 'van']) IC[p] = { body: inst(CARGEO[p].body, MAT.paint, CARN, 1), glass: inst(CARGEO[p].glass, MAT.cglass, CARN), lights: inst(CARGEO[p].lights, MAT.clight, CARN), n: 0 };
  iWheel = inst(CARGEO.wheel, MAT.tire, CARN * 4);
  const cloth = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 });
  iTorso = inst(box, cloth, PEDN, 1); iLeg = inst(box, cloth, PEDN * 2, 1); iArm = inst(box, cloth, PEDN * 2); iHead = inst(new THREE.IcosahedronGeometry(1, 1), cloth, PEDN);
  iDog = inst(box, pm(0x7a5a3a), 60, 1);
  for (const d of DIAG) d.W = mkPath(d.p.map(q => [q[0], q[1], 0]));
  TRAIL = mkPath(SHORE.map(([y, x]) => [x - 17, y, 0]));
  // rain streaks and snowflakes follow the camera
  const NR = 1100, rp = new Float32Array(NR * 6); for (let k = 0; k < NR; k++) { const x = (Math.random() - .5) * 60, y = Math.random() * 30, z = (Math.random() - .5) * 60; rp.set([x, y, z, x + .12, y - 1.1, z], k * 6); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  rainFx = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: LC(0xbcd0e0), transparent: true, opacity: .35, depthWrite: false })); rainFx.frustumCulled = false; rainFx.visible = false; scene.add(rainFx);
  const NS = 1700, sp = new Float32Array(NS * 3); for (let k = 0; k < NS; k++) { sp[k * 3] = (Math.random() - .5) * 70; sp[k * 3 + 1] = Math.random() * 34; sp[k * 3 + 2] = (Math.random() - .5) * 70; }
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  snowFx = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: .24, map: MAT.dot, transparent: true, opacity: .95, depthWrite: false })); snowFx.frustumCulled = false; snowFx.visible = false; scene.add(snowFx);
  // soft glow on headlights at night
  g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CARN * 6), 3));
  carGlow = new THREE.Points(g, new THREE.PointsMaterial({ color: LC(0xfff0c8), size: 1.5, map: MAT.dot, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); carGlow.frustumCulled = false; scene.add(carGlow);
  // construction zones
  const barrels = [];
  for (const z of CONS) { const l = LMAP[z.axis][z.c][0]; z.l = l; for (let t = z.a; t <= z.b; t += 6) barrels.push(z.axis === 'ns' ? [(z.c + 2.5) * S, .55, -t * S] : [t * S, .55, -(z.c - 2.5) * S]); }
  const bm = new THREE.InstancedMesh(new THREE.CylinderGeometry(.3, .38, 1.1, 10), pm(0xf07a1a), barrels.length), bs = new THREE.InstancedMesh(new THREE.CylinderGeometry(.34, .36, .22, 10), pm(0xf4f4f4), barrels.length);
  barrels.forEach((b, k) => { _m4.makeTranslation(b[0], b[1], b[2]); bm.setMatrixAt(k, _m4); _m4.makeTranslation(b[0], b[1] + .15, b[2]); bs.setMatrixAt(k, _m4); }); for (const m of [bm, bs]) { m.frustumCulled = false; m.castShadow = true; scene.add(m); }
  initTrains();
}

/* ---------- time, sky, weather ---------- */
const WXT = { clear: [.12, 0, 0, 0], cloudy: [.85, 0, 0, .05], rain: [.95, .7, 0, .15], storm: [1, 1, 0, .2], fog: [.7, 0, 0, 1], snow: [.95, 0, 1, .3] };
const WXP = { winter: { clear: .28, cloudy: .24, snow: .38, fog: .1 }, spring: { clear: .4, cloudy: .25, rain: .2, fog: .1, storm: .05 }, summer: { clear: .5, cloudy: .18, rain: .12, storm: .15, fog: .05 }, autumn: { clear: .4, cloudy: .26, rain: .2, fog: .14 } };
const WXN = { clear: 'Clear', cloudy: 'Overcast', rain: 'Rain', storm: 'Thunderstorm', fog: 'Fog off the lake', snow: 'Snow' };
function pickWeather() {
  if (G.set.wx !== 'auto') { WX.cur = G.set.wx; WX.until = 1e12; return; }
  const p = WXP[season()]; let r = Math.random(), k; for (k in p) { r -= p[k]; if (r <= 0) break; } WX.cur = k; WX.until = SIM.t + 120 + Math.random() * 220;
}
const C1 = new THREE.Color(), C2 = new THREE.Color(), C3 = new THREE.Color(), C4 = new THREE.Color();
const hx = (c, h) => c.setHex(h).convertSRGBToLinear();
const SEAS = { spring: [0x5b8040, 0x44762f, 0x1f5f8f], summer: [0x4a6836, 0x2f5a28, 0x1d6494], autumn: [0x7c7c40, 0xb0601f, 0x25587a], winter: [0x7c7a5c, 0x5c5044, 0x3f5866] };
let _skyT = 0, _envKey = '', _envT = -99;
function updateSky(dt, pax, pay) {
  if (SIM.t > WX.until || (G.set.wx !== 'auto' && WX.cur !== G.set.wx)) pickWeather();
  const tg = WXT[WX.cur], k = 1 - Math.exp(-dt * .25); WX.lake = clamp(1 - (shoreX(pay) - pax) / 520, 0, 1);
  WX.cloud = lerp(WX.cloud, tg[0], k); WX.rain = lerp(WX.rain, tg[1], k); WX.snow = lerp(WX.snow, tg[2] * (1 + .5 * WX.lake) / 1.5, k); WX.fog = lerp(WX.fog, Math.min(1, tg[3] + (tg[3] > .1 ? .35 * WX.lake : 0)), k);
  const sn = season();
  if (WX.snow > .15) G.snow = Math.min(1, G.snow + WX.snow * dt * .012); else G.snow = Math.max(0, G.snow - dt * (sn === 'winter' ? .0012 : .012));
  G.wet = clamp(G.wet + (WX.rain > .2 ? dt * .08 : -dt * .015), 0, 1);
  SIM.grip = Math.max(.4, 1 - .27 * G.wet - .52 * Math.min(1, G.snow * 1.1 + WX.snow * .25));
  // sun position
  const dl = sn === 'winter' ? 9.5 : sn === 'summer' ? 15 : 12.2, h = G.t / 60, rise = 12 - dl / 2, inWin = h > rise - 1.5 && h < rise + dl + 1.5;
  const a2 = inWin ? Math.sin((h - rise) / dl * Math.PI) : -.5; SIM.sunAlt = a2;
  const df = clamp((a2 + .1) / .32, 0, 1), dusk = clamp(1 - Math.abs(a2 - .05) / .24, 0, 1) * (1 - WX.cloud * .7), nt = 1 - df; SIM.night = nt;
  const az = (h - rise) / dl * Math.PI, el = Math.asin(clamp(a2 * (sn === 'winter' ? .55 : .88), .07, .95));
  if (df > .03) LDIR.set(Math.cos(az) * Math.cos(el), Math.sin(el), .45 * Math.cos(el)).normalize(); else LDIR.set(-.35, .75, .5).normalize();
  if (WX.cur === 'storm') { WX.nextFlash -= dt; if (WX.nextFlash < 0) { WX.flash = 1; WX.nextFlash = 4 + Math.random() * 11; thunder(); } } WX.flash = Math.max(0, WX.flash - dt * 5);
  // sky colours (linear)
  const ov = Math.min(1, WX.cloud * .9 + WX.fog * .5 + Math.min(.4, WX.snow));
  hx(C1, 0x2c6fd6).lerp(hx(C3, 0x7e8993), ov).lerp(hx(C3, 0x3a4c86), dusk * .5).lerp(hx(C3, 0x02040a), nt).lerp(hx(C3, 0xdfe8ff), WX.flash * .6);
  hx(C2, 0xb7d5f0).lerp(hx(C3, 0xb5bcc1), ov).lerp(hx(C3, 0xd0d6da), WX.fog * .8).lerp(hx(C3, 0xf2a060), dusk * .6).lerp(hx(C3, 0x1c1a26), nt).lerp(hx(C3, 0xdfe8ff), WX.flash * .6);
  SKYU.uTop.value.copy(C1); SKYU.uHor.value.copy(C2); scene.fog.color.copy(C2); SKYU.uTime.value += dt;
  SKYU.uCloud.value = Math.max(WX.cloud, WX.fog * .9); SKYU.uNight.value = nt * (1 - ov);
  SKYU.uCloudCol.value.setScalar(lerp(1.05, .5, WX.rain * .8 + (WX.cur === 'storm' ? .2 : 0))).lerp(hx(C3, 0xf4b27a), dusk * .5).multiplyScalar(lerp(1, .05, nt)).lerp(hx(C3, 0xffffff), WX.flash);
  hx(C4, 0xfff1d8).lerp(hx(C3, 0xff8a3c), dusk * .75); const sI = df * (1 - .8 * WX.cloud);
  SKYU.uSunDir.value.copy(LDIR); SKYU.uSunCol.value.copy(C4).multiplyScalar(df > .03 ? sI : .12 * (1 - ov));
  const far = lerp(lerp(4200, 2600, nt), 330, WX.fog) * (1 - .5 * WX.rain) * (1 - .62 * Math.min(1, WX.snow)); scene.fog.far = Math.max(210, far); scene.fog.near = scene.fog.far * (WX.fog > .5 ? .02 : .1);
  if (df > .03) { sun.color.copy(C4); sun.intensity = 3.1 * sI + .15; } else { hx(sun.color, 0x8fa6d8); sun.intensity = .28 * (1 - ov * .7); }
  const ev = typeof EARTH !== 'undefined' && EARTH.on, hs = ev ? clamp(EARTH.d * .75, 165, 950) : 165, q = hs / 40, sx = Math.round((ev ? EARTH.x : P.x) / q) * q, sz = Math.round((ev ? EARTH.z : P.z) / q) * q, sd = hs * 2.6, shc = sun.shadow.camera;
  if (shc.right !== hs) { shc.left = shc.bottom = -hs; shc.right = shc.top = hs; shc.near = hs * .12; shc.far = hs * 5.5; shc.updateProjectionMatrix(); sun.shadow.normalBias = .5 * hs / 165; }
  sun.position.set(sx + LDIR.x * sd, LDIR.y * sd, sz + LDIR.z * sd); sun.target.position.set(sx, 0, sz); sun.target.updateMatrixWorld();
  if (ev) { scene.fog.far = Math.max(scene.fog.far, EARTH.d * 3.2 + 1500) * (1 - .5 * WX.fog); scene.fog.near = scene.fog.far * .22; }
  hemi.intensity = .1 + .3 * df * (1 - .25 * ov) + nt * .2 + WX.flash * 2; hx(hemi.color, 0xe9eff7).lerp(hx(C3, 0x56618a), nt); hx(hemi.groundColor, 0x6a665c).lerp(hx(C3, 0x4a3a26), nt);
  renderer.toneMappingExposure = lerp(.95, 1.02, df);
  if (skyMesh) skyMesh.position.copy(camera.position);
  _skyT -= dt; if (_skyT > 0) return; _skyT = .5;
  const em = nt * .8; for (const m of FAC) MAT[m].emissiveIntensity = em; const wm = sn === 'winter' ? TREETEX.branch : TREETEX.leaf; if (MAT.crown.map !== wm) { MAT.crown.map = wm; MAT.crown.needsUpdate = true; } MAT.store.emissiveIntensity = nt * .95; MAT.far.emissiveIntensity = em * .8; MAT.sign.emissiveIntensity = .03 + nt * .3;
  const sc = SEAS[sn], snw = G.snow, SN = C3.setRGB(1.25, 1.28, 1.32);
  { const fv = 1 + snw * .9, ws = sn === 'winter' ? .86 : sn === 'autumn' ? .95 : 1; for (const m of FARMATS) m.color.setRGB(fv * (sn === 'autumn' ? 1.08 : 1), fv * ws, fv * ws * (sn === 'winter' ? .9 : 1)); }
  hx(MAT.park.color, sc[0]).lerp(SN, snw * .92); hx(MAT.crown.color, sc[1]).multiplyScalar(sn === 'winter' ? .7 : 1.9).lerp(C3.setRGB(.9, .93, .96), snw * .6); hx(MAT.lake.uniforms.uDeep.value, sc[2]).lerp(hx(C3, 0x5d6b73), WX.cloud * .5);
  MAT.ground.color.setScalar(.62 - .3 * G.wet).lerp(C3.setRGB(1.5, 1.53, 1.58), snw * .9); MAT.ground.roughness = lerp(.95, .5, G.wet);
  hx(MAT.sand.color, 0xe2cf9c).lerp(C3.setRGB(1.2, 1.22, 1.25), snw * .85);
  for (const m of [MAT.rMajor, MAT.rLocal, MAT.rExp, MAT.rPatch]) { m.color.setScalar(1 - .58 * G.wet).lerp(C3.setRGB(6, 6.2, 6.5), snw * .5); m.roughness = lerp(.92, .26, G.wet); }
  MAT.flat.emissiveIntensity = MAT.roof.emissiveIntensity = snw * .3 * (.08 + .92 * df);
  MAT.pool.opacity = nt * .8; MAT.glow.opacity = nt * .85; hx(MAT.lamp.color, 0x7d8084).lerp(C3.setRGB(2.4, 2, 1.4), nt); carGlow.material.opacity = nt * .9;
  for (const o of SEASONAL.summer) o.visible = sn === 'summer' && WX.rain < .2; for (const o of SEASONAL.boats) o.visible = sn !== 'winter';
  const key = Math.round(G.t / 12) + WX.cur + Math.round(ov * 3) + sn; if (key !== _envKey && SIM.t - _envT > 3) { _envKey = key; _envT = SIM.t; regenEnv(); }
}
function updatePrecip(dt) {
  const r = WX.rain, s = Math.min(1, WX.snow), cx = camera.position.x, cy = Math.max(0, camera.position.y - 13), cz = camera.position.z;
  rainFx.visible = r > .06; snowFx.visible = s > .06 && s >= r;
  if (rainFx.visible) { const pos = rainFx.geometry.attributes.position.array, N = pos.length / 6, n = Math.floor(N * clamp(r * 1.1, .1, 1)); rainFx.geometry.setDrawRange(0, n * 2); for (let k = 0; k < n; k++) { let y = pos[k * 6 + 1] - 34 * dt; if (y < 1.1) y += 30; pos[k * 6 + 1] = y; pos[k * 6 + 4] = y - 1.1; } rainFx.geometry.attributes.position.needsUpdate = true; rainFx.position.set(cx, cy, cz); }
  if (snowFx.visible) { const pos = snowFx.geometry.attributes.position.array, N = pos.length / 3, n = Math.floor(N * clamp(s * 1.1, .1, 1)), w = 2.5 + WX.lake * 3; snowFx.geometry.setDrawRange(0, n); for (let k = 0; k < n; k++) { let y = pos[k * 3 + 1] - 3 * dt; pos[k * 3] += (w + Math.sin(SIM.t + k) * .8) * dt; if (pos[k * 3] > 35) pos[k * 3] -= 70; if (y < 0) y += 34; pos[k * 3 + 1] = y; } snowFx.geometry.attributes.position.needsUpdate = true; snowFx.position.set(cx, cy, cz); }
}
function sig(axis) { const c = SIM.t % 36; if (axis === 'ns') return c < 15 ? 0 : c < 18 ? 1 : 2; return c < 18 ? 2 : c < 33 ? 0 : 1; }
const SIGC = [0x22dd55, 0xf2c230, 0xee2222];

/* ---------- AI traffic ---------- */
function newCarBase(type) { const t = CT[type]; return { type, col: t.cols[Math.floor(Math.random() * t.cols.length)], v: 0, agg: .82 + Math.random() * .36, X: 0, Z: 0, yaw: 0, hold: 0 }; }
function pickType() { const r = Math.random(); return r < .52 ? 0 : r < .72 ? 1 : r < .84 ? 2 : r < .95 ? 3 : 4; }
function spawnCar(pax, pay, emg) {
  for (let tries = 0; tries < 6; tries++) {
    const a = Math.random() * 6.283, d = 170 + Math.random() * 250, x = pax + Math.cos(a) * d, y = pay + Math.sin(a) * d;
    if (Math.random() < .34) {
      for (const dg of DIAG) if (dPoly(dg.P, x, y, 70) < 70) {
        const np = nearestOnPath(dg.W, x * S, -y * S), c = newCarBase(emg ? 5 : pickType()); c.k = 1; c.d = dg; c.s = np.s; c.dir = Math.random() < .5 ? 1 : -1; c.lane = dg.exp && Math.random() < .5 ? 1 : 0; c.v = dg.speed * .8; c.emg = emg; SIM.cars.push(c); return true;
      }
    }
    const ns = Math.random() < .5, c0 = Math.round((ns ? x : y) / 100) * 100, t = ns ? y : x, l = lineAt(ns ? 'ns' : 'ew', c0, t); if (!l) continue;
    const sg = segOf(l, t); if (!sg || t < sg[0] + 20 || t > sg[1] - 20) continue;
    const c = newCarBase(emg ? 5 : pickType()); c.k = 0; c.l = l; c.t = t; c.dir = l.oneway || (Math.random() < .5 ? 1 : -1); c.lane = Math.random() < .5 ? 1 : 0; c.v = l.speed * .7; c.emg = emg; SIM.cars.push(c); return true;
  }
  return false;
}
function nextCross(l, t, dir) { const cr = l.cross; if (dir > 0) { for (let k = 0; k < cr.length; k++) if (cr[k].t > t + .01) return cr[k]; } else { for (let k = cr.length - 1; k >= 0; k--) if (cr[k].t < t - .01) return cr[k]; } return null; }
function carPos(c) {
  if (c.k === 1) { const d = c.d; pathAt(d.W, c.s, _o); const off = (d.exp ? (c.lane ? .36 : .15) : .25) * d.w * S * c.dir; c.X = _o.x - _o.tz * off; c.Z = _o.z + _o.tx * off; c.ty = Math.atan2(_o.tx * c.dir, _o.tz * c.dir); return; }
  const l = c.l, off = (l.oneway ? (c.lane ? .25 : -.25) : l.major && !l.exp ? (c.lane ? .37 : .13) : .25) * l.w * (l.exp ? (c.lane ? 1.3 : .6) : 1);
  if (l.axis === 'ns') { c.X = (l.c + c.dir * off) * S; c.Z = -c.t * S; c.ty = c.dir > 0 ? Math.PI : 0; } else { c.X = c.t * S; c.Z = -(l.c - c.dir * off) * S; c.ty = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
}
function updateCars(dt, px, pz, pax, pay) {
  const h = G.t / 60, rush = (h >= 7 && h < 9.5) || (h >= 16 && h < 18.75), nightf = h < 5.5 || h > 22.5;
  let want = 30 * (rush ? 1.9 : nightf ? .35 : 1) * G.set.traffic * (gameDayActive() && nearWrigley(pax, pay) ? 1.4 : 1); want = Math.min(CARN, Math.round(want));
  SIM.rush = rush;
  if (SIM.cars.length < want) { spawnCar(pax, pay); if (SIM.cars.length < want * .6) spawnCar(pax, pay); }
  if (Math.random() < dt / 80) spawnCar(pax, pay, true);
  const wsp = 1 - .25 * G.wet - .35 * Math.min(1, G.snow);
  const cars = SIM.cars;
  for (let i = cars.length - 1; i >= 0; i--) {
    const c = cars[i]; let vt, dead = false; if (!c.init) { carPos(c); c.yaw = c.ty; c.init = 1; }
    if (c.k === 1) {
      const d = c.d; vt = d.speed * c.agg * wsp * (c.emg ? 1.5 : 1);
      for (const o of cars) if (o !== c && o.k === 1 && o.d === d && o.dir === c.dir && o.lane === c.lane) { const gap = (o.s - c.s) * c.dir; if (gap > 0 && gap < 11 + c.v * .9) vt = Math.min(vt, gap < 9 ? 0 : o.v); }
      c.hold = Math.max(0, c.hold - dt);
    } else {
      const l = c.l; vt = l.speed * c.agg * wsp * (c.emg ? 1.6 : 1);
      const nx = nextCross(l, c.t, c.dir), sg = segOf(l, c.t);
      if (nx && !l.exp) { const dd = (nx.t - c.t) * c.dir, stop = nx.other.w / 2 + 5; if (nx.sig && !c.emg && dd > stop - 2 && dd < stop + 10 + c.v && sig(l.axis) !== 0) vt = 0; }
      for (const z of CONS) if (z.l === l && c.t > z.a - 20 && c.t < z.b + 10) vt = Math.min(vt, 4);
      for (const o of cars) if (o !== c && o.k === 0 && o.l === l && o.dir === c.dir && (o.lane === c.lane || !l.major)) { const gap = (o.t - c.t) * c.dir * S; if (gap > 0 && gap < 11 + c.v * .9) vt = Math.min(vt, gap < 9 ? 0 : o.v); }
      if (!sg) dead = true; c.hold = Math.max(0, c.hold - dt);
    }
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = px - c.X, rz = pz - c.Z, al = rx * fx + rz * fz, la = Math.abs(rx * fz - rz * fx);
    if (al > 0 && al < 8 + c.v * .7 && la < 2.3) vt = 0; if (c.hold > 0) vt = 0;
    c.brake = vt < c.v - .5; c.v += clamp(vt - c.v, -10 * dt, 3.6 * dt); if (c.v < 0) c.v = 0;
    if (c.k === 1) { c.s += c.dir * c.v * dt; if (c.s < 2 || c.s > c.d.W.len - 2) dead = true; }
    else if (!dead) {
      const l = c.l, t0 = c.t; c.t += c.dir * c.v * dt / S; const nx = nextCross(l, t0, c.dir), sg = segOf(l, t0);
      if (nx && (c.t - nx.t) * c.dir >= 0 && !l.exp) {
        const rem = c.dir > 0 ? sg[1] - nx.t : nx.t - sg[0], o = nx.other;
        if ((rem < 110 || Math.random() < .24) && !o.exp) {
          const s2 = segOf(o, l.c); let d2 = o.oneway || (Math.random() < .5 ? 1 : -1);
          if (s2) { let room = d2 > 0 ? s2[1] - l.c : l.c - s2[0]; if (room < 70 && !o.oneway) { d2 = -d2; room = d2 > 0 ? s2[1] - l.c : l.c - s2[0]; } if (room >= 70) { c.l = o; c.t = l.c + d2 * 1; c.dir = d2; c.v *= .55; } }
        }
      }
      const s3 = segOf(c.l, c.t); if (!s3 || c.t < s3[0] + 2 || c.t > s3[1] - 2) dead = true;
    }
    carPos(c); let dy = c.ty - c.yaw; while (dy > Math.PI) dy -= 6.2832; while (dy < -Math.PI) dy += 6.2832; c.yaw += dy * Math.min(1, dt * 5);
    if (dead || Math.abs(c.X - px) + Math.abs(c.Z - pz) > 560) cars.splice(i, 1);
  }
  IC.car.n = IC.van.n = IC.suv.n = 0; const fl = Math.floor(SIM.t * 5) % 2, n = Math.min(cars.length, CARN), gp = carGlow.geometry.attributes.position.array; let nw = 0, ng = 0;
  for (let q = 0; q < n; q++) {
    const c = cars[q], t = CT[c.type], I = IC[t.p], G0 = CARGEO[t.p], k = I.n++, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw);
    setInst(I.body, k, c.X, 0, c.Z, c.yaw, t.W, t.H, t.L); I.glass.setMatrixAt(k, _m4); I.lights.setMatrixAt(k, _m4);
    I.lights.setColorAt(k, _c.setScalar((c.brake || c.v < .3 ? 2.4 : .8) * (1 + SIM.night * 1.5)));
    I.body.setColorAt(k, c.emg ? (fl ? colL(0xff3030) : colL(0xf4f4f4)) : colL(c.col));
    const r = G0.wr * t.H;
    for (const lx of [-t.W * .44, t.W * .44]) for (const lz of [-t.L * G0.wz, t.L * G0.wz]) setInst(iWheel, nw++, c.X + cs * lx + sn * lz, r, c.Z - sn * lx + cs * lz, c.yaw, .24, r, r);
    for (const lx of [-t.W * .33, t.W * .33]) { const lz = t.L * .52; gp[ng * 3] = c.X + cs * lx + sn * lz; gp[ng * 3 + 1] = t.H * (t.p === 'van' ? .3 : .47); gp[ng * 3 + 2] = c.Z - sn * lx + cs * lz; ng++; }
  }
  for (const p of ['car', 'suv', 'van']) { const I = IC[p]; I.body.count = I.glass.count = I.lights.count = I.n; I.body.instanceMatrix.needsUpdate = I.glass.instanceMatrix.needsUpdate = I.lights.instanceMatrix.needsUpdate = true; I.body.instanceColor.needsUpdate = I.lights.instanceColor.needsUpdate = true; }
  iWheel.count = nw; iWheel.instanceMatrix.needsUpdate = true; carGlow.geometry.setDrawRange(0, SIM.night > .3 ? ng : 0); carGlow.geometry.attributes.position.needsUpdate = true;
}

/* ---------- pedestrians ---------- */
const PCOL = [0x2f4a6b, 0x8c2a2a, 0x3b3b3b, 0xd9d2c0, 0x2f6b4a, 0x6b4a8c, 0xc98a2b, 0x1d1f22, 0xa8b3bd, 0x0e3386, 0x7a3b2a, 0xe8e2d0];
const SKIN = [0xf1c9a5, 0xe0ac86, 0xc68e63, 0x9a6a45, 0x6f4a30, 0x4a3122], LEGC = [0x1f2733, 0x2b3350, 0x3a3a3a, 0x54483a, 0x1a1a1a, 0x6b7a8a];
function spawnPed(pax, pay, crowd) {
  for (let tries = 0; tries < 5; tries++) {
    const a = Math.random() * 6.283, d = 25 + Math.random() * 120, x = pax + Math.cos(a) * d, y = pay + Math.sin(a) * d, base = { ph: Math.random() * 6, col: PCOL[Math.floor(Math.random() * PCOL.length)], skin: SKIN[Math.floor(Math.random() * SKIN.length)], leg: LEGC[Math.floor(Math.random() * LEGC.length)], ht: .93 + Math.random() * .14 };
    if (x > shoreX(y) - 40 && x < shoreX(y) && Math.random() < .7) { const np = nearestOnPath(TRAIL, x * S, -y * S); if (np.d < 60) { SIM.peds.push(Object.assign(base, { k: 1, s: np.s, dir: Math.random() < .5 ? 1 : -1, v: 2.6 + Math.random() * 1.6, side: (Math.random() - .5) * 2 })); return; } }
    const ns = Math.random() < .5, c0 = Math.round((ns ? x : y) / 100) * 100, t = ns ? y : x, l = lineAt(ns ? 'ns' : 'ew', c0, t); if (!l || l.exp) continue;
    const jog = Math.random() < .07; if (crowd && Math.random() < .6) base.col = 0x0e3386;
    SIM.peds.push(Object.assign(base, { k: 0, l, t, dir: Math.random() < .5 ? 1 : -1, side: Math.random() < .5 ? 1 : -1, v: jog ? 3 : 1.1 + Math.random() * .7, dog: !jog && Math.random() < .11, lat: 1.2 + Math.random() * 1.8 })); return;
  }
}
function updatePeds(dt, px, pz, pax, pay, pspeed) {
  const h = G.t / 60, st = hoodAt(pax, pay).st, gd = gameDayActive() && nearWrigley(pax, pay);
  let want = ({ tower: 60, highrise: 46, rivern: 44, lakefront: 30, midrise: 30, court: 24, brownstone: 26, threeflat: 24, flatB: 20, loft: 26, warehouse: 7, mixed: 14 })[st] || 20;
  want *= (h < 6 || h > 23 ? .2 : h > 20 ? .6 : 1) * (1 - .5 * WX.rain) * (1 - .35 * Math.min(1, WX.snow)) * (season() === 'summer' ? 1.25 : season() === 'winter' ? .7 : 1) * (SIM.rush ? 1.3 : 1);
  if (gd) want = want * 4 + 40; want = Math.min(PEDN, Math.round(want)); SIM.crowd = gd;
  const peds = SIM.peds; for (let q = 0; q < 3 && peds.length < want; q++) spawnPed(pax, pay, gd);
  for (let i = peds.length - 1; i >= 0; i--) {
    const p = peds[i]; let X, Zw, yaw;
    if (p.k === 1) { p.s += p.dir * p.v * dt; if (p.s < 2 || p.s > TRAIL.len - 2) p.dir = -p.dir; pathAt(TRAIL, p.s, _o); X = _o.x - _o.tz * p.side * 1.5; Zw = _o.z + _o.tx * p.side * 1.5; yaw = Math.atan2(_o.tx * p.dir, _o.tz * p.dir); }
    else {
      p.t += p.dir * p.v * dt / S; const sg = segOf(p.l, p.t); if (!sg) { peds.splice(i, 1); continue; } if (p.t < sg[0] + 3 || p.t > sg[1] - 3) p.dir = -p.dir;
      const off = p.side * (p.l.w / 2 + p.lat);
      if (p.l.axis === 'ns') { X = (p.l.c + off) * S; Zw = -p.t * S; yaw = p.dir > 0 ? Math.PI : 0; } else { X = p.t * S; Zw = -(p.l.c + off) * S; yaw = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
    }
    const dx = X - px, dz = Zw - pz, d2 = dx * dx + dz * dz;
    if (d2 > 190 * 190) { peds.splice(i, 1); continue; }
    if (d2 < 12 && pspeed > 2) { const d = Math.sqrt(d2) || 1; X += dx / d * 1.6; Zw += dz / d * 1.6; }
    p.X = X; p.Z = Zw; p.yaw = yaw;
  }
  let nd = 0; const n = Math.min(peds.length, PEDN); iTorso.count = iHead.count = n; iLeg.count = iArm.count = n * 2;
  for (let i = 0; i < n; i++) {
    const p = peds[i], H = p.ht, sw = Math.sin(SIM.t * (p.v > 2 ? 11 : 6.5) + p.ph) * (p.v > 2 ? .85 : .55), bob = Math.abs(sw) * .04, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), rx = fz, rz = -fx;
    setInst(iTorso, i, p.X, (1.12 + bob) * H, p.Z, p.yaw, .4, .58 * H, .22); iTorso.setColorAt(i, colL(p.col));
    setInst(iHead, i, p.X, (1.56 + bob) * H, p.Z, p.yaw, .115, .135, .125); iHead.setColorAt(i, colL(p.skin));
    for (let s = 0; s < 2; s++) {
      const sd = s ? 1 : -1, a = sw * sd, ca = Math.cos(a), sa = Math.sin(a);
      setInstP(iLeg, i * 2 + s, p.X + rx * sd * .1 - fx * .4 * sa * H, (.83 - .4 * ca) * H + bob, p.Z + rz * sd * .1 - fz * .4 * sa * H, p.yaw, a, .15, .8 * H, .17); iLeg.setColorAt(i * 2 + s, colL(p.leg));
      setInstP(iArm, i * 2 + s, p.X + rx * sd * .26 + fx * .26 * sa * H, (1.38 - .26 * ca) * H + bob, p.Z + rz * sd * .26 + fz * .26 * sa * H, p.yaw, -a, .11, .54 * H, .13); iArm.setColorAt(i * 2 + s, colL(p.col));
    }
    if (p.dog && nd < 29) { const X = p.X + rx * .7, Zw = p.Z + rz * .7; setInst(iDog, nd++, X, .27, Zw, p.yaw, .17, .22, .5); setInst(iDog, nd++, X + fx * .3, .4, Zw + fz * .3, p.yaw, .14, .16, .19); }
  }
  iDog.count = nd; for (const m of [iTorso, iHead, iLeg, iArm, iDog]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
}

/* ---------- trains ---------- */
const TRAINS = [];
function initTrains() {
  const metal = pm(0xc4c9ce, { roughness: .32, metalness: .8 }), dark = pm(0x9aa0a6, { roughness: .4, metalness: .75 }), win = MAT.cglass, lampM = new THREE.MeshBasicMaterial({ color: 0xfff2c4 });
  for (const T of TRANSIT) {
    const n = T.heavy ? 2 : 3, nc = T.heavy ? 5 : 4, L = T.heavy ? 19 : 14, H = T.heavy ? 4.5 : 3.3, W = T.heavy ? 3.1 : 2.8;
    for (let k = 0; k < n; k++) {
      const tr = { T, s: T.C.len * (k + .13) / n, v: 0, dwell: 0, ni: 0, cars: [], L, H, atStop: null };
      for (let q = 0; q < nc; q++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, L), T.heavy ? dark : metal); m.castShadow = true;
        const add = (geo, mat, y, z) => { const c = new THREE.Mesh(geo, mat); c.position.set(0, y, z || 0); m.add(c); };
        add(new THREE.BoxGeometry(W + .05, .42, L + .02), pm(T.col, { roughness: .5 }), T.heavy ? -.7 : .62);
        add(new THREE.BoxGeometry(W + .04, .95, L - 2.2), win, T.heavy ? .95 : .05); if (T.heavy) add(new THREE.BoxGeometry(W + .04, .8, L - 2.2), win, -.25);
        add(new THREE.BoxGeometry(W - .5, .25, L - 1), dark, H / 2 + .1); add(new THREE.BoxGeometry(W - .2, .5, L * .8), pm(0x1c1d1f), -H / 2 - .2);
        if (q === 0) { add(new THREE.BoxGeometry(W - .8, 1, .05), win, .2, L / 2 + .01); add(new THREE.BoxGeometry(.3, .2, .05), lampM, -.9, L / 2 + .03); }
        scene.add(m); tr.cars.push(m);
      }
      tr.ni = T.stops.findIndex(q => q.s > tr.s); if (tr.ni < 0) tr.ni = 0; TRAINS.push(tr);
    }
  }
}
function trainToward(tr) { return tr.s < tr.T.P.len ? tr.T.ends[0] : tr.T.ends[1]; }
function updateTrains(dt) {
  for (const tr of TRAINS) {
    const T = tr.T, C = T.C;
    if (tr.dwell > 0) { tr.dwell -= dt; if (tr.dwell <= 0) tr.atStop = null; }
    else {
      const stp = T.stops[tr.ni]; let dist = stp.s - tr.s; if (dist < -1) dist += C.len;
      const vt = Math.min(T.heavy ? 25 : 20, Math.sqrt(2 * 2.2 * Math.max(dist, 0)) + .7); tr.v += clamp(vt - tr.v, -5 * dt, 1.7 * dt); tr.s += tr.v * dt;
      if (dist < 1.3) { tr.s = stp.s; tr.v = 0; tr.dwell = 7; tr.atStop = stp.st; tr.ni = (tr.ni + 1) % T.stops.length; }
      if (tr.s >= C.len) tr.s -= C.len;
    }
    for (let q = 0; q < tr.cars.length; q++) {
      let s = tr.s - q * (tr.L + .9); if (s < 0) s += C.len; pathAt(C, s, _o); const m = tr.cars[q];
      m.position.set(_o.x - _o.tz * 1.9, _o.y + tr.H / 2 + .45, _o.z + _o.tx * 1.9); m.rotation.y = Math.atan2(_o.tx, _o.tz);
    }
  }
}
/* bring the soonest train close so nobody waits ten minutes on a platform */
function summonTrain(st) {
  let best = null, bd = 1e9, bi = 0;
  for (const tr of TRAINS) if (tr.T === st.line) st.line.stops.forEach((q, i) => { if (q.st !== st) return; let d = q.s - tr.s; if (d < 0) d += tr.T.C.len; if (d < bd) { bd = d; best = tr; bi = i; } });
  if (best && bd > 170) { let s = st.line.stops[bi].s - 150; if (s < 0) s += best.T.C.len; best.s = s; best.ni = bi; best.v = 14; best.dwell = 0; best.atStop = null; }
  return best;
}

/* ---------- sound: synthesised, no audio files ---------- */
const SND = { ctx: null, on: true };
function initAudio() {
  if (SND.ctx) return; try {
    const AC = window.AudioContext || window.webkitAudioContext, ctx = new AC(); SND.ctx = ctx; SND.master = ctx.createGain(); SND.master.gain.value = .5; SND.master.connect(ctx.destination);
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (freq, q, type) => { const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; const f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq; f.Q.value = q || .7; const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(SND.master); s.start(); return { f, g }; };
    SND.city = noise(260, .4); SND.rain = noise(5200, .5, 'highpass'); SND.road = noise(700, .8, 'bandpass'); SND.wind = noise(420, 1.2, 'bandpass');
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), ef = ctx.createBiquadFilter(), eg = ctx.createGain(); o1.type = 'sawtooth'; o2.type = 'square'; ef.type = 'lowpass'; ef.frequency.value = 400; eg.gain.value = 0;
    o1.connect(ef); o2.connect(ef); ef.connect(eg); eg.connect(SND.master); o1.start(); o2.start(); SND.eng = { o1, o2, f: ef, g: eg };
  } catch (e) { SND.ctx = null; }
}
function beep(f, dur, vol, type) { const c = SND.ctx; if (!c || !SND.on) return; const o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(vol || .12, c.currentTime); g.gain.exponentialRampToValueAtTime(.001, c.currentTime + dur); o.connect(g); g.connect(SND.master); o.start(); o.stop(c.currentTime + dur); }
function chime() { beep(880, .18, .1); setTimeout(() => beep(1320, .3, .1), 90); }
function thunder() { const c = SND.ctx; if (!c || !SND.on) return; SND.city.g.gain.setTargetAtTime(.9, c.currentTime + .25, .05); SND.city.g.gain.setTargetAtTime(.05, c.currentTime + .9, .8); }
function updateAudio() {
  const c = SND.ctx; if (!c) return; const t = c.currentTime, on = SND.on && !PAUSE ? 1 : 0, v = P.veh, sp = P.speed || 0;
  SND.master.gain.setTargetAtTime(on * .5, t, .1);
  const car = P.mode === 'veh' && v && v.t.kind !== 'bike', boat = car && v.t.kind === 'boat', train = P.mode === 'train';
  SND.eng.g.gain.setTargetAtTime(car ? .05 + Math.min(.07, sp * .002) : 0, t, .15); const f = (boat ? 38 : 46) + sp * (boat ? 2.4 : 3.1) + (KEYS.KeyW ? 10 : 0); SND.eng.o1.frequency.setTargetAtTime(f, t, .08); SND.eng.o2.frequency.setTargetAtTime(f * .503, t, .08); SND.eng.f.frequency.setTargetAtTime(260 + sp * 26, t, .1);
  SND.road.g.gain.setTargetAtTime(train ? .22 : car && !boat ? Math.min(.16, sp * .006) * (1 + G.wet) : boat ? Math.min(.2, sp * .012) : 0, t, .2); SND.road.f.frequency.setTargetAtTime(train ? 220 : boat ? 1500 : 500 + sp * 30, t, .2);
  SND.rain.g.gain.setTargetAtTime(WX.rain * .16, t, .5); SND.wind.g.gain.setTargetAtTime(.02 + WX.lake * .03 + Math.min(1, WX.snow) * .05 + (WX.cur === 'storm' ? .06 : 0), t, .5);
  SND.city.g.gain.setTargetAtTime(.035 + Math.min(.05, SIM.cars.length * .0009) + (SIM.crowd ? .05 : 0), t, 1.5);
}
