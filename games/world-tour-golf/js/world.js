// world.js — terrain, vegetation, water, sky, lighting, weather and course furniture for the hole in play.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { Water } from 'three/addons/objects/Water.js';
import * as C from './course.js';

export const QUALITY = {
  low:    { label: 'Low',    dpr: 1,    shadow: 1024, trees: 0.45, blades: 0,     tex: 4, treeDetail: 2, cards: 0,  post: false, mirror: 0,    aniso: 4 },
  medium: { label: 'Medium', dpr: 1.25, shadow: 2048, trees: 0.75, blades: 16000, tex: 5, treeDetail: 2, cards: 26, post: false, mirror: 0,    aniso: 8 },
  high:   { label: 'High',   dpr: 1.5,  shadow: 4096, trees: 1.1,  blades: 46000, tex: 8, treeDetail: 3, cards: 60, post: true,  mirror: 512,  aniso: 16, step: 1.0 },
  ultra:  { label: 'Ultra',  dpr: 2,    shadow: 4096, trees: 1.4,  blades: 90000, tex: 9, treeDetail: 3, cards: 90, post: true,  mirror: 1024, aniso: 16, step: 0.8 },
};
export const CONDITIONS = {
  morning: { label: 'Early morning', note: 'Dew on the ground, soft light, light air', elev: 13, az: 100, turb: 5, ray: 1.6, mie: 0.006, fog: 0.0024, fogCol: 0xd4dcdc, exposure: 0.86, sunCol: 0xffdca6, sunInt: 4.0, hemi: 1.0, wet: true, firm: 0.9, temp: 13, wind: [1, 6], clouds: 0.5 },
  midday:  { label: 'Midday', note: 'Firm fairways, full sun, a steady breeze', elev: 43, az: 150, turb: 1.6, ray: 1.7, mie: 0.003, fog: 0.0009, fogCol: 0xbcd3e6, exposure: 0.6, sunCol: 0xfff1da, sunInt: 5.0, hemi: 0.72, wet: false, firm: 1.12, temp: 26, wind: [4, 12], clouds: 0.9 },
  golden:  { label: 'Golden hour', note: 'Long shadows, quick greens', elev: 9, az: 248, turb: 7, ray: 2.6, mie: 0.008, fog: 0.0017, fogCol: 0xe6c9a4, exposure: 0.98, sunCol: 0xffb260, sunInt: 4.6, hemi: 0.9, wet: false, firm: 1.15, temp: 21, wind: [3, 9], clouds: 0.8 },
  rain:    { label: 'Rain', note: 'Soft, slow and heavy. No rollout', elev: 40, az: 170, turb: 20, ray: 0.25, mie: 0.05, fog: 0.0040, fogCol: 0xaab4b8, exposure: 0.5, sunCol: 0xdfe6ea, sunInt: 0.7, hemi: 1.5, wet: true, firm: 0.78, temp: 14, wind: [8, 18], clouds: 0, rain: true },
  autumn:  { label: 'Autumn', note: 'Cool air, turning leaves, gusty', elev: 27, az: 218, turb: 2.0, ray: 2.2, mie: 0.005, fog: 0.0015, fogCol: 0xd9d6c8, exposure: 0.74, sunCol: 0xffdfb6, sunInt: 4.3, hemi: 0.82, wet: false, firm: 1.04, temp: 10, wind: [6, 15], clouds: 0.9, autumn: true },
};

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const noiseCache = {};
function tileNoise(n, radius, seed) {
  const key = n + '|' + radius + '|' + seed; if (noiseCache[key]) return noiseCache[key];
  const r = rng(seed); let a = new Float32Array(n * n), b = new Float32Array(n * n);
  for (let i = 0; i < a.length; i++) a[i] = r();
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let k = -radius; k <= radius; k++) s += a[y * n + ((x + k + n) % n)]; b[y * n + x] = s; }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let k = -radius; k <= radius; k++) s += b[((y + k + n) % n) * n + x]; a[y * n + x] = s; }
  }
  let lo = 1e9, hi = -1e9; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) / (hi - lo);
  return noiseCache[key] = a;
}
let ANISO = 8;
function canvasTex(cv, srgb = true, repeat = false) {
  const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO; return t;
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function normalCanvas(n, r1, r2, s1, s2, strength) {
  const h = tileNoise(n, r1, s1), h2 = tileNoise(n, r2, s2), cv = makeCanvas(n, n), g = cv.getContext('2d'), id = g.createImageData(n, n);
  const H = (x, y) => h[((y + n) % n) * n + ((x + n) % n)] + 0.4 * h2[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    id.data[i] = (-dx / l * 0.5 + 0.5) * 255; id.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; id.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; id.data[i + 3] = 255;
  }
  g.putImageData(id, 0, 0); return cv;
}

// ------------------------------------------------------------ terrain paint
function paintTerrain(s, cond, th, spots) {
  const B = C.BOUNDS, W = Math.round((B.maxX - B.minX) * s), H = Math.round((B.maxZ - B.minZ) * s);
  const cv = makeCanvas(W, H), g = cv.getContext('2d'), r = rng(11 + C.HOLE.hi * 7), col = th.pal, au = cond.autumn, area = (B.maxX - B.minX) * (B.maxZ - B.minZ) / 162000;
  const rx = () => B.minX + r() * (B.maxX - B.minX), rz = () => B.minZ + r() * (B.maxZ - B.minZ);
  g.fillStyle = col.deep; g.fillRect(0, 0, W, H);
  g.setTransform(s, 0, 0, s, -B.minX * s, -B.minZ * s);
  for (let i = 0; i < 3000 * area; i++) { g.fillStyle = r() < 0.5 ? col.blotA : col.blotB; g.beginPath(); g.arc(rx(), rz(), 2 + r() * 9, 0, 6.3); g.fill(); }
  if (th.deep.surf === 'desert') for (let i = 0; i < 9000 * area; i++) { g.fillStyle = r() < 0.5 ? 'rgba(40,30,20,0.16)' : 'rgba(255,240,210,0.12)'; g.beginPath(); g.arc(rx(), rz(), 0.25 + r() * 0.9, 0, 6.3); g.fill(); }
  const corridor = (extra, min) => { g.beginPath(); for (let i = 0; i < C.CL.n; i++) { const w = Math.max(C.CL.w[i], min) + extra; if (w <= 0) continue; g.moveTo(C.CL.x[i] + w, C.CL.z[i]); g.arc(C.CL.x[i], C.CL.z[i], w, 0, 6.3); } };
  const stripes = (wid, ang, a) => { g.save(); g.rotate(ang); g.fillStyle = a; for (let k = -1400; k < 1400; k += wid * 2) g.fillRect(-1800, k, 3600, wid); g.restore(); };
  // maintained rough (a soft feathered edge into the native ground)
  const gr = C.HOLE.green, rw = C.HOLE.terrain.roughW;
  g.fillStyle = col.rough; g.globalAlpha = 0.5; corridor(rw + 3 - 14, 14); g.fill(); g.globalAlpha = 1; corridor(rw - 14, 14); g.fill();
  g.beginPath(); g.arc(gr.x, gr.z, rw, 0, 6.3); g.fill();
  for (const p of C.TEE_POS) { g.beginPath(); g.arc(p.x, p.z, 16, 0, 6.3); g.fill(); }
  g.save(); corridor(rw - 14, 14); g.clip();
  for (let i = 0; i < 2600 * area; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,40,10,0.08)' : 'rgba(160,190,80,0.07)'; g.beginPath(); g.arc(rx(), rz(), 1 + r() * 5, 0, 6.3); g.fill(); }
  g.restore();
  // first cut, then fairway with a diamond mow
  g.fillStyle = col.first; corridor(4, 0); g.fill();
  g.save(); corridor(0, 0); g.clip();
  g.fillStyle = col.fw; g.fillRect(B.minX, B.minZ, B.maxX - B.minX, B.maxZ - B.minZ);
  const mow = C.HOLE.hi % 3;
  if (mow === 0) { stripes(5.5, 0.72, 'rgba(150,205,95,0.30)'); stripes(5.5, -0.72, 'rgba(20,60,15,0.16)'); }
  else if (mow === 1) { const e = C.pointAtDist(C.CL.length * 0.5); stripes(6, Math.atan2(e.dz, e.dx), 'rgba(150,205,95,0.30)'); }
  else { const e = C.pointAtDist(C.CL.length * 0.5); stripes(7, Math.atan2(e.dz, e.dx) + 1.5708, 'rgba(150,205,95,0.26)'); stripes(7, Math.atan2(e.dz, e.dx), 'rgba(20,60,15,0.10)'); }
  for (let i = 0; i < 500 * area; i++) { g.fillStyle = 'rgba(210,200,120,0.05)'; g.beginPath(); g.arc(rx(), rz(), 2 + r() * 6, 0, 6.3); g.fill(); }
  g.restore();
  // cart path
  if (C.HOLE.path) {
    const pa = C.HOLE.path;
    for (const [wd, colr] of [[2.9, 'rgba(60,60,50,0.35)'], [2.3, '#bcb6a6'], [1.5, '#c9c4b6']]) {
      g.strokeStyle = colr; g.lineWidth = wd; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); let pen = false;
      for (let d = pa.s0; d <= pa.s1; d += 1.5) { const q = C.offsetPoint(d, pa.off); if (C.surfaceAt(q.x, q.z) === 'path') { if (pen) g.lineTo(q.x, q.z); else { g.moveTo(q.x, q.z); pen = true; } } else pen = false; }
      g.stroke();
    }
  }
  // tees
  for (const p of C.TEE_POS) {
    g.save(); g.beginPath(); g.roundRect(p.x - 3.6, p.z - 5, 7.2, 10, 1.4); g.clip();
    g.fillStyle = col.tee; g.fillRect(p.x - 5, p.z - 6, 10, 12); stripes(1.2, 0, 'rgba(150,210,100,0.3)'); g.restore();
  }
  // green complex: collar + putting surface
  const ang = Math.atan2(gr.az, gr.ax), edge = k => { const pts = C.greenEdge(k); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z)); g.closePath(); };
  g.fillStyle = 'rgba(30,70,25,0.22)'; edge(1.3); g.fill();                    // tightly mown surround
  g.fillStyle = col.fringe; edge(1.157); g.fill();
  g.save(); edge(1); g.clip();
  g.fillStyle = col.green; g.fillRect(gr.x - 60, gr.z - 60, 120, 120);
  stripes(1.6, ang, 'rgba(160,225,115,0.28)'); stripes(1.6, ang + 1.5708, 'rgba(20,70,20,0.10)');
  g.restore();
  g.strokeStyle = 'rgba(15,50,15,0.35)'; g.lineWidth = 0.14; edge(1); g.stroke(); g.strokeStyle = 'rgba(15,50,15,0.2)'; edge(1.157); g.stroke();
  // bunkers: shadowed lip, bright face, raked floor
  for (const b of C.HOLE.bunkers) {
    g.fillStyle = 'rgba(40,60,20,0.55)'; g.beginPath(); for (const c of b) { g.moveTo(c[0] + c[2] + 0.5, c[1]); g.arc(c[0], c[1], c[2] + 0.5, 0, 6.3); } g.fill();
    g.fillStyle = col.sand; g.beginPath(); for (const c of b) { g.moveTo(c[0] + c[2], c[1]); g.arc(c[0], c[1], c[2], 0, 6.3); } g.fill();
    g.strokeStyle = 'rgba(255,250,235,0.55)'; g.lineWidth = 0.22; g.stroke();
    g.save(); g.clip(); g.strokeStyle = 'rgba(150,125,80,0.15)'; g.lineWidth = 0.09;
    for (const c of b) for (let k = 0.5; k < c[2]; k += 0.45) { g.beginPath(); g.arc(c[0], c[1], k, 0, 6.3); g.stroke(); }
    g.fillStyle = col.sandHi; for (const c of b) { g.beginPath(); g.arc(c[0] - 0.6, c[1] - 0.6, c[2] * 0.55, 0, 6.3); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; }
    g.restore();
  }
  // water margin and bed
  if (C.HOLE.water.length) {
    const sea = C.HOLE.sea != null;
    if (sea) { const bk = C.HOLE.terrain.bank; g.fillStyle = 'rgba(112,104,92,0.55)'; g.beginPath(); for (const c of C.HOLE.water) { const rr = c[2] + bk * 1.05; g.moveTo(c[0] + rr, c[1]); g.arc(c[0], c[1], rr, 0, 6.3); } g.fill(); g.fillStyle = 'rgba(96,88,78,0.8)'; g.beginPath(); for (const c of C.HOLE.water) { const rr = c[2] + bk * 0.75; g.moveTo(c[0] + rr, c[1]); g.arc(c[0], c[1], rr, 0, 6.3); } g.fill(); }
    g.fillStyle = sea ? 'rgba(214,198,160,0.9)' : 'rgba(70,84,40,0.8)'; g.beginPath(); for (const c of C.HOLE.water) { const rr = c[2] + (sea ? 3.2 : 1.6); g.moveTo(c[0] + rr, c[1]); g.arc(c[0], c[1], rr, 0, 6.3); } g.fill();
    g.fillStyle = sea ? '#3b4a48' : '#2c3324'; g.beginPath(); for (const c of C.HOLE.water) { g.moveTo(c[0] + c[2] + 0.2, c[1]); g.arc(c[0], c[1], c[2] + 0.2, 0, 6.3); } g.fill();
  }
  // the uneven tone real turf has from the air: broad dry and lush patches, then fine grain
  {
    const n = 128, a = tileNoise(n, 6, 61 + C.HOLE.hi), b = tileNoise(n, 2, 62), tc = makeCanvas(n, n), tg = tc.getContext('2d'), id = tg.createImageData(n, n);
    for (let i = 0; i < n * n; i++) { const t = (a[i] - 0.5) * 2; id.data[i * 4] = t > 0 ? 235 : 12; id.data[i * 4 + 1] = t > 0 ? 225 : 30; id.data[i * 4 + 2] = t > 0 ? 150 : 8; id.data[i * 4 + 3] = Math.abs(t) * 62 + (b[i] - 0.5) * 30; }
    tg.putImageData(id, 0, 0); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;
    const p1 = g.createPattern(tc, 'repeat'); p1.setTransform(new DOMMatrix().scale(s * 150 / n)); g.fillStyle = p1; g.fillRect(0, 0, W, H);
    const p2 = g.createPattern(tc, 'repeat'); p2.setTransform(new DOMMatrix().scale(s * 17 / n).rotate(31)); g.globalAlpha = 0.5; g.fillStyle = p2; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.restore();
  }
  // long cast shadows from every tree, laid down in the sun's direction, so the far end of the hole is not shadowless
  if (!cond.rain && cond.elev > 4) {
    const az = cond.az * Math.PI / 180, sdx = -Math.sin(az), sdz = -Math.cos(az), k = Math.min(3.2, 1 / Math.tan(cond.elev * Math.PI / 180));
    for (const t of spots) {
      if (t.kind === 'rock' || t.kind === 'saguaro') continue; const tall = t.kind === 'pine' || t.kind === 'spruce' || t.kind === 'cypress' || t.kind === 'palm' || t.kind === 'birch', ht = (tall ? 13 : 9.5) * t.s, rad = (tall ? 2.6 : 4.6) * t.s, len = ht * k;
      const cx2 = t.x + sdx * (len * 0.55 + rad * 0.3), cz2 = t.z + sdz * (len * 0.55 + rad * 0.3);
      g.save(); g.translate(cx2, cz2); g.rotate(Math.atan2(sdz, sdx)); g.scale(Math.max(1, (len * 0.5 + rad) / rad), 1);
      const gd = g.createRadialGradient(0, 0, rad * 0.25, 0, 0, rad); gd.addColorStop(0, 'rgba(8,22,10,0.34)'); gd.addColorStop(0.7, 'rgba(8,22,10,0.2)'); gd.addColorStop(1, 'rgba(8,22,10,0)'); g.fillStyle = gd; g.beginPath(); g.arc(0, 0, rad, 0, 6.3); g.fill(); g.restore();
    }
  }
  // contact shadows under the trees
  for (const t of spots) {
    if (t.kind === 'saguaro') continue; const rad = (t.kind === 'rock' ? 1.6 : t.kind === 'palm' || t.kind === 'pine' || t.kind === 'birch' ? 2.6 : 5) * t.s;
    const gd = g.createRadialGradient(t.x, t.z, 0, t.x, t.z, rad); gd.addColorStop(0, 'rgba(10,20,5,0.42)'); gd.addColorStop(1, 'rgba(10,20,5,0)'); g.fillStyle = gd; g.beginPath(); g.arc(t.x, t.z, rad, 0, 6.3); g.fill();
  }
  if (au || th.deep.label === 'Pine straw') {
    const lc = au ? ['#b5651d', '#c98a2b', '#9c3b1b', '#d2a13a'] : ['#8a5a2c', '#9a6a36', '#6f4722', '#a5753e'];
    for (let i = 0; i < 30000 * area; i++) { const x = rx(), z = rz(), sf = C.surfaceAt(x, z); if (sf === 'rough' && !au ? false : sf === 'rough' || sf === 'deep' || (au && sf === 'firstcut' && r() < 0.4)) { g.fillStyle = lc[(r() * 4) | 0]; g.globalAlpha = 0.7; g.fillRect(x, z, 0.18, 0.1); } }
    g.globalAlpha = 1;
  }
  return cv;
}

