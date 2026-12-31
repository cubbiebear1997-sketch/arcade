'use strict';
/* ============================================================
   RENDER — three.js scene: physically based materials, sky dome,
   sun shadows, reflective water, streamed building chunks,
   roads, street lights, transit structures.
   ============================================================ */
let scene, camera, renderer, sun, hemi, skyMesh, PMREM, ENVSCENE, ENVRT = null;
const MAT = {}, COLL = [], ANIM = [], LABELS = [], SEASONAL = { summer: [], boats: [] }, CARGEO = {};
const _rgb = new Map();
// colours are authored in sRGB and converted to linear for lighting
function rgb(h) { let v = _rgb.get(h); if (!v) { v = [Math.pow(((h >> 16) & 255) / 255, 2.2), Math.pow(((h >> 8) & 255) / 255, 2.2), Math.pow((h & 255) / 255, 2.2)]; _rgb.set(h, v); } return v; }
const LC = h => new THREE.Color(h).convertSRGBToLinear();
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function ctex(c, srgb, rep) { const t = new THREE.CanvasTexture(c); if (srgb) t.encoding = THREE.sRGBEncoding; if (rep !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }

const ICO = (() => { const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(p => { const l = Math.hypot(p[0], p[1], p[2]); return [p[0] / l, p[1] / l, p[2] / l]; }); return { v, f: [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] }; })();
const _gv = new THREE.Vector3(), _nm = new THREE.Matrix3(), _gm = new THREE.Matrix4(), _gq = new THREE.Quaternion(), _gs = new THREE.Vector3(), _gp = new THREE.Vector3(), _gy = new THREE.Vector3(0, 1, 0);
class GB {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  quad(a, b, c, d, n, u0, v0, u1, v1, col) {
    const k = this.p.length / 3;
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2]);
    for (let q = 0; q < 4; q++) { this.n.push(n[0], n[1], n[2]); this.c.push(col[0], col[1], col[2]); }
    this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  tri(a, b, c, n, col) {
    const k = this.p.length / 3; this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    for (let q = 0; q < 3; q++) { this.n.push(n[0], n[1], n[2]); this.c.push(col[0], col[1], col[2]); }
    this.u.push(0, 0, 1, 0, 0, 1); this.i.push(k, k + 1, k + 2);
  }
  // a lumpy sphere with smooth normals (tree crowns)
  blob(X, Y, Zw, rx, ry, col, seed) {
    const k = this.p.length / 3;
    ICO.v.forEach((v, q) => { const j = .8 + hash(seed, q, 91) * .42, sh = .42 + .62 * (v[1] * .5 + .5) + hash(seed, q, 93) * .2; this.p.push(X + v[0] * rx * j, Y + v[1] * ry * j, Zw + v[2] * rx * j); this.n.push(v[0], v[1] * .8 + .25, v[2]); this.c.push(col[0] * sh, col[1] * sh, col[2] * sh); this.u.push(0, 0); });
    for (const f of ICO.f) this.i.push(k + f[0], k + f[1], k + f[2]);
  }
  cyl(X, Zw, r, Y0, Y1, col, n, r1) {
    n = n || 8; r1 = r1 === undefined ? r : r1;
    for (let q = 0; q < n; q++) { const a0 = q * 6.2832 / n, a1 = (q + 1) * 6.2832 / n, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1), am = (a0 + a1) / 2;
      this.quad([X + c1 * r, Y0, Zw + s1 * r], [X + c0 * r, Y0, Zw + s0 * r], [X + c0 * r1, Y1, Zw + s0 * r1], [X + c1 * r1, Y1, Zw + s1 * r1], [Math.cos(am), .2, Math.sin(am)], 0, 0, .01, .01, col);
      if (r1 > .01) this.tri([X, Y1, Zw], [X + c1 * r1, Y1, Zw + s1 * r1], [X + c0 * r1, Y1, Zw + s0 * r1], [0, 1, 0], col); }
  }
  // bake an instance of a geometry into this builder (parked cars)
  addGeo(geo, m4, col) {
    const pa = geo.attributes.position, na = geo.attributes.normal, ca = geo.attributes.color, ix = geo.index, k = this.p.length / 3, nm = _nm.getNormalMatrix(m4);
    for (let q = 0; q < pa.count; q++) { _gv.fromBufferAttribute(pa, q).applyMatrix4(m4); this.p.push(_gv.x, _gv.y, _gv.z); _gv.fromBufferAttribute(na, q).applyMatrix3(nm).normalize(); this.n.push(_gv.x, _gv.y, _gv.z); this.u.push(0, 0); if (col) this.c.push(col[0], col[1], col[2]); else if (ca) this.c.push(ca.getX(q), ca.getY(q), ca.getZ(q)); else this.c.push(1, 1, 1); }
    if (ix) for (let q = 0; q < ix.count; q++) this.i.push(k + ix.getX(q)); else for (let q = 0; q < pa.count; q++) this.i.push(k + q);
  }
  // gable roof on this (shingle) builder; triangular gable ends go to `wb` in the wall colour
  gable(x0, x1, z0, z1, y0, rh, alongX, wb, wcol, rcol, ov) {
    ov = ov === undefined ? .4 : ov; const yr = y0 + rh;
    if (alongX) { const zm = (z0 + z1) / 2, hz = (z1 - z0) / 2, k = rh / hz, ye = y0 - ov * k, l = Math.hypot(hz, rh), u = (x1 - x0 + 2 * ov) / 3, v = Math.hypot(hz + ov, rh + ov * k) / .9;
      this.quad([x0 - ov, ye, z1 + ov], [x1 + ov, ye, z1 + ov], [x1 + ov, yr, zm], [x0 - ov, yr, zm], [0, hz / l, rh / l], 0, 0, u, v, rcol); this.quad([x0 - ov, yr, zm], [x1 + ov, yr, zm], [x1 + ov, ye, z0 - ov], [x0 - ov, ye, z0 - ov], [0, hz / l, -rh / l], 0, v, u, 0, rcol);
      wb.tri([x1, y0, z1], [x1, y0, z0], [x1, yr, zm], [1, 0, 0], wcol); wb.tri([x0, y0, z0], [x0, y0, z1], [x0, yr, zm], [-1, 0, 0], wcol);
    } else { const xm = (x0 + x1) / 2, hx = (x1 - x0) / 2, k = rh / hx, ye = y0 - ov * k, l = Math.hypot(hx, rh), u = (z1 - z0 + 2 * ov) / 3, v = Math.hypot(hx + ov, rh + ov * k) / .9;
      this.quad([x1 + ov, ye, z1 + ov], [x1 + ov, ye, z0 - ov], [xm, yr, z0 - ov], [xm, yr, z1 + ov], [hx / l * (rh / hx), hx / l, 0], 0, 0, u, v, rcol); this.quad([x0 - ov, ye, z0 - ov], [x0 - ov, ye, z1 + ov], [xm, yr, z1 + ov], [xm, yr, z0 - ov], [-rh / l, hx / l, 0], 0, 0, u, v, rcol);
      wb.tri([x0, y0, z1], [x1, y0, z1], [xm, yr, z1], [0, 0, 1], wcol); wb.tri([x1, y0, z0], [x0, y0, z0], [xm, yr, z0], [0, 0, -1], wcol);
    }
  }
  // textured walls go in this builder; the roof goes in `top`
  box(X0, X1, Z0, Z1, Y0, Y1, col, top, tcol, uo, vfix) {
    const w = X1 - X0, d = Z1 - Z0, h = Y1 - Y0; uo = uo || 0;
    const uw = Math.max(.25, Math.round(w / 3.2) / 4), ud = Math.max(.25, Math.round(d / 3.2) / 4), v = vfix || Math.max(.25, Math.round(h / 3.4) / 4);
    this.quad([X0, Y0, Z1], [X1, Y0, Z1], [X1, Y1, Z1], [X0, Y1, Z1], [0, 0, 1], uo, 0, uo + uw, v, col);
    this.quad([X1, Y0, Z0], [X0, Y0, Z0], [X0, Y1, Z0], [X1, Y1, Z0], [0, 0, -1], uo, 0, uo + uw, v, col);
    this.quad([X1, Y0, Z1], [X1, Y0, Z0], [X1, Y1, Z0], [X1, Y1, Z1], [1, 0, 0], uo, 0, uo + ud, v, col);
    this.quad([X0, Y0, Z0], [X0, Y0, Z1], [X0, Y1, Z1], [X0, Y1, Z0], [-1, 0, 0], uo, 0, uo + ud, v, col);
    if (top !== null) (top || this).quad([X0, Y1, Z1], [X1, Y1, Z1], [X1, Y1, Z0], [X0, Y1, Z0], [0, 1, 0], X0 / 9, Z1 / 9, X1 / 9, Z0 / 9, tcol || col);
  }
  mesh(mat, noShadow) {
    if (!this.i.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; if (!noShadow) { m.castShadow = true; m.receiveShadow = true; } return m;
  }
}

