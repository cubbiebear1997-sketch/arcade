// course.js — the hole currently in play: routing, surfaces and terrain height.
// The renderer paints from this and the physics collides with this, so what you see is what you play.
// A hole definition comes from courses.js (genHole); setHole() makes it current.

export const YD = 0.9144;
export let BOUNDS = { minX: -100, maxX: 100, minZ: -70, maxZ: 400 };
export let HOLE = null, WATER_Y = -1000, TEE_POS = [], PINS = [];

const smooth = (a, b, x) => { let t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

function hash(i, j) { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
export function noise2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}
export function fbm(x, y) { return noise2(x, y) * 0.55 + noise2(x * 2.1 + 9, y * 2.1 + 4) * 0.3 + noise2(x * 4.3 + 2, y * 4.3 + 17) * 0.15; }

// ---------------------------------------------------------------- centreline
const N = 200;
export const CL = { x: new Float32Array(N), z: new Float32Array(N), s: new Float32Array(N), w: new Float32Array(N), n: N, length: 0 };
function sampleCL(P) {
  const segs = P.length - 1;
  const cr = (p0, p1, p2, p3, t) => 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1) * segs, k = Math.min(segs - 1, Math.floor(f)), t = f - k;
    const p0 = P[Math.max(0, k - 1)], p1 = P[k], p2 = P[k + 1], p3 = P[Math.min(segs, k + 2)];
    CL.x[i] = cr(p0[0], p1[0], p2[0], p3[0], t); CL.z[i] = cr(p0[1], p1[1], p2[1], p3[1], t);
    CL.s[i] = i ? CL.s[i - 1] + Math.hypot(CL.x[i] - CL.x[i - 1], CL.z[i] - CL.z[i - 1]) : 0;
    CL.w[i] = 0;
  }
  CL.length = CL.s[N - 1];
}
// Build the centreline from control points and scale it so its length is exactly `len` metres.
export function buildCL(control, len) {
  sampleCL(control);
  const k = len / CL.length, P = control.map(p => [p[0] * k, p[1] * k]);
  sampleCL(P); return P;
}
export function pointAtDist(s) {
  s = Math.max(0, Math.min(CL.length, s));
  let i = 1; while (i < N - 1 && CL.s[i] < s) i++;
  const t = (s - CL.s[i - 1]) / (CL.s[i] - CL.s[i - 1] || 1);
  return { x: mix(CL.x[i - 1], CL.x[i], t), z: mix(CL.z[i - 1], CL.z[i], t), dx: CL.x[i] - CL.x[i - 1], dz: CL.z[i] - CL.z[i - 1] };
}
// point `lat` metres to the player's right (negative = left) of the centreline at distance s
export function offsetPoint(s, lat) {
  const p = pointAtDist(s), l = Math.hypot(p.dx, p.dz) || 1;
  let ex = 0, ez = 0; if (s < 0) { ex = p.dx / l * s; ez = p.dz / l * s; } else if (s > CL.length) { ex = p.dx / l * (s - CL.length); ez = p.dz / l * (s - CL.length); }
  return { x: p.x + ex - p.dz / l * lat, z: p.z + ez + p.dx / l * lat };
}
const _cl = { d: 0, s: 0, fw: 0, lat: 0 };
export function nearCL(x, z) {
  let best = 1e12, bi = 0, fw = 1e9;
  for (let i = 0; i < N; i++) {
    const dx = x - CL.x[i], dz = z - CL.z[i], d2 = dx * dx + dz * dz;
    if (d2 < best) { best = d2; bi = i; }
    const w = CL.w[i];
    if (w > 0 && d2 < (w + 6) * (w + 6)) { const f = Math.sqrt(d2) - w; if (f < fw) fw = f; }
  }
  const i0 = bi > 0 ? bi - 1 : 0, i1 = bi < N - 1 ? bi + 1 : N - 1, tx = CL.x[i1] - CL.x[i0], tz = CL.z[i1] - CL.z[i0], tl = Math.hypot(tx, tz) || 1;
  _cl.d = Math.sqrt(best); _cl.s = CL.s[bi]; _cl.fw = fw; _cl.lat = ((x - CL.x[bi]) * -tz + (z - CL.z[bi]) * tx) / tl;   // + is the player's right
  return _cl;
}
export function blobSD(blob, x, z) { let m = 1e9; for (let i = 0; i < blob.length; i++) { const c = blob[i], d = Math.hypot(x - c[0], z - c[1]) - c[2]; if (d < m) m = d; } return m; }
export const waterSD = (x, z) => HOLE.water.length ? blobSD(HOLE.water, x, z) : 1e9;
export const pondSD = waterSD;
export function bunkerSD(x, z) { let m = 1e9; const B = HOLE.bunkers; for (let i = 0; i < B.length; i++) { const d = blobSD(B[i], x, z); if (d < m) m = d; } return m; }