// ------------------------------------------------------------ vegetation geometry
function mergeGeo(parts) {
  let n = 0; for (const p of parts) n += p.attributes.position.count;
  if (!n) return null;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const p of parts) {
    const c = p.attributes.position.count;
    pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); if (p.attributes.uv) uv.set(p.attributes.uv.array, o * 2);
    if (p.attributes.color) col.set(p.attributes.color.array, o * 3); else col.fill(1, o * 3, (o + c) * 3);
    o += c;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
function leafBlob(cx, cy, cz, r, sy, seed, detail, yLo, yHi, shear = 0) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, nrm = g.attributes.normal;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const f = 0.8 + 0.2 * Math.sin(x * 4.1 + seed) * Math.sin(y * 4.7 + seed * 1.7) * Math.sin(z * 4.3 + seed * 0.6)
      + 0.13 * Math.sin(x * 9.3 + seed * 2.1) * Math.sin(z * 8.7 + y * 7.9 + seed) + 0.07 * Math.sin(x * 17 + y * 19 + z * 15 + seed);
    const wy = cy + y * r * f * sy;
    p.setXYZ(i, cx + x * r * f + wy * shear, wy, cz + z * r * f);
    const j = 0.35 * Math.sin(x * 23 + y * 31 + z * 27 + seed * 3);
    const l = Math.hypot(x + j * 0.5, y * 0.9 + 0.25 + j * 0.3, z - j * 0.5); nrm.setXYZ(i, (x + j * 0.5) / l, (y * 0.9 + 0.25 + j * 0.3) / l, (z - j * 0.5) / l);
    let sh = 0.5 + 0.5 * Math.min(1, Math.max(0, (wy - yLo) / (yHi - yLo)));
    sh *= 0.86 + 0.28 * (0.5 + 0.5 * Math.sin(x * 13 + y * 11 + z * 17 + seed * 5));
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = sh;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// leaf cards: alpha-tested sprays that break up the blob silhouette
function leafCards(blobs, count, r, yLo, yHi, size, shear = 0) {
  const pos = [], nor = [], col = [], uv = [], QUV = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
  for (let i = 0; i < count; i++) {
    const b = blobs[(r() * blobs.length) | 0], th = r() * 6.2832, ph = Math.acos(1 - r() * 1.55);
    const nx = Math.sin(ph) * Math.cos(th), ny = Math.cos(ph), nz = Math.sin(ph) * Math.sin(th), rr = b[3] * (0.82 + r() * 0.25);
    const cy = b[1] + ny * rr * b[4], cx = b[0] + nx * rr + cy * shear, cz = b[2] + nz * rr;
    // quad axes: one roughly tangent, one leaning outward so sprays stick out past the shell
    let tx = -nz, ty = (r() - 0.5) * 0.8, tz = nx; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    let ux = nx * 0.75 + (r() - 0.5) * 0.5, uy = ny * 0.75 + 0.35, uz = nz * 0.75 + (r() - 0.5) * 0.5; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const s = size * (0.7 + r() * 0.6) * (b[3] / 3), sh = (0.55 + 0.45 * Math.min(1, Math.max(0, (cy - yLo) / (yHi - yLo)))) * (0.85 + r() * 0.3);
    const P = [[-1, -0.4], [1, -0.4], [1, 1.6], [-1, -0.4], [1, 1.6], [-1, 1.6]];
    for (let k = 0; k < 6; k++) {
      const a = P[k][0] * s * 0.5, c = P[k][1] * s * 0.5;
      pos.push(cx + tx * a + ux * c, cy + ty * a + uy * c, cz + tz * a + uz * c); nor.push(nx * 0.8, ny * 0.8 + 0.4, nz * 0.8); col.push(sh, sh, sh); uv.push(QUV[k * 2], QUV[k * 2 + 1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
function buildTreeGeos(kind, detail, seed, nCards) {
  const r = rng(seed * 31 + 7), shells = [], wood = [], blobs = []; let cards = null, yLo = 5, yHi = 13, shear = 0, cardSize = 2.3;
  const trunk = (rt, rb, h, bend = 0) => { const t = new THREE.CylinderGeometry(rt, rb, h, 9, 6).toNonIndexed(); t.translate(0, h / 2 - 0.3, 0); if (bend || shear) { const p = t.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + bend * (y / h) * (y / h) + y * shear); } t.computeVertexNormals(); } wood.push(t); };
  const limb = (x, y, z, len, rad, rx, rz) => { const t = new THREE.CylinderGeometry(rad * 0.55, rad, len, 6).toNonIndexed(); t.translate(0, len / 2, 0); t.rotateX(rx); t.rotateZ(rz); t.translate(x + y * shear, y, z); wood.push(t); };
  const blob = (x, y, z, rad, sy) => { blobs.push([x, y, z, rad, sy]); shells.push(leafBlob(x, y, z, rad, sy, r() * 9, detail, yLo, yHi, shear)); };
  if (kind === 'oak') {
    trunk(0.3, 0.52, 6.2); for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); limb(0, 4.2 + r() * 1.2, 0, 4.2, 0.2, Math.cos(a) * 0.85, Math.sin(a) * 0.85); }
    blob(0, 9.4, 0, 3.9, 0.82); for (let i = 0; i < 5; i++) { const a = i * 1.256 + r() * 0.6, d = 2.6 + r() * 1.3; blob(Math.cos(a) * d, 7.3 + r() * 1.8, Math.sin(a) * d, 2.5 + r(), 0.8); }
  } else if (kind === 'maple') {
    yLo = 5.5; yHi = 15; trunk(0.22, 0.4, 7); blob(0, 10.5, 0, 3.0, 1.25); for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(), d = 1.7 + r() * 0.9; blob(Math.cos(a) * d, 8 + r() * 2.2, Math.sin(a) * d, 2.1 + r() * 0.7, 1.05); }
  } else if (kind === 'birch') {
    yLo = 4.5; yHi = 11; cardSize = 2.0; trunk(0.1, 0.19, 8.5); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); limb(0, 4.5 + i * 1.2, 0, 2.6, 0.07, Math.cos(a) * 0.9, Math.sin(a) * 0.9); }
    blob(0, 9.2, 0, 1.9, 1.2); for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(), d = 1.3 + r() * 0.8; blob(Math.cos(a) * d, 6 + r() * 2.4, Math.sin(a) * d, 1.4 + r() * 0.6, 1.1); }
  } else if (kind === 'pine') {
    yLo = 9.5; yHi = 16; cardSize = 2.1; trunk(0.2, 0.36, 13.5); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); limb(0, 9.5 + i * 1.1, 0, 2.6, 0.1, Math.cos(a) * 1.1, Math.sin(a) * 1.1); }
    blob(0, 14.2, 0, 2.5, 0.7); for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(), d = 1.8 + r() * 1.1; blob(Math.cos(a) * d, 11.4 + r() * 2, Math.sin(a) * d, 1.8 + r() * 0.7, 0.62); }
  } else if (kind === 'cypress') {
    yLo = 4.5; yHi = 8.5; shear = 0.24; cardSize = 2.0; trunk(0.26, 0.46, 6); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); limb(0, 4 + r(), 0, 3.4, 0.16, Math.cos(a) * 1.15, Math.sin(a) * 1.15); }
    blob(0.4, 7.2, 0, 3.2, 0.42); for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(), d = 2.4 + r() * 1.5; blob(Math.cos(a) * d + 0.6, 6.3 + r() * 0.9, Math.sin(a) * d, 2.2 + r() * 0.9, 0.42); }
  } else if (kind === 'cherry') {
    yLo = 3; yHi = 8.5; cardSize = 2.0; trunk(0.2, 0.36, 3.8); for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(); limb(0, 2.6 + r() * 0.8, 0, 3, 0.13, Math.cos(a) * 0.95, Math.sin(a) * 0.95); }
    blob(0, 6.2, 0, 2.8, 0.8); for (let i = 0; i < 5; i++) { const a = i * 1.256 + r() * 0.6, d = 2 + r(); blob(Math.cos(a) * d, 4.9 + r() * 1.3, Math.sin(a) * d, 1.9 + r() * 0.7, 0.78); }
  } else if (kind === 'mesquite') {
    yLo = 1.8; yHi = 5; cardSize = 1.7; trunk(0.14, 0.26, 2.6); for (let i = 0; i < 3; i++) { const a = i * 2.1 + r(); limb(0, 1.4, 0, 2.4, 0.1, Math.cos(a) * 1.0, Math.sin(a) * 1.0); }
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + r(), d = 1.1 + r() * 0.9; blob(Math.cos(a) * d, 3.2 + r() * 0.8, Math.sin(a) * d, 1.5 + r() * 0.6, 0.6); }
  } else if (kind === 'palm') {
    yLo = 7; yHi = 10.5; const bend = 1.5 + r(); trunk(0.15, 0.26, 9.6, bend);
    blobs.push([bend, 9.3, 0, 0.9, 0.8]); shells.push(leafBlob(bend, 9.2, 0, 0.6, 0.9, r() * 9, 1, yLo, yHi));
    const pos = [], nor = [], col = [], uv = [], nf = 13;
    for (let f = 0; f < nf; f++) {
      const a = f / nf * 6.2832 + r() * 0.3, len = 3.8 + r() * 1.3, rise = 0.5 + r() * 1.3, droop = 2.2 + r() * 1.6, segs = 6, ca = Math.cos(a), sa = Math.sin(a), pts = [];
      for (let k = 0; k <= segs; k++) { const t = k / segs, d = len * t, y = 9.4 + rise * Math.sin(t * 2.2) - droop * t * t, w = 0.75 * Math.sin(Math.PI * (0.12 + 0.88 * t)) + 0.05; pts.push([bend + ca * d, y, sa * d, w, t]); }
      for (let k = 0; k < segs; k++) {
        const p = pts[k], q = pts[k + 1], v = [[p, -1], [p, 1], [q, 1], [p, -1], [q, 1], [q, -1]];
        for (const [pt, sd] of v) { pos.push(pt[0] - sa * pt[3] * sd, pt[1] - Math.abs(sd) * pt[3] * 0.35, pt[2] + ca * pt[3] * sd); nor.push(ca * 0.3, 0.95, sa * 0.3); const sh = 0.75 + 0.3 * pt[4]; col.push(sh, sh, sh); uv.push(sd > 0 ? 0.95 : 0.05, 0.1 + pt[4] * 0.8); }
      }
    }
    cards = new THREE.BufferGeometry(); cards.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cards.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); cards.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); cards.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  } else if (kind === 'saguaro') {
    const column = (x, y, z, rad, h) => { const t = new THREE.CylinderGeometry(rad * 0.92, rad, h, 10, 1).toNonIndexed(); t.translate(x, y + h / 2, z); wood.push(t); const c = new THREE.SphereGeometry(rad * 0.92, 10, 6, 0, 6.3, 0, 1.57).toNonIndexed(); c.translate(x, y + h, z); wood.push(c); };
    column(0, -0.3, 0, 0.3, 5.6);
    for (let i = 0; i < 2; i++) { const a = i * 3.14 + r() * 1.2, d = 0.85, y = 1.8 + r() * 1.4, t = new THREE.CylinderGeometry(0.17, 0.17, d, 8).toNonIndexed(); t.rotateZ(Math.PI / 2); t.translate(d / 2, y, 0); t.rotateY(a); wood.push(t); column(Math.cos(a) * d, y - 0.1, -Math.sin(a) * d, 0.18, 1.6 + r() * 1.3); }
  } else if (kind === 'rock') {
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 0.82 + 0.22 * Math.sin(x * 3.1 + seed) * Math.sin(z * 3.7 + seed * 2) + 0.12 * Math.sin(y * 7 + x * 5 + seed) + 0.07 * Math.sin(x * 13 + z * 11); p.setXYZ(i, x * f, Math.max(-0.25, y * f * 0.85 + 0.45), z * f); }
    g.computeVertexNormals(); const col = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const sh = 0.72 + 0.28 * Math.min(1, p.getY(i)) + 0.1 * Math.sin(p.getX(i) * 9 + p.getZ(i) * 7); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = sh; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); wood.push(g);
  } else { // spruce
    trunk(0.14, 0.3, 4);
    for (let i = 0; i < 7; i++) {
      const y = 2 + i * 1.6, rad = 3.2 - i * 0.42, c = new THREE.ConeGeometry(rad, 3.1, 13, 3).toNonIndexed(); c.translate(0, y + 1.2, 0);
      const p = c.attributes.position, col = new Float32Array(p.count * 3);
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), yy = p.getY(k), z = p.getZ(k), a = Math.atan2(z, x), w = 1 + (0.2 * Math.sin(a * 7 + i * 2 + seed) + 0.1 * Math.sin(a * 13 + i)) * (yy < y + 0.6 ? 1 : 0.25);
        p.setX(k, x * w); p.setZ(k, z * w); if (yy < y + 0.3) p.setY(k, yy - 0.35 * Math.abs(Math.sin(a * 6.5 + i)));
        const sh = 0.45 + 0.55 * Math.min(1, Math.hypot(x, z) / rad) * (0.8 + 0.2 * Math.sin(x * 9 + z * 7)); col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = sh;
      }
      c.computeVertexNormals(); c.setAttribute('color', new THREE.BufferAttribute(col, 3)); shells.push(c);
    }
  }
  if (!cards && blobs.length && nCards > 0 && kind !== 'spruce') cards = leafCards(blobs, Math.round(nCards * (kind === 'oak' ? 1.2 : kind === 'mesquite' || kind === 'birch' ? 0.7 : 1)), r, yLo, yHi, cardSize, shear);
  return { shell: mergeGeo(shells), wood: mergeGeo(wood), cards };
}
const TREE_DIM = { oak: { cy: 8.6, R: 6.3, tr: 0.48 }, maple: { cy: 10, R: 4.7, tr: 0.38 }, spruce: { cy: 7.5, R: 3.2, tr: 0.3 }, birch: { cy: 7.8, R: 3.1, tr: 0.2 }, pine: { cy: 12.6, R: 4.3, tr: 0.32 }, cypress: { cy: 6.9, R: 5, tr: 0.42 },
  palm: { cy: 9.4, R: 3.2, tr: 0.25 }, cherry: { cy: 5.7, R: 4.3, tr: 0.32 }, mesquite: { cy: 3.4, R: 2.8, tr: 0.25 }, saguaro: { cy: 5.4, R: 0.5, tr: 0.42, solid: true }, rock: { cy: 1.25, R: 1.1, tr: 1.0, solid: true } };