/* ---------- procedural textures (no external assets) ---------- */
let _seed = 7; const rnd = () => { _seed = (_seed * 16807) % 2147483647; return _seed / 2147483647; };
function normalFrom(hc, str) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data, out = cv(w, h), o = out.getContext('2d'), im = o.createImageData(w, h), d = im.data;
  const H = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const nx = -(H(x + 1, y) - H(x - 1, y)) * str, ny = (H(x, y + 1) - H(x, y - 1)) * str, l = Math.sqrt(nx * nx + ny * ny + 1), k = (y * w + x) * 4; d[k] = (nx / l * .5 + .5) * 255; d[k + 1] = (ny / l * .5 + .5) * 255; d[k + 2] = (1 / l * .5 + .5) * 255; d[k + 3] = 255; }
  o.putImageData(im, 0, 0); return out;
}
function speckle(g, w, h, n, a) { for (let k = 0; k < n; k++) { g.fillStyle = (rnd() < .5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (rnd() * a) + ')'; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2.5, 1 + rnd() * 2.5); } }
const FAC = ['glass', 'stone', 'brick', 'brown', 'loft', 'ware', 'store', 'mies', 'ribbon', 'deco', 'terra', 'conc', 'grey', 'balc', 'frame'];
const SHOPS = ['PIZZA', 'TAP', 'CAFE', 'TACOS', 'LIQUORS', 'CLEANERS', 'DINER', 'BOOKS', 'PHARMACY', 'HARDWARE', 'BAKERY', 'BARBER', 'GYROS', 'FLORIST', 'RECORDS', 'NOODLES'];
function facade(kind) {
  const N = 512, c = 128, A = cv(N, N), g = A.getContext('2d'), E = cv(N, N), e = E.getContext('2d'), O = cv(N, N), o = O.getContext('2d'), Hc = cv(N, N), hg = Hc.getContext('2d');
  e.fillStyle = '#000'; e.fillRect(0, 0, N, N); o.fillStyle = 'rgb(0,232,0)'; o.fillRect(0, 0, N, N); hg.fillStyle = '#c8c8c8'; hg.fillRect(0, 0, N, N);
  const store = kind === 'store', curtain = kind === 'glass' || kind === 'mies';
  g.fillStyle = { glass: '#c5d3dc', stone: '#f0eadd', brick: '#efe0d6', brown: '#eee6dc', loft: '#eeddd0', ware: '#eceae3', store: '#e9e6df', mies: '#e6e6e6', ribbon: '#f1eee6', deco: '#f1ecdf', terra: '#f6f4ee', conc: '#eceae4', grey: '#efebe3', balc: '#f0ece2', frame: '#f4f2ec' }[kind]; g.fillRect(0, 0, N, N);
  if (kind === 'brick' || kind === 'loft') {
    for (let y = 0; y < N; y += 8) for (let x = -((y / 8) % 2) * 8; x < N; x += 16) { const j = Math.floor(205 + rnd() * 50); g.fillStyle = 'rgb(' + j + ',' + Math.floor(j * (.86 + rnd() * .1)) + ',' + Math.floor(j * (.8 + rnd() * .1)) + ')'; g.fillRect(x + 1, y + 1, 15, 7); }
    hg.fillStyle = '#a8a8a8'; for (let y = 0; y < N; y += 8) hg.fillRect(0, y, N, 1);
  }
  if (kind === 'ware') for (let x = 0; x < N; x += 8) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(x, 0, 2, N); hg.fillStyle = '#9a9a9a'; hg.fillRect(x, 0, 3, N); }
  if (kind === 'frame') for (let y = 0; y < N; y += 10) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, y + 8, N, 2); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, y, N, 2); hg.fillStyle = '#8c8c8c'; hg.fillRect(0, y + 8, N, 2); hg.fillStyle = '#e2e2e2'; hg.fillRect(0, y, N, 3); }
  if (kind === 'brown' || kind === 'stone' || kind === 'grey' || kind === 'terra') { const st = kind === 'grey' ? 16 : 32; for (let y = 0; y < N; y += st) { g.fillStyle = 'rgba(60,40,20,.13)'; g.fillRect(0, y, N, 2); hg.fillStyle = '#9c9c9c'; hg.fillRect(0, y, N, 2); for (let x = ((y / st) % 2) * 32; x < N; x += 64) { g.fillRect(x, y, 2, st); hg.fillRect(x, y, 2, st); } } if (kind === 'grey') for (let k = 0; k < 500; k++) { g.fillStyle = 'rgba(0,0,0,' + rnd() * .07 + ')'; g.fillRect(rnd() * N, rnd() * N, 20 + rnd() * 30, 14); } }
  if (kind === 'deco') for (let q = 0; q < 8; q++) { g.fillStyle = '#fbf8ef'; g.fillRect(q * 64 - 9, 0, 18, N); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(q * 64 + 9, 0, 3, N); hg.fillStyle = '#ffffff'; hg.fillRect(q * 64 - 9, 0, 18, N); }
  if (kind === 'conc') for (let q = 0; q < 4; q++) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(q * c, 0, 3, N); g.fillRect(0, q * c, N, 3); hg.fillStyle = '#909090'; hg.fillRect(q * c, 0, 3, N); hg.fillRect(0, q * c, N, 3); }
  speckle(g, N, N, kind === 'mies' ? 300 : 2600, .06);
  const W = { glass: [5, 8, 118, 94], stone: [36, 22, 56, 84], brick: [38, 26, 52, 78], brown: [42, 16, 44, 92], loft: [14, 18, 100, 92], ware: [28, 20, 72, 30], store: [6, 34, 116, 78], mies: [7, 4, 114, 104], ribbon: [0, 30, 128, 58], deco: [19, 14, 26, 96], terra: [38, 20, 52, 86], conc: [14, 26, 100, 78], grey: [40, 18, 48, 90], balc: [10, 18, 108, 72], frame: [42, 22, 44, 82] }[kind];
  for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) {
    if (kind === 'ware' && r % 2) continue;
    let x = q * c + W[0], y = r * c + W[1], w = W[2], h = W[3]; const lit = rnd() < (curtain ? .3 : store ? .8 : .28);
    if (curtain) {
      const mi = kind === 'mies', gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, mi ? '#8a9aa6' : '#7392a8'); gr.addColorStop(1, mi ? '#b3c0c9' : '#9bb6c6'); g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = mi ? '#3a3a3a' : '#dfe6ea'; g.fillRect(x + w / 3 - 1, y, mi ? 4 : 3, h); g.fillRect(x + 2 * w / 3 - 1, y, mi ? 4 : 3, h); g.fillStyle = mi ? '#4a4a4a' : '#7b8a95'; g.fillRect(q * c, r * c + (mi ? 108 : 104), c, mi ? 20 : 24); if (mi) { g.fillStyle = '#3a3a3a'; g.fillRect(q * c, r * c, 7, c); }
      o.fillStyle = 'rgb(0,20,235)'; o.fillRect(x, y, w, h); o.fillStyle = 'rgb(0,110,120)'; o.fillRect(q * c, r * c + 104, c, 24); hg.fillStyle = '#8a8a8a'; hg.fillRect(x, y, w, h); hg.fillStyle = '#e8e8e8'; hg.fillRect(x + w / 3 - 1, y, 4, h); hg.fillRect(x + 2 * w / 3 - 1, y, 4, h); if (mi) hg.fillRect(q * c, r * c, 7, c);
    } else if (store) {
      const band = ['#f4f1ea', '#1f3d2e', '#7a1f1f', '#1c2f52', '#2b2b2b', '#e9c46a', '#f4f1ea', '#3d2b1f'][Math.floor(rnd() * 8)], lightBand = band === '#f4f1ea' || band === '#e9c46a';
      g.fillStyle = band; g.fillRect(q * c + 2, r * c + 4, c - 4, 26); g.fillStyle = lightBand ? '#1d1d1d' : '#f6f2e6'; g.font = '700 19px Arial Narrow, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SHOPS[(r * 4 + q) % SHOPS.length], q * c + 64, r * c + 18);
      g.fillStyle = '#3a4650'; g.fillRect(x, y, w, h); const door = q % 2 === 1;
      const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#4d6376'); gr.addColorStop(1, '#7890a0'); g.fillStyle = gr; if (door) { g.fillRect(x + 4, y + 4, 62, h - 8); g.fillRect(x + 74, y + 4, 38, h - 4); g.fillStyle = '#c9b27a'; g.fillRect(x + 78, y + 44, 3, 12); } else g.fillRect(x + 4, y + 4, w - 8, h - 8);
      g.fillStyle = '#2b3138'; g.fillRect(q * c, r * c + 114, c, 14);
      o.fillStyle = 'rgb(0,26,215)'; o.fillRect(x + 4, y + 4, w - 8, h - 8); hg.fillStyle = '#8e8e8e'; hg.fillRect(x + 4, y + 4, w - 8, h - 8); hg.fillStyle = '#e6e6e6'; hg.fillRect(q * c + 2, r * c + 4, c - 4, 26);
    } else {
      if (kind === 'balc') { // glass doors behind a projecting balcony slab and railing
        const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#46596b'); gr.addColorStop(1, '#73899a'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = '#e9e4d9'; g.fillRect(x + w / 2 - 1, y, 3, h);
        o.fillStyle = 'rgb(0,30,210)'; o.fillRect(x, y, w, h); hg.fillStyle = '#6a6a6a'; hg.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 6, y + h + 10, w + 12, 8); g.fillStyle = '#fbf9f4'; g.fillRect(x - 6, y + h, w + 12, 10); g.fillStyle = 'rgba(235,238,240,.75)'; g.fillRect(x - 6, y + h - 26, w + 12, 26); g.fillStyle = '#fbf9f4'; g.fillRect(x - 6, y + h - 28, w + 12, 3);
        o.fillStyle = 'rgb(0,200,0)'; o.fillRect(x - 6, y + h - 28, w + 12, 38); hg.fillStyle = '#ffffff'; hg.fillRect(x - 6, y + h - 28, w + 12, 40);
      } else {
        if (kind !== 'ribbon' && kind !== 'conc') { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x - 6, y + h, w + 12, 10); g.fillStyle = kind === 'frame' ? '#ffffff' : '#f7f3ea'; g.fillRect(x - 6, y - 9, w + 12, 9); g.fillRect(x - 4, y + h, w + 8, 6); g.fillRect(x - 3, y, w + 6, h); }
        if (kind === 'brown' || kind === 'grey') { g.fillStyle = '#fbf8f1'; g.fillRect(x - 9, y - 16, w + 18, 8); hg.fillStyle = '#ffffff'; hg.fillRect(x - 9, y - 16, w + 18, 8); }
        const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#465a6c'); gr.addColorStop(1, '#6f8798'); g.fillStyle = gr; g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(x, y, w, 5);
        g.fillStyle = '#e9e4d9';
        if (kind === 'loft') { for (let k = 1; k < 5; k++) g.fillRect(x + k * w / 5 - 1, y, 2, h); for (let k = 1; k < 4; k++) g.fillRect(x, y + k * h / 4 - 1, w, 2); }
        else if (kind === 'ribbon' || kind === 'conc') { for (let k = 1; k < (kind === 'conc' ? 3 : 4); k++) g.fillRect(x + k * w / (kind === 'conc' ? 3 : 4) - 1, y, 3, h); }
        else if (kind === 'deco') g.fillRect(x, y + h * .5, w, 3);
        else { g.fillRect(x, y + h * .48, w, 3); if (kind !== 'ware') g.fillRect(x + w / 2 - 1, y, 2, h); if (rnd() < .45) { g.fillStyle = 'rgba(236,232,220,.85)'; g.fillRect(x + 1, y + 5, w - 2, h * (.15 + rnd() * .3)); } }
        if (kind === 'deco') { g.fillStyle = 'rgba(70,90,80,.55)'; g.fillRect(x, y + h, w, c - W[1] - h + 4); }      // spandrel panel between floors
        o.fillStyle = 'rgb(0,30,210)'; o.fillRect(x, y, w, h); hg.fillStyle = '#6e6e6e'; hg.fillRect(x, y, w, h); hg.fillStyle = '#f4f4f4'; if (kind !== 'ribbon' && kind !== 'conc') { hg.fillRect(x - 6, y - 9, w + 12, 9); hg.fillRect(x - 4, y + h, w + 8, 6); }
      }
    }
    if (lit) { e.globalAlpha = store ? .75 : .3 + rnd() * .5; const eg = e.createLinearGradient(0, y, 0, y + h); const lc = ['#ffd58a', '#ffe7b0', '#d6e6ff', '#ffc76a'][Math.floor(rnd() * 4)]; eg.addColorStop(0, lc); eg.addColorStop(1, '#6b5536'); e.fillStyle = eg; e.fillRect(x + 2, y + 2, w - 4, h - 4); e.fillStyle = 'rgba(0,0,0,.5)'; for (let k = 0; k < 3; k++) e.fillRect(x + 6 + rnd() * (w - 30), y + h * (.45 + rnd() * .3), 8 + rnd() * 18, h * .5); e.globalAlpha = 1; if (store) { e.fillStyle = 'rgba(255,240,210,.3)'; e.fillRect(q * c + 2, r * c + 4, c - 4, 26); } }
  }
  const orm = ctex(O);
  const m = new THREE.MeshStandardMaterial({ map: ctex(A, true), vertexColors: true, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, normalMap: ctex(normalFrom(Hc, 2.2)), emissive: 0xffffff, emissiveMap: ctex(E, true), emissiveIntensity: 0 });
  m.normalScale.set(.9, .9); return m;
}
/* foliage as alpha-tested leaf cards; a bare-branch texture takes over in winter */
const TREETEX = {};
function buildTreeTex() {
  let a = cv(256, 256), g = a.getContext('2d');
  for (let k = 0; k < 900; k++) { const an = rnd() * 6.283, rr = Math.sqrt(rnd()) * 112, x = 128 + Math.cos(an) * rr, y = 128 + Math.sin(an) * rr * .92, v = Math.floor(150 + rnd() * 105 - (y - 128) * .25); g.fillStyle = 'rgb(' + Math.floor(v * .93) + ',' + v + ',' + Math.floor(v * .86) + ')'; g.beginPath(); g.ellipse(x, y, 5 + rnd() * 7, 3 + rnd() * 4, rnd() * 3.14, 0, 6.3); g.fill(); }
  g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 70; k++) { g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 3 + rnd() * 8, 0, 6.3); g.fill(); }
  TREETEX.leaf = ctex(a, true, false);
  a = cv(256, 256); g = a.getContext('2d'); g.strokeStyle = '#f2f2f2'; g.lineCap = 'round';
  const br = (x, y, an, len, w, d) => { const x2 = x + Math.cos(an) * len, y2 = y + Math.sin(an) * len; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (d > 0) { const n = 2 + (rnd() < .5 ? 1 : 0); for (let k = 0; k < n; k++) br(x2, y2, an + (rnd() - .5) * 1.5, len * (.62 + rnd() * .2), Math.max(1, w * .62), d - 1); } };
  br(128, 250, -Math.PI / 2, 52, 9, 5); br(128, 250, -Math.PI / 2 - .5, 44, 6, 4); br(128, 250, -Math.PI / 2 + .5, 44, 6, 4);
  TREETEX.branch = ctex(a, true, false);
}
/* photo(): world-space weathering baked into the shader — mottled ground the way it looks from the air, grime and contact shading on walls */
const PHOTO_FN = 'varying vec3 vWp;varying float vWny;float ph(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float pn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph(i),ph(i+vec2(1.,0.)),f.x),mix(ph(i+vec2(0.,1.)),ph(i+vec2(1.,1.)),f.x),f.y);}\n';
const PHOTO = {
  g: 'float n1=pn(vWp.xz*.021),n2=pn(vWp.xz*.19+7.),n3=pn(vWp.xz*1.3+3.);diffuseColor.rgb*=(.7+.28*n1+.18*n2+.1*n3);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.1,1.,.82),n1*n2);float gl=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(gl),diffuseColor.rgb,.84);',
  w: 'if(vWny<.6){float ao=mix(.5,1.,smoothstep(0.,6.,vWp.y))*mix(.86,1.,smoothstep(0.,40.,vWp.y));float st=pn(vec2((vWp.x+vWp.z)*.8,vWp.y*.06));float big=pn(vec2((vWp.x-vWp.z)*.05,vWp.y*.03)+5.);diffuseColor.rgb*=ao*(.82+.2*st)*(.88+.22*big);}float wl=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(wl),diffuseColor.rgb,.74);',
};
const _pv = sh => { sh.vertexShader = 'varying vec3 vWp;varying float vWny;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;vWny=normalize(mat3(modelMatrix)*objectNormal).y;'); };
// three r128 keys its program cache on the callback's source text, so each mode needs its own function body
const PHOTOCB = {
  g: sh => { _pv(sh); sh.fragmentShader = PHOTO_FN + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + PHOTO.g); },
  w: sh => { _pv(sh); sh.fragmentShader = PHOTO_FN + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + PHOTO.w); },
};
function photo(m, mode) { m.onBeforeCompile = PHOTOCB[mode]; return m; }
function roadTex(kind) {
  const a = cv(128, 256), g = a.getContext('2d');
  g.fillStyle = kind === 'local' ? '#4b4d50' : kind === 'exp' ? '#3f4144' : '#434548'; g.fillRect(0, 0, 128, 256); speckle(g, 128, 256, 1500, .05);
  if (kind !== 'patch') { for (const x of kind === 'local' ? [34, 94] : [18, 46, 82, 110]) { const gr = g.createLinearGradient(x - 9, 0, x + 9, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, 'rgba(0,0,0,.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - 9, 0, 18, 256); }
    g.strokeStyle = 'rgba(20,20,22,.55)'; g.lineWidth = 1; for (let k = 0; k < 5; k++) { let x = rnd() * 128, y = rnd() * 256; g.beginPath(); g.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (rnd() - .5) * 26; y += (rnd() - .3) * 22; g.lineTo(x, y); } g.stroke(); } }
  const P = (x, y, w, h, col) => { g.fillStyle = col; g.globalAlpha = .88; g.fillRect(x, y, w, h); g.globalAlpha = 1; };
  if (kind === 'major') { P(60, 0, 2.6, 256, '#d7ae36'); P(65.5, 0, 2.6, 256, '#d7ae36'); P(30.5, 0, 2.6, 110, '#e6e6e2'); P(95, 0, 2.6, 110, '#e6e6e2'); P(3, 0, 2, 256, '#e6e6e2'); P(123, 0, 2, 256, '#e6e6e2'); }
  if (kind === 'local') P(63, 0, 2.4, 100, '#c9a53a');
  if (kind === 'exp') { P(60, 0, 8, 256, '#a3a29c'); for (const x of [20, 40, 86, 106]) P(x, 0, 2.2, 104, '#e6e6e2'); P(2, 0, 2.2, 256, '#e6e6e2'); P(124, 0, 2.2, 256, '#e6e6e2'); }
  if (kind === 'patch') { for (let k = 12; k < 118; k += 14) { P(k, 4, 6, 40, '#e9e9e4'); P(k, 212, 6, 40, '#e9e9e4'); } for (let k = 56; k < 200; k += 22) { P(3, k, 20, 9, '#e9e9e4'); P(105, k, 20, 9, '#e9e9e4'); } }
  return new THREE.MeshStandardMaterial({ map: ctex(a, true), vertexColors: true, roughness: .92, metalness: 0 });
}
function noiseMat(base, tile, o) {
  const a = cv(256, 256), g = a.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256); speckle(g, 256, 256, 5200, o.a || .1);
  if (o.joints) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 0, 256, 2); g.fillRect(0, 127, 256, 2); g.fillRect(0, 0, 2, 256); g.fillRect(127, 0, 2, 256); }
  if (o.blades) for (let k = 0; k < 900; k++) { g.fillStyle = 'rgba(' + (rnd() < .5 ? '40,70,20' : '200,230,150') + ',' + (rnd() * .16) + ')'; g.fillRect(rnd() * 256, rnd() * 256, 2, 5 + rnd() * 6); }
  const t = ctex(a, true); t.repeat.set(1 / tile, 1 / tile);
  return new THREE.MeshStandardMaterial(Object.assign({ map: t, roughness: .95, metalness: 0 }, o.m || {}));
}
function textTex(text, fg, bg, w, h, font, vertical) {
  const a = cv(w, h), g = a.getContext('2d'); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font;
  if (!vertical) { let fs = parseInt(font.match(/(\d+)px/)[1]); while (g.measureText(text).width > w * .92 && fs > 10) { fs -= 2; g.font = font.replace(/\d+px/, fs + 'px'); } }
  if (vertical) { const n = text.length; for (let k = 0; k < n; k++) g.fillText(text[k], w / 2, (k + .5) * h / n); }
  else g.fillText(text, w / 2, h / 2 + 2);
  return ctex(a, true, false);
}
function label(text, X, Y, Zw, size, col) {
  const F = '700 36px "Big Shoulders Display", Arial, sans-serif', m0 = cv(8, 8).getContext('2d'); m0.font = F;
  const tw = Math.ceil(m0.measureText(text).width) + 34, w = tw + 4, a = cv(w, 64), g = a.getContext('2d');
  g.font = F; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = 'rgba(8,16,28,.78)'; g.fillRect((w - tw) / 2, 6, tw, 52);
  g.fillStyle = col || '#41b6e6'; g.fillRect((w - tw) / 2, 6, 5, 52); g.fillStyle = '#fff'; g.fillText(text, w / 2 + 2, 33);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex(a, true, false), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  size = size || 7; sp.scale.set(size * w / 64, size, 1); sp.position.set(X, Y, Zw); scene.add(sp); LABELS.push(sp); return sp;
}
const _pm = new Map();
function pm(color, o) { const k = color + JSON.stringify(o || 0); let m = _pm.get(k); if (!m) { m = new THREE.MeshStandardMaterial(Object.assign({ roughness: .82, metalness: 0 }, o || {})); m.color.setHex(color).convertSRGBToLinear(); _pm.set(k, m); } return m; }
function addMesh(geo, mat, X, Y, Zw, ry) { const m = new THREE.Mesh(geo, typeof mat === 'number' ? pm(mat) : mat); m.position.set(X, Y, Zw); if (ry) m.rotation.y = ry; m.updateMatrix(); m.matrixAutoUpdate = false; m.castShadow = m.receiveShadow = true; scene.add(m); return m; }
function bx(X, Zw, w, h, d, color, y0, ry) { return addMesh(new THREE.BoxGeometry(w, h, d), color, X, (y0 || 0) + h / 2, Zw, ry); }
function addColl(X0, X1, Z0, Z1) { COLL.push({ x0: Math.min(X0, X1), x1: Math.max(X0, X1), z0: Math.min(Z0, Z1), z1: Math.max(Z0, Z1) }); }