export function greenLocal(x, z) {
  const g = HOLE.green, dx = x - g.x, dz = z - g.z;
  const v = dx * g.ax + dz * g.az, u = -dx * g.az + dz * g.ax;   // u: right of the approach line, v: toward the back
  let q = Math.hypot(u / g.a, v / g.b);
  if (q < 3 && q > 0.02) q /= greenShape(g, Math.atan2(v, u));
  return { u, v, q };
}
// outline of the putting surface: an ellipse pushed into egg, kidney and three-lobed shapes
export function greenShape(g, th) { return Math.max(0.55, 1 + g.l1 * Math.cos(th - g.p1) + g.l2 * Math.cos(2 * th - g.p2) + g.l3 * Math.cos(3 * th - g.p3)); }
export function greenEdge(k, n = 72) { const g = HOLE.green, out = []; for (let i = 0; i < n; i++) { const th = i / n * 6.2832, r = greenShape(g, th) * k; out.push(greenWorld(Math.cos(th) * g.a * r, Math.sin(th) * g.b * r)); } return out; }
export function greenWorld(u, v) { const g = HOLE.green; return { x: g.x + v * g.ax - u * g.az, z: g.z + v * g.az + u * g.ax }; }

// ---------------------------------------------------------------- height
let T = null, G0 = 0, TEE_H = [], hasWater = false;
function baseH(x, z) {
  return (fbm(x / T.wave + T.sx, z / T.wave + T.sz) - 0.5) * T.amp + (noise2(x / 27 + T.sz, z / 27 + T.sx) - 0.5) * T.ripple + (noise2(x / 11.5 + T.sx * 2, z / 11.5 + T.sz * 2) - 0.5) * T.hum
    + (x * T.gx + z * T.gz) + (x * T.cx + z * T.cz);
}
function greenH(u, v, q, x, z) {
  const g = HOLE.green;
  let h = G0 + g.tv * v + g.tu * u + g.th * smooth(g.tp - Math.max(2.6, g.th * 7.5), g.tp + Math.max(2.6, g.th * 7.5), v * g.tc + u * g.ts) - g.crown * q * q + (noise2(x / 6.5 + T.sx, z / 6.5) - 0.5) * g.nz;
  const F = g.feat;       // ridges, spines, knobs and hollows inside the putting surface
  for (let i = 0; i < F.length; i++) { const f = F[i]; if (f.r) { const d = (u - f.u) * f.nx + (v - f.v) * f.ny; h += f.A * Math.exp(-(d * d) / (f.s * f.s)); } else { const du = u - f.u, dv = v - f.v; h += f.A * Math.exp(-(du * du + dv * dv) / (f.s * f.s)); } }
  if (g.ff) h -= g.ff * smooth(-g.b * 0.5, -Math.max(g.b * 1.4, g.b + 5), v);
  return h;
}
export function heightAt(x, z) {
  let h = baseH(x, z);
  const cl = nearCL(x, z);
  h += smooth(T.m0, T.m1, cl.d) * (noise2(x / T.mf + 50 + T.sx, z / T.mf + T.sz) - 0.32) * T.mound;
  for (let i = 0; i < TEE_POS.length; i++) {
    const d = Math.hypot(x - TEE_POS[i].x, z - TEE_POS[i].z);
    if (d < 13) h = mix(h, TEE_H[i], smooth(13, 5, d));
  }
  const g = greenLocal(x, z);
  if (g.q < 2.6) {
    const G = HOLE.green, A = G.around;      // shoulders, mounds and collection hollows around the green
    if (g.q < 1.75) h = mix(h, greenH(g.u, g.v, g.q, x, z), smooth(1.75, 1.0, g.q));
    if (g.q > 1) { let add = G.rim * Math.exp(-(((g.q - 1.38) / 0.2) * ((g.q - 1.38) / 0.2))); for (let i = 0; i < A.length; i++) { const f = A[i], du = g.u - f.u, dv = g.v - f.v; add += f.A * Math.exp(-(du * du + dv * dv) / (f.s * f.s)); } h += add * smooth(1.0, 1.18, g.q); }
  }
  const bs = bunkerSD(x, z);
  if (bs < 1.5) h -= HOLE.bunkerDepth * smooth(1.0, -2.2, bs) - 0.12 * smooth(1.5, 0.3, bs) * smooth(-0.6, 0.3, bs);
  if (hasWater) {
    if (h < WATER_Y + 0.5) h = WATER_Y + 0.5;
    const ws = waterSD(x, z);
    if (ws < T.bank) { h = mix(h, WATER_Y + 0.35, smooth(T.bank, 2.5, ws) * (g.q < 1.5 ? smooth(1.03, 1.5, g.q) : 1)); h = mix(h, WATER_Y - 1.7, smooth(1.2, -3.5, ws)); }   // banks never drag a putting surface down
  }
  return h;
}
export function normalAt(x, z, out) {
  const e = 0.3, hx = heightAt(x + e, z) - heightAt(x - e, z), hz = heightAt(x, z + e) - heightAt(x, z - e);
  const nx = -hx / (2 * e), nz = -hz / (2 * e), l = Math.hypot(nx, 1, nz);
  out.x = nx / l; out.y = 1 / l; out.z = nz / l; return out;
}