const LEAF = { oak: [0.26, 0.5, 0.33], maple: [0.24, 0.52, 0.36], birch: [0.21, 0.52, 0.42], pine: [0.33, 0.42, 0.25], cypress: [0.31, 0.4, 0.21], palm: [0.27, 0.56, 0.34], cherry: [0.93, 0.5, 0.8], mesquite: [0.2, 0.3, 0.32], spruce: [0.38, 0.36, 0.22] };
const WOOD = { oak: 0x4a3b2c, maple: 0x50402f, birch: 0xe6e2d8, pine: 0x6a4630, cypress: 0x5a4a3c, palm: 0x80705a, cherry: 0x3a2c28, mesquite: 0x4a3a2a, spruce: 0x3e3024, saguaro: 0x4d7a3e };
const DECIDUOUS = { oak: 1, maple: 1, birch: 1, mesquite: 1, cherry: 1 };

// ------------------------------------------------------------ world
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function createWorld(renderer, opts) {
  const Q = QUALITY[opts.quality] || QUALITY.high, cond = CONDITIONS[opts.conditions] || CONDITIONS.midday, th = opts.theme, hole = C.HOLE;
  ANISO = Math.min(Q.aniso, renderer.capabilities.getMaxAnisotropy());
  const scene = new THREE.Scene(), B = C.BOUNDS, uTime = { value: 0 }, uWind = { value: 1 };
  const world = { scene, cond, Q, trees: [], uTime, theme: th };
  const cxB = (B.minX + B.maxX) / 2, czB = (B.minZ + B.maxZ) / 2, isSea = hole.sea != null && hole.water.length > 0;

  // ---- sky, sun, atmosphere
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - cond.elev), THREE.MathUtils.degToRad(cond.az));
  const mkSky = () => { const s = new Sky(); s.scale.setScalar(5000); const u = s.material.uniforms; u.turbidity.value = cond.turb; u.rayleigh.value = cond.ray; u.mieCoefficient.value = cond.mie; u.mieDirectionalG.value = 0.82; u.sunPosition.value.copy(sunDir); return s; };
  const sky = mkSky(); sky.material.fog = false; scene.add(sky);
  if (!cond.rain) { sky.material.fragmentShader = sky.material.fragmentShader.replace('vec4( retColor, 1.0 )', `vec4( retColor * ${cond.elev >= 40 ? '0.4' : cond.elev >= 20 ? '0.6' : '0.8'}, 1.0 )`); sky.material.needsUpdate = true; }   // hold the sky down so it stays blue instead of clipping to white
  const envScene = new THREE.Scene(); envScene.add(mkSky());
  const pm = new THREE.PMREMGenerator(renderer); const envRT = pm.fromScene(envScene, 0.02); scene.environment = envRT.texture; pm.dispose(); envScene.children[0].geometry.dispose(); envScene.children[0].material.dispose();
  scene.fog = new THREE.FogExp2(cond.fogCol, cond.fog);
  renderer.toneMappingExposure = cond.exposure;
  const hemi = new THREE.HemisphereLight(0xcfe3ff, new THREE.Color(th.pal.rough).multiplyScalar(0.9), cond.hemi); scene.add(hemi);
  const sun = new THREE.DirectionalLight(cond.sunCol, cond.sunInt); sun.castShadow = true;
  sun.shadow.mapSize.set(Q.shadow, Q.shadow); const sc = sun.shadow.camera; sc.left = -150; sc.right = 150; sc.top = 150; sc.bottom = -150; sc.near = 10; sc.far = 800;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35; scene.add(sun, sun.target);
  world.sunDir = sunDir;
  world.focusShadow = p => { sun.target.position.copy(p); sun.position.copy(p).addScaledVector(sunDir, 380); };
  world.focusShadow(new THREE.Vector3(cxB, 0, czB));

  // ---- clouds
  if (cond.clouds > 0) {
    const tint = new THREE.Color(cond.sunCol).lerp(new THREE.Color(0xffffff), 0.5).multiplyScalar(1.5), r2 = rng(77 + hole.hi); world.clouds = [];
    const texs = [5, 23, 41].map(seed => {
      const cv = makeCanvas(512, 256), g = cv.getContext('2d'), r = rng(seed);
      for (let i = 0; i < 52; i++) { const x = 80 + r() * 350, y = 128 + (r() - 0.5) * 80 * (1 - Math.abs(x - 256) / 300), rad = 26 + r() * 56; const gd = g.createRadialGradient(x, y, 0, x, y, rad); gd.addColorStop(0, 'rgba(255,255,255,0.6)'); gd.addColorStop(0.6, 'rgba(255,255,255,0.22)'); gd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gd; g.beginPath(); g.arc(x, y, rad, 0, 6.3); g.fill(); }
      g.globalCompositeOperation = 'source-atop'; const sh = g.createLinearGradient(0, 70, 0, 200); sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(190,202,220,0.5)'); g.fillStyle = sh; g.fillRect(0, 0, 512, 256);
      return canvasTex(cv);
    });
    for (let i = 0; i < 30; i++) {
      const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: texs[i % 3], color: tint, transparent: true, opacity: 0.5 + r2() * 0.45 * cond.clouds, fog: false, depthWrite: false }));
      const a = r2() * 6.283, d = 1300 + r2() * 2100, w = 600 + r2() * 1000; m.position.set(cxB + Math.cos(a) * d, 360 + r2() * 480, czB + Math.sin(a) * d); m.scale.set(w, w * 0.42, 1); m.renderOrder = -1;
      scene.add(m); world.clouds.push(m);
    }
  }

  // ---- distant scenery
  const haze = new THREE.Color(cond.fogCol);
  if ((th.backdrop || !isSea) && !cond.rain) {
    const bd = th.backdrop || { type: 'hills', color: th.pal.wall[0], hi: th.pal.wall[3], snow: 0, h: 250 }, cv = makeCanvas(2048, 256), g = cv.getContext('2d'), r = rng(th.index * 13 + 3);
    const layer = (base, amp, colA, colB, snow, f1, f2) => {
      const top = []; for (let x = 0; x <= 2048; x += 4) { const u = x / 2048 * 6.2832; top.push(base - amp * (0.5 + 0.28 * Math.sin(u * f1 + r() * 0.02) + 0.14 * Math.sin(u * f2 + 1.3) + 0.08 * Math.sin(u * (f2 * 2.3) + 0.4)) - (bd.type === 'volcano' && amp > 120 ? 150 * Math.exp(-(((x - 1024) / 190) ** 2)) + 60 * Math.exp(-(((x - 1024) / 420) ** 2)) : 0)); }
      const gd = g.createLinearGradient(0, base - amp * 1.3, 0, 256); gd.addColorStop(0, colB); gd.addColorStop(1, colA); g.fillStyle = gd;
      g.beginPath(); g.moveTo(0, 256); top.forEach((y, i) => g.lineTo(i * 4, y)); g.lineTo(2048, 256); g.fill();
      if (snow > 0) { g.save(); g.clip(); const lim = base - amp * (1 - snow) - (bd.type === 'volcano' ? 60 : 0); const sg = g.createLinearGradient(0, lim - 50, 0, lim + 14); sg.addColorStop(0, 'rgba(255,255,255,0.96)'); sg.addColorStop(0.8, 'rgba(255,255,255,0.85)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(0, 0, 2048, lim + 14); g.restore(); }
    };
    const mixc = (hex, k) => '#' + new THREE.Color(hex).lerp(haze, k).getHexString();
    layer(215, 170, mixc(bd.color, 0.62), mixc(bd.hi, 0.7), bd.snow, 5, 11);
    layer(240, 105, mixc(bd.color, 0.42), mixc(bd.hi, 0.5), bd.type === 'volcano' ? 0 : bd.snow * 0.5, 7, 17);
    const tex = canvasTex(cv, true, true); tex.wrapT = THREE.ClampToEdgeWrapping;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2700, 2700, bd.h, 64, 1, true), new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.BackSide, fog: false }));
    const e = C.pointAtDist(C.CL.length); cyl.position.set(cxB, bd.h / 2 - 40, czB); cyl.rotation.y = Math.atan2(e.x, e.z) - Math.PI; cyl.renderOrder = -2; scene.add(cyl);
  }

  // ---- vegetation layout (needed before the turf is painted so trees get contact shadows)
  const spots = [];
  {
    const r = rng(2024 + hole.ci * 131 + hole.hi * 17), kinds = th.trees, total = kinds.reduce((a, k) => a + k[1], 0) || 1;
    const area = (B.maxX - B.minX) * (B.maxZ - B.minZ), want = Math.round(area / 450 * th.treeDensity * Q.trees), rw = hole.terrain.roughW;
    for (let tries = 0; tries < want * 60 && spots.length < want; tries++) {
      const x = B.minX + 4 + r() * (B.maxX - B.minX - 8), z = B.minZ + 4 + r() * (B.maxZ - B.minZ - 8);
      const cl = C.nearCL(x, z), d = cl.d, s = cl.s, clear = Math.min(rw - 4, s < hole.fw.start ? 21 : 33);
      if (d < clear || (hole.path && Math.abs(cl.lat - hole.path.off) < 3.6 && s > 4 && s < hole.path.s1 + 6)) continue;
      if (d < rw + 2 && r() > 0.16) continue;
      if (C.greenLocal(x, z).q < 2.5 || C.waterSD(x, z) < 7 || C.bunkerSD(x, z) < 6) continue;
      let ok = true; for (const p of C.TEE_POS) if (Math.hypot(x - p.x, z - p.z) < 15) ok = false;
      for (const sp of spots) if ((sp.x - x) ** 2 + (sp.z - z) ** 2 < (sp.kind === 'rock' ? 100 : 46)) { ok = false; break; }
      if (!ok) continue;
      let k = r() * total, kind = kinds[0][0]; for (const kk of kinds) { if (k < kk[1]) { kind = kk[0]; break; } k -= kk[1]; }
      const base = kind === 'rock' ? 1.6 + r() * r() * 5 : kind === 'saguaro' ? 0.75 + r() * 0.6 : (kind === 'oak' ? 0.85 : 0.9) + r() * 0.55;
      spots.push({ x, z, kind, s: base, ry: r() * 6.283, v: (r() * 3) | 0, hue: r(), lum: r() });
    }
  }

  // ---- terrain
  const step = Q.step || 1.25, nx = Math.round((B.maxX - B.minX) / step), nz = Math.round((B.maxZ - B.minZ) / step);
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx = new Uint32Array(nx * nz * 6);
  for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k++) {
    const x = B.minX + i * (B.maxX - B.minX) / nx, z = B.minZ + j * (B.maxZ - B.minZ) / nz; pos[k * 3] = x; pos[k * 3 + 1] = C.heightAt(x, z); pos[k * 3 + 2] = z; uv[k * 2] = i / nx; uv[k * 2 + 1] = j / nz;
  }
  const texCanvas = paintTerrain(Q.tex, cond, th, spots); world.terrainCanvas = texCanvas;
  // bake the shape of the land into the turf: hollows darken, crowns and sunward faces lift (reads the contours from any angle)
  {
    const w = nx + 1, hgt = nz + 1, rc = makeCanvas(w, hgt), rg = rc.getContext('2d'), id = rg.createImageData(w, hgt), H = (i, j) => pos[(Math.min(nz, Math.max(0, j)) * w + Math.min(nx, Math.max(0, i))) * 3 + 1];
    const k1 = Math.max(2, Math.round(3.5 / step)), k2 = Math.max(5, Math.round(11 / step)), sl = Math.hypot(sunDir.x, sunDir.z) || 1, sx = Math.round(sunDir.x / sl * 2), sz = Math.round(sunDir.z / sl * 2);
    for (let j = 0; j < hgt; j++) for (let i = 0; i < w; i++) {
      const h = H(i, j), c1 = h - (H(i - k1, j) + H(i + k1, j) + H(i, j - k1) + H(i, j + k1)) / 4, c2 = h - (H(i - k2, j) + H(i + k2, j) + H(i, j - k2) + H(i, j + k2)) / 4;
      const hs = (H(i - sx, j - sz) - H(i + sx, j + sz)) / (4 * step);       // > 0 when the face tilts toward the sun
      let t = c1 * 1.5 + c2 * 0.42 + hs * 1.6; t = t < -1 ? -1 : t > 1 ? 1 : t; const o = (j * w + i) * 4;
      if (t < 0) { id.data[o] = 8; id.data[o + 1] = 22; id.data[o + 2] = 6; id.data[o + 3] = -t * 150; } else { id.data[o] = 255; id.data[o + 1] = 250; id.data[o + 2] = 205; id.data[o + 3] = t * 95; }
    }
    rg.putImageData(id, 0, 0); const tg2 = texCanvas.getContext('2d'); tg2.setTransform(1, 0, 0, 1, 0, 0); tg2.imageSmoothingEnabled = true; tg2.imageSmoothingQuality = 'high'; tg2.drawImage(rc, 0, 0, texCanvas.width, texCanvas.height);
  }
  for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx[k++] = a; idx[k++] = c; idx[k++] = b; idx[k++] = b; idx[k++] = c; idx[k++] = d; }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); tg.setIndex(new THREE.BufferAttribute(idx, 1)); tg.computeVertexNormals();
  const tmap = canvasTex(texCanvas); tmap.flipY = false;
  const dn = 256, dcv = makeCanvas(dn, dn), dg = dcv.getContext('2d'), did = dg.createImageData(dn, dn), n1 = tileNoise(dn, 1, 3), n2 = tileNoise(dn, 9, 8);
  for (let i = 0; i < dn * dn; i++) { did.data[i * 4] = n1[i] * 255; did.data[i * 4 + 1] = n2[i] * 255; did.data[i * 4 + 2] = 0; did.data[i * 4 + 3] = 255; }
  dg.putImageData(did, 0, 0); const detail = canvasTex(dcv, false, true);
  const tnorm = canvasTex(normalCanvas(256, 2, 7, 51, 52, 5), false, true); tnorm.flipY = false; tnorm.repeat.set((B.maxX - B.minX) / 3.2, (B.maxZ - B.minZ) / 3.2);
  const tmat = new THREE.MeshStandardMaterial({ map: tmap, normalMap: tnorm, normalScale: new THREE.Vector2(0.55, 0.55), roughness: cond.wet ? 0.74 : 0.93, metalness: 0, envMapIntensity: cond.wet ? 0.8 : 0.4 });
  tmat.onBeforeCompile = sh => {
    sh.uniforms.detailMap = { value: detail };
    sh.fragmentShader = 'uniform sampler2D detailMap;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 duv = vMapUv * vec2(${(B.maxX - B.minX).toFixed(1)}, ${(B.maxZ - B.minZ).toFixed(1)});
        float d0 = texture2D(detailMap, duv * 1.3).r, d1 = texture2D(detailMap, duv * 0.31).r, d2 = texture2D(detailMap, duv * 0.11).g, d3 = texture2D(detailMap, duv * 0.023).g;
        diffuseColor.rgb *= 0.5 + 0.2 * d0 + 0.42 * d1 + 0.22 * d2 + 0.16 * d3; }`);
  };
  const terrain = new THREE.Mesh(tg, tmat); terrain.receiveShadow = true; scene.add(terrain); world.terrain = terrain;
  if (!isSea) { const far = new THREE.Mesh(new THREE.CircleGeometry(4500, 48), new THREE.MeshLambertMaterial({ color: cond.autumn && th.treeDensity > 0.6 ? 0x5a5a30 : th.pal.far })); far.rotation.x = -Math.PI / 2; far.position.set(cxB, Math.min(-9, C.WATER_Y > -500 ? C.WATER_Y - 1 : -9), czB); scene.add(far); }

  // ---- distant tree line / dune line (skipped along the shore)
  {
    const cv = makeCanvas(1024, 256), g = cv.getContext('2d'), r = rng(31 + th.index), bare = th.treeDensity < 0.3;
    const pal = cond.autumn && !bare && th.trees.some(k => DECIDUOUS[k[0]]) ? ['#6b4a1e', '#8a5a22', '#7a3a1c', '#56562a', '#9a7a2a'] : th.pal.wall;
    for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 70; i++) {
      const x = r() * 1024, rad = bare ? 60 + r() * 90 : 26 + r() * 34, y = (bare ? 190 : 110) + layer * (bare ? 18 : 38) + r() * 30 + (bare ? rad * 0.5 : 0);
      g.fillStyle = pal[(r() * pal.length) | 0]; g.beginPath(); g.arc(x, y, rad, 0, 6.3); g.arc(x - 1024, y, rad, 0, 6.3); g.arc(x + 1024, y, rad, 0, 6.3); g.fill();
    }
    g.fillStyle = pal[0]; g.fillRect(0, 196, 1024, 64);
    const tex = canvasTex(cv, true, true); tex.wrapT = THREE.ClampToEdgeWrapping; tex.repeat.set(5, 1);
    const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, color: new THREE.Color(cond.sunCol).multiplyScalar(cond.rain ? 0.6 : 0.95) });
    const wall = (x, z, w, ry, x1, z1, x2, z2) => {
      let wet = 0; for (let i = 0; i <= 10; i++) if (C.waterSD(x1 + (x2 - x1) * i / 10, z1 + (z2 - z1) * i / 10) < 0) wet++;
      if (wet > 3) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 44), mat); m.position.set(x, 9 + Math.max(0, C.heightAt((x1 + x2) / 2, (z1 + z2) / 2)) * 0.5, z); m.rotation.y = ry; scene.add(m);
    };
    const wx = B.maxX - B.minX + 60, wz = B.maxZ - B.minZ + 60;
    wall(cxB, B.maxZ + 24, wx, Math.PI, B.minX, B.maxZ, B.maxX, B.maxZ); wall(cxB, B.minZ - 24, wx, 0, B.minX, B.minZ, B.maxX, B.minZ);
    wall(B.minX - 24, czB, wz, Math.PI / 2, B.minX, B.minZ, B.minX, B.maxZ); wall(B.maxX + 24, czB, wz, -Math.PI / 2, B.maxX, B.minZ, B.maxX, B.maxZ);
  }

  // ---- water
  if (hole.water.length) {
    const nm = canvasTex(normalCanvas(256, 9, 4, 21, 22, 9), false, true); world.waterNormal = nm;
    const size = isSea ? 9000 : Math.max(B.maxX - B.minX, B.maxZ - B.minZ) + 40, geo = new THREE.PlaneGeometry(size, size);
    let mesh;
    if (Q.mirror) {
      mesh = new Water(geo, { textureWidth: Q.mirror, textureHeight: Q.mirror, waterNormals: nm, sunDirection: sunDir.clone(), sunColor: new THREE.Color(cond.sunCol).multiplyScalar(cond.rain ? 0.2 : 0.9), waterColor: cond.rain ? 0x2c3a3c : th.water, distortionScale: isSea ? 2.6 : 1.1, fog: true, alpha: 1 });
      mesh.material.uniforms.size.value = isSea ? 1.6 : 5.5; world.waterMat = mesh.material;
    } else {
      const u = geo.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * size / 22, u.getY(i) * size / 22);
      mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: cond.rain ? 0x3a4a4c : th.water, roughness: 0.1, metalness: 0.35, normalMap: nm, normalScale: new THREE.Vector2(0.16, 0.16), envMapIntensity: 1.05 })); mesh.receiveShadow = true;
    }
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(cxB, C.WATER_Y, czB); scene.add(mesh);
    if (!isSea && th.deep.surf !== 'desert') {   // reeds along the bank
      const r = rng(90 + hole.hi), rg = new THREE.ConeGeometry(0.045, 1, 4); rg.translate(0, 0.5, 0);
      const reeds = new THREE.InstancedMesh(rg, new THREE.MeshLambertMaterial({ color: cond.autumn ? 0x9a8a44 : 0x5f7a34 }), 1100), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
      let n2 = 0;
      for (let i = 0; i < 9000 && n2 < 1100; i++) {
        const c = hole.water[(r() * hole.water.length) | 0], a = r() * 6.283, d = c[2] + (r() - 0.3) * 1.6, x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d, sd = C.waterSD(x, z);
        if (sd < -0.5 || sd > 1.2 || C.noise2(x / 7, z / 7) < 0.47 || C.greenLocal(x, z).q < 1.5) continue;
        e.set((r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3); q.setFromEuler(e); v.set(x, C.heightAt(x, z) - 0.1, z); s3.set(1, 0.7 + r() * 1.1, 1); m4.compose(v, q, s3); reeds.setMatrixAt(n2++, m4);
      }
      reeds.count = n2; reeds.castShadow = true; scene.add(reeds);
    }
  }

  // ---- trees, cacti, rocks
  const windVS = sh => {
    sh.uniforms.uTime = uTime; sh.uniforms.uWind = uWind;
    sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = instanceMatrix[3].x * 0.13 + instanceMatrix[3].z * 0.17; float k = max(transformed.y - 2.5, 0.0) * 0.012 * uWind;
        transformed.x += (sin(uTime * 1.3 + ph + transformed.y * 0.35) + 0.5 * sin(uTime * 3.1 + transformed.z * 1.7 + ph)) * k;
        transformed.z += (cos(uTime * 1.1 + ph * 1.3 + transformed.x * 0.4) + 0.5 * sin(uTime * 2.7 + transformed.x * 1.9)) * k; }`);
  };
  const leafCv = makeCanvas(256, 256), lg = leafCv.getContext('2d'), lr = rng(4);
  lg.fillStyle = '#c9d2c0'; lg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = 150 + lr() * 105; lg.fillStyle = `rgb(${v},${v + 6},${v - 8})`; lg.beginPath(); lg.ellipse(lr() * 256, lr() * 256, 2 + lr() * 4, 1 + lr() * 2.5, lr() * 3.14, 0, 6.3); lg.fill(); }
  const leafTex = canvasTex(leafCv, true, true); leafTex.repeat.set(5, 3);
  const leafMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: leafTex, roughness: 0.86, envMapIntensity: 0.25 }); leafMat.onBeforeCompile = windVS;
  // leaf spray texture for the cards
  const cardCv = makeCanvas(256, 256), cg = cardCv.getContext('2d'), cr = rng(9);
  for (let i = 0; i < 230; i++) {
    const a = cr() * 6.283, d = Math.pow(cr(), 0.7) * 108, x = 128 + Math.cos(a) * d * 0.92, y = 132 + Math.sin(a) * d, v = 165 + cr() * 90, len = 9 + cr() * 11;
    cg.fillStyle = `rgb(${v - 6},${v},${v - 18})`; cg.beginPath(); cg.ellipse(x, y, len, len * (0.32 + cr() * 0.2), cr() * 3.14, 0, 6.3); cg.fill();
    if (i % 3 === 0) { cg.strokeStyle = 'rgba(60,70,40,0.35)'; cg.lineWidth = 1; cg.beginPath(); cg.moveTo(x - 4, y); cg.lineTo(x + 4, y); cg.stroke(); }
  }
  const cardTex = canvasTex(cardCv); cardTex.generateMipmaps = true;
  const cardMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: cardTex, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.82, envMapIntensity: 0.25 }); cardMat.onBeforeCompile = windVS;
  const cardDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: cardTex, alphaTest: 0.42 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.94 });
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(), wc = new THREE.Color();
    const kindsUsed = [...new Set(spots.map(s => s.kind))];
    for (const kind of kindsUsed) for (let variant = 0; variant < (kind === 'spruce' || kind === 'saguaro' ? 2 : 3); variant++) {
      const list = spots.filter(s => s.kind === kind && s.v % (kind === 'spruce' || kind === 'saguaro' ? 2 : 3) === variant); if (!list.length) continue;
      const geos = buildTreeGeos(kind, Q.treeDetail, variant * 17 + kind.length * 3, Q.cards);
      const lm = geos.shell ? new THREE.InstancedMesh(geos.shell, leafMat, list.length) : null, wm = geos.wood ? new THREE.InstancedMesh(geos.wood, woodMat, list.length) : null, cm = geos.cards ? new THREE.InstancedMesh(geos.cards, cardMat, list.length) : null;
      const lf = (th.leaf && th.leaf[kind]) || LEAF[kind] || LEAF.oak;
      list.forEach((t, i) => {
        const y = C.heightAt(t.x, t.z) - 0.15; q.setFromAxisAngle(up, t.ry); v.set(t.x, y, t.z);
        if (kind === 'rock') s3.set(t.s, t.s * (0.7 + t.lum * 0.9), t.s * (0.8 + t.hue * 0.5)); else s3.set(t.s, t.s * (0.92 + t.lum * 0.2), t.s);
        m4.compose(v, q, s3);
        if (lm) lm.setMatrixAt(i, m4); if (wm) wm.setMatrixAt(i, m4); if (cm) cm.setMatrixAt(i, m4);
        if (cond.autumn && DECIDUOUS[kind]) { const h = t.hue; if (h < 0.3) col.setHSL(0.07 + t.lum * 0.03, 0.75, 0.42); else if (h < 0.55) col.setHSL(0.115 + t.lum * 0.03, 0.8, 0.46); else if (h < 0.75) col.setHSL(0.02 + t.lum * 0.02, 0.7, 0.36); else col.setHSL(0.2 + t.lum * 0.06, 0.5, 0.33); }
        else col.setHSL((lf[0] + (t.hue - 0.5) * 0.075 + 1) % 1, (lf[1] + t.lum * 0.1) * 0.8, (lf[2] + (t.lum - 0.5) * 0.15) * 0.84);
        if (lm) lm.setColorAt(i, col); if (cm) cm.setColorAt(i, col);
        if (wm) { if (kind === 'rock') wc.set(th.rock || 0x777777).offsetHSL((t.hue - 0.5) * 0.03, 0, (t.lum - 0.5) * 0.1); else wc.set(WOOD[kind] || 0x4a3b2c).offsetHSL(0, 0, (t.lum - 0.5) * 0.06); wm.setColorAt(i, wc); }
        const D = TREE_DIM[kind];
        if (kind === 'rock') world.trees.push({ x: t.x, z: t.z, tr: D.tr * t.s * 0.95, cy: y + D.cy * t.s * (0.7 + t.lum * 0.9), R: D.R * t.s, solid: true });
        else world.trees.push({ x: t.x, z: t.z, tr: D.tr * t.s, cy: y + D.cy * t.s, R: D.R * t.s, solid: !!D.solid });
      });
      for (const m of [lm, wm, cm]) if (m) { m.castShadow = true; m.receiveShadow = m !== cm; scene.add(m); }
      if (cm) cm.customDepthMaterial = cardDepth;
    }
  }

  // ---- flowering shrubs, gorse, scrub
  if (th.shrubs && Q.trees > 0.4) {
    const sg = leafBlob(0, 0.55, 0, 1, 0.62, 3.3, 2, -0.2, 1.2), r = rng(700 + hole.hi * 3 + hole.ci), n = Math.round(th.shrubs.n * Q.trees * (B.maxX - B.minX) * (B.maxZ - B.minZ) / 162000);
    const sm = new THREE.InstancedMesh(sg, leafMat, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(); let k = 0;
    for (let tries = 0; tries < n * 12 && k < n; tries++) {
      const cx = B.minX + 6 + r() * (B.maxX - B.minX - 12), cz = B.minZ + 6 + r() * (B.maxZ - B.minZ - 12), cl = C.nearCL(cx, cz);
      if (cl.d > 70 || cl.d < 20 || cl.fw < 9) continue;
      const hex = th.shrubs.colors[(r() * th.shrubs.colors.length) | 0], m = 3 + ((r() * 5) | 0);
      for (let j = 0; j < m && k < n; j++) {
        const x = cx + (r() - 0.5) * 7, z = cz + (r() - 0.5) * 7, sf = C.surfaceAt(x, z);
        if ((sf !== 'rough' && sf !== 'deep' && sf !== 'desert') || C.nearCL(x, z).fw < 8 || C.greenLocal(x, z).q < 1.7 || C.bunkerSD(x, z) < 2 || C.waterSD(x, z) < 1.5) continue;
        const s = th.shrubs.size * (0.6 + r() * 0.8); q.setFromAxisAngle(up, r() * 6.283); v.set(x, C.heightAt(x, z) - 0.1, z); s3.set(s, s * (0.75 + r() * 0.5), s); m4.compose(v, q, s3); sm.setMatrixAt(k, m4);
        col.set(hex).offsetHSL((r() - 0.5) * 0.03, 0, (r() - 0.5) * 0.08); sm.setColorAt(k++, col);
      }
    }
    sm.count = k; sm.castShadow = true; sm.receiveShadow = true; if (k) scene.add(sm);
  }

  // ---- tournament gallery
  if (opts.gallery && opts.gallery.n > 0) {
    const r = rng(4242 + hole.hi * 9 + hole.ci), want = Math.round(opts.gallery.n * (Q.trees > 0.6 ? 1 : 0.5)), ppl = [], gr = hole.green;
    const okAt = (x, z) => { const sf = C.surfaceAt(x, z); return (sf === 'rough' || sf === 'deep' || sf === 'desert' || sf === 'firstcut') && C.bunkerSD(x, z) > 1.5 && C.waterSD(x, z) > 2 && C.inBounds(x, z, 6); };
    // around the green (the approach side stays open), then along both sides of the fairway, then behind the back tees
    for (let i = 0; i < want * 6 && ppl.length < want * 0.42; i++) { const a = r() * 6.2832, q = 1.75 + r() * 0.75, u = Math.cos(a) * gr.a * q, v = Math.sin(a) * gr.b * q; if (v < -gr.b * 0.9 && Math.abs(u) < gr.a * 1.3) continue; const p = C.greenWorld(u, v); if (okAt(p.x, p.z)) ppl.push([p.x, p.z, gr.x, gr.z]); }
    for (let i = 0; i < want * 8 && ppl.length < want * 0.9; i++) { const s = hole.fw.start + r() * Math.max(10, hole.fw.end - hole.fw.start), side = r() < 0.5 ? -1 : 1; if (C.noise2(s / 22 + side * 7, hole.hi) < 0.42) continue; const c = C.pointAtDist(s), cl = C.nearCL(c.x, c.z), p = C.offsetPoint(s, side * (Math.max(13, cl.fw < 1e8 ? cl.d - cl.fw : 0) + 8 + r() * 4.5)); if (okAt(p.x, p.z)) ppl.push([p.x, p.z, c.x, c.z]); }
    for (let i = 0; i < want * 4 && ppl.length < want; i++) { const t = C.TEE_POS[(r() * 2) | 0], a = r() * 6.2832, d = 6.5 + r() * 4, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d, e = C.pointAtDist(hole.tees[1].dist + 30); if ((x - t.x) * (e.x - t.x) + (z - t.z) * (e.z - t.z) > 2) continue; if (okAt(x, z) || C.surfaceAt(x, z) === 'rough') ppl.push([x, z, t.x, t.z]); }
    // grandstand behind the green on the bigger tours
    const stand = new THREE.Group();
    if (opts.gallery.stand) {
      const c = C.greenWorld(0, gr.b + 15), ok = C.waterSD(c.x, c.z) > 14 && C.inBounds(c.x, c.z, 16);
      if (ok) {
        const y0 = C.heightAt(c.x, c.z) - 0.3, sm = new THREE.MeshStandardMaterial({ color: 0x1f4a34, roughness: 0.8 }), wm = new THREE.MeshStandardMaterial({ color: 0xf2f0e6, roughness: 0.7 });
        for (let t = 0; t < 6; t++) { const b = new THREE.Mesh(new THREE.BoxGeometry(28, 0.62 * (t + 1), 1.25), t === 0 ? wm : sm); b.position.set(0, 0.31 * (t + 1), t * 1.25); b.castShadow = b.receiveShadow = true; stand.add(b);
          for (let k = 0; k < 44; k++) if (r() < 0.86) { const lx = -13.4 + k * 0.62 + (r() - 0.5) * 0.2, wp = new THREE.Vector3(lx, 0, t * 1.25); ppl.push([wp, 0.62 * (t + 1), 0.72]); } }
        // hospitality marquees and a broadcast tower beside the green
        const tentM = new THREE.MeshStandardMaterial({ color: 0xfbfaf4, roughness: 0.7 }), dk = new THREE.MeshStandardMaterial({ color: 0x2a2d31, roughness: 0.6 });
        for (const [u, v2, wd] of [[-(gr.a + 30), 4, 9], [-(gr.a + 31), -12, 7], [gr.a + 30, 6, 9]]) {
          const tp = C.greenWorld(u, v2); if (C.waterSD(tp.x, tp.z) < 8 || !C.inBounds(tp.x, tp.z, 10)) continue; const ty = C.heightAt(tp.x, tp.z), tg3 = new THREE.Group();
          const body = new THREE.Mesh(new THREE.BoxGeometry(wd, 2.8, wd * 0.7), tentM); body.position.y = 1.4; const roof = new THREE.Mesh(new THREE.ConeGeometry(wd * 0.78, 2.2, 4), tentM); roof.position.y = 3.9; roof.rotation.y = Math.PI / 4; roof.scale.z = 0.7;
          const awn = new THREE.Mesh(new THREE.BoxGeometry(wd, 0.12, 1.6), new THREE.MeshStandardMaterial({ color: 0x1f4a34 })); awn.position.set(0, 2.5, wd * 0.35 + 0.8);
          for (const m of [body, roof, awn]) { m.castShadow = m.receiveShadow = true; tg3.add(m); } tg3.position.set(tp.x, ty - 0.2, tp.z); tg3.rotation.y = Math.atan2(gr.x - tp.x, gr.z - tp.z); scene.add(tg3); world.trees.push({ x: tp.x, z: tp.z, tr: wd * 0.5, cy: ty + 4.5, R: wd * 0.5, solid: true });
        }
        { const tp = C.greenWorld(gr.a + 20, -gr.b - 6); if (C.waterSD(tp.x, tp.z) > 6 && C.surfaceAt(tp.x, tp.z) !== 'sand') { const ty = C.heightAt(tp.x, tp.z), tw = new THREE.Group();
          for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 7.5, 0.14), dk); leg.position.set(x * 1.1, 3.75, z * 1.1); leg.castShadow = true; tw.add(leg); }
          for (const y of [2.5, 5]) { const br = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 2.4), dk); br.position.y = y; tw.add(br); }
          const deck = new THREE.Mesh(new THREE.BoxGeometry(3, 0.2, 3), dk); deck.position.y = 7.5; deck.castShadow = true; const cab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.1, 2.6), tentM); cab.position.y = 8.65; cab.castShadow = true; const win = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 0.08), new THREE.MeshStandardMaterial({ color: 0x1c2a34, roughness: 0.2, metalness: 0.4 })); win.position.set(0, 8.9, 1.32);
          tw.add(deck, cab, win); tw.position.set(tp.x, ty, tp.z); tw.rotation.y = Math.atan2(gr.x - tp.x, gr.z - tp.z); scene.add(tw); world.trees.push({ x: tp.x, z: tp.z, tr: 1.6, cy: ty + 9.5, R: 1.6, solid: true }); } }
        const back = new THREE.Mesh(new THREE.BoxGeometry(28, 5.4, 0.2), wm); back.position.set(0, 2.7, 6 * 1.25 - 0.4); back.castShadow = true; stand.add(back);
        stand.position.set(c.x, y0, c.z); stand.rotation.y = Math.atan2(c.x - gr.x, c.z - gr.z); stand.updateMatrixWorld(true); scene.add(stand);
        world.trees.push({ x: c.x, z: c.z, tr: 6, cy: y0 + 4, R: 6, solid: true });
      }
    }
    // people: legs and shoes, shirt with sleeves, skin (head, neck, forearms), and hair or a hat. Two stances.
    const tint = (g, v) => { const a = new Float32Array(g.attributes.position.count * 3).fill(v); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const cyl = (rt, rb, h, x, y, z, v = 1, rz = 0, rx = 0) => { const g = new THREE.CylinderGeometry(rt, rb, h, 8).toNonIndexed(); if (rz) g.rotateZ(rz); if (rx) g.rotateX(rx); g.translate(x, y, z); return tint(g, v); };
    const sph = (r0, x, y, z, sx = 1, sy = 1, sz = 1, v = 1) => { const g = new THREE.SphereGeometry(r0, 10, 8).toNonIndexed(); g.scale(sx, sy, sz); g.translate(x, y, z); return tint(g, v); };
    const bxg = (w, h, d, x, y, z, v = 1) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); return tint(g, v); };
    const build = stance => {
      const lower = [sph(0.165, 0, 0.88, 0, 1.05, 0.6, 0.72)], upper = [], skin = [sph(0.1, 0, 1.63, 0.01, 0.92, 1.1, 1), cyl(0.045, 0.05, 0.1, 0, 1.49, 0)], top = [];
      for (const sx of [-1, 1]) { lower.push(cyl(0.078, 0.058, 0.84, sx * 0.09, 0.42, 0), bxg(0.1, 0.065, 0.25, sx * 0.09, 0.033, 0.05, 0.3)); upper.push(sph(0.078, sx * 0.21, 1.4, 0)); }
      upper.push(tint((() => { const g = new THREE.CylinderGeometry(0.205, 0.165, 0.54, 10).toNonIndexed(); g.scale(1, 1, 0.62); g.translate(0, 1.18, 0); return g; })(), 1));
      upper.push(cyl(0.052, 0.046, 0.3, -0.238, 1.25, 0)); skin.push(cyl(0.04, 0.034, 0.3, -0.245, 0.97, 0.02), sph(0.042, -0.247, 0.8, 0.03));
      if (stance === 0) { upper.push(cyl(0.052, 0.046, 0.3, 0.238, 1.25, 0)); skin.push(cyl(0.04, 0.034, 0.3, 0.245, 0.97, 0.02), sph(0.042, 0.247, 0.8, 0.03)); }
      else { upper.push(cyl(0.052, 0.046, 0.28, 0.25, 1.36, 0.1, 1, 0, 1.2)); skin.push(cyl(0.04, 0.034, 0.3, 0.19, 1.5, 0.2, 1, 0.55, 0.5), sph(0.042, 0.11, 1.62, 0.2)); }   // shading the eyes to follow the ball
      top.push(tint((() => { const g = new THREE.SphereGeometry(0.106, 10, 6, 0, 6.2832, 0, 1.5).toNonIndexed(); g.translate(0, 1.655, 0); return g; })(), 1), bxg(0.15, 0.014, 0.11, 0, 1.665, 0.12));
      return [mergeGeo(lower), mergeGeo(upper), mergeGeo(skin), mergeGeo(top)];
    };
    const uCheer = { value: 0 }; world.cheer = v => { uCheer.value = Math.max(uCheer.value, v); }; world._cheer = uCheer;
    const sway = sh => { sh.uniforms.uTime = uTime; sh.uniforms.uCheer = uCheer; sh.vertexShader = 'uniform float uTime; uniform float uCheer;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph = instanceMatrix[3].x * 2.1 + instanceMatrix[3].z * 1.3; transformed.y += abs(sin(uTime * 9.0 + ph * 3.0)) * 0.14 * uCheer * step(0.3, fract(ph * 0.37)) + step(1.0, transformed.y) * 0.05 * uCheer; transformed.x += sin(uTime * 0.8 + ph) * 0.016 * transformed.y; transformed.z += sin(uTime * 0.55 + ph * 1.7) * 0.01 * transformed.y; }`); };
    const pm = (rough) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough }); m.onBeforeCompile = sway; return m; }, mats = [pm(0.9), pm(0.85), pm(0.65), pm(0.8)];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();
    const shirts = [0xf2f2ee, 0x2f6fd0, 0xc9382f, 0x1f2c4a, 0xf0c23a, 0x3a8a4a, 0xe8e2d0, 0x7fb4de, 0xf08ab0, 0x202226, 0xff8a2a, 0x8a6ad0, 0xdfe6ea, 0x5a7a9a], pants = [0xb9a77c, 0x1c2740, 0x8b8f96, 0x2a2c30, 0xf0ede4, 0x6a7a5a, 0x3a4a6a, 0xcfc4a6];
    const skins = [0xe2b08c, 0xc98f68, 0x8a5a3c, 0xf0c8a8, 0x6a4028, 0xd9a47e], tops = [0xffffff, 0x1f2c4a, 0xc9382f, 0xe8e2d0, 0x3a2a1e, 0x1a1a1a, 0x6a4a2a, 0xb08a4a, 0x8a8a8a, 0x2f6b3c];
    const groups = [[], []]; ppl.forEach(p => groups[r() < 0.72 ? 0 : 1].push(p));
    groups.forEach((list, stance) => {
      if (!list.length) return; const geos = build(stance), meshes = geos.map((g, k) => new THREE.InstancedMesh(g, mats[k], list.length));
      list.forEach((p, i) => {
        let sc = r() < 0.1 ? 0.66 + r() * 0.12 : 0.93 + r() * 0.14;
        if (p[0].isVector3) { v.copy(p[0]).applyMatrix4(stand.matrixWorld); v.y = stand.position.y + p[1] - 0.45; q.setFromAxisAngle(up, stand.rotation.y + Math.PI); sc *= p[2]; }
        else { v.set(p[0], C.heightAt(p[0], p[1]) - 0.02, p[1]); q.setFromAxisAngle(up, Math.atan2(p[2] - p[0], p[3] - p[1]) + (r() - 0.5) * 0.7); }
        s3.set(sc * (0.92 + r() * 0.2), sc, sc * (0.92 + r() * 0.2)); m4.compose(v, q, s3);
        const cs = [pants[(r() * pants.length) | 0], shirts[(r() * shirts.length) | 0], skins[(r() * skins.length) | 0], tops[(r() * tops.length) | 0]];
        meshes.forEach((m, k) => { m.setMatrixAt(i, m4); m.setColorAt(i, col.setHex(cs[k])); });
      });
      for (const m of meshes) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
    });
    world.gallery = ppl.length;
  }

  // ---- near-field grass blades (re-seeded around the ball each shot)
  if (Q.blades > 0) {
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.12, 1, 0, 0.5, 0, 0, -0.5, 0, 0, 0.12, 1, 0]), 3));
    bg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    bg.setAttribute('color', new THREE.BufferAttribute(new Float32Array([0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 1.2, 1.2, 1.2, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 1.2, 1.2, 1.2]), 3));
    const bm = new THREE.MeshLambertMaterial({ vertexColors: true });
    bm.onBeforeCompile = sh => {
      sh.uniforms.uTime = uTime; sh.uniforms.uWind = uWind;
      sh.vertexShader = 'uniform float uTime; uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        { float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3; transformed.x += sin(uTime * 2.2 + ph) * 0.45 * transformed.y * (0.3 + 0.25 * uWind); }`);
    };
    const blades = new THREE.InstancedMesh(bg, bm, Q.blades); blades.frustumCulled = false; blades.receiveShadow = true; blades.count = 0; scene.add(blades);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color(), r = rng(1);
    const H = { firstcut: [0.035, 0.05], rough: [0.07, 0.12], deep: th.deep.blade, fringe: [0.018, 0.024], fairway: [0.012, 0.018] }, bc = th.pal.blade, rc = [0.25, 0.5, 0.36];
    world.placeGrass = (cx, cz) => {
      let n = 0;
      for (let i = 0; i < Q.blades * 2 && n < Q.blades; i++) {
        const a = r() * 6.283, d = 24 * Math.pow(r(), 1.8) + 0.15, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, sf = C.surfaceAt(x, z), hh = H[sf];
        if (!hh || hh[1] <= 0 || (sf === 'fairway' && d > 5)) continue;
        const h = hh[0] + r() * (hh[1] - hh[0]), c = sf === 'deep' ? bc : rc;
        e.set((r() - 0.5) * 0.7, r() * 6.283, (r() - 0.5) * 0.7); q.setFromEuler(e); v.set(x, C.heightAt(x, z) - 0.005, z); s3.set(0.011 + h * 0.05, h, 1); m4.compose(v, q, s3); blades.setMatrixAt(n, m4);
        if (cond.autumn && sf !== 'deep') col.setHSL(0.2 + r() * 0.05, 0.42, 0.34 + r() * 0.1); else col.setHSL(c[0] + r() * 0.05, c[1], c[2] - 0.03 + r() * 0.1);
        blades.setColorAt(n++, col);
      }
      blades.count = n; blades.instanceMatrix.needsUpdate = true; if (blades.instanceColor) blades.instanceColor.needsUpdate = true;
    };
  } else world.placeGrass = () => {};

  // ---- flagstick, cup, tee markers
  const pin = new THREE.Group(); world.pin = pin; scene.add(pin);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 2.2, 8), new THREE.MeshStandardMaterial({ color: 0xf4f1e4, roughness: 0.4 })); pole.position.y = 1.1; pole.castShadow = true; pin.add(pole);
  const flagGeo = new THREE.PlaneGeometry(0.62, 0.4, 10, 4); flagGeo.translate(0.31, 0, 0);
  const flag = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ color: 0xe9c531, side: THREE.DoubleSide, roughness: 0.7 })); flag.position.y = 1.98; flag.castShadow = true; pin.add(flag);
  const flagBase = flagGeo.attributes.position.array.slice();
  const cup = new THREE.Mesh(new THREE.CircleGeometry(0.054, 28), new THREE.MeshBasicMaterial({ color: 0x050605 })); cup.rotation.x = -Math.PI / 2; cup.position.y = 0.006; pin.add(cup);
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.054, 0.061, 28), new THREE.MeshBasicMaterial({ color: 0xf2f2ea })); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.007; pin.add(rim);
  world.setPin = p => { pin.position.set(p.x, p.y, p.z); };
  // the flagstick is pulled straight up out of the cup and laid off to the side, as a caddie would
  const stick = new THREE.Group(); pin.remove(pole, flag); stick.add(pole, flag); pin.add(stick);
  world.setPinOut = k => { const e = k * k * (3 - 2 * k), lift = Math.min(1, e * 2), lay = Math.max(0, e * 2 - 1); stick.position.set(lay * 2.4, lift * 0.55 - lay * 0.5, lay * 1.2); stick.rotation.z = -lay * 1.5; };
  const markers = new THREE.Group(); scene.add(markers);
  world.setTee = i => {
    markers.clear(); const p = C.TEE_POS[i], d = C.pointAtDist(hole.tees[i].dist + 1), l = Math.hypot(d.dx, d.dz), rx = -d.dz / l, rz = d.dx / l;
    const mat = new THREE.MeshStandardMaterial({ color: hole.tees[i].color, roughness: 0.35 });
    for (const sgn of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), mat), x = p.x + rx * 2.4 * sgn, z = p.z + rz * 2.4 * sgn; m.position.set(x, C.heightAt(x, z) + 0.07, z); m.castShadow = true; markers.add(m); }
    // tee sign, bench and ball washer on the side away from the path
    const sd = hole.path ? -Math.sign(hole.path.off) : 1, fx = p.x + rx * 5 * sd - d.dx / l * 1.5, fz = p.z + rz * 5 * sd - d.dz / l * 1.5, fy = C.heightAt(fx, fz), furn = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.85 });
    const cv = makeCanvas(256, 180), cg = cv.getContext('2d'); cg.fillStyle = '#1f3a2c'; cg.fillRect(0, 0, 256, 180); cg.strokeStyle = '#e9d9a0'; cg.lineWidth = 6; cg.strokeRect(8, 8, 240, 164); cg.fillStyle = '#f4ecd0'; cg.textAlign = 'center';
    cg.font = '700 96px Georgia, serif'; cg.fillText(String(hole.number), 128, 104); cg.font = '600 24px Georgia, serif'; cg.fillText(`PAR ${hole.par}  ·  ${Math.round(hole.yards - hole.tees[i].dist / C.YD)} YDS`, 128, 148);
    const bx = (w, h, dp, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), m); b.position.set(x, y, z); b.castShadow = true; furn.add(b); return b; };
    bx(0.09, 1.2, 0.09, wood, 0, 0.6, 0); const board = bx(0.78, 0.55, 0.05, [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: canvasTex(cv), roughness: 0.7 }), wood], 0, 1.35, 0.05);
    bx(1.5, 0.06, 0.42, wood, 1.9, 0.46, 0); bx(1.5, 0.4, 0.05, wood, 1.9, 0.78, -0.2); for (const ex of [1.25, 2.55]) bx(0.07, 0.46, 0.4, wood, ex, 0.23, 0);
    bx(0.07, 0.95, 0.07, new THREE.MeshStandardMaterial({ color: 0x2a2c2e }), -1, 0.47, 0); bx(0.18, 0.3, 0.18, new THREE.MeshStandardMaterial({ color: 0xb8232a, roughness: 0.4 }), -1, 1.0, 0);
    furn.position.set(fx, fy, fz); furn.rotation.y = Math.atan2(p.x - fx, p.z - fz); markers.add(furn);
  };

  // ---- clubhouse on the opening and closing holes of each nine
  if (hole.hi === 0 || hole.hi === 8 || hole.hi === 17) {
    const g = hole.green, sd = hole.path ? -Math.sign(hole.path.off) : 1, at = hole.hi === 0 ? C.offsetPoint(-36, sd * 24) : C.greenWorld(sd * 30, g.b + 34), face = hole.hi === 0 ? C.TEE_POS[0] : g;
    if (C.waterSD(at.x, at.z) > 20 && C.inBounds(at.x, at.z, 20)) {
      const ch = new THREE.Group(), cc = th.club || {}, M = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
      const wall = M(cc.wall || 0xf1ede2), roof = M(cc.roof || 0x3b4a45, 0.7), stone = M(0x8d877a, 0.95), trim = M(0xffffff, 0.6), lit = cond.elev < 20 || cond.rain;
      const glass = new THREE.MeshStandardMaterial({ color: lit ? 0xffd890 : 0x26343c, emissive: lit ? 0xffb85a : 0x000000, emissiveIntensity: lit ? 1.4 : 0, roughness: 0.2, metalness: 0.3 });
      const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; ch.add(b); return b; };
      const gable = (w, h, len, x, y, z, ry) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, h); sh.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }), roof); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; ch.add(m); };
      box(31, 5, 13, stone, 0, -1.6, 0); box(28, 5.2, 10.5, wall, 0, 3.4, 0); box(28.6, 0.35, 11.1, trim, 0, 6.05, 0);
      gable(12.4, 4.2, 29.6, -14.8, 6.2, 0, Math.PI / 2);
      box(10, 5.2, 4, wall, 0, 3.4, 6.6); gable(11, 3, 5.2, 0, 6.0, 4.2, 0); box(11.2, 0.3, 5, trim, 0, 6.0, 6.7);
      box(28.6, 0.28, 3.2, trim, 0, 4.3, 6.8); box(29, 0.3, 3.6, stone, 0, 0.82, 7);
      for (let i = 0; i < 10; i++) { if (i === 4 || i === 5) continue; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 3.4, 10), trim); c.position.set(-13.2 + i * 2.93, 2.6, 8.2); c.castShadow = true; ch.add(c); }
      for (let i = 0; i < 9; i++) { if (i > 2 && i < 6) continue; box(1.5, 2.2, 0.12, glass, -12 + i * 3, 3.6, 5.3); }
      for (let i = 0; i < 9; i++) box(1.5, 2.2, 0.12, glass, -12 + i * 3, 3.6, -5.3);
      for (const x of [-2.6, 2.6]) box(1.6, 2.4, 0.12, glass, x, 3.7, 8.65); box(1.7, 3, 0.14, M(0x3a2a1e), 0, 2.5, 8.66);
      box(1.3, 3.2, 1.3, stone, -9, 9.2, 0); box(1.3, 3.2, 1.3, stone, 9, 9.2, 0);
      const fp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 11, 8), trim); fp.position.set(17.5, 5.5, 8); ch.add(fp); const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), new THREE.MeshStandardMaterial({ color: 0x1f4a34, side: THREE.DoubleSide })); fl.position.set(18.7, 10.2, 8); ch.add(fl);
      ch.position.set(at.x, C.heightAt(at.x, at.z) + 0.2, at.z); ch.rotation.y = Math.atan2(face.x - at.x, face.z - at.z); scene.add(ch);
      world.trees.push({ x: at.x, z: at.z, tr: 9.5, cy: ch.position.y + 9, R: 9.5, solid: true });
    }
  }

  // ---- slope grid for green reading
  {
    const lp = [], lc = [], nodes = [], c = new THREE.Color(), n = new THREE.Vector3(), g = hole.green, ext = Math.max(g.a, g.b) * 1.4 + 3;
    const colFor = sl => sl < 0.012 ? c.setRGB(0.55, 0.85, 1) : sl < 0.03 ? c.setRGB(1, 0.92, 0.35) : c.setRGB(1, 0.42, 0.25);
    const seg = (x1, z1, x2, z2) => {
      if (C.greenLocal(x1, z1).q > 1.04 || C.greenLocal(x2, z2).q > 1.04) return;
      C.normalAt((x1 + x2) / 2, (z1 + z2) / 2, n); colFor(Math.hypot(n.x, n.z) / n.y);
      lp.push(x1, C.heightAt(x1, z1) + 0.025, z1, x2, C.heightAt(x2, z2) + 0.025, z2); lc.push(c.r, c.g, c.b, c.r, c.g, c.b);
    };
    for (let u = -ext; u <= ext; u += 1.5) for (let v = -ext; v <= ext; v += 1.5) {
      const a = C.greenWorld(u, v), b = C.greenWorld(u + 1.5, v), d = C.greenWorld(u, v + 1.5); seg(a.x, a.z, b.x, b.z); seg(a.x, a.z, d.x, d.z);
      if (C.greenLocal(a.x, a.z).q < 1) { C.normalAt(a.x, a.z, n); const sl = Math.hypot(n.x, n.z) / n.y, l = Math.hypot(n.x, n.z) || 1; nodes.push({ x: a.x, z: a.z, dx: n.x / l, dz: n.z / l, sl, ph: Math.random() }); }
    }
    const lgm = new THREE.BufferGeometry(); lgm.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lgm.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
    const lines = new THREE.LineSegments(lgm, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false }));
    const bp = new Float32Array(nodes.length * 3), bgm = new THREE.BufferGeometry(); bgm.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    const beads = new THREE.Points(bgm, new THREE.PointsMaterial({ color: 0xffffff, size: 3, sizeAttenuation: false, transparent: true, opacity: 0.8, depthWrite: false }));
    const grp = new THREE.Group(); grp.add(lines, beads); grp.visible = false; scene.add(grp); world.slopeGrid = grp;
    world._beads = () => { const t = uTime.value; for (let i = 0; i < nodes.length; i++) { const nd = nodes[i], f = ((t * (0.25 + nd.sl * 22) + nd.ph) % 1) * 1.4 * Math.min(1, nd.sl * 60), x = nd.x + nd.dx * f, z = nd.z + nd.dz * f; bp[i * 3] = x; bp[i * 3 + 1] = C.heightAt(x, z) + 0.04; bp[i * 3 + 2] = z; } bgm.attributes.position.needsUpdate = true; };
  }

  // ---- rain
  if (cond.rain) {
    const N = 3500, p = new Float32Array(N * 6), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    for (let i = 0; i < N; i++) { const x = (Math.random() - 0.5) * 70, y = Math.random() * 40, z = (Math.random() - 0.5) * 70; p.set([x, y, z, x, y + 0.9, z], i * 6); }
    const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.32, fog: false })); rain.frustumCulled = false; scene.add(rain);
    world._rain = (dt, cam, wx, wz) => { rain.position.set(cam.x, cam.y - 15, cam.z); for (let i = 0; i < N; i++) { let y = p[i * 6 + 1] - 26 * dt; if (y < 0) y += 40; p[i * 6 + 1] = y; p[i * 6 + 4] = y + 0.9; p[i * 6 + 3] = p[i * 6] - wx * 0.035; p[i * 6 + 5] = p[i * 6 + 2] - wz * 0.035; } geo.attributes.position.needsUpdate = true; };
  }

  // ---- course landmarks: things beyond the fences that tell you exactly where you are
  const LM = th.landmarks || {};
  if (LM.temple && LM.temple.includes(hole.number)) {       // a white domed temple rising over the trees across the canal
    const g = hole.green, at = C.greenWorld(-34, g.b + 118), tm = new THREE.Group(), white = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.55 });
    const tier = (r0, r1, h, y, seg = 9) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, seg), white); m.position.y = y; m.castShadow = true; tm.add(m); };
    tier(27, 26, 4, 2); tier(21, 20, 11, 9.5); tier(17, 16.4, 8, 19); tier(13.6, 13.2, 7, 26.5);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(13, 27, 16, 0, Math.PI * 2, 0, Math.PI / 2), white); dome.scale.y = 1.22; dome.position.y = 30; dome.castShadow = true; tm.add(dome);
    for (let i = 0; i < 9; i++) { const a2 = i / 9 * Math.PI * 2, p = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 23, 8), white); p.position.set(Math.cos(a2) * 21.5, 11.5, Math.sin(a2) * 21.5); p.castShadow = true; tm.add(p); const rib = new THREE.Mesh(new THREE.TorusGeometry(13.1, 0.3, 6, 20, Math.PI / 2), white); rib.rotation.y = a2; rib.scale.y = 1.22; rib.position.y = 30; tm.add(rib); }
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.8, 4, 9), white); fin.position.y = 47.5; tm.add(fin);
    tm.position.set(at.x, C.heightAt(g.x, g.z) - 1, at.z); scene.add(tm);
  }
  if (LM.houses) {                                          // the neighbours: back yards, fences and houses down the side away from the canal
    const L = C.CL.length, mid = C.offsetPoint(L * 0.5, 30), mid2 = C.offsetPoint(L * 0.5, -30), sd = C.waterSD(mid.x, mid.z) >= C.waterSD(mid2.x, mid2.z) ? 1 : -1, rr = mulberry32(hole.number * 977 + 5);
    const cols = [0xe9e2d0, 0xb9c4c9, 0xcdb89a, 0x9a4a3a, 0xf2efe8, 0x7d8a6a, 0xd9c9a8, 0x8a9aa8], roofs = [0x4a4038, 0x39424a, 0x5a3a30, 0x2f3a36];
    const fenceM = new THREE.MeshStandardMaterial({ color: 0xa78a62, roughness: 0.95 }), winM = new THREE.MeshStandardMaterial({ color: 0x2a3640, roughness: 0.2, metalness: 0.4 });
    for (let s = -20; s < L + 40; s += 19 + rr() * 6) {
      const at = C.offsetPoint(s, sd * (47 + rr() * 5)), nx = C.offsetPoint(s + 4, sd * 47); if (C.waterSD(at.x, at.z) < 14) continue;
      const hs = new THREE.Group(), wdt = 9 + rr() * 3, dep = 8 + rr() * 2.5, ht = 5.5 + (rr() < 0.6 ? 2.8 : 0), wall = new THREE.MeshStandardMaterial({ color: cols[(rr() * cols.length) | 0], roughness: 0.9 }), roofM = new THREE.MeshStandardMaterial({ color: roofs[(rr() * roofs.length) | 0], roughness: 0.85 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(wdt, ht, dep), wall); body.position.y = ht / 2; body.castShadow = body.receiveShadow = true; hs.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(wdt, dep) * 0.56, 3.4, 4), roofM); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, dep / wdt); roof.position.y = ht + 1.7; roof.castShadow = true; hs.add(roof);
      for (let k = 0; k < 3; k++) for (let f = 0; f < (ht > 6 ? 2 : 1); f++) { const wn = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.5, 0.1), winM); wn.position.set(-wdt * 0.3 + k * wdt * 0.3, 2.2 + f * 2.9, -sd * 0 + dep / 2 + 0.03); hs.add(wn); const w2 = wn.clone(); w2.position.z = -dep / 2 - 0.03; hs.add(w2); }
      if (rr() < 0.5) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.6, 0.9), new THREE.MeshStandardMaterial({ color: 0x7a3f32, roughness: 0.95 })); ch.position.set(wdt * 0.28, ht + 2.2, 0); hs.add(ch); }
      hs.position.set(at.x, C.heightAt(at.x, at.z) - 0.2, at.z); hs.rotation.y = Math.atan2(nx.x - at.x, nx.z - at.z) + Math.PI / 2; scene.add(hs);
      world.trees.push({ x: at.x, z: at.z, tr: 5.5, cy: hs.position.y + ht * 0.6, R: 5.5, solid: true });
    }
    for (let s = -25; s < L + 40; s += 6) {                  // the back-yard fence
      const p = C.offsetPoint(s, sd * 36), q2 = C.offsetPoint(s + 6, sd * 36); if (C.waterSD(p.x, p.z) < 6) continue;
      const len = Math.hypot(q2.x - p.x, q2.z - p.z), f = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, len + 0.1), fenceM); f.position.set((p.x + q2.x) / 2, (C.heightAt(p.x, p.z) + C.heightAt(q2.x, q2.z)) / 2 + 0.75, (p.z + q2.z) / 2); f.rotation.y = Math.atan2(q2.x - p.x, q2.z - p.z); f.castShadow = true; scene.add(f);
    }
  }
  if (LM.train && LM.train.includes(hole.number)) {         // the elevated commuter line down one side, with a train every minute or so
    const sd = LM.trainSide || 1, lat = sd * 44, tr = new THREE.Group(), L = C.CL.length, p0 = C.offsetPoint(-60, lat), p1 = C.offsetPoint(L + 80, lat), dx = p1.x - p0.x, dz = p1.z - p0.z, len = Math.hypot(dx, dz), y0 = Math.max(C.heightAt(p0.x, p0.z), C.heightAt(p1.x, p1.z), C.heightAt((p0.x + p1.x) / 2, (p0.z + p1.z) / 2)) + 5.5;
    const steel = new THREE.MeshStandardMaterial({ color: 0x4c5458, roughness: 0.7, metalness: 0.4 }), deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.7, len), steel); deck.position.set((p0.x + p1.x) / 2, y0 - 0.35, (p0.z + p1.z) / 2); deck.rotation.y = Math.atan2(dx, dz); deck.castShadow = true; scene.add(deck);
    const nP = Math.floor(len / 14), posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 1, 3.6), steel, nP), mt = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(dx, dz) + Math.PI / 2), sc = new THREE.Vector3(), ps = new THREE.Vector3();
    for (let i = 0; i < nP; i++) { const t = (i + 0.5) / nP, x = p0.x + dx * t, z = p0.z + dz * t, gy = C.heightAt(x, z), h = Math.max(1, y0 - 0.7 - gy); mt.compose(ps.set(x, gy + h / 2, z), q, sc.set(1, h, 1)); posts.setMatrixAt(i, mt); } posts.castShadow = true; scene.add(posts);
    const body = new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: 0.3, metalness: 0.85 }), stripe = new THREE.MeshStandardMaterial({ color: 0x5b2a86, roughness: 0.6 }), win = new THREE.MeshStandardMaterial({ color: 0x1c2630, roughness: 0.15, metalness: 0.5 });
    for (let i = 0; i < 6; i++) { const car = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(2.9, 3.1, 14.2), body); b.position.y = 2.05; b.castShadow = true; car.add(b); const s2 = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.34, 14.22), stripe); s2.position.y = 1.15; car.add(s2); const wn = new THREE.Mesh(new THREE.BoxGeometry(2.96, 0.95, 12.6), win); wn.position.y = 2.6; car.add(wn); car.position.z = -i * 14.9; tr.add(car); }
    tr.rotation.y = Math.atan2(dx, dz); scene.add(tr); world.train = { g: tr, p0, dx: dx / len, dz: dz / len, len, y: y0, s: -40 - Math.random() * 300 };
  }
  world.update = (dt, wind, camPos) => {
    uTime.value += dt; if (world.train) { const T = world.train; T.s += dt * 17; if (T.s > T.len + 130) T.s = -520 - Math.random() * 500; T.g.position.set(T.p0.x + T.dx * T.s, T.y, T.p0.z + T.dz * T.s); } const ws = Math.hypot(wind.x, wind.z); uWind.value = 0.4 + ws * 0.32;
    if (world.waterMat) world.waterMat.uniforms.time.value += dt * (0.35 + ws * 0.04);
    else if (world.waterNormal) { world.waterNormal.offset.x += dt * (0.012 + wind.x * 0.004); world.waterNormal.offset.y += dt * (0.008 + wind.z * 0.004); }
    const a = flagGeo.attributes.position.array, t = uTime.value, amp = 0.02 + Math.min(0.09, ws * 0.012), droop = Math.max(0, 1 - ws / 3.5);
    for (let i = 0; i < a.length; i += 3) { const x = flagBase[i]; a[i + 2] = Math.sin(x * 9 - t * (5 + ws)) * amp * (x / 0.62); a[i + 1] = flagBase[i + 1] - droop * x * 0.55; }
    flagGeo.attributes.position.needsUpdate = true; flagGeo.computeVertexNormals();
    flag.rotation.y = Math.atan2(-wind.z, wind.x);
    if (world.clouds) for (const c of world.clouds) { c.position.x += wind.x * dt * 1.5; c.position.z += wind.z * dt * 1.5; }
    if (world._cheer && world._cheer.value > 0) world._cheer.value = Math.max(0, world._cheer.value - dt * 0.4);
    if (world.slopeGrid.visible) world._beads();
    if (world._rain) world._rain(dt, camPos, wind.x, wind.z);
  };
  return world;
}