/* ---------- sky dome + water shaders ---------- */
const SKYU = { uTop: { value: new THREE.Color(0x2a66c8) }, uHor: { value: new THREE.Color(0xa9cdee) }, uSunDir: { value: new THREE.Vector3(.4, .8, .3) }, uSunCol: { value: new THREE.Color(1, .95, .85) }, uCloudCol: { value: new THREE.Color(1, 1, 1) }, uCloud: { value: .2 }, uNight: { value: 0 }, uTime: { value: 0 } };
const GLN = 'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y);}';
function makeSky() {
  const m = new THREE.ShaderMaterial({
    uniforms: SKYU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: 'uniform vec3 uTop,uHor,uSunDir,uSunCol,uCloudCol;uniform float uCloud,uNight,uTime;varying vec3 vD;' + GLN +
      'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+vec2(7.1,3.3);a*=.5;}return s;}' +
      'void main(){vec3 d=normalize(vD);float y=max(d.y,0.);vec3 col=mix(uHor,uTop,pow(y,.45));float s=max(dot(d,uSunDir),0.);' +
      'col+=uSunCol*(smoothstep(.9994,.9998,s)*14.+pow(s,60.)*.35+pow(s,6.)*.12);' +
      'if(uNight>.05){vec3 q=floor(d*190.);float st=step(.9978,fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453));col+=vec3(st)*uNight*y*1.2;}' +
      'if(d.y>.015){vec2 p=d.xz/(d.y+.14)*1.5+uTime*.006;float c=fbm(p);float t=mix(.74,.2,uCloud);float dn=smoothstep(t,t+.28,c)*smoothstep(.015,.16,d.y);' +
      'vec3 cc=uCloudCol*(.72+.28*smoothstep(t,t+.5,c))+uSunCol*pow(s,8.)*.25;col=mix(col,cc,dn*.93);}' +
      'if(d.y<0.)col=uHor;gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'
  });
  const mk = () => { const s = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 18), m); s.frustumCulled = false; s.renderOrder = -10; return s; };
  skyMesh = mk(); scene.add(skyMesh); ENVSCENE = new THREE.Scene(); ENVSCENE.add(mk());
}
function waterMat(deep, scale, amp) {
  return new THREE.ShaderMaterial({
    fog: true, uniforms: Object.assign({}, THREE.UniformsLib.fog, { uTop: SKYU.uTop, uHor: SKYU.uHor, uSunDir: SKYU.uSunDir, uSunCol: SKYU.uSunCol, uTime: SKYU.uTime, uDeep: { value: LC(deep) }, uScale: { value: scale }, uAmp: { value: amp } }),
    vertexShader: 'varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: 'uniform vec3 uDeep,uTop,uHor,uSunDir,uSunCol;uniform float uTime,uScale,uAmp;varying vec3 vW;\n#include <common>\n#include <fog_pars_fragment>\n' + GLN +
      'float wv(vec2 p){return ns(p*.33+uTime*vec2(.22,.1))*.55+ns(p*.9-uTime*vec2(.18,.28))*.3+ns(p*2.4+uTime*.45)*.15;}' +
      'void main(){vec2 p=vW.xz*uScale;float h0=wv(p);vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;' +
      'vec3 N=normalize(vec3((h0-wv(p+vec2(.4,0.)))*uAmp,1.,(h0-wv(p+vec2(0.,.4)))*uAmp));N=normalize(mix(N,vec3(0.,1.,0.),clamp(dist/1100.,0.,.8)));' +
      'float F=.025+.975*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 sky=mix(uHor,uTop,pow(clamp(R.y,0.,1.),.5));' +
      'float sp=pow(max(dot(R,uSunDir),0.),260.);vec3 col=mix(uDeep*(.5+.6*h0)*(.25+.75*max(uSunDir.y,.15))*clamp(dot(uHor,vec3(.6)),.05,1.),sky,F)+uSunCol*sp*3.;gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n#include <fog_fragment>\n}'
  });
}
function regenEnv() { const u = SKYU.uTop.value, keep = u.clone(), g = (u.r + u.g + u.b) / 3; u.lerp(new THREE.Color(g, g, g * 1.08), .6); const rt = PMREM.fromScene(ENVSCENE, 0, .1, 200); u.copy(keep); if (ENVRT) ENVRT.dispose(); ENVRT = rt; scene.environment = rt.texture; }

/* ---------- shared car geometry (traffic and the player's vehicles) ---------- */
function extrudeProfile(pts, width) { const sh = new THREE.Shape(); pts.forEach((p, k) => k ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); const g = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: false }); g.translate(0, 0, -width / 2); g.rotateY(-Math.PI / 2); return g; }
function mergeGeos(list, colors) {
  const p = [], n = [], c = [];
  list.forEach((g0, k) => { const g = g0.index ? g0.toNonIndexed() : g0, a = g.attributes.position.array, b = g.attributes.normal.array; for (let i = 0; i < a.length; i++) { p.push(a[i]); n.push(b[i]); } if (colors) for (let i = 0; i < a.length / 3; i++) c.push(colors[k][0], colors[k][1], colors[k][2]); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g;
}
function buildCarGeo() {
  const lamp = (x, y, z, w, h) => { const g = new THREE.BoxGeometry(w, h, .012); g.translate(x, y, z); return g; }, hd = [1, .93, .7], tl = [.9, .05, .04];
  CARGEO.car = {
    body: extrudeProfile([[-.5, .2], [-.5, .5], [-.47, .56], [-.36, .6], [-.2, .97], [.1, .97], [.29, .6], [.47, .53], [.5, .44], [.5, .2]], 1),
    glass: mergeGeos([extrudeProfile([[-.33, .61], [-.2, .92], [.09, .92], [.25, .61]], 1.012), extrudeProfile([[-.375, .615], [-.212, .965], [.108, .965], [.305, .615]], .84)]),
    lights: mergeGeos([lamp(.33, .46, .5, .2, .07), lamp(-.33, .46, .5, .2, .07), lamp(.33, .49, -.5, .22, .06), lamp(-.33, .49, -.5, .22, .06)], [hd, hd, tl, tl]), wz: .31, wr: .22
  };
  CARGEO.van = {
    body: extrudeProfile([[-.5, .13], [-.5, .98], [.3, .98], [.42, .93], [.5, .55], [.5, .13]], 1),
    glass: mergeGeos([extrudeProfile([[.2, .62], [.2, .9], [.38, .9], [.46, .62]], 1.012), extrudeProfile([[.31, .93], [.432, .925], [.508, .6], [.46, .6]], .88)]),
    lights: mergeGeos([lamp(.36, .3, .5, .16, .06), lamp(-.36, .3, .5, .16, .06), lamp(.38, .32, -.5, .12, .08), lamp(-.38, .32, -.5, .12, .08)], [hd, hd, tl, tl]), wz: .34, wr: .13
  };
  CARGEO.suv = {
    body: extrudeProfile([[-.5, .2], [-.5, .6], [-.475, .96], [.06, .98], [.27, .62], [.47, .57], [.5, .46], [.5, .2]], 1),
    glass: mergeGeos([extrudeProfile([[-.44, .64], [-.44, .91], [.05, .91], [.2, .64]], 1.012), extrudeProfile([[.07, .985], [.09, .985], [.285, .635], [.262, .635]], .86), extrudeProfile([[-.51, .64], [-.485, .93], [-.47, .93], [-.495, .64]], .84)]),
    lights: mergeGeos([lamp(.34, .5, .5, .2, .07), lamp(-.34, .5, .5, .2, .07), lamp(.4, .55, -.5, .1, .16), lamp(-.4, .55, -.5, .1, .16)], [hd, hd, tl, tl]), wz: .31, wr: .21
  };
  const wh = new THREE.CylinderGeometry(1, 1, 1, 14); wh.rotateZ(Math.PI / 2); CARGEO.wheel = wh;
  const wl = new THREE.CylinderGeometry(1, 1, 1, 8); wl.rotateZ(Math.PI / 2); CARGEO.wheelLo = wl;
  MAT.paintV = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .18 });
  MAT.paint = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .24, metalness: .18 });
  MAT.cglass = new THREE.MeshStandardMaterial({ color: LC(0x1b2630), roughness: .07, metalness: .7 });
  MAT.tire = new THREE.MeshStandardMaterial({ color: LC(0x101010), roughness: .9 });
  MAT.clight = new THREE.MeshBasicMaterial({ vertexColors: true });
}