// ---------------------------------------------------------------- surfaces
export function surfaceAt(x, z) {
  if (hasWater && waterSD(x, z) < 0) return 'water';
  if (bunkerSD(x, z) < 0) return 'sand';
  const g = greenLocal(x, z);
  if (g.q <= 1) return 'green';
  if ((g.q - 1) * 14 < 2.2) return 'fringe';
  for (const p of TEE_POS) if (Math.abs(x - p.x) < 3.6 && Math.abs(z - p.z) < 5) return 'tee';
  const cl = nearCL(x, z);
  if (cl.fw < 0) return 'fairway';
  const pa = HOLE.path; if (pa && cl.fw > 2.5 && cl.s > pa.s0 && cl.s < pa.s1 && Math.abs(cl.lat - pa.off) < 1.15) return 'path';
  if (cl.fw < 4) return 'firstcut';
  if (cl.d < T.roughW) return 'rough';
  return T.deepSurf;
}
export const SURFACE_LABEL = { tee: 'Tee', fairway: 'Fairway', firstcut: 'First cut', rough: 'Rough', deep: 'Deep rough', desert: 'Desert', path: 'Cart path', fringe: 'Fringe', green: 'Green', sand: 'Bunker', water: 'Water' };
export function surfaceLabel(s) { return s === 'deep' && HOLE.deepLabel ? HOLE.deepLabel : SURFACE_LABEL[s]; }

export function pinWorld(i) { const p = PINS[i % PINS.length], w = greenWorld(p.u, p.v); return { x: w.x, z: w.z, y: heightAt(w.x, w.z), name: p.name }; }
export function inBounds(x, z, m = 4) { return x > BOUNDS.minX + m && x < BOUNDS.maxX - m && z > BOUNDS.minZ + m && z < BOUNDS.maxZ - m; }