function initRender() {
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.getElementById('view').appendChild(renderer.domElement);
  scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xa9cbe6, 150, 2600);
  camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.4, 7000);
  hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6a665c, .6); scene.add(hemi);
  sun = new THREE.DirectionalLight(0xfff2dc, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = sc.bottom = -165; sc.right = sc.top = 165; sc.near = 20; sc.far = 900; sun.shadow.bias = -.0004; sun.shadow.normalBias = .5; scene.add(sun); scene.add(sun.target);
  PMREM = new THREE.PMREMGenerator(renderer); makeSky(); buildCarGeo(); buildSignAtlas();
  addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
  for (const k of FAC) MAT[k] = facade(k); buildTreeTex();
  { const a = cv(128, 128), g2 = a.getContext('2d'); g2.fillStyle = '#d8d8d8'; g2.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 16) { g2.fillStyle = 'rgba(0,0,0,.35)'; g2.fillRect(0, y + 14, 128, 2); for (let x = ((y / 16) % 2) * 10; x < 128; x += 20) { g2.fillStyle = 'rgba(0,0,0,' + (.08 + rnd() * .2) + ')'; g2.fillRect(x, y, 19, 14); } } MAT.shingle = new THREE.MeshStandardMaterial({ map: ctex(a, true), vertexColors: true, roughness: .92 }); }
  MAT.alley = noiseMat('#8e8b84', 5, { a: .16, m: { vertexColors: true } }); MAT.alley.map.repeat.set(1, 1);
  MAT.store.emissiveIntensity = 0;
  MAT.flat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, emissive: 0xffffff, emissiveIntensity: 0 });
  MAT.roof = noiseMat('#e4e4e4', 9, { a: .16, m: { vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 } }); MAT.roof.map.repeat.set(1, 1);
  MAT.far = new THREE.MeshLambertMaterial({ vertexColors: true, map: MAT.stone.map, emissive: 0xffffff, emissiveMap: MAT.stone.emissiveMap, emissiveIntensity: 0 });
  MAT.crown = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, map: TREETEX.leaf, alphaTest: .42, side: THREE.DoubleSide });
  MAT.neon = new THREE.MeshBasicMaterial({ vertexColors: true });
  MAT.lamp = new THREE.MeshBasicMaterial({ color: 0x8a8d90 });
  const pc = cv(64, 64), pg = pc.getContext('2d'), gr = pg.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,196,110,1)'); gr.addColorStop(.45, 'rgba(255,180,90,.42)'); gr.addColorStop(1, 'rgba(255,170,80,0)'); pg.fillStyle = gr; pg.fillRect(0, 0, 64, 64);
  MAT.pool = new THREE.MeshBasicMaterial({ map: ctex(pc, true, false), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 });
  MAT.ground = noiseMat('#c9c6bd', 3, { a: .07, joints: 1 });
  MAT.park = noiseMat('#e9f0dd', 7, { a: .12, blades: 1 });
  MAT.sand = noiseMat('#ffffff', 5, { a: .08 });
  MAT.lake = waterMat(0x1f5f8f, .18, 1.5); MAT.river = waterMat(0x2f6f66, .5, .9);
  MAT.rMajor = roadTex('major'); MAT.rLocal = roadTex('local'); MAT.rExp = roadTex('exp'); MAT.rPatch = roadTex('patch');
  const dc = cv(32, 32), dg = dc.getContext('2d'), dgr = dg.createRadialGradient(16, 16, 0, 16, 16, 16); dgr.addColorStop(0, 'rgba(255,255,255,1)'); dgr.addColorStop(.4, 'rgba(255,255,255,.5)'); dgr.addColorStop(1, 'rgba(255,255,255,0)'); dg.fillStyle = dgr; dg.fillRect(0, 0, 32, 32); MAT.dot = ctex(dc, true, false);
  MAT.glow = new THREE.PointsMaterial({ color: LC(0xffc070), size: 3.4, map: MAT.dot, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  MAT.sigNS = new THREE.MeshBasicMaterial({ color: 0x22dd55 }); MAT.sigEW = new THREE.MeshBasicMaterial({ color: 0xee2222 });
  MAT.steel = pm(0x44524d, { roughness: .6, metalness: .5 });
  for (const k of ['ground', 'park', 'sand', 'rMajor', 'rLocal', 'rExp', 'rPatch', 'roof', 'alley', 'shingle']) photo(MAT[k], 'g'); for (const k of FAC) photo(MAT[k], 'w');
}
/* street-name blades: one atlas texture, one cell per street */
const SIGNIDX = {};
function buildSignAtlas() {
  const a = cv(2048, 2048), g = a.getContext('2d'); let k = 0; g.textAlign = 'center'; g.textBaseline = 'middle';
  const names = new Set(); for (const ax of ['ns', 'ew']) for (const l of LINES[ax]) names.add(l.name); for (const d of DIAG) names.add(d.name);
  for (const n of names) { const x = (k % 8) * 256, y = Math.floor(k / 8) * 64; g.fillStyle = '#0a6b3b'; g.fillRect(x, y, 256, 64); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, 248, 56); g.fillStyle = '#fff'; let fs = 34; g.font = '700 ' + fs + 'px "Big Shoulders Display", Arial Narrow, Arial'; while (g.measureText(n).width > 232 && fs > 16) { fs -= 2; g.font = '700 ' + fs + 'px "Big Shoulders Display", Arial Narrow, Arial'; } g.fillText(n, x + 128, y + 34); SIGNIDX[n] = k++; }
  const t = ctex(a, true, false); MAT.sign = new THREE.MeshStandardMaterial({ map: t, roughness: .45, metalness: .1, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .05 });
}
function addSign(g, name, X, Y, Zw, alongX) {
  const k = SIGNIDX[name]; if (k === undefined) return; const u0 = (k % 8) / 8, u1 = u0 + 1 / 8, v1 = 1 - Math.floor(k / 8) / 32, v0 = v1 - 1 / 32, w = .85, h = .21;
  if (alongX) { g.sign.quad([X - w, Y - h, Zw + .02], [X + w, Y - h, Zw + .02], [X + w, Y + h, Zw + .02], [X - w, Y + h, Zw + .02], [0, 0, 1], u0, v0, u1, v1, WHITE); g.sign.quad([X + w, Y - h, Zw - .02], [X - w, Y - h, Zw - .02], [X - w, Y + h, Zw - .02], [X + w, Y + h, Zw - .02], [0, 0, -1], u0, v0, u1, v1, WHITE); }
  else { g.sign.quad([X + .02, Y - h, Zw + w], [X + .02, Y - h, Zw - w], [X + .02, Y + h, Zw - w], [X + .02, Y + h, Zw + w], [1, 0, 0], u0, v0, u1, v1, WHITE); g.sign.quad([X - .02, Y - h, Zw - w], [X - .02, Y - h, Zw + w], [X - .02, Y + h, Zw + w], [X - .02, Y + h, Zw - w], [-1, 0, 0], u0, v0, u1, v1, WHITE); }
}
function addParked(g, s) {
  const t = VT[s.type], C = CARGEO[t.prof || 'car']; _gq.setFromAxisAngle(_gy, s.yaw); _gm.compose(_gp.set(s.X, 0, s.Z), _gq, _gs.set(t.W, t.H, t.L));
  g.paint.addGeo(C.body, _gm, rgb(s.col)); g.cglass.addGeo(C.glass, _gm, WHITE); g.clight.addGeo(C.lights, _gm, null);
  const r = C.wr * t.H, cs = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  for (const lx of [-t.W * .44, t.W * .44]) for (const lz of [-t.L * C.wz, t.L * C.wz]) { _gm.compose(_gp.set(s.X + cs * lx + sn * lz, r, s.Z - sn * lx + cs * lz), _gq, _gs.set(.24, r, r)); g.tire.addGeo(CARGEO.wheelLo, _gm, WHITE); }
}
function rebuildChunkAt(X, Zw) { const cx = Math.floor(X / S / CH), cy = Math.floor(-Zw / S / CH), c = CHUNKS.get(cx + ',' + cy); if (c && c.near) { c.near.traverse(m => { if (m.geometry) m.geometry.dispose(); }); scene.remove(c.near); c.near = buildChunk(cx, cy); } }
function setGfx(q) { const hi = q !== 'low'; RN = hi ? 3 : 2; sun.castShadow = hi; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'ultra' ? 2 : hi ? 1.5 : 1)); renderer.setSize(innerWidth, innerHeight); }

/* ---------- streamed building chunks ---------- */
const CHUNKS = new Map(), RF = 11; let RN = 3;
const ROOFS = [0x55585c, 0x6a6660, 0x47494d, 0x7b776f, 0x3d4044, 0xa9a7a0, 0x8f8f8a, 0x4a4540, 0xc4c2bb, 0x5f5a54];
const CLEAR = [{ x0: 118, x1: 185, y0: -245, y1: -155 }, { x0: 320, x1: 412, y0: -546, y1: -454 }, { x0: 215, x1: 385, y0: -1600, y1: -1220 }, { x0: 130, x1: 290, y0: 20, y1: 132 }, { x0: -240, x1: -90, y0: 2090, y1: 2300 }];
const TRUNK = rgb(0x4a3a2a), LEAF = [1, 1, 1], POLE = rgb(0x2c2f33), POOLC = [1, 1, 1];
function addTree(g, X, Zw, h, i, j) {
  g.flat.cyl(X, Zw, h * .032, 0, h * .56, TRUNK, 5, h * .014);
  const cy = h * .68, R = h * .3;
  for (let k = 0; k < 7; k++) {
    const a = hash(i + k, j, 81) * 6.283, el = (hash(i, j + k, 83) - .35) * 1.2, d = R * (.2 + .5 * hash(i + k, j + k, 85)), px = X + Math.cos(a) * Math.cos(el) * d, py = cy + Math.sin(el) * d * .8, pz = Zw + Math.sin(a) * Math.cos(el) * d, s = R * (.78 + .4 * hash(k, i, 87)), ya = hash(k, j, 89) * 3.14, cx = Math.cos(ya) * s, cz = Math.sin(ya) * s, sh = .62 + .45 * hash(i, k, 91) + (py - cy) / R * .16;
    g.crown.quad([px - cx, py - s, pz - cz], [px + cx, py - s, pz + cz], [px + cx, py + s, pz + cz], [px - cx, py + s, pz - cz], [(px - X) / R * .7, .8, (pz - Zw) / R * .7], 0, 0, 1, 1, [sh, sh, sh]);
  }
  for (let k = 0; k < 2; k++) { const py = cy + R * (k ? .45 : -.05), s = R * (k ? .8 : 1.05), t = (hash(i, j, 93 + k) - .5) * .5 * s, sh = k ? 1.02 : .7; g.crown.quad([X - s, py - t, Zw + s], [X + s, py + t, Zw + s], [X + s, py + t, Zw - s], [X - s, py - t, Zw - s], [0, 1, 0], 0, 0, 1, 1, [sh, sh, sh]); }
}
function addLamp(g, X, Zw, dx, dz) {   // pole on the sidewalk, arm reaching over the road, pool of light under it
  g.flat.box(X - .08, X + .08, Zw - .08, Zw + .08, 0, 7.4, POLE, g.flat, POLE);
  const hx = X + dx * 1.6, hz = Zw + dz * 1.6; g.flat.box(Math.min(X, hx) - .05, Math.max(X, hx) + .05, Math.min(Zw, hz) - .05, Math.max(Zw, hz) + .05, 7.25, 7.4, POLE, g.flat, POLE);
  g.lamp.box(hx - .28, hx + .28, hz - .28, hz + .28, 7.02, 7.24, POOLC, g.lamp, POOLC); if (g.glowPts) g.glowPts.push(hx, 7.05, hz);
  const px = X + dx * 4.5, pz = Zw + dz * 4.5, R = 11; g.pool.quad([px - R, .24, pz + R], [px + R, .24, pz + R], [px + R, .24, pz - R], [px - R, .24, pz - R], [0, 1, 0], 0, 0, 1, 1, POOLC);
}
const SHING = [0x4a4744, 0x5a4a3e, 0x3d4247, 0x6a5a4c, 0x4d3b34], WOOD = rgb(0x77695a), STONEC = rgb(0xb9b2a4), DOORC = [rgb(0x3a2a20), rgb(0x1f3a2c), rgb(0x6a1f1f), rgb(0x1e2f4a), rgb(0x2a2a2a)];
function addBuilding(g, o) {
  const X0 = o.x0 * S, X1 = o.x1 * S, Z0 = -o.y1 * S, Z1 = -o.y0 * S, s = STY[o.st], i = o.i, j = o.j;
  const roof = rgb(ROOFS[Math.floor(hash(i, j, 17) * ROOFS.length)]), b = g[o.tex], uo = Math.floor(hash(i, j, 19) * 4) / 4;
  const ac = rgb([0x1f4d3a, 0x8c2a2a, 0x1e3f66, 0x3b3b3b, 0xb8862b, 0xd9d2c0][Math.floor(hash(i, j, 27) * 6)]), sb = [.72 + ac[0] * .25, .72 + ac[1] * .25, .72 + ac[2] * .25];
  if (s.res) {
    const L = (a, c, d, e) => g.lawn.quad([a, .07, e], [c, .07, e], [c, .07, d], [a, .07, d], [0, 1, 0], a / 7, e / 7, c / 7, d / 7, WHITE);
    if (!o.shop) L(X0, X1, Z0, Z1); if (o.rw === 1) L(X0 - 3, X0 - 1.5, Z0, Z1); if (o.re === 1) L(X1 + 1.5, X1 + 3, Z0, Z1); if (o.rs === 1) L(X0, X1, Z1 + 1.5, Z1 + 3); if (o.rn === 1) L(X0, X1, Z0 - 3, Z0 - 1.5);
    const front = o.rw ? 'w' : o.re ? 'e' : o.rs ? 's' : o.rn ? 'n' : 's', alongX = front === 's' || front === 'n', n = s.leafy && !o.shop ? 1 : (alongX ? X1 - X0 : Z1 - Z0) > 11 ? 2 : 1, pal = PAL[o.tex], side = s.leafy && !o.shop ? 2.2 + hash(i, j, 61) * 1.6 : .5;
    for (let k = 0; k < n; k++) {
      let x0 = X0, x1 = X1, z0 = Z0, z1 = Z1; const set = o.shop ? 0 : (s.leafy ? 3.2 : 1.3) + hash(i, j, 25) * (s.leafy ? 2.4 : 1.2), back = o.shop || o.deck ? 0 : 1 + hash(i, j, 31 + k) * 3.2;
      if (alongX) { const w = (X1 - X0) / n; x0 = X0 + k * w + side; x1 = X0 + (k + 1) * w - side; if (front === 's') { z1 -= set; z0 += back; } else { z0 += set; z1 -= back; } }
      else { const w = (Z1 - Z0) / n; z0 = Z0 + k * w + side; z1 = Z0 + (k + 1) * w - side; if (front === 'w') { x0 += set; x1 -= back; } else { x1 -= set; x0 += back; } }
      const h = o.h * (.9 + hash(i, j, 21 + k) * .2), col = rgb(o.deck ? o.col : pal[Math.floor(hash(i, j, 23 + k) * pal.length)]), cc = [col[0] * .5, col[1] * .5, col[2] * .5];
      // fb: a box described relative to the street front (along the facade, outward from it)
      const a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, am = (a0 + a1) / 2, Wd = a1 - a0, flip = hash(i, j, 41 + k) < .5 ? 1 : -1;
      const fb = (B, p0, p1, q0, q1, y0, y1, c, top, tc, vf) => front === 'w' ? B.box(x0 - q1, x0 - q0, p0, p1, y0, y1, c, top, tc, uo, vf) : front === 'e' ? B.box(x1 + q0, x1 + q1, p0, p1, y0, y1, c, top, tc, uo, vf) : front === 's' ? B.box(p0, p1, z1 + q0, z1 + q1, y0, y1, c, top, tc, uo, vf) : B.box(p0, p1, z0 - q1, z0 - q0, y0, y1, c, top, tc, uo, vf);
      const dc = DOORC[Math.floor(hash(i, j, 43 + k) * DOORC.length)];
      if (o.gable && !o.deck) { // frame cottage: gable end to the street, front porch
        b.box(x0, x1, z0, z1, 0, h, col, null, null, uo); const rh = Wd * .38, sc = rgb(SHING[Math.floor(hash(i, j, 45 + k) * SHING.length)]);
        g.shingle.gable(x0, x1, z0, z1, h, s.leafy ? Math.min(x1 - x0, z1 - z0) * .34 : rh, s.leafy && hash(i, j, 63) < .5 ? alongX : !alongX, g.flat, col, sc);
        g.flat.box(x0 - .05, x1 + .05, z0 - .05, z1 + .05, 0, .7, STONEC, null);
        fb(g.flat, a0 + .3, a1 - .3, 0, 1.7, 0, .75, WOOD, g.flat, WOOD); fb(g.flat, a0 + .1, a1 - .1, 0, 1.9, 2.9, 3.05, cc, g.flat, rgb(0x4a4744));
        for (const p of [a0 + .4, a1 - .4]) fb(g.flat, p - .07, p + .07, 1.55, 1.69, .75, 2.9, rgb(0xf2f0e8), null);
        fb(g.flat, am - .45 + flip * Wd * .2, am + .45 + flip * Wd * .2, -.02, .05, .75, 2.75, dc, null); fb(g.flat, am - .7, am + .7, 1.7, 2.5, 0, .38, STONEC, g.flat, STONEC);
      } else {
        b.box(x0, x1, z0, z1, 0, h, col, g.roof, roof, uo);
        g.flat.box(x0 - .28, x1 + .28, z0 - .28, z1 + .28, h, h + .5, cc, g.roof, roof);          // cornice
        g.flat.box(x0 - .06, x1 + .06, z0 - .06, z1 + .06, 0, .9, STONEC, null);                   // stone base course
        if (hash(i, j, 73 + k) < .7) { const ux = lerp(x0 + 1, x1 - 1, hash(i, j, 75 + k)), uz = lerp(z0 + 1, z1 - 1, hash(i, j, 77 + k)), uc = rgb(hash(i, j, 79) < .5 ? 0xb9bcc0 : 0x7a7f86); g.flat.box(ux - .5, ux + .5, uz - .45, uz + .45, h + .05, h + .65, uc, g.flat, uc); }
        if (o.shop) g.store.box(x0 - .07, x1 + .07, z0 - .07, z1 + .07, 0, 4, sb, g.flat, cc, uo, .25);
        else {
          const bw = Math.min(2.9, Wd * .36), bc = am - flip * Wd * .2;                              // projecting bay window, full height
          fb(b, bc - bw / 2, bc + bw / 2, -.02, .85, .9, h - .15, col, g.flat, cc); fb(g.flat, bc - bw / 2 - .1, bc + bw / 2 + .1, -.02, .95, h - .15, h + .2, cc, g.roof, roof);
          const dp = am + flip * Wd * .26, sh = o.tex === 'brown' || o.tex === 'grey' ? 1.5 : .9;       // door and stoop on the other side
          fb(g.flat, dp - .8, dp + .8, 0, .9, 0, sh, STONEC, g.flat, STONEC); fb(g.flat, dp - .8, dp + .8, .9, 1.5, 0, sh * .6, STONEC, g.flat, STONEC); fb(g.flat, dp - .8, dp + .8, 1.5, 2.1, 0, sh * .3, STONEC, g.flat, STONEC);
          fb(g.flat, dp - .5, dp + .5, -.02, .06, sh, sh + 2.2, dc, null);
          if (!o.deck && back > 1.6) { // wooden back porch and stairs
            const P = (c0, c1, e0, e1, y0, y1) => front === 'w' ? g.flat.box(x1 + e0, x1 + e1, c0, c1, y0, y1, WOOD, g.flat, WOOD) : front === 'e' ? g.flat.box(x0 - e1, x0 - e0, c0, c1, y0, y1, WOOD, g.flat, WOOD) : front === 's' ? g.flat.box(c0, c1, z0 - e1, z0 - e0, y0, y1, WOOD, g.flat, WOOD) : g.flat.box(c0, c1, z1 + e0, z1 + e1, y0, y1, WOOD, g.flat, WOOD);
            for (let f = 1; f * 3.3 < h; f++) P(a0 + .4, a1 - .4, 0, 1.6, f * 3.3 - .15, f * 3.3); for (const p of [a0 + .45, am, a1 - .45]) P(p - .07, p + .07, 1.45, 1.6, 0, h - .6);
          }
        }
        if (o.deck) { const gcol = rgb(0x2d5a3a); for (let q = 0; q < 3; q++) { if (o.deck === 's') g.flat.box(x0 + .4, x1 - .4, z0 + .5, z1 - 1.2 - q * 2.2, h + .5, h + 1.3 + q * .9, gcol, g.flat, gcol); else g.flat.box(x0 + 1.2 + q * 1.6, x1 - .3, z0 + .4, z1 - .4, h + .5, h + 1.3 + q * .9, gcol, g.flat, gcol); } }
        else if (hash(i, j, 51 + k) < .3) { const cx2 = lerp(x0, x1, .3), cz2 = lerp(z0, z1, .6); g.brick.box(cx2 - .4, cx2 + .4, cz2 - .4, cz2 + .4, h, h + 1.6, rgb(0x8c4a3a), g.flat, rgb(0x333333)); }   // chimney
      }
    }
    if (o.shop) {
      const nc = rgb([0xff4d6d, 0x41e0ff, 0xffd23f, 0x7dff8a][Math.floor(hash(i, j, 29) * 4)]);
      if (o.rw === 2) { g.flat.box(X0 - 1.1, X0 + .3, Z0 + 1, Z1 - 1, 3.1, 3.35, ac, g.flat, ac); if (o.bar) g.neon.box(X0 - .2, X0 + .05, Z0 + 3, Z1 - 3, 4.3, 5.1, nc, g.neon, nc); }
      if (o.re === 2) { g.flat.box(X1 - .3, X1 + 1.1, Z0 + 1, Z1 - 1, 3.1, 3.35, ac, g.flat, ac); if (o.bar) g.neon.box(X1 - .05, X1 + .2, Z0 + 3, Z1 - 3, 4.3, 5.1, nc, g.neon, nc); }
      if (o.rs === 2) { g.flat.box(X0 + 1, X1 - 1, Z1 - .3, Z1 + 1.1, 3.1, 3.35, ac, g.flat, ac); if (o.bar) g.neon.box(X0 + 3, X1 - 3, Z1 - .05, Z1 + .2, 4.3, 5.1, nc, g.neon, nc); }
      if (o.rn === 2) { g.flat.box(X0 + 1, X1 - 1, Z0 - 1.1, Z0 + .3, 3.1, 3.35, ac, g.flat, ac); if (o.bar) g.neon.box(X0 + 3, X1 - 3, Z0 - .2, Z0 + .05, 4.3, 5.1, nc, g.neon, nc); }
    }
    const th = (s.leafy ? 11 : 8) + hash(i, j, 33) * 5;
    if (s.leafy && !o.shop && hash(i, j, 65) < .6) addTree(g, lerp(X0, X1, .2 + .6 * hash(i, j, 67)), lerp(Z0, Z1, .2 + .6 * hash(i, j, 69)) , 9 + hash(i, j, 71) * 6, i + 3, j + 5);
    if (o.rw === 1) addTree(g, X0 - 2.2, (Z0 + Z1) / 2, th, i, j); if (o.re === 1) addTree(g, X1 + 2.2, (Z0 + Z1) / 2, th, i, j + 1);
    if (o.rs === 1) addTree(g, (X0 + X1) / 2, Z1 + 2.2, th, i + 1, j); if (o.rn === 1) addTree(g, (X0 + X1) / 2, Z0 - 2.2, th, i + 1, j + 1);
    return;
  }
  const col = rgb(o.col), h = o.h, dk = [col[0] * .45, col[1] * .45, col[2] * .45], w = X1 - X0, d = Z1 - Z0, road = o.rw || o.re || o.rs || o.rn, mx0 = (X0 + X1) / 2, mz0 = (Z0 + Z1) / 2;
  const inset = (f, y0, y1, B, c) => (B || b).box(X0 + w * f, X1 - w * f, Z0 + d * f, Z1 - d * f, y0, y1, c || col, g.roof, roof, uo);
  if (road) {
    if (o.st === 'warehouse') { g.flat.box(X0 - .06, X1 + .06, Z0 - .06, Z1 + .06, 0, 1.1, rgb(0x6f6c66), null); if (hash(i, j, 53) < .5) { const dc = rgb(0x4a5560); if (o.rs) for (let q = X0 + 3; q < X1 - 3; q += 5) g.flat.box(q, q + 3.2, Z1 - .02, Z1 + .06, 1.1, 4.2, dc, null); if (o.rw) for (let q = Z0 + 3; q < Z1 - 3; q += 5) g.flat.box(X0 - .06, X0 + .02, q, q + 3.2, 1.1, 4.2, dc, null); } }
    else {
      g.store.box(X0 - .08, X1 + .08, Z0 - .08, Z1 + .08, 0, 4.3, sb, g.flat, dk, uo, .25);
      if (o.tex !== 'glass' && o.tex !== 'mies' && hash(i, j, 49) < .55) { if (o.rw) g.flat.box(X0 - 1.2, X0, Z0 + 1.5, Z1 - 1.5, 3.3, 3.5, ac, g.flat, ac); if (o.re) g.flat.box(X1, X1 + 1.2, Z0 + 1.5, Z1 - 1.5, 3.3, 3.5, ac, g.flat, ac); if (o.rs) g.flat.box(X0 + 1.5, X1 - 1.5, Z1, Z1 + 1.2, 3.3, 3.5, ac, g.flat, ac); if (o.rn) g.flat.box(X0 + 1.5, X1 - 1.5, Z0 - 1.2, Z0, 3.3, 3.5, ac, g.flat, ac); }
    }
  }
  if (h > 80) { // towers: four different massings
    let mode = Math.floor(hash(i, j, 35) * 4); if (o.tex === 'deco' || o.tex === 'terra') mode = 3; else if (o.tex === 'mies') mode = 0; else if (o.tex === 'stone' && mode === 2) mode = 3;
    let topY = h, tf = 0;
    if (mode === 0) { inset(0, 0, h); inset(.14, h, h + 4.5, g.flat, dk); topY = h + 4.5; tf = .14; }
    else if (mode === 1) { const h1 = h * (.62 + hash(i, j, 37) * .14); inset(0, 0, h1); inset(.16, h1, h); inset(.24, h, h + 3, g.flat, dk); topY = h + 3; tf = .24; }
    else if (mode === 2) { const hp = Math.min(24, h * .2); inset(0, 0, hp); g.flat.box(X0 - .2, X1 + .2, Z0 - .2, Z1 + .2, hp, hp + .8, dk, g.roof, roof); inset(.2, hp, h); const fz = Z0 + d * .2, fz1 = Z1 - d * .2; g.flat.box(mx0 - .3, mx0 + .3, fz, fz1, h, h + 9, rgb(0xd9dde0), g.flat, rgb(0xd9dde0)); topY = h; tf = .2; }
    else { const a = h * .5, c = h * .78; inset(0, 0, a); inset(.11, a, c); inset(.24, c, h); for (const f of [[0, a], [.11, c], [.24, h]]) g.flat.box(X0 + w * f[0] - .25, X1 - w * f[0] + .25, Z0 + d * f[0] - .25, Z1 - d * f[0] + .25, f[1], f[1] + .9, dk, g.roof, roof); topY = h + .9; tf = .24;
      if (h > 110) { const r = Math.min(w, d) * .2; g.flat.cyl(mx0, mz0, r, topY, topY + r * 1.2, rgb(0x6f8f7f), 4, r * .7); g.flat.cyl(mx0, mz0, r * .7, topY + r * 1.2, topY + r * 3.6, rgb(0x6f8f7f), 4, 0); } }
    if (h > 150 && mode !== 3 && hash(i, j, 39) < .55) g.flat.cyl(mx0 + (mode === 2 ? 2 : 0), mz0, .35, topY, topY + 30, rgb(0xd8d8d8), 5, .08);
    if (hash(i, j, 55) < .4) { const e = rgb(0x8a8d90), q = tf + .08; g.flat.box(X0 + w * q, X0 + w * q + 3, Z0 + d * q, Z0 + d * q + 2.4, topY, topY + 2, e, g.flat, e); }
  } else {
    b.box(X0, X1, Z0, Z1, 0, h, col, g.roof, roof, uo);
    g.flat.box(X0 - .22, X1 + .22, Z0 - .22, Z1 + .22, h, h + .7, dk, g.roof, roof);                // parapet cap
    const mx = lerp(X0, X1, .3 + hash(i, j, 41) * .4), mz = lerp(Z0, Z1, .3 + hash(i, j, 43) * .4), e = rgb(0x8a8d90);
    if (w > 7 && d > 7) for (let q = 0, nq = 1 + Math.floor(hash(i, j, 59) * 5); q < nq; q++) { const ux = lerp(X0 + 1.6, X1 - 1.6, hash(i + q, j, 61)), uz = lerp(Z0 + 1.6, Z1 - 1.6, hash(i, j + q, 63)), uc = rgb([0xb9bcc0, 0x8a8d90, 0xd9d9d4, 0x6f7478][q % 4]), us = .6 + hash(q, i, 65) * .7; g.flat.box(ux - us, ux + us, uz - us * .7, uz + us * .7, h + .1, h + .7 + us, uc, g.flat, uc); }
    if (h > 14 && w > 8) { g.flat.box(mx - 2, mx + 2, mz - 1.5, mz + 1.5, h + .7, h + 2.9, e, g.flat, e); if (w > 14) g.brick.box(X0 + 1.5, X0 + 4.5, Z1 - 5, Z1 - 1.5, h + .7, h + 3.4, col, g.roof, roof); }
    if ((o.tex === 'loft' || o.tex === 'brick') && h > 10 && h < 60 && hash(i, j, 47) < .25) {     // rooftop water tank
      const wx = lerp(X0, X1, .7), wz = lerp(Z0, Z1, .7), wd = rgb(0x6b4f3a), y = h + .7; for (const a of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.flat.box(wx + a[0] * 1.1 - .1, wx + a[0] * 1.1 + .1, wz + a[1] * 1.1 - .1, wz + a[1] * 1.1 + .1, y, y + 2.6, POLE, null);
      g.flat.cyl(wx, wz, 1.7, y + 2.6, y + 5.6, wd, 10); g.flat.cyl(wx, wz, 1.85, y + 5.6, y + 6.9, rgb(0x4a4038), 10, 0);
    }
    if (o.st === 'warehouse') { if (hash(i, j, 45) < .14) g.flat.cyl(X0 + 1.8, Z0 + 1.8, .9, h, h + 15, rgb(0x8c5a44), 8, .65); if (o.big && hash(i, j, 57) < .5) for (let q = X0 + 2; q < X1 - 5; q += 6) { g.flat.box(q, q + 5, Z0 + 2, Z1 - 2, h + .7, h + 1.5, e, g.flat, e); g.cglass.box(q + 4.9, q + 5.05, Z0 + 2.2, Z1 - 2.2, h + 1.5, h + 2.8, WHITE, g.flat, e); } }
  }
}
/* the back half of a Chicago lot: yard, fence, garage on the alley, power lines overhead */
function addYard(g, o) {
  const X0 = o.yx0 * S, X1 = o.yx1 * S, Z0 = -o.yy1 * S, Z1 = -o.yy0 * S, i = o.i, j = o.j, e = o.al === 'e', ax0 = e ? X1 - 2 * S : X0, ax1 = e ? X1 : X0 + 2 * S, lx0 = e ? X0 : ax1, lx1 = e ? ax0 : X1;
  g.alley.quad([ax0, .06, Z1], [ax1, .06, Z1], [ax1, .06, Z0], [ax0, .06, Z0], [0, 1, 0], ax0 / 5, Z1 / 5, ax1 / 5, Z0 / 5, WHITE);
  g.lawn.quad([lx0, .07, Z1], [lx1, .07, Z1], [lx1, .07, Z0], [lx0, .07, Z0], [0, 1, 0], lx0 / 7, Z1 / 7, lx1 / 7, Z0 / 7, WHITE);
  if (o.gar) {
    const gx0 = o.x0 * S, gx1 = o.x1 * S, gz0 = -o.y1 * S, gz1 = -o.y0 * S, brick = hash(i, j, 75) < .45, col = rgb(brick ? PAL.brick[Math.floor(hash(i, j, 76) * 6)] : PAL.frame[Math.floor(hash(i, j, 76) * 10)]);
    (brick ? g.brick : g.frame).box(gx0, gx1, gz0, gz1, 0, 2.7, col, null, null, 0, .25);
    if (hash(i, j, 78) < .55) g.shingle.gable(gx0, gx1, gz0, gz1, 2.7, 1.2, false, g.flat, col, rgb(SHING[Math.floor(hash(i, j, 80) * 5)]), .25); else g.flat.box(gx0 - .15, gx1 + .15, gz0 - .15, gz1 + .15, 2.7, 2.9, rgb(0x3d4044), g.roof, rgb(0x47494d));
    const dc = rgb(hash(i, j, 82) < .5 ? 0xe4e0d6 : 0x6a5a48), dx = e ? gx1 : gx0; g.flat.box(dx - .05, dx + .05, gz0 + .7, gz1 - .7, .05, 2.25, dc, null);
    g.flat.cyl(e ? gx1 + .5 : gx0 - .5, gz1 + .7, .3, 0, 1, rgb(hash(i, j, 84) < .5 ? 0x1f3a6b : 0x2a2a2a), 6);   // wheelie bin
  }
  const fc = rgb(hash(i, j, 77) < .6 ? 0x8a7458 : hash(i, j, 77) < .8 ? 0xe9e6de : 0x5a5f66);
  g.flat.box(lx0, lx1, Z0 - .04, Z0 + .04, 0, 1.6, fc, g.flat, fc); if (o.rs) g.flat.box(lx0, lx1, Z1 - .04, Z1 + .04, 0, 1.6, fc, g.flat, fc);
  if (!o.gar) { const fx = e ? ax0 : ax1; g.flat.box(fx - .04, fx + .04, Z0, Z1, 0, 1.6, fc, g.flat, fc); }
  if (hash(i, j, 79) < (STY[o.st].leafy ? .9 : .5)) addTree(g, lerp(lx0, lx1, e ? .3 : .7), lerp(Z0, Z1, .2 + .5 * hash(i, j, 86)), 6.5 + hash(i, j, 88) * 5, i, j);
  if (e && ((j % 2) + 2) % 2 === 0) { // utility pole with crossarm, transformer and three wires running up the alley
    const px = ax0 + .25, pz = (Z0 + Z1) / 2, wc = rgb(0x4a3a2a), wr = rgb(0x15171a); g.flat.cyl(px, pz, .14, 0, 9.4, wc, 6, .1); g.flat.box(px - 1.2, px + 1.2, pz - .06, pz + .06, 8.5, 8.64, wc, null);
    if (hash(i, j, 90) < .35) g.flat.cyl(px + .35, pz, .28, 7, 7.9, rgb(0x6a6f74), 8);
    for (const dx of [-1.05, 0, 1.05]) g.flat.box(px + dx - .02, px + dx + .02, pz - 50 * S, pz, 8.62, 8.66, wr, null);
    g.flat.box(px - .02, px + .02, pz - 50 * S, pz, 7.3, 7.34, wr, null);
  }
}
const CHK = FAC.concat(['shingle', 'alley', 'flat', 'roof', 'crown', 'neon', 'lamp', 'pool', 'lawn', 'sign', 'paint', 'cglass', 'clight', 'tire']), CHM = { lawn: 'park', paint: 'paintV' }, NOSH = { neon: 1, lamp: 1, pool: 1, sign: 1, clight: 1, lawn: 1 };
function buildChunk(cx, cy) {
  const g = { glowPts: [] }; for (const k of CHK) g[k] = new GB();
  const i0 = cx * CH / CELL, j0 = cy * CH / CELL, n = CH / CELL;
  for (let i = i0; i < i0 + n; i++) for (let j = j0; j < j0 + n; j++) {
    const o = lot(i, j);
    if (o) { if (o.yard) addYard(g, o); else if (!o.child) addBuilding(g, o); continue; }
    const x = i * CELL + 4 + hash(i, j, 51) * 17, y = j * CELL + 4 + hash(i, j, 53) * 17;
    if (hash(i, j, 55) < .34 && x > WB.x0 && inPark(x, y) && !isLake(x + 14, y) && !roadAt(x, y) && !CLEAR.some(r => inRect(r, x, y))) addTree(g, x * S, -y * S, 8 + hash(i, j, 57) * 7, i, j);
  }
  // street lights every 50 address units, alternating sides
  const x0 = cx * CH, y0 = cy * CH;
  for (let c = x0; c < x0 + CH; c += 50) for (let t = y0 + 25; t < y0 + CH; t += 50) { const l = lineAt('ns', c, t); if (l && !(l.axis === 'ns' && !l.major && (t / 50 | 0) % 2)) { const sd = (Math.abs(t - 25) / 50) % 2 ? 1 : -1; addLamp(g, (c + sd * (l.w / 2 + 1.4)) * S, -t * S, -sd, 0); } }
  for (let c = y0; c < y0 + CH; c += 50) for (let t = x0 + 25; t < x0 + CH; t += 50) { const l = lineAt('ew', c, t); if (l && !(!l.major && (t / 50 | 0) % 2)) { const sd = (Math.abs(t - 25) / 50) % 2 ? 1 : -1; addLamp(g, t * S, -(c + sd * (l.w / 2 + 1.4)) * S, 0, sd); } }
  const grp = new THREE.Group();
  // curbside parked cars on the side streets
  for (const ax of ['ns', 'ew']) { const c0 = ax === 'ns' ? x0 : y0, t0 = ax === 'ns' ? y0 : x0; for (let c = c0; c < c0 + CH; c += 50) for (const l of LMAP[ax][c] || []) if (!l.major && !l.exp) for (let q = Math.ceil(t0 / SLOT - .5); (q + .5) * SLOT < t0 + CH; q++) for (const sd of [-1, 1]) { const s = parkSlot(l, q, sd); if (s) addParked(g, s); } }
  // street-name blades, hydrants and litter bins at the corners
  for (const it of INTERS) { if (it.x < x0 || it.x >= x0 + CH || it.y < y0 || it.y >= y0 + CH || it.ns.exp || it.ew.exp) continue;
    const X = (it.x + it.ns.w / 2 + 1.2) * S, Zw = -(it.y + it.ew.w / 2 + 1.2) * S; if (!it.sig) g.flat.box(X - .05, X + .05, Zw - .05, Zw + .05, 0, 4.3, POLE, null);
    addSign(g, it.ew.name, X - .95, 3.7, Zw, true); addSign(g, it.ns.name, X, 4.15, Zw + .95, false);
    const hx0 = (it.x + it.ns.w / 2 + .9) * S, hz = -(it.y - it.ew.w / 2 - .9) * S, RED = rgb(0xb3241c); g.flat.cyl(hx0, hz, .13, 0, .55, RED, 6); g.flat.cyl(hx0, hz, .16, .55, .72, RED, 6, .04); g.flat.box(hx0 - .22, hx0 + .22, hz - .06, hz + .06, .36, .48, RED, null);
    const bx0 = (it.x - it.ns.w / 2 - 1.6) * S, bz = -(it.y + it.ew.w / 2 + 1.6) * S; g.flat.cyl(bx0, bz, .3, 0, .95, rgb(0x1f3a2c), 8, .34); }
  if (g.glowPts.length) { const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(g.glowPts, 3)); const pts = new THREE.Points(pg, MAT.glow); pts.renderOrder = 4; grp.add(pts); }
  for (const k of CHK) { const m = g[k].mesh(MAT[CHM[k] || k], NOSH[k]); if (m) { if (k === 'pool') m.renderOrder = 3; if (k === 'lawn') m.receiveShadow = true; grp.add(m); } }
  scene.add(grp); return grp;
}
const FARMATS = [], css = h => '#' + ('00000' + h.toString(16)).slice(-6);
function buildFar(cx, cy) {
  const b = new GB(), i0 = cx * CH / CELL, j0 = cy * CH / CELL, n = CH / CELL, T = 128, cvs = cv(T, T), g2 = cvs.getContext('2d'), k = T / CH, x0 = cx * CH, y0 = cy * CH, trees = [];
  const R = (ax0, ay0, ax1, ay1, col) => { g2.fillStyle = col; g2.fillRect((ax0 - x0) * k, T - (ay1 - y0) * k, Math.max(1, (ax1 - ax0) * k), Math.max(1, (ay1 - ay0) * k)); };
  let any = false;
  for (let i = i0; i < i0 + n; i++) for (let j = j0; j < j0 + n; j++) {
    const o = lot(i, j);
    if (!o) { const x = i * CELL + 4 + hash(i, j, 51) * 17, y = j * CELL + 4 + hash(i, j, 53) * 17; if (hash(i, j, 55) < .34 && x > WB.x0 && inPark(x, y) && !isLake(x + 14, y) && !roadAt(x, y) && !CLEAR.some(r => inRect(r, x, y))) trees.push(x, y, 1.9); continue; }
    if (o.child) continue; any = true; const st = STY[o.st];
    if (o.yard) {
      R(o.yx0, o.yy0, o.yx1, o.yy1, '#5d7a46'); if (o.al === 'e') R(o.yx1 - 2.4, o.yy0, o.yx1, o.yy1, '#7b7973'); else R(o.yx0, o.yy0, o.yx0 + 2.4, o.yy1, '#7b7973');
      if (o.gar) R(o.x0, o.y0, o.x1, o.y1, css(SHING[Math.floor(hash(i, j, 80) * 5)])); if (hash(i, j, 79) < (st.leafy ? .9 : .5)) trees.push(lerp(o.yx0, o.yx1, .5), lerp(o.yy0, o.yy1, .3 + .4 * hash(i, j, 86)), 1.5); continue;
    }
    const rh = ROOFS[Math.floor(hash(i, j, 17) * ROOFS.length)];
    if (st.res) {
      if (!o.shop) R(o.x0, o.y0, o.x1, o.y1, '#5d7a46'); const ins = o.shop ? 0 : st.leafy ? 4 : 1.6, vert = o.rw || o.re;
      R(o.x0 + (vert ? ins : ins * .5), o.y0 + (vert ? ins * .5 : ins), o.x1 - (vert ? ins : ins * .5), o.y1 - (vert ? ins * .5 : ins), css(o.gable ? SHING[Math.floor(hash(i, j, 45) * SHING.length)] : rh));
      if (o.rw === 1) trees.push(o.x0 - 2.7, (o.y0 + o.y1) / 2, 1.7); if (o.re === 1) trees.push(o.x1 + 2.7, (o.y0 + o.y1) / 2, 1.7); if (o.rs === 1) trees.push((o.x0 + o.x1) / 2, o.y0 - 2.7, 1.7); if (o.rn === 1) trees.push((o.x0 + o.x1) / 2, o.y1 + 2.7, 1.7);
    } else R(o.x0, o.y0, o.x1, o.y1, css(rh));
    if (o.h >= 11 && !o.gable) { const c = rgb(o.col), l = (c[0] + c[1] + c[2]) / 3, cc = [(c[0] * .6 + l * .4) * .8 + .02, (c[1] * .6 + l * .4) * .8 + .03, (c[2] * .6 + l * .4) * .8 + .04], rc = rgb(rh); b.box(o.x0 * S, o.x1 * S, -o.y1 * S, -o.y0 * S, 0, o.h, cc, b, [rc[0] * 1.5, rc[1] * 1.5, rc[2] * 1.5]); }
  }
  if (!any && !trees.length) return null;
  for (let q = 0; q < trees.length; q += 3) { g2.fillStyle = hash(q, cx, cy) < .5 ? '#2f5229' : '#3a6230'; g2.beginPath(); g2.arc((trees[q] - x0) * k, T - (trees[q + 1] - y0) * k, trees[q + 2], 0, 7); g2.fill(); }
  const grp = new THREE.Group(), tex = new THREE.CanvasTexture(cvs); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
  const fm = new THREE.MeshLambertMaterial({ map: tex, alphaTest: .5 }); FARMATS.push(fm);
  const q = new THREE.Mesh(new THREE.PlaneGeometry(CH * S, CH * S), fm); q.rotation.x = -Math.PI / 2; q.position.set((x0 + CH / 2) * S, .095, -(y0 + CH / 2) * S); q.updateMatrix(); q.matrixAutoUpdate = false; grp.add(q);
  const m = b.mesh(MAT.far, true); if (m) grp.add(m); scene.add(grp); return grp;
}
const CX0 = Math.floor(WB.x0 / CH), CX1 = Math.floor((WB.x1 - 1) / CH), CY0 = Math.floor(WB.y0 / CH), CY1 = Math.floor((WB.y1 - 1) / CH);
function updateChunks(px, pz, budget) {
  const pcx = Math.floor(px / S / CH), pcy = Math.floor(-pz / S / CH); let built = 0;
  for (let r = 0; r <= RF; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const cx = pcx + dx, cy = pcy + dy; if (cx < CX0 || cx > CX1 || cy < CY0 || cy > CY1) continue;
    const k = cx + ',' + cy; let c = CHUNKS.get(k); if (!c) { c = { cx, cy, near: null, far: undefined }; CHUNKS.set(k, c); }
    const near = r <= RN;
    if (near && !c.near && built < budget) { c.near = buildChunk(cx, cy); built++; }
    if (!near && c.far === undefined && built < budget) { c.far = buildFar(cx, cy); built += .34; }
  }
  for (const c of CHUNKS.values()) {
    const d = Math.max(Math.abs(c.cx - pcx), Math.abs(c.cy - pcy));
    if (c.near && d > RN + 2) { c.near.traverse(m => { if (m.geometry) m.geometry.dispose(); }); scene.remove(c.near); c.near = null; }
    if (c.near) c.near.visible = d <= RN;
    if (c.far) c.far.visible = d <= RF && !(d <= RN && c.near);
  }
  return built;
}