// ---------------------------------------------------------------- make a hole current
export function setHole(h) {
  HOLE = h; T = h.terrain;
  sampleCL(h.control);
  const f = h.fw, L = CL.length;
  for (let i = 0; i < N; i++) {
    const s = CL.s[i]; let w = 0;
    if (s > f.start && s < f.end) {
      w = f.base * (0.86 + 0.3 * Math.exp(-(((s - f.land) / 55) ** 2))) * (1 - 0.28 * smooth(f.end - 75, f.end - 8, s));
      if (f.neck) w *= 1 - 0.34 * Math.exp(-(((s - f.neck) / 30) ** 2));          // the fairway pinches in where the longest drives finish
      w *= smooth(f.start, f.start + 12, s) * (0.55 + 0.45 * smooth(f.end, f.end - 9, s));
      w *= 0.88 + 0.26 * noise2(s / 19 + T.sx, T.sz) + 0.08 * (noise2(s / 6 + T.sz, T.sx) - 0.5);      // mown edges wander, as they do from the air
      for (const gap of f.gaps) if (s > gap[0] && s < gap[1]) w = 0;
    }
    CL.w[i] = w;
  }
  TEE_POS = h.tees.map(t => { const p = pointAtDist(t.dist); return { x: p.x, z: p.z }; });
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (let i = 0; i < N; i++) { minX = Math.min(minX, CL.x[i]); maxX = Math.max(maxX, CL.x[i]); minZ = Math.min(minZ, CL.z[i]); maxZ = Math.max(maxZ, CL.z[i]); }
  const m = h.margin || 92; BOUNDS = { minX: Math.floor(minX - m), maxX: Math.ceil(maxX + m), minZ: Math.floor(minZ - 68), maxZ: Math.ceil(maxZ + 74) };
  hasWater = false; WATER_Y = -1000;
  const g = h.green;
  G0 = baseH(g.x, g.z) + g.lift;
  TEE_H = TEE_POS.map((p, i) => baseH(p.x, p.z) + (i === 0 ? T.teeLift : i === 1 ? T.teeLift * 0.7 : T.teeLift * 0.35));
  if (h.water.length) {
    let lo = 1e9; for (let i = 0; i < N; i += 4) lo = Math.min(lo, baseH(CL.x[i], CL.z[i]));
    if (h.sea != null) WATER_Y = Math.min(lo, G0 - 1) - h.sea;
    else { let y = 1e9; for (const c of h.water) if (c[0] > BOUNDS.minX && c[0] < BOUNDS.maxX && c[1] > BOUNDS.minZ && c[1] < BOUNDS.maxZ) y = Math.min(y, baseH(c[0], c[1])); WATER_Y = Math.min(y === 1e9 ? lo : y, G0 - 0.4) - 0.9; }
    hasWater = true;
    // nothing on the hole may sit below the water table
    G0 = Math.max(G0, WATER_Y + 1.5);
    if (h.sea == null && waterSD(g.x, g.z) - Math.max(g.a, g.b) < 9) G0 = Math.min(G0, WATER_Y + 1.7);   // a green guarded by a pond or creek sits just above it, not on a rampart TEE_H = TEE_H.map(t => Math.max(t, WATER_Y + 1.4));
  }
  // six pin positions on reasonably flat ground, spread around the green
  const n = { x: 0, y: 1, z: 0 }, cand = [];
  for (let u = -g.a * 1.4; u <= g.a * 1.4; u += 1.1) for (let v = -g.b * 1.4; v <= g.b * 1.4; v += 1.1) {
    const w = greenWorld(u, v); if (greenLocal(w.x, w.z).q > 0.76) continue; normalAt(w.x, w.z, n); cand.push({ u, v, sl: Math.hypot(n.x, n.z) / n.y });
  }
  const used = [];
  const pick = (name, test, tu, tv) => {
    let best = null, bs = 1e9;
    for (const c of cand) { if (!test(c)) continue; const sc = (c.sl > 0.032 ? 10 + c.sl * 100 : c.sl * 40) + Math.hypot(c.u - tu, c.v - tv) * 0.12; if (sc < bs) { bs = sc; best = c; } }
    // no fair spot in that part of the green: take the flattest unused ground nearest to it
    if (!best || best.sl > 0.034) { let alt = null, as = 1e9; for (const c of cand) { if (used.some(p => Math.hypot(p.u - c.u, p.v - c.v) < 3)) continue; const sc = c.sl * 220 + Math.hypot(c.u - tu, c.v - tv) * 0.1; if (sc < as) { as = sc; alt = c; } } if (alt && (!best || alt.sl < best.sl)) best = alt; }
    best = best || cand.reduce((a, c) => c.sl < a.sl ? c : a, cand[0]); used.push(best);
    return { name, u: best.u, v: best.v };
  };
  const a3 = g.a / 3, b3 = g.b / 3;
  PINS = [
    pick('Front left', c => c.u < -a3 * 0.6 && c.v < -b3, -g.a * 0.5, -g.b * 0.6), pick('Front right', c => c.u > a3 * 0.6 && c.v < -b3, g.a * 0.5, -g.b * 0.6),
    pick('Middle', c => Math.abs(c.u) < a3 && Math.abs(c.v) < b3, 0, 0), pick('Right side', c => c.u > a3 && Math.abs(c.v) < b3, g.a * 0.6, 0),
    pick('Back left', c => c.u < -a3 * 0.6 && c.v > b3, -g.a * 0.5, g.b * 0.6), pick('Back right', c => c.u > a3 * 0.6 && c.v > b3, g.a * 0.5, g.b * 0.6),
  ];
}