/* ---------- static ground, water, parks, roads ---------- */
function strip(g, x0, y0, x1, y1, w, Y, col, tile, off) {
  let A0 = x0 * S, B0 = -y0 * S, A1 = x1 * S, B1 = -y1 * S, dx = A1 - A0, dz = B1 - B0; const len = Math.hypot(dx, dz); if (len < .01) return; dx /= len; dz /= len;
  if (off) { A0 += -dz * off * S; A1 += -dz * off * S; B0 += dx * off * S; B1 += dx * off * S; }
  const hx = -dz * w * S / 2, hz = dx * w * S / 2;
  g.quad([A0 - hx, Y, B0 - hz], [A0 + hx, Y, B0 + hz], [A1 + hx, Y, B1 + hz], [A1 - hx, Y, B1 - hz], [0, 1, 0], 0, 0, 1, len / (tile || 12), col);
}
function shapeMesh(pts, mat, Y) {
  const sh = new THREE.Shape(); pts.forEach((p, k) => k ? sh.lineTo(p[0] * S, p[1] * S) : sh.moveTo(p[0] * S, p[1] * S));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), mat); m.rotation.x = -Math.PI / 2; m.position.y = Y; m.updateMatrix(); m.matrixAutoUpdate = false; m.receiveShadow = true; scene.add(m); return m;
}
const rectPts = r => [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];
const WHITE = [1, 1, 1];
const WL = -1.5;   // water level: the lake and river sit below street level behind seawalls
function offPoly(p, d) { const out = []; for (let k = 0; k < p.length; k++) { const a = p[Math.max(0, k - 1)], b = p[Math.min(p.length - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; out.push([p[k][0] + dy / l * d, p[k][1] - dx / l * d]); } return out; }
function buildGround() {
  const S0 = WB.y0 - 60, N0 = WB.y1 + 60, W0 = WB.x0 - 60;
  const shoreUp = (ya, yb) => { const pts = [[shoreX(ya), ya]]; for (const s of SHORE) if (s[0] > ya && s[0] < yb) pts.push([s[1], s[0]]); pts.push([shoreX(yb), yb]); return pts; };
  const nb = RIVERS[2].P.p, ne = offPoly(nb, 16), sw = offPoly(nb, -16), neL = ne[ne.length - 1], swL = sw[sw.length - 1];   // the North Branch and the channel run up to Wilmette Harbor
  // the river splits the land into three plates
  shapeMesh([[-432, S0], [shoreX(WB.y0), S0]].concat(shoreUp(WB.y0, 322)).concat([[-432, 322]]), MAT.ground, 0);
  shapeMesh([[-432, 358]].concat(shoreUp(358, neL[1])).concat(ne.slice(1).reverse()), MAT.ground, 0);
  shapeMesh([[-468, S0], [-468, 330]].concat(sw).concat(shoreUp(swL[1], WB.y1)).concat([[shoreX(WB.y1), N0], [W0, N0], [W0, S0]]), MAT.ground, 0);
  // muted city fabric beyond the playable edge
  const oc = cv(1024, 1024), og = oc.getContext('2d'); og.fillStyle = '#5c6650'; og.fillRect(0, 0, 1024, 1024);
  for (let by = 0; by < 1024; by += 128) for (let bx2 = 0; bx2 < 1024; bx2 += 256) {   // a block: lawns, two rows of roofs backing onto an alley, tree canopy
    const ind = rnd() < .05; og.fillStyle = ind ? '#77756f' : ['#55683f', '#4f623d', '#5a6a48'][Math.floor(rnd() * 3)]; og.fillRect(bx2 + 10, by + 8, 236, 112); og.fillStyle = '#77756f'; og.fillRect(bx2 + 10, by + 62, 236, 4);
    if (ind) { for (let k = 0; k < 3; k++) { og.fillStyle = ['#8f8d86', '#77756f', '#5a5a5e', '#857d72'][Math.floor(rnd() * 4)]; og.fillRect(bx2 + 16 + k * 78, by + 14, 60 + rnd() * 12, 96 * (.5 + rnd() * .5)); } continue; }
    for (const ry of [by + 22, by + 76]) for (let x = bx2 + 14; x < bx2 + 236; x += 11 + rnd() * 5) { og.fillStyle = ['#4a4744', '#5a5f66', '#6a5a4c', '#3d4247', '#8a8780', '#5a4a3e', '#a39f96', '#7a4a3a'][Math.floor(rnd() * 8)]; og.fillRect(x, ry + rnd() * 5, 8 + rnd() * 3, 14 + rnd() * 10); }
    for (let k = 0; k < 70; k++) { const r = 3.5 + rnd() * 5; og.fillStyle = ['rgba(38,70,34,.9)', 'rgba(52,86,40,.9)', 'rgba(44,78,30,.85)'][Math.floor(rnd() * 3)]; og.beginPath(); og.arc(bx2 + 12 + rnd() * 232, by + (rnd() < .5 ? 10 + rnd() * 8 : rnd() < .5 ? 110 + rnd() * 8 : 44 + rnd() * 40), r, 0, 7); og.fill(); }
  }
  og.fillStyle = '#5c5d60'; for (let k = 0; k < 1024; k += 128) og.fillRect(0, k - 4, 1024, 9); for (let k = 0; k < 1024; k += 256) og.fillRect(k - 5, 0, 11, 1024); og.fillStyle = '#4e4f52'; og.fillRect(0, 508, 1024, 14); og.fillRect(506, 0, 14, 1024);
  const ot = ctex(oc, true); ot.repeat.set(1 / 640, 1 / 640); ot.anisotropy = 8; MAT.outer = photo(new THREE.MeshStandardMaterial({ map: ot, roughness: 1 }), 'g');
  shapeMesh([[-16000, -12000], [W0, -12000], [W0, 18000], [-16000, 18000]], MAT.outer, -.04); shapeMesh([[W0, -12000], [shoreX(WB.y0), -12000], [shoreX(WB.y0), S0], [W0, S0]], MAT.outer, -.04); shapeMesh([[W0, N0], [shoreX(WB.y1), N0], [shoreX(WB.y1) - 700, N0 + 3200], [W0, N0 + 3200]], MAT.outer, -.04);
  const w = new THREE.Mesh(new THREE.PlaneGeometry(26000, 30000), MAT.lake); w.rotation.x = -Math.PI / 2; w.position.set(1500, WL, -2400); scene.add(w);
  LANDX.forEach((r, k) => shapeMesh(rectPts(r), k === 0 || k === 1 ? MAT.ground : MAT.park, k < 2 ? 0 : .02));
  const rg = new GB();
  for (const R of RIVERS) { const p = R.P.p; for (let k = 1; k < p.length; k++) strip(rg, p[k - 1][0], p[k - 1][1], p[k][0], p[k][1], R.hw * 2 + 3, WL + .03, WHITE); for (const q of p) { const c = new THREE.Mesh(new THREE.CircleGeometry((R.hw + 1.5) * S, 16), MAT.river); c.rotation.x = -Math.PI / 2; c.position.set(q[0] * S, WL + .031, -q[1] * S); scene.add(c); } }
  scene.add(rg.mesh(MAT.river, true));
  // seawalls and river walls
  MAT.wall = photo(noiseMat('#b9b4a8', 4, { a: .14, m: { side: THREE.DoubleSide } }), 'g'); const wg = new GB(), bot = WL - .6;
  const wall = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * S; wg.quad([a[0] * S, bot, -a[1] * S], [b[0] * S, bot, -b[1] * S], [b[0] * S, .02, -b[1] * S], [a[0] * S, .02, -a[1] * S], [.7, .3, 0], 0, 0, l / 4, .5, WHITE); }, run = pts => { for (let k = 1; k < pts.length; k++) wall(pts[k - 1], pts[k]); };
  for (let y = WB.y0; y < WB.y1; y += 25) { if ((y >= 300 && y < 375) || (y >= 10625 && y < 10675) || BEACHES.some(b => y >= b[0] - 12 && y < b[1])) continue; wall([shoreX(y), y], [shoreX(y + 25), y + 25]); }
  run([[-432, WB.y0 - 60], [-432, 322], [shoreX(322), 322]]); run([[-432, 358], [shoreX(358), 358]]); run([[-468, WB.y0 - 60], [-468, 330]].concat(sw)); run([[-432, 358]].concat(ne.slice(1)));
  for (const r of LANDX) run(rectPts(r).concat([[r.x0, r.y0]]));
  scene.add(wg.mesh(MAT.wall));
  const lp = []; for (let y = 1600; y <= 5700; y += 50) lp.push([lpWest(y), y]); for (let y = 5700; y >= 1600; y -= 50) lp.push([shoreX(y), y]);
  shapeMesh(lp, MAT.park, .08);
  for (const p of PARKS) { const ex = y => Math.min(p.x1, shoreX(y) - 1), pts = [[p.x0, p.y0]]; for (let y = p.y0; y < p.y1; y += 50) pts.push([ex(y), y]); pts.push([ex(p.y1), p.y1], [p.x0, p.y1]); shapeMesh(pts, MAT.park, .08); }
  // beaches slope down into the water
  const bg = new GB();
  for (const b of BEACHES) for (let y = b[0]; y < b[1]; y += 15) { const y2 = Math.min(b[1], y + 15), a = shoreX(y), c = shoreX(y2); bg.quad([(a - 26) * S, .09, -y * S], [(a + 9) * S, WL - .25, -y * S], [(c + 9) * S, WL - .25, -y2 * S], [(c - 26) * S, .09, -y2 * S], [.1, 1, 0], 0, 0, 5, 2, WHITE); }
  bg.quad([-430 * S, .09, -4452 * S], [-180 * S, .09, -4452 * S], [-180 * S, WL - .25, -4484 * S], [-430 * S, WL - .25, -4484 * S], [0, 1, -.1], 0, 0, 30, 4, WHITE);
  const bm = bg.mesh(MAT.sand, true); bm.receiveShadow = true; scene.add(bm);
}
function buildRoads() {
  const loc = new GB(), maj = new GB(), ex = new GB(), pat = new GB(), curb = new GB(), lampG = { flat: curb, lamp: new GB(), pool: new GB(), glowPts: [] }, CURB = rgb(0xa9a69e);
  for (const axis of ['ns', 'ew']) for (const l of LINES[axis]) for (const s of l.segs) {
    const g = l.exp ? ex : l.major ? maj : loc, Y = (l.exp ? .11 : l.major ? .10 : .05) + (axis === 'ew' ? .006 : 0);
    if (axis === 'ns') strip(g, l.c, s[0], l.c, s[1], l.w, Y, WHITE, l.exp ? 16 : 12); else strip(g, s[0], l.c, s[1], l.c, l.w, Y, WHITE, l.exp ? 16 : 12);
    // raised curbs, broken at every cross street
    let cur = s[0]; const ends = l.cross.filter(c => c.t > s[0] && c.t < s[1]).map(c => [c.t - c.other.w / 2 - 4, c.t + c.other.w / 2 + 4]).concat([[s[1], s[1]]]);
    for (const e of ends) { if (e[0] - cur > 3) for (const sd of [-1, 1]) { const o = sd * (l.w / 2 + .22); if (axis === 'ns') strip(curb, l.c + o, cur, l.c + o, e[0], .42, .2, CURB); else strip(curb, cur, l.c + o, e[0], l.c + o, .42, .2, CURB); } cur = e[1]; }
  }
  for (const d of DIAG) {
    for (let k = 1; k < d.p.length; k++) strip(d.exp ? ex : maj, d.p[k - 1][0], d.p[k - 1][1], d.p[k][0], d.p[k][1], d.w, d.exp ? .125 + k * .0004 : .118 + k * .0004, WHITE, d.exp ? 16 : 12);
    const P = mkPath(d.p.map(q => [q[0], q[1], 0])), o = {}; for (let s = 20, k = 0; s < P.len; s += 42, k++) { pathAt(P, s, o); const sd = k % 2 ? 1 : -1, rx = -o.tz * sd, rz = o.tx * sd, off = d.w * S / 2 + 1.1; addLamp(lampG, o.x + rx * off, o.z + rz * off, -rx, -rz); }
  }
  // bridge decks wherever a road crosses the river
  const DECK = 0x57524c, TRUSS = 0x6e2a2a;
  const deck = (ax, ay, bx2, by, w, major) => { const X = (ax + bx2) / 2 * S, Zw = -(ay + by) / 2 * S, len = Math.hypot(bx2 - ax, by - ay) * S + 5, ry = Math.atan2(bx2 - ax, -(by - ay)); addMesh(new THREE.BoxGeometry(w * S + 3.4, 1.15, len), DECK, X, -.56, Zw, ry); for (const sd of [-1, 1]) { const ox = Math.cos(ry) * sd * (w * S / 2 + 1.5), oz = -Math.sin(ry) * sd * (w * S / 2 + 1.5); addMesh(new THREE.BoxGeometry(.3, major ? 1.25 : 1.05, len), major ? TRUSS : 0x3a3f44, X + ox, major ? .7 : .6, Zw + oz, ry); if (major) for (let q = -1; q <= 1; q += 2) addMesh(new THREE.BoxGeometry(2.6, 6, 2.6), 0xcfc4b0, X + ox * 1.25 + Math.sin(ry) * q * (len / 2 + 1), 3, Zw + oz * 1.25 + Math.cos(ry) * q * (len / 2 + 1), ry); } };
  const scan = (pt, n, w, major) => { let st = -1; for (let k = 0; k <= n; k++) { const p = pt(k), wet = k < n && isRiver(p[0], p[1]); if (wet && st < 0) st = k; if (!wet && st >= 0) { const a = pt(st), b = pt(k - 1); if (k - 1 > st) deck(a[0], a[1], b[0], b[1], w, major); st = -1; } } };
  for (const axis of ['ns', 'ew']) for (const l of LINES[axis]) for (const s of l.segs) scan(k => axis === 'ns' ? [l.c, s[0] + k * 3] : [s[0] + k * 3, l.c], Math.floor((s[1] - s[0]) / 3), l.w, l.major);
  for (const d of DIAG) for (let k = 1; k < d.p.length; k++) { const a = d.p[k - 1], b = d.p[k], n = Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); scan(q => [lerp(a[0], b[0], q / n), lerp(a[1], b[1], q / n)], n, d.w, true); }
  // planted median on Michigan Avenue, bus shelters on the main streets
  const sg = { flat: curb, crown: new GB(), cglass: new GB() }, PL = rgb(0x9a968c), SOIL = rgb(0x3f6f35), SH = rgb(0x30343a), mich = LMAP.ns[100][0];
  for (let t = -1150, k = 0; t < 990; t += 16, k++) { if (!segOf(mich, t) || mich.cross.some(c => Math.abs(c.t - t) < c.other.w / 2 + 12) || isRiver(100, t)) continue; const X = 100 * S, Zw = -t * S; curb.box(X - .75, X + .75, Zw - 4.6, Zw + 4.6, 0, .6, PL, curb, SOIL); if (k % 2) addTree(sg, X, Zw, 6.5, k, 7); else for (const dz of [-2.5, 0, 2.5]) curb.cyl(X, Zw + dz, .55, .6, 1.15, rgb([0xd9486a, 0xe9c46a, 0x9a4fd0][k % 3]), 6, .2); addColl(X - .75, X + .75, Zw - 4.6, Zw + 4.6); }
  for (const it of INTERS) { if (!it.ns.major || !it.sig || it.ns.exp || hash(it.x, it.y, 97) > .55) continue; const sd = hash(it.x, it.y, 98) < .5 ? 1 : -1, X = (it.x + sd * (it.ns.w / 2 + 2.6)) * S, Zw = -(it.y + sd * (it.ew.w / 2 + 14)) * S;
    curb.box(X - .9, X + .9, Zw - 1.9, Zw + 1.9, 2.35, 2.45, SH, curb, SH); for (const dz of [-1.8, 1.8]) curb.box(X + sd * .8 - .04, X + sd * .8 + .04, Zw + dz - .04, Zw + dz + .04, 0, 2.35, SH, null); sg.cglass.box(X + sd * .82, X + sd * .88, Zw - 1.8, Zw + 1.8, .3, 2.2, WHITE, null); curb.box(X + sd * .2, X + sd * .65, Zw - 1.3, Zw + 1.3, .42, .5, rgb(0x6a5a48), null); }
  for (const [g2, m] of [[sg.crown, MAT.crown], [sg.cglass, MAT.cglass]]) { const me = g2.mesh(m); if (me) scene.add(me); }
  for (const it of INTERS) { if (it.ns.exp || it.ew.exp) continue; const a = it.ns.w / 2, b = it.ew.w / 2, Y = .13; pat.quad([(it.x - a) * S, Y, -(it.y - b) * S], [(it.x + a) * S, Y, -(it.y - b) * S], [(it.x + a) * S, Y, -(it.y + b) * S], [(it.x - a) * S, Y, -(it.y + b) * S], [0, 1, 0], 0, 0, 1, 1, WHITE); }
  for (const [g, m, ns] of [[loc, MAT.rLocal, 1], [maj, MAT.rMajor, 1], [ex, MAT.rExp, 1], [pat, MAT.rPatch, 1], [curb, MAT.flat, 0], [lampG.lamp, MAT.lamp, 1], [lampG.pool, MAT.pool, 1]]) { const me = g.mesh(m, !!ns); if (me) { if (ns) me.receiveShadow = m !== MAT.pool && m !== MAT.lamp; if (m === MAT.pool) me.renderOrder = 3; scene.add(me); } }
  { const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(lampG.glowPts, 3)); const pts = new THREE.Points(pg, MAT.glow); pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts); }
  const sig = INTERS.filter(i => i.sig), n = sig.length * 2, ub = new THREE.BoxGeometry(1, 1, 1), IMm = (geo, mat, c) => { const m = new THREE.InstancedMesh(geo, mat, c); m.frustumCulled = false; scene.add(m); return m; };
  const poles = IMm(new THREE.CylinderGeometry(.11, .15, 6.6, 6), pm(0x2b2e33), n), arms = IMm(ub, pm(0x2b2e33), n * 2), hous = IMm(ub, pm(0x15171a), n * 4), hn = IMm(ub, MAT.sigNS, n * 2), he = IMm(ub, MAT.sigEW, n * 2);
  const m4 = new THREE.Matrix4(), put = (im, k, x, y, z, sx, sy, sz) => { m4.makeScale(sx, sy, sz); m4.setPosition(x, y, z); im.setMatrixAt(k, m4); }; let k = 0;
  for (const it of sig) for (const q of [1, -1]) {
    const X = (it.x + q * (it.ns.w / 2 + 1.2)) * S, Zw = -(it.y + q * (it.ew.w / 2 + 1.2)) * S, La = it.ns.w * S * .6, Lb = it.ew.w * S * .6;
    m4.makeTranslation(X, 3.3, Zw); poles.setMatrixAt(k, m4);
    put(arms, k * 2, X - q * La / 2, 6.3, Zw, La, .13, .13); put(arms, k * 2 + 1, X, 6.3, Zw + q * Lb / 2, .13, .13, Lb);
    put(hous, k * 4, X, 4.6, Zw - q * .45, .46, 1.25, .4); put(hn, k * 2, X, 4.6, Zw - q * .45, .28, .32, .46);
    put(hous, k * 4 + 1, X - q * .45, 4.6, Zw, .4, 1.25, .46); put(he, k * 2, X - q * .45, 4.6, Zw, .46, .32, .28);
    put(hous, k * 4 + 2, X - q * La, 5.7, Zw, .46, 1.25, .4); put(hn, k * 2 + 1, X - q * La, 5.7, Zw, .28, .32, .46);
    put(hous, k * 4 + 3, X, 5.7, Zw + q * Lb, .4, 1.25, .46); put(he, k * 2 + 1, X, 5.7, Zw + q * Lb, .46, .32, .28); k++;
  }
}

/* ---------- transit structures ---------- */
function mkPath(pts) {
  const P = { x: [], y: [], z: [], cum: [0], len: 0 };
  for (const q of pts) { P.x.push(q[0] * S); P.z.push(-q[1] * S); P.y.push(q[2] || 0); }
  for (let k = 1; k < pts.length; k++) P.cum.push(P.cum[k - 1] + Math.hypot(P.x[k] - P.x[k - 1], P.z[k] - P.z[k - 1]));
  P.len = P.cum[P.cum.length - 1]; return P;
}
function pathAt(P, s, o) {
  s = clamp(s, 0, P.len); let k = 1; while (k < P.cum.length - 1 && P.cum[k] < s) k++;
  const l = P.cum[k] - P.cum[k - 1] || 1, t = (s - P.cum[k - 1]) / l, dx = P.x[k] - P.x[k - 1], dz = P.z[k] - P.z[k - 1], dl = Math.hypot(dx, dz) || 1;
  o.x = lerp(P.x[k - 1], P.x[k], t); o.y = lerp(P.y[k - 1], P.y[k], t); o.z = lerp(P.z[k - 1], P.z[k], t); o.tx = dx / dl; o.tz = dz / dl; return o;
}
function nearestOnPath(P, X, Zw) {
  let best = { d: 1e9, s: 0, all: [] };
  for (let k = 1; k < P.x.length; k++) {
    const ax = P.x[k - 1], az = P.z[k - 1], dx = P.x[k] - ax, dz = P.z[k] - az, l2 = dx * dx + dz * dz || 1, t = clamp(((X - ax) * dx + (Zw - az) * dz) / l2, 0, 1), d = Math.hypot(ax + dx * t - X, az + dz * t - Zw), s = P.cum[k - 1] + t * Math.sqrt(l2);
    if (d < 14) best.all.push(s); if (d < best.d) { best.d = d; best.s = s; }
  }
  return best;
}
function buildTransit() {
  const tun = cv(64, 64), tg = tun.getContext('2d'); tg.fillStyle = '#1d2024'; tg.fillRect(0, 0, 64, 64); tg.fillStyle = '#e9dfb8'; tg.fillRect(4, 40, 22, 5); tg.fillStyle = '#3a3f46'; tg.fillRect(0, 12, 64, 3);
  const cols = [], ties = [];
  for (const T of TRANSIT) {
    const fwd = T.pts.concat(T.loopPts || []), back = T.pts.slice(0, -1).reverse();
    T.P = mkPath(fwd); T.C = mkPath(fwd.concat(back));
    for (let k = 1; k < fwd.length; k++) {
      const a = fwd[k - 1], b = fwd[k], X = (a[0] + b[0]) / 2 * S, Zw = -(a[1] + b[1]) / 2 * S, len = Math.hypot(b[0] - a[0], b[1] - a[1]) * S, ry = Math.atan2((b[0] - a[0]), -(b[1] - a[1]));
      if (a[2] > 0 && b[2] > 0) {
        const wd = T.heavy ? 9 : 8; addMesh(new THREE.BoxGeometry(wd, .7, len + wd * .6), T.heavy ? pm(0x8f8a80) : MAT.steel, X, a[2] - .55, Zw, ry);
        for (const sd of [-1, 1]) for (const q of [-.72, .72]) addMesh(new THREE.BoxGeometry(.12, .16, len + wd * .6), pm(0x9a9a98, { roughness: .35, metalness: .9 }), X + Math.cos(ry) * (sd * 1.9 + q), a[2] - .12, Zw - Math.sin(ry) * (sd * 1.9 + q), ry);
        for (const sd of [-1, 1]) addMesh(new THREE.BoxGeometry(.1, 1, len + wd * .6), MAT.steel, X + Math.cos(ry) * sd * (wd / 2 - .05), a[2] + .2, Zw - Math.sin(ry) * sd * (wd / 2 - .05), ry);
        const nn = Math.floor(len / 15);
        for (let q = 0; q <= nn; q++) { const t = (q + .5) / (nn + 1), px = lerp(a[0], b[0], t) * S, pz = -lerp(a[1], b[1], t) * S, nx = Math.cos(ry), nz = -Math.sin(ry); for (const sd of [-1, 1]) cols.push([px + nx * sd * 3.3, pz + nz * sd * 3.3, a[2] - .9, T.heavy]); ties.push([px, a[2] - 1.15, pz, ry]); }
      } else if (a[2] < 0 && b[2] < 0) {
        const tt = ctex(tun, true); tt.repeat.set(len / 9, 1);
        const me = addMesh(new THREE.BoxGeometry(len + 9.5, 6.2, 9.5), new THREE.MeshBasicMaterial({ map: tt, side: THREE.BackSide }), X, a[2] + 1.9, Zw, ry - Math.PI / 2); me.castShadow = me.receiveShadow = false;
      }
    }
    T.stations = T.st.map(q => {
      const X = q[1] * S, Zw = -q[2] * S, np = nearestOnPath(T.P, X, Zw), o = pathAt(T.P, np.s, {}), rx = -o.tz, rz = o.tx;
      const st = { n: q[0], x: q[1], y: q[2], X: o.x, Z: o.z, Y: o.y, line: T, gx: o.x + rx * 9.5, gz: o.z + rz * 9.5 };
      const ry = Math.atan2(o.tx, o.tz);
      if (o.y > 0) {
        for (const sd of [-1, 1]) { addMesh(new THREE.BoxGeometry(2.6, .5, 40), 0x9b8a6c, o.x + rx * sd * 5.4, o.y - .1, o.z + rz * sd * 5.4, ry); addMesh(new THREE.BoxGeometry(.12, 1.1, 40), MAT.steel, o.x + rx * sd * 6.7, o.y + .7, o.z + rz * sd * 6.7, ry); }
        addMesh(new THREE.BoxGeometry(14, .3, 30), 0x39424a, o.x, o.y + 5.2, o.z, ry);
        const stair = addMesh(new THREE.BoxGeometry(1.6, .4, o.y * 1.6), 0x5a646b, st.gx - rx * 2.2 + o.tx * o.y * .6, o.y / 2, st.gz - rz * 2.2 + o.tz * o.y * .6, ry); stair.rotation.order = 'YXZ'; stair.rotation.x = Math.atan2(o.y, o.y * 1.25); stair.updateMatrix();
      }
      bx(st.gx, st.gz, 2.2, 3, 2.2, 0x2a3138); bx(st.gx, st.gz, 2.6, .7, 2.6, T.col, 3);
      label(q[0] + ' · ' + T.n, st.gx, 5.2, st.gz, 1.5, T.css).userData.near = 160;
      return st;
    });
    T.stops = []; T.stations.forEach(st => { for (const s of nearestOnPath(T.C, st.X, st.Z).all) if (!T.stops.some(q => q.st === st && Math.abs(q.s - s) < 40)) T.stops.push({ s, st }); });
    T.stops.sort((a, b) => a.s - b.s);
  }
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler();
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, 1, .5), MAT.steel, cols.length);
  cols.forEach((c, k) => { m4.makeScale(c[3] ? 2.4 : 1, c[2], c[3] ? 2.4 : 1); m4.setPosition(c[0], c[2] / 2, c[1]); im.setMatrixAt(k, m4); }); im.frustumCulled = false; im.castShadow = true; scene.add(im);
  const tm = new THREE.InstancedMesh(new THREE.BoxGeometry(7.4, .5, .6), MAT.steel, ties.length);
  ties.forEach((c, k) => { e4.set(0, c[3], 0); q4.setFromEuler(e4); m4.compose(new THREE.Vector3(c[0], c[1], c[2]), q4, new THREE.Vector3(1, 1, 1)); tm.setMatrixAt(k, m4); }); tm.frustumCulled = false; scene.add(tm);
}
