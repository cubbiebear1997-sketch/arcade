'use strict';
/* ============================================================
   AMERICAN REAL ESTATE EMPIRE — isometric city renderer
   Tile (x,y) top corner at screen ((x-y)*32, (x+y)*16).
   Sprites are drawn with the tile centre at (0,0) and cached per property.
   ============================================================ */
const FH = 7, SPR_S = 1.6, TOPM = 900;

/* ---------- colour & geometry helpers ---------- */
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mixHex(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
function shade(h, a) { return a >= 0 ? mixHex(h, '#ffffff', a) : mixHex(h, '#000000', -a); }
const P = (x, y) => ({ x: (x - y) * 32, y: (x + y) * 16 });         // tile-local -> screen
/* ---------- map rotation (0..3 quarter turns) ----------
   Everything that turns tile coords into screen coords goes through these, so the whole city turns together. */
let ROT = 0;
function rT(x, y) { switch (ROT) { case 1: return [N - 1 - y, x]; case 2: return [N - 1 - x, N - 1 - y]; case 3: return [y, N - 1 - x]; default: return [x, y]; } }   // tile -> rotated tile
function iT(a, b) { switch (ROT) { case 1: return [b, N - 1 - a]; case 2: return [N - 1 - a, N - 1 - b]; case 3: return [N - 1 - b, a]; default: return [a, b]; } }   // rotated tile -> tile
function rC(u, v, M = N) { switch (ROT) { case 1: return [M - v, u]; case 2: return [M - u, M - v]; case 3: return [v, M - u]; default: return [u, v]; } }          // continuous point
function iC(a, b) { switch (ROT) { case 1: return [b, N - a]; case 2: return [N - a, N - b]; case 3: return [N - b, a]; default: return [a, b]; } }
function scr(u, v) { const [a, b] = rC(u, v); return { x: (a - b) * 32, y: (a + b) * 16 }; }                 // continuous map point -> screen
function tileTop(x, y) { const [a, b] = rT(x, y); return { x: (a - b) * 32, y: (a + b) * 16 }; }
function QL(cx, cy, u0, v0) { const [u, v] = rC(u0, v0, 1); return { x: cx + (u - v) * 32, y: cy + (u + v) * 16 }; }   // tile-local point, rotated
function isBigP(p) { return !!p && (p.size === 2 || p.type === 'stadium' || (p.build && p.build.type === 'stadium')); }
function bigFront(p) { let mx = -1, my = -1; for (const [dx, dy] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) { const [a, b] = rT(p.x + dx, p.y + dy); if (a > mx) mx = a; if (b > my) my = b; } return [mx, my]; }
function propCenter(p) { return isBigP(p) ? scr(p.x, p.y) : scr(p.x + .5, p.y + .5); }
const up = (p, h) => ({ x: p.x, y: p.y - h });
const lerpP = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
function poly(c, pts, fill, stroke, lw) {
  c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || .6; c.stroke(); }
}
function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }

/* isometric box on a rectangular footprint (tile-local coords, tile spans -.5..+.5) */
function ibox(c, x0, y0, x1, y1, z0, h, col, o = {}) {
  const T = up(P(x0, y0), z0), Rt = up(P(x1, y0), z0), B = up(P(x1, y1), z0), L = up(P(x0, y1), z0);
  const e = o.edge || 'rgba(0,0,0,.28)';
  poly(c, [L, B, up(B, h), up(L, h)], shade(col, .05), e);          // left (lit) face
  poly(c, [B, Rt, up(Rt, h), up(B, h)], shade(col, -.22), e);       // right (shadow) face
  poly(c, [up(T, h), up(Rt, h), up(B, h), up(L, h)], o.roof || shade(col, -.08), e);
  return { L, B, R: Rt, T, h, top: up(lerpP(T, B, .5), h) };
}
/* window grid on a face from A to Bp (bottom points) */
function winFace(c, A, Bp, z0, floors, fh, cols, col, o = {}) {
  const u0p = o.u0 || .22, u1p = o.u1 || .78, hp = o.hp || .5, off = o.off || .25;
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i < cols; i++) {
      const a = lerpP(A, Bp, (i + u0p) / cols), b = lerpP(A, Bp, (i + u1p) / cols);
      const zb = z0 + f * fh + fh * off, zt = zb + fh * hp;
      poly(c, [up(a, zb), up(b, zb), up(b, zt), up(a, zt)], typeof col === 'function' ? col(f, i) : col);
    }
  }
}
function bands(c, A, Bp, z0, floors, fh, col, hp = .6) {
  for (let f = 0; f < floors; f++) {
    const zb = z0 + f * fh + fh * .2, zt = zb + fh * hp;
    poly(c, [up(A, zb), up(Bp, zb), up(Bp, zt), up(A, zt)], typeof col === 'function' ? col(f) : col);
  }
}
let SNOW = false;
const SNOW_CITIES = new Set(['chi', 'ny', 'bos', 'den', 'phl', 'dc']);
function isSnowy(city) { return SNOW_CITIES.has(city) && G && [11, 0, 1].includes(((G.t || 0) % 12 + 12) % 12); }
function tree(c, x, y, s, col) {
  const p = P(x, y); col = col || '#3f7a35';
  c.fillStyle = 'rgba(10,20,10,.25)'; c.beginPath(); c.ellipse(p.x + 2.5 * s, p.y + .5, 4.6 * s, 2 * s, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#5a4128'; c.lineWidth = 1.3 * Math.max(.7, s); c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, p.y - 5 * s); c.stroke();
  c.fillStyle = shade(col, -.18); c.beginPath(); c.arc(p.x + .8 * s, p.y - 7.2 * s, 4.7 * s, 0, Math.PI * 2); c.fill();
  c.fillStyle = col; c.beginPath(); c.arc(p.x - .4 * s, p.y - 8.6 * s, 4.1 * s, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(p.x + 2.2 * s, p.y - 9.6 * s, 2.6 * s, 0, Math.PI * 2); c.fill();
  c.fillStyle = SNOW ? 'rgba(250,252,255,.9)' : 'rgba(255,255,210,.18)'; c.beginPath(); c.arc(p.x - 1.2 * s, p.y - (SNOW ? 11.2 : 10.4) * s, (SNOW ? 3 : 2) * s, 0, Math.PI * 2); c.fill();
}
function palm(c, x, y, s) {
  const p = P(x, y);
  c.strokeStyle = '#7a5a36'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(p.x + 2, p.y - 7 * s, p.x + 1, p.y - 13 * s); c.stroke();
  c.strokeStyle = '#2f8a4a'; c.lineWidth = 1.6;
  for (let a = 0; a < 6; a++) { const ang = a / 6 * Math.PI * 2; c.beginPath(); c.moveTo(p.x + 1, p.y - 13 * s); c.quadraticCurveTo(p.x + 1 + Math.cos(ang) * 4, p.y - 15 * s, p.x + 1 + Math.cos(ang) * 7 * s, p.y - 11 * s + Math.sin(ang) * 2); c.stroke(); }
}
function pool(c, x0, y0, x1, y1) { poly(c, [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], '#5fc4e0', '#e8e2d2', 1); }
function acUnits(c, top, n, r) {
  for (let i = 0; i < n; i++) {
    const dx = (r() - .5) * 18, dy = (r() - .5) * 6;
    const b = { x: top.x + dx, y: top.y + dy };
    poly(c, [b, { x: b.x + 4, y: b.y + 2 }, { x: b.x + 4, y: b.y - 2 }, { x: b.x, y: b.y - 4 }], '#9aa3a8', 'rgba(0,0,0,.3)');
    poly(c, [b, { x: b.x - 3, y: b.y - 1.5 }, { x: b.x - 3, y: b.y - 5.5 }, { x: b.x, y: b.y - 4 }], '#c3cace', 'rgba(0,0,0,.3)');
  }
}
function waterTower(c, top) {
  const x = top.x - 5, y = top.y - 2;
  c.strokeStyle = '#4a3a2a'; c.lineWidth = .8;
  [[-3, 0], [3, 0], [0, 2]].forEach(([dx, dy]) => { c.beginPath(); c.moveTo(x + dx, y + dy); c.lineTo(x + dx * .7, y - 6); c.stroke(); });
  c.fillStyle = '#8a5f3c'; c.fillRect(x - 4, y - 13, 8, 7);
  c.fillStyle = '#a5754c'; c.beginPath(); c.ellipse(x, y - 6, 4, 1.6, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#5c3f28'; c.beginPath(); c.moveTo(x - 4.5, y - 13); c.lineTo(x, y - 17); c.lineTo(x + 4.5, y - 13); c.closePath(); c.fill();
}

/* ---------- property geometry ---------- */
function floorsOf(type, units, v) {
  switch (type) {
    case 'sfh': return v > .5 ? 2 : 1; case 'duplex': return 2; case 'walkup': case 'smallapt': return units > 9 ? 4 : 3;
    case 'vacation': return 2; case 'storefront': return 2; case 'condo': return clamp(Math.round(units / 4) + 1, 4, 13);
    case 'motel': return 2; case 'strip': case 'warehouse': case 'industrial': return 1; case 'garage': return clamp(Math.round(units / 80) + 1, 2, 7);
    case 'complex': return 4; case 'office': return units; case 'mall': return 2; case 'luxury': return clamp(Math.round(units / 6), 8, 26);
    case 'hotel': return clamp(Math.round(units / 10) + 2, 8, 32); case 'tower': return Math.min(62, units); case 'mixed': return clamp(Math.round(units / 6) + 2, 8, 22);
    case 'resort': return clamp(Math.round(units / 18) + 4, 10, 28); case 'stadium': return 4; case 'parking': return 0; default: return 0;
  }
}
function bigScale(p) { return p && p.size === 2 ? 1.8 : 1; }
function pHeight(p) { const t = p.build ? p.build.type : p.type; if (t === 'stadium') return 60; const u = (p.build ? p.build.units : p.units) / (p.size === 2 ? 4.2 : 1); return heightOf(t, u, p.v) * bigScale(p); }
function heightOf(type, units, v) {
  if (type === 'stadium') return 60; if (type === 'parking') return 4; if (type === 'monument') return 70;
  const f = floorsOf(type, units, v);
  if (['strip', 'warehouse', 'industrial'].includes(type)) return 16;
  if (type === 'garage') return f * 6;
  return f * FH + (type === 'tower' ? 26 : 8);
}
function condTint(col, cond) { return mixHex(col, '#7a6f62', clamp((100 - cond) / 100 * .5, 0, .45)); }

const PAL = {
  siding: ['#d9cfb8', '#b9c7d2', '#e2d3a6', '#c98f6a', '#c6b2a4', '#9fb59a', '#e5e0d6'],
  brick: ['#9c5a3c', '#a8674a', '#8a4e36', '#b3825c', '#7f4a35'],
  stone: ['#c9b796', '#d3c3a6', '#b9a888', '#c4b59b', '#a99a85'],
  conc: ['#cfcac0', '#bdb8ae', '#d8d3c8'],
  glass: ['#5d84a4', '#4f7a8f', '#6a8faa', '#557089', '#4d6f7c'],
  vac: ['#5fc2b5', '#f08a6c', '#f2cf63', '#8fb3e8', '#f2a6c4'],
  awn: ['#c0392b', '#2e7d4f', '#2b5fa8', '#d08a1e', '#7a3b8f'],
};

/* draw one property sprite at tile centre (0,0) */
function drawProp(c, p) {
  if (p.type === 'stadium' && !p.build) { drawStadium(c, p); drawFlagSale(c, p, 64); return; }
  if (p.type === 'parking') { drawParkingLot(c, p); drawFlagSale(c, p, 4); return; }
  if (p.type === 'monument') { poly(c, [P(-.46, -.46), P(.46, -.46), P(.46, .46), P(-.46, .46)], '#d8d2c2'); drawMonument(c, 0, 0, (p.mon || {}).kind || 'statue'); return; }
  if (p.size === 2) {               // assembled 2x2 site: draw the building centred on the square, scaled up
    const q = Object.assign({}, p, { size: undefined, units: Math.max(1, Math.round((p.build ? p.units : p.units) / 4.2)), build: p.build ? Object.assign({}, p.build, { units: Math.max(1, Math.round(p.build.units / 4.2)) }) : null });
    c.save(); c.translate(0, -16); c.scale(1.8, 1.8);
    if (p.type === 'land' && !p.build) { poly(c, [P(-.5, -.5), P(.5, -.5), P(.5, .5), P(-.5, .5)], 'rgba(166,141,100,.0)'); }
    drawProp(c, q); c.restore(); return;
  }
  const r = mulberry32(p.id * 7919 + 11);
  if (p.build) { drawConstruction(c, p, r); drawFlagSale(c, p, heightOf(p.build.type, p.build.units, p.v) * Math.max(.15, p.build.m / p.build.total)); return; }
  const t = p.type, cond = p.cond;
  const lowCond = cond < 35;
  const lit = (f, i) => { const q = mulberry32(p.id * 131 + f * 17 + i)(); return lowCond && q < .25 ? '#6b5a45' : q < .18 ? '#f1dc96' : '#33373d'; };
  const fl = floorsOf(t, p.units, p.v);
  let topY = 0;
  switch (t) {
    case 'sfh': case 'duplex': case 'vacation': {
      const s = t === 'duplex' ? .32 : .27, h = fl * FH + 2;
      const wall = condTint(t === 'vacation' ? pick(r, PAL.vac) : pick(r, t === 'duplex' ? PAL.brick.concat(PAL.siding) : PAL.siding), cond);
      if (t === 'vacation') { pool(c, .05, .2, .38, .4); palm(c, -.35, .3, .9); }
      else tree(c, .34, .3, .8);
      const b = ibox(c, -s, -s, s, s * (t === 'duplex' ? 1 : .9), 0, h, wall);
      winFace(c, b.L, b.B, 0, fl, FH, t === 'duplex' ? 3 : 2, lit);
      winFace(c, b.B, b.R, 0, fl, FH, 2, lit);
      const apex = up(lerpP(b.T, b.B, .5), h + 10);
      const roof = pick(r, ['#6b4434', '#4c4c52', '#7a3b2e', '#5a5146']);
      poly(c, [up(b.L, h), up(b.T, h), apex], shade(roof, -.1)); poly(c, [up(b.T, h), up(b.R, h), apex], shade(roof, -.25));
      poly(c, [up(b.L, h), up(b.B, h), apex], shade(roof, .1), 'rgba(0,0,0,.3)'); poly(c, [up(b.B, h), up(b.R, h), apex], shade(roof, -.15), 'rgba(0,0,0,.3)');
      topY = h + 10; break;
    }
    case 'smallapt': {
      const h = fl * FH + 3; const col = condTint(pick(r, PAL.brick), cond);
      const b = ibox(c, -.38, -.38, .38, .38, 0, h, col, { roof: '#6d6a64' });
      winFace(c, b.L, b.B, 0, fl, FH, 4, lit); winFace(c, b.B, b.R, 0, fl, FH, 4, lit);
      poly(c, [up(b.L, h - 2), up(b.B, h - 2), up(b.B, h), up(b.L, h)], shade(col, .25));
      poly(c, [up(b.B, h - 2), up(b.R, h - 2), up(b.R, h), up(b.B, h)], shade(col, .05));
      if (['chi', 'ny', 'bos'].includes(p.c) && p.v > .35) waterTower(c, b.top); else acUnits(c, b.top, 1, r);
      topY = h + 14; break;
    }
    case 'storefront': {
      const h = 2 * FH + 4; const col = condTint(pick(r, PAL.brick.concat(PAL.stone)), cond); const awn = pick(r, PAL.awn);
      const b = ibox(c, -.36, -.36, .36, .36, 0, h, col);
      bands(c, lerpP(b.L, b.B, .06), lerpP(b.L, b.B, .94), 0, 1, FH, '#4a6e86', .7);
      bands(c, lerpP(b.B, b.R, .06), lerpP(b.B, b.R, .94), 0, 1, FH, '#3c5a6e', .7);
      poly(c, [up(b.L, FH + 1), up(b.B, FH + 1), { x: b.B.x - 2, y: b.B.y - FH + 3 }, { x: b.L.x - 2, y: b.L.y - FH + 3 }], awn);
      poly(c, [up(b.B, FH + 1), up(b.R, FH + 1), { x: b.R.x + 2, y: b.R.y - FH + 3 }, { x: b.B.x + 2, y: b.B.y - FH + 3 }], shade(awn, -.2));
      winFace(c, b.L, b.B, FH + 2, 1, FH, 3, lit); winFace(c, b.B, b.R, FH + 2, 1, FH, 3, lit);
      topY = h + 4; break;
    }
    case 'condo': {
      const h = fl * FH + 4; const col = condTint(pick(r, PAL.conc.concat(PAL.stone)), cond);
      const b = ibox(c, -.36, -.36, .36, .36, 0, h, col);
      winFace(c, b.L, b.B, 0, fl, FH, 4, '#5d7f98', { u0: .1, u1: .9, hp: .55 }); winFace(c, b.B, b.R, 0, fl, FH, 4, '#4c6a80', { u0: .1, u1: .9, hp: .55 });
      for (let f = 1; f < fl; f++) { const z = f * FH; poly(c, [up(b.L, z), up(b.B, z), up(b.B, z + 1.2), up(b.L, z + 1.2)], 'rgba(255,255,255,.55)'); }
      acUnits(c, b.top, 2, r); topY = h + 6; break;
    }
    case 'motel': {
      const col = condTint(pick(r, ['#e8d9b8', '#d9b9a0', '#cfe0dd', '#f0e1c4']), cond); const h = 2 * FH + 2;
      pool(c, .05, .08, .38, .38);
      const b1 = ibox(c, -.44, -.44, .44, -.16, 0, h, col); winFace(c, b1.L, b1.B, 0, 2, FH, 7, (f, i) => i % 2 ? '#7a4b3a' : lit(f, i));
      const b2 = ibox(c, -.44, -.16, -.16, .44, 0, h, col); winFace(c, b2.B, b2.R, 0, 2, FH, 5, (f, i) => i % 2 ? '#7a4b3a' : lit(f, i));
      const s = P(.4, .42); c.strokeStyle = '#555'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x, s.y - 26); c.stroke();
      c.fillStyle = '#d6332a'; c.fillRect(s.x - 8, s.y - 34, 16, 8); c.fillStyle = '#ffe680'; c.font = 'bold 5px sans-serif'; c.fillText('MOTEL', s.x - 7.5, s.y - 28.5);
      topY = h + 4; break;
    }
    case 'strip': case 'mall': {
      const isMall = t === 'mall'; const col = condTint(pick(r, ['#d9cbb0', '#cfc0a0', '#e0d6c4', '#c8bfae']), cond);
      for (let i = 0; i < (isMall ? 6 : 3); i++) { const cp = P(-.3 + r() * .7, .2 + r() * .25); c.fillStyle = pick(r, ['#c0392b', '#2b5fa8', '#e8e8e8', '#333', '#d0a020']); c.fillRect(cp.x - 2, cp.y - 1, 4, 2); }
      const h = isMall ? 22 : 13;
      const b = isMall ? ibox(c, -.44, -.44, .3, .1, 0, h, col, { roof: '#a49e94' }) : ibox(c, -.45, -.45, .45, -.08, 0, h, col, { roof: '#a49e94' });
      bands(c, lerpP(b.L, b.B, .03), lerpP(b.L, b.B, .97), 0, 1, 8, '#476a80', .75);
      const awn = pick(r, PAL.awn);
      poly(c, [up(b.L, 9), up(b.B, 9), up(b.B, 12), up(b.L, 12)], awn);
      if (isMall) { const a = ibox(c, .1, -.44, .44, .1, 0, h + 8, shade(col, -.05), { roof: '#9a948a' }); poly(c, [up(lerpP(b.T, b.B, .3), h + .5), up(lerpP(b.T, b.B, .4), h + .5), up(lerpP(b.R, b.L, .5), h + .5)], '#9ed0e6'); topY = h + 10; }
      else topY = h + 2;
      acUnits(c, b.top, isMall ? 3 : 2, r); break;
    }
    case 'warehouse': case 'industrial': {
      const isInd = t === 'industrial'; const col = condTint(isInd ? pick(r, PAL.brick) : pick(r, ['#b8b2a6', '#a9b2b6', '#c2bcae']), cond);
      const b = ibox(c, -.44, -.4, .38, .2, 0, 16, col, { roof: isInd ? '#5b5650' : '#8e8a83' });
      if (!isInd) for (let i = 0; i < 5; i++) { const a = lerpP(b.L, b.B, .1 + i * .18), bb = lerpP(b.L, b.B, .2 + i * .18); poly(c, [a, bb, up(bb, 9), up(a, 9)], '#5a5a5a'); }
      else {
        winFace(c, b.L, b.B, 2, 1, 10, 5, '#5c7a8a');
        for (let i = 0; i < 4; i++) { const a = up(lerpP(b.T, b.L, i / 4), 16), bb = up(lerpP(b.T, b.L, (i + 1) / 4), 16); const a2 = up(lerpP(b.R, b.B, i / 4), 16), b2 = up(lerpP(b.R, b.B, (i + 1) / 4), 16);
          poly(c, [a, bb, up(b2, 0), up(a2, 0)], '#6e6860', 'rgba(0,0,0,.3)'); poly(c, [up(bb, 0), up(b2, 0), up(b2, -6), up(bb, -6)], '#8fb2c4', 'rgba(0,0,0,.3)'); }
        const sp = P(-.3, -.3); c.fillStyle = '#8a4e36'; c.fillRect(sp.x - 3, sp.y - 46, 6, 46); c.fillStyle = '#5a3424'; c.fillRect(sp.x - 3.5, sp.y - 48, 7, 3);
        c.fillStyle = 'rgba(220,220,220,.5)'; c.beginPath(); c.arc(sp.x + 3, sp.y - 54, 4, 0, 7); c.arc(sp.x + 8, sp.y - 60, 5, 0, 7); c.fill();
      }
      const tk = P(.32, .38); c.fillStyle = '#e8e8e8'; c.fillRect(tk.x - 5, tk.y - 5, 9, 5); c.fillStyle = '#2b5fa8'; c.fillRect(tk.x + 4, tk.y - 4, 3, 4);
      topY = 30; break;
    }
    case 'garage': {
      const h = fl * 6 + 2; const col = condTint(pick(r, PAL.conc), cond);
      const b = ibox(c, -.42, -.42, .42, .42, 0, h, col);
      for (let f = 0; f < fl; f++) {
        const zb = f * 6 + 2.2, zt = zb + 2.6;
        poly(c, [up(b.L, zb), up(b.B, zb), up(b.B, zt), up(b.L, zt)], '#3a3c40'); poly(c, [up(b.B, zb), up(b.R, zb), up(b.R, zt), up(b.B, zt)], '#2c2e31');
        for (let i = 0; i < 5; i++) if (r() < .6) { const q = up(lerpP(b.L, b.B, .1 + i * .18), zb + .6); c.fillStyle = pick(r, ['#c0392b', '#e8e8e8', '#2b5fa8', '#222', '#c9a227']); c.fillRect(q.x - 1.5, q.y - 1.5, 3, 1.6); }
      }
      const s = up(b.B, h); c.fillStyle = '#2563c9'; c.fillRect(s.x - 4, s.y - 9, 8, 8); c.fillStyle = '#fff'; c.font = 'bold 7px sans-serif'; c.fillText('P', s.x - 2.2, s.y - 2.5);
      topY = h + 10; break;
    }
    case 'complex': {
      const col = condTint(pick(r, ['#d8c7a3', '#c9b08a', '#e0d4bc', '#bfa98a']), cond); const h = 4 * FH + 3;
      pool(c, .12, -.42, .42, -.18);
      const b1 = ibox(c, -.46, -.46, .02, .0, 0, h, col, { roof: '#7c5a48' });
      winFace(c, b1.L, b1.B, 0, 4, FH, 4, lit); winFace(c, b1.B, b1.R, 0, 4, FH, 4, lit);
      const b2 = ibox(c, -.1, .1, .46, .46, 0, h, col, { roof: '#7c5a48' });
      winFace(c, b2.L, b2.B, 0, 4, FH, 4, lit); winFace(c, b2.B, b2.R, 0, 4, FH, 4, lit);
      tree(c, -.35, .35, .8); topY = h + 4; break;
    }
    case 'office': {
      const h = fl * FH + 4; const col = condTint(pick(r, PAL.stone.concat(['#8f9aa3', '#9aa7a6'])), cond); const gl = pick(r, PAL.glass);
      const b = ibox(c, -.38, -.38, .38, .38, 0, h, col);
      bands(c, lerpP(b.L, b.B, .05), lerpP(b.L, b.B, .95), 0, fl, FH, shade(gl, .15)); bands(c, lerpP(b.B, b.R, .05), lerpP(b.B, b.R, .95), 0, fl, FH, shade(gl, -.1));
      ibox(c, -.15, -.15, .15, .15, h, 6, '#a0a4a6'); topY = h + 8; break;
    }
    case 'tower': {
      const h = fl * FH; const gl = condTint(pick(r, PAL.glass), cond); const frame = pick(r, ['#c7ccd0', '#8f979c', '#d8c9a8']);
      const h1 = Math.round(h * .45), h2 = Math.round(h * .3), h3 = h - h1 - h2;
      const tiers = [[-.44, .44, 0, h1], [-.34, .34, h1, h2], [-.24, .24, h1 + h2, h3]];
      for (const [a, bb, z0, hh] of tiers) {
        const b = ibox(c, a, a, bb, bb, z0, hh, frame);
        const fls = Math.max(1, Math.round(hh / FH));
        bands(c, lerpP(b.L, b.B, .04), lerpP(b.L, b.B, .96), z0, fls, hh / fls, f => (f + p.id) % 9 === 0 ? '#e9d79a' : shade(gl, .18), .72);
        bands(c, lerpP(b.B, b.R, .04), lerpP(b.B, b.R, .96), z0, fls, hh / fls, shade(gl, -.12), .72);
      }
      const tp = up(P(0, 0), h); c.strokeStyle = '#ccc'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(tp.x, tp.y); c.lineTo(tp.x, tp.y - 24); c.stroke();
      c.fillStyle = '#ff5050'; c.beginPath(); c.arc(tp.x, tp.y - 24, 1.4, 0, 7); c.fill();
      topY = h + 2; break;
    }
    case 'luxury': {
      const h = fl * FH + 4; const gl = condTint(pick(r, ['#6fa6b0', '#7aa0c4', '#5f9ea0']), cond);
      const b = ibox(c, -.34, -.34, .34, .34, 0, h, '#e9ecef', { roof: '#7fae5c' });
      bands(c, lerpP(b.L, b.B, .05), lerpP(b.L, b.B, .95), 0, fl, FH, shade(gl, .1), .68); bands(c, lerpP(b.B, b.R, .05), lerpP(b.B, b.R, .95), 0, fl, FH, shade(gl, -.15), .68);
      for (let f = 1; f < fl; f += 1) { const z = f * FH; poly(c, [up(lerpP(b.L, b.B, -.02), z), up(lerpP(b.L, b.B, 1.02), z), up(lerpP(b.L, b.B, 1.02), z + 1), up(lerpP(b.L, b.B, -.02), z + 1)], 'rgba(255,255,255,.7)'); }
      tree(c, -.1, -.1, .5, '#5c9a3e'); topY = h + 4; break;
    }
    case 'hotel': {
      const h = fl * FH + 4; const col = condTint(pick(r, ['#ece5d6', '#efe2c6', '#dcd6ce', '#e8d2b0']), cond);
      const b = ibox(c, -.38, -.38, .38, .38, 0, h, col);
      winFace(c, b.L, b.B, FH, fl - 1, FH, 6, '#5b7c96', { u0: .15, u1: .85 }); winFace(c, b.B, b.R, FH, fl - 1, FH, 6, '#4a6880', { u0: .15, u1: .85 });
      poly(c, [up(b.L, 0), up(b.B, 0), up(b.B, FH), up(b.L, FH)], '#3f5d73');
      poly(c, [up(lerpP(b.L, b.B, .3), FH), up(lerpP(b.L, b.B, .7), FH), { x: lerpP(b.L, b.B, .7).x - 3, y: lerpP(b.L, b.B, .7).y - FH + 4 }, { x: lerpP(b.L, b.B, .3).x - 3, y: lerpP(b.L, b.B, .3).y - FH + 4 }], '#b8272b');
      const s0 = lerpP(b.B, b.R, .08); poly(c, [up(s0, h * .35), up(lerpP(b.B, b.R, .16), h * .35), up(lerpP(b.B, b.R, .16), h * .85), up(s0, h * .85)], '#c8262c');
      for (let i = 0; i < 5; i++) { const q = up(lerpP(s0, lerpP(b.B, b.R, .16), .5), h * .4 + i * h * .09); c.fillStyle = '#ffe28a'; c.fillRect(q.x - .8, q.y - .8, 1.6, 1.6); }
      if (['mia', 'phx', 'la'].includes(p.c)) { const tp = b.top; poly(c, [{ x: tp.x - 8, y: tp.y }, { x: tp.x, y: tp.y - 4 }, { x: tp.x + 8, y: tp.y }, { x: tp.x, y: tp.y + 4 }], '#5fc4e0'); }
      else acUnits(c, b.top, 2, r);
      topY = h + 4; break;
    }
    case 'resort': {
      const h = fl * FH + 4; const col = condTint(pick(r, ['#f3ead8', '#efe1c8', '#e9e4da']), cond);
      pool(c, -.05, .1, .42, .42); palm(c, .4, .05, 1); palm(c, -.1, .42, 1);
      const w = ibox(c, -.46, -.46, .46, -.12, 0, 3 * FH + 3, col, { roof: '#c46d4a' });
      winFace(c, w.L, w.B, 0, 3, FH, 8, '#5b8aa6');
      const b = ibox(c, -.4, -.4, -.04, -.04, 3 * FH + 3, h - 3 * FH, col, { roof: '#c46d4a' });
      winFace(c, b.L, b.B, 3 * FH + 3, fl - 3, FH, 4, '#5b8aa6'); winFace(c, b.B, b.R, 3 * FH + 3, fl - 3, FH, 4, '#4b7690');
      topY = h + 6; break;
    }
    case 'mixed': {
      const pod = 2 * FH + 2; const col = condTint(pick(r, PAL.stone), cond); const gl = pick(r, PAL.glass);
      const b0 = ibox(c, -.44, -.44, .44, .44, 0, pod, col, { roof: '#7fae5c' });
      bands(c, lerpP(b0.L, b0.B, .04), lerpP(b0.L, b0.B, .96), 0, 2, FH, '#4a6e86', .7); bands(c, lerpP(b0.B, b0.R, .04), lerpP(b0.B, b0.R, .96), 0, 2, FH, '#3c5a6e', .7);
      const th = (fl - 2) * FH; const b = ibox(c, -.3, -.34, .16, .12, pod, th, '#e2e4e6');
      bands(c, lerpP(b.L, b.B, .06), lerpP(b.L, b.B, .94), pod, fl - 2, FH, shade(gl, .15)); bands(c, lerpP(b.B, b.R, .06), lerpP(b.B, b.R, .94), pod, fl - 2, FH, shade(gl, -.1));
      tree(c, .3, .3, .6); topY = pod + th + 4; break;
    }
    case 'land': default: {
      for (let i = 0; i < 6; i++) { const q = P(-.35 + r() * .7, -.35 + r() * .7); c.fillStyle = r() < .5 ? '#7f8f4a' : '#8c7550'; c.fillRect(q.x, q.y, 2, 1.4); }
      topY = 4;
    }
  }
  if (p.reno) drawScaffold(c, heightOf(t, p.units, p.v));
  drawFlagSale(c, p, topY);
}
function drawScaffold(c, h) {
  const L = P(-.42, .42), B = P(.42, .42), Rr = P(.42, -.42);
  c.strokeStyle = 'rgba(200,150,60,.85)'; c.lineWidth = .7;
  for (let z = 0; z <= h; z += 6) { c.beginPath(); c.moveTo(L.x, L.y - z); c.lineTo(B.x, B.y - z); c.lineTo(Rr.x, Rr.y - z); c.stroke(); }
  for (let i = 0; i <= 4; i++) { const a = lerpP(L, B, i / 4); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x, a.y - h); c.stroke(); const b = lerpP(B, Rr, i / 4); c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x, b.y - h); c.stroke(); }
}
function drawConstruction(c, p, r) {
  const b0 = p.build; const prog = b0.m / b0.total; const H = heightOf(b0.type, b0.units, p.v);
  const built = Math.max(4, H * prog);
  const b = ibox(c, -.38, -.38, .38, .38, 0, built, '#b5b0a6', { roof: '#8d887f' });
  for (let z = FH; z < built; z += FH) { c.strokeStyle = 'rgba(60,50,40,.5)'; c.lineWidth = .6; c.beginPath(); c.moveTo(b.L.x, b.L.y - z); c.lineTo(b.B.x, b.B.y - z); c.lineTo(b.R.x, b.R.y - z); c.stroke(); }
  c.setLineDash([2, 2]); c.strokeStyle = 'rgba(230,180,70,.8)'; c.lineWidth = .7;
  [b.L, b.B, b.R].forEach(q => { c.beginPath(); c.moveTo(q.x, q.y - built); c.lineTo(q.x, q.y - H); c.stroke(); });
  c.beginPath(); c.moveTo(b.L.x, b.L.y - H); c.lineTo(b.B.x, b.B.y - H); c.lineTo(b.R.x, b.R.y - H); c.stroke(); c.setLineDash([]);
  const m = up(P(-.3, -.3), 0); const top = m.y - H - 26;
  c.strokeStyle = '#e3a81b'; c.lineWidth = 2; c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x, top); c.stroke();
  c.lineWidth = 1.6; c.beginPath(); c.moveTo(m.x - 12, top + 2); c.lineTo(m.x + 34, top + 2); c.stroke();
  c.fillStyle = '#555'; c.fillRect(m.x - 14, top, 6, 5);
  c.strokeStyle = '#333'; c.lineWidth = .6; c.beginPath(); c.moveTo(m.x + 26, top + 2); c.lineTo(m.x + 26, top + 18); c.stroke();
}
function drawFlagSale(c, p, topY) {
  if (p.owner >= 0) {
    const col = ownerColor(p.owner); const y = -topY - 2;
    c.strokeStyle = '#ddd'; c.lineWidth = .9; c.beginPath(); c.moveTo(4, y); c.lineTo(4, y - 13); c.stroke();
    c.fillStyle = col; c.beginPath(); c.moveTo(4.5, y - 13); c.lineTo(15, y - 10); c.lineTo(4.5, y - 7); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = .5; c.stroke();
  }
  if (p.forSale && p.owner < 0) {
    const s = P(.36, .44);
    c.strokeStyle = '#3b3020'; c.lineWidth = 1; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x, s.y - 10); c.stroke();
    const col = p.deal === 'rare' ? '#c084fc' : p.deal === 'bargain' ? '#4ade80' : '#facc15';
    c.fillStyle = col; c.fillRect(s.x - 7, s.y - 17, 14, 8); c.strokeStyle = '#1a1408'; c.lineWidth = .6; c.strokeRect(s.x - 7, s.y - 17, 14, 8);
    c.fillStyle = '#1a1408'; c.font = 'bold 6px sans-serif'; c.fillText('$', s.x - 1.8, s.y - 10.8);
  }
}

/* ---------- monuments ---------- */
function drawMonument(c, cx, cy, kind) {
  c.save(); c.translate(cx, cy);
  const W = '#f1eee6', S = '#cfc9bb', D = '#a9a392';
  const prism = (hw, h, col, z0 = 0) => ibox(c, -hw, -hw, hw, hw, z0, h, col);
  const domeAt = (y, r, col) => { c.fillStyle = shade(col, -.12); c.beginPath(); c.ellipse(0, y, r, r * .5, 0, 0, Math.PI); c.fill();
    const g = c.createLinearGradient(-r, 0, r, 0); g.addColorStop(0, shade(col, .35)); g.addColorStop(1, shade(col, -.2)); c.fillStyle = g; c.beginPath(); c.ellipse(0, y, r, r * 1.05, 0, Math.PI, 0); c.fill(); };
  switch (kind) {
    case 'obelisk': case 'obelisk_star': {
      prism(.2, 6, S); const h = kind === 'obelisk' ? 86 : 70; const b = ibox(c, -.07, -.07, .07, .07, 6, h, W);
      const top = { x: 0, y: -6 - h - 9 }; poly(c, [up(b.L, h + 6), up(b.B, h + 6), top], shade(W, .05), 'rgba(0,0,0,.2)'); poly(c, [up(b.B, h + 6), up(b.R, h + 6), top], shade(W, -.2), 'rgba(0,0,0,.2)');
      if (kind === 'obelisk_star') { c.fillStyle = '#f5d76e'; c.font = '12px serif'; c.textAlign = 'center'; c.fillText('★', 0, top.y - 1); }
      break; }
    case 'dome_white': case 'dome_gold': case 'dome_pink': case 'dome_copper': {
      const body = kind === 'dome_pink' ? '#e2b8a6' : W; const domeC = { dome_white: '#f4f2ec', dome_gold: '#e0b23a', dome_pink: '#e9c4b4', dome_copper: '#5fa38c' }[kind];
      const b = ibox(c, -.44, -.3, .44, .3, 0, 14, body);
      for (let i = 0; i < 9; i++) { const a = lerpP(b.L, b.B, .06 + i * .11); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(a.x - .6, a.y - 13, 1.2, 11); }
      ibox(c, -.16, -.16, .16, .16, 14, 9, body);
      for (let i = 0; i < 6; i++) { const a = { x: -8 + i * 3.2, y: -14 - 9 + 3 }; c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(a.x, a.y, 1, 6); }
      domeAt(-23, 10, domeC); c.fillStyle = domeC; c.fillRect(-1.5, -38, 3, 6); c.fillStyle = shade(domeC, .4); c.beginPath(); c.arc(0, -39, 1.8, 0, 7); c.fill();
      break; }
    case 'temple_white': case 'temple_tan': {
      const col = kind === 'temple_white' ? W : '#d9c7a2';
      const b = ibox(c, -.42, -.32, .42, .32, 0, 4, S);
      const h = 18; for (let i = 0; i <= 8; i++) { const a = lerpP(b.L, b.B, i / 8); poly(c, [up(a, 4), up({ x: a.x + 2, y: a.y + 1 }, 4), up({ x: a.x + 2, y: a.y + 1 }, 4 + h), up(a, 4 + h)], col, 'rgba(0,0,0,.2)'); }
      for (let i = 0; i <= 5; i++) { const a = lerpP(b.B, b.R, i / 5); poly(c, [up(a, 4), up({ x: a.x + 2, y: a.y - 1 }, 4), up({ x: a.x + 2, y: a.y - 1 }, 4 + h), up(a, 4 + h)], shade(col, -.15), 'rgba(0,0,0,.2)'); }
      const t = ibox(c, -.42, -.32, .42, .32, 4 + h, 4, col);
      const apex = up(lerpP(t.L, t.B, .5), 4 + h + 12); poly(c, [up(t.L, 4 + h + 4), up(t.B, 4 + h + 4), apex], shade(col, .08), 'rgba(0,0,0,.25)');
      poly(c, [up(t.B, 4 + h + 4), up(t.R, 4 + h + 4), { x: apex.x + (t.R.x - t.L.x) / 2, y: apex.y + (t.R.y - t.L.y) / 2 }, apex], shade(col, -.25), 'rgba(0,0,0,.25)');
      break; }
    case 'mansion': {
      c.fillStyle = '#7da35a'; poly(c, [P(-.46, -.46), P(.46, -.46), P(.46, .46), P(-.46, .46)], '#7da35a');
      const b = ibox(c, -.4, -.22, .4, .22, 0, 15, W, { roof: '#d9d6ce' }); winFace(c, b.L, b.B, 0, 2, 7, 7, '#5b6f80');
      ibox(c, -.12, .22, .12, .32, 0, 17, W); for (let i = 0; i < 4; i++) { const a = lerpP(up(P(-.12, .32), 0), up(P(.12, .32), 0), i / 3); c.fillStyle = '#ddd'; c.fillRect(a.x - .8, a.y - 16, 1.6, 15); }
      c.strokeStyle = '#999'; c.beginPath(); c.moveTo(0, -24); c.lineTo(0, -36); c.stroke(); c.fillStyle = '#b22234'; c.fillRect(0, -36, 7, 4); c.fillStyle = '#3c3b6e'; c.fillRect(0, -36, 3, 2);
      break; }
    case 'statue': {
      const b = ibox(c, -.3, -.3, .3, .3, 0, 8, '#b9b3a3'); ibox(c, -.13, -.13, .13, .13, 8, 26, '#c9c2b0');
      const g = '#6fb3a0', gd = '#4f9483';
      c.fillStyle = gd; c.beginPath(); c.moveTo(-7, -34); c.lineTo(7, -34); c.lineTo(4, -60); c.lineTo(-4, -60); c.closePath(); c.fill();
      c.fillStyle = g; c.beginPath(); c.moveTo(-6, -34); c.lineTo(2, -34); c.lineTo(1, -60); c.lineTo(-4, -60); c.closePath(); c.fill();
      c.beginPath(); c.arc(0, -63, 3.2, 0, 7); c.fill(); c.strokeStyle = g; c.lineWidth = 2.4; c.beginPath(); c.moveTo(3, -58); c.lineTo(7, -74); c.stroke();
      c.fillStyle = '#f5c542'; c.beginPath(); c.ellipse(7.3, -77, 2, 3, 0, 0, 7); c.fill();
      c.strokeStyle = gd; c.lineWidth = 1; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 1.6, -65); c.lineTo(i * 2.6, -69); c.stroke(); }
      break; }
    case 'fountain': {
      const tier = (rx, y, col) => { c.fillStyle = shade(col, -.2); c.beginPath(); c.ellipse(0, y + 3, rx, rx * .5, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(0, y, rx, rx * .5, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#7fc8e6'; c.beginPath(); c.ellipse(0, y, rx * .82, rx * .41, 0, 0, Math.PI * 2); c.fill(); };
      tier(26, 2, '#e7dcc5'); tier(15, -8, '#e7dcc5'); tier(8, -16, '#e7dcc5');
      c.strokeStyle = 'rgba(200,235,250,.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -16); c.quadraticCurveTo(0, -44, 0, -34); c.stroke();
      for (const a of [-1, 1]) { c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(a * 10, -40, a * 14, -18); c.stroke(); }
      break; }
    case 'castle': case 'hall': case 'steeple': {
      const brick = kind === 'hall' ? '#9c5a3c' : kind === 'castle' ? '#e3d8bd' : W;
      if (kind !== 'castle') { const b = ibox(c, -.38, -.24, .38, .24, 0, 16, brick); winFace(c, b.L, b.B, 0, 2, 8, 6, '#3b4652'); }
      const tw = ibox(c, -.12, -.12, .12, .12, kind === 'castle' ? 0 : 16, kind === 'castle' ? 40 : 18, kind === 'castle' ? brick : brick === W ? W : '#a8643f');
      const base = kind === 'castle' ? 40 : 34;
      if (kind === 'castle') for (let i = 0; i < 4; i++) { const a = lerpP(tw.L, tw.B, i / 3); c.fillStyle = shade(brick, -.15); c.fillRect(a.x - 1.5, a.y - base - 3, 3, 3); }
      ibox(c, -.08, -.08, .08, .08, base, 12, W);
      c.fillStyle = '#fff'; c.beginPath(); c.arc(-3, -base - 6, 2.2, 0, 7); c.fill(); c.strokeStyle = '#333'; c.lineWidth = .5; c.stroke();
      c.fillStyle = kind === 'castle' ? '#7d8a8f' : '#e9e6dd'; c.beginPath(); c.moveTo(-4.5, -base - 12); c.lineTo(0, -base - 34); c.lineTo(4.5, -base - 12); c.closePath(); c.fill();
      break; }
    case 'lighthouse': {
      c.fillStyle = '#bfb8a6'; c.beginPath(); c.ellipse(0, 2, 12, 6, 0, 0, 7); c.fill();
      c.fillStyle = W; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.lineTo(3.8, -44); c.lineTo(-3.8, -44); c.closePath(); c.fill();
      c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(-5.2, -14); c.lineTo(5.2, -14); c.lineTo(4.8, -22); c.lineTo(-4.8, -22); c.closePath(); c.fill();
      c.fillStyle = '#333'; c.fillRect(-5, -46, 10, 2); c.fillStyle = '#ffe38a'; c.fillRect(-3.4, -52, 6.8, 6); c.fillStyle = '#222'; c.beginPath(); c.moveTo(-4.5, -52); c.lineTo(0, -58); c.lineTo(4.5, -52); c.fill();
      c.fillStyle = 'rgba(255,240,160,.18)'; c.beginPath(); c.moveTo(0, -49); c.lineTo(40, -60); c.lineTo(40, -40); c.closePath(); c.fill();
      break; }
    case 'observatory': {
      const b = ibox(c, -.42, -.2, .42, .2, 0, 12, W); winFace(c, b.L, b.B, 0, 1, 10, 6, '#59708a');
      domeAt(-14, 9, '#5f8f84'); c.save(); c.translate(-18, 7); domeAt(-12, 5.5, '#5f8f84'); c.restore(); c.save(); c.translate(18, -7); domeAt(-12, 5.5, '#5f8f84'); c.restore();
      break; }
    case 'column': {
      prism(.14, 5, S); c.fillStyle = W; c.beginPath(); c.moveTo(-5, -5); c.lineTo(5, -5); c.lineTo(4.4, -58); c.lineTo(-4.4, -58); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,.12)'; for (let i = -3; i <= 3; i += 2) c.fillRect(i - .4, -57, .8, 50);
      c.fillStyle = shade(W, -.1); c.fillRect(-5.5, -62, 11, 4); for (let i = -4; i <= 4; i += 2.6) { c.fillStyle = '#3b4652'; c.fillRect(i - .8, -61, 1.6, 2.2); }
      break; }
    case 'deco': {
      const b = ibox(c, -.2, -.2, .2, .2, 0, 52, '#e6d3a8'); bands(c, lerpP(b.L, b.B, .15), lerpP(b.L, b.B, .85), 0, 7, 7, '#7a6d5a', .4);
      ibox(c, -.12, -.12, .12, .12, 52, 10, '#e6d3a8'); domeAt(-66, 5, '#e0b23a');
      break; }
    case 'balltower': {
      c.fillStyle = '#c8ccd0'; c.fillRect(-2.5, -70, 5, 70); c.fillStyle = '#9aa1a8'; c.fillRect(.5, -70, 2, 70);
      c.fillStyle = 'rgba(40,50,60,.95)'; c.beginPath(); c.arc(0, -78, 11, 0, 7); c.fill();
      c.strokeStyle = '#f5e7a8'; c.lineWidth = .7; for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(0, -78, Math.abs(i) * 3.5 + 1, 11, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-11, -78 + i * 4); c.lineTo(11, -78 + i * 4); c.stroke(); }
      for (let i = 0; i < 10; i++) { c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(Math.cos(i) * 8, -78 + Math.sin(i * 2.3) * 8, .9, 0, 7); c.fill(); }
      break; }
    case 'sign': {
      c.strokeStyle = '#888'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-7, 0); c.lineTo(-7, -22); c.moveTo(7, 0); c.lineTo(7, -22); c.stroke();
      c.fillStyle = '#f5f1e4'; c.beginPath(); c.moveTo(0, -48); c.lineTo(22, -34); c.lineTo(0, -20); c.lineTo(-22, -34); c.closePath(); c.fill(); c.strokeStyle = '#d8b13a'; c.lineWidth = 1.2; c.stroke();
      for (let i = 0; i < 7; i++) { c.fillStyle = ['#d6332a', '#2b5fa8', '#e8b923'][i % 3]; c.beginPath(); c.arc(-12 + i * 4, -38, 1.6, 0, 7); c.fill(); }
      c.fillStyle = '#c0392b'; c.font = 'bold 5px sans-serif'; c.textAlign = 'center'; c.fillText('WELCOME', 0, -31);
      c.fillStyle = '#d6332a'; c.font = '8px serif'; c.fillText('★', 0, -49);
      break; }
  }
  c.restore();
}

/* ---------- stadiums & parking ---------- */
function drawParkingLot(c, p) {
  const r = mulberry32(p.id * 31 + 7);
  poly(c, [P(-.46, -.46), P(.46, -.46), P(.46, .46), P(-.46, .46)], '#55575b', 'rgba(255,255,255,.25)', .6);
  c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = .5;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) { const a = P(-.4 + i * .12, -.35 + row * .3), b = P(-.4 + i * .12, -.25 + row * .3); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  for (let i = 0; i < 9; i++) if (r() < .75) { const q = P(-.38 + (i % 7) * .12, -.3 + Math.floor(i / 3) % 3 * .3); c.fillStyle = pick(r, ['#c0392b', '#ecf0f1', '#2c3e50', '#2b5fa8', '#f1c40f', '#7f8c8d']); c.fillRect(q.x - 2, q.y - 1.2, 4, 2.4); }
  const lp = P(.3, .3); c.strokeStyle = '#999'; c.lineWidth = 1; c.beginPath(); c.moveTo(lp.x, lp.y); c.lineTo(lp.x, lp.y - 14); c.stroke(); c.fillStyle = '#ffe9a8'; c.fillRect(lp.x - 2, lp.y - 16, 4, 2);
}
function drawStadium(c, p) {
  const st = p.st || { sport: 'football', c1: '#1f4e9c', c2: '#d6332a', name: 'Stadium' };
  const D = Object.assign({ roof: st.sport === 'arena' ? 'dome' : 'open', facade: 'steel', board: 'classic', suites: 'club', feature: 'none', field: 'grass', glow: 'none', plaza: 'none' }, st.design || {});
  const C = { x: 0, y: -16 };
  const RX = 60, RY = 30, H = D.suites === 'luxury' ? 30 : 26;
  const ell = (rx, ry, dy = 0) => { c.beginPath(); c.ellipse(C.x, C.y + dy, rx, ry, 0, 0, Math.PI * 2); };
  const FAC = { brick: ['#8e3b2a', '#b5573f', '#5e2419'], stone: ['#cfc4a8', '#eee6d2', '#9d937c'], steel: ['#717d89', '#9aa6b2', '#4b5560'], glass: ['#3c6d96', '#8cc0e3', '#24435e'] }[D.facade] || ['#717d89', '#9aa6b2', '#4b5560'];
  c.fillStyle = 'rgba(0,0,0,.25)'; ell(RX + 4, RY + 3, 4); c.fill();
  const wallPath = () => { c.beginPath(); c.ellipse(C.x, C.y, RX, RY, 0, 0, Math.PI); c.lineTo(C.x - RX, C.y - H); c.ellipse(C.x, C.y - H, RX, RY, 0, Math.PI, 0, true); c.closePath(); };
  if (D.facade === 'glass') { const g = c.createLinearGradient(-RX, 0, RX, 0); g.addColorStop(0, FAC[1]); g.addColorStop(.45, FAC[0]); g.addColorStop(1, FAC[2]); c.fillStyle = g; } else c.fillStyle = FAC[0];
  wallPath(); c.fill();
  c.save(); wallPath(); c.clip();
  for (let i = 0; i <= 22; i++) { const a = Math.PI * (i / 22); const x = C.x + Math.cos(a) * RX, y = C.y + Math.sin(a) * RY;
    if (D.facade === 'brick') { c.fillStyle = FAC[1]; c.beginPath(); c.moveTo(x - 1.7, y - 4); c.lineTo(x - 1.7, y - H + 9); c.arc(x, y - H + 9, 1.7, Math.PI, 0); c.lineTo(x + 1.7, y - 4); c.fill(); c.fillStyle = 'rgba(30,20,15,.55)'; c.fillRect(x - 1, y - H + 9, 2, H - 14); }
    else if (D.facade === 'stone') { c.fillStyle = FAC[1]; c.fillRect(x - 1.5, y - H + 3, 3, H - 4); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x + 1.5, y - H + 3, 1, H - 4); }
    else if (D.facade === 'steel') { c.strokeStyle = FAC[1]; c.lineWidth = .8; c.beginPath(); c.moveTo(x, y - 2); c.lineTo(x + 6, y - H + 3); c.moveTo(x, y - 2); c.lineTo(x - 6, y - H + 3); c.stroke(); }
    else { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - .4, y - H + 2, .8, H - 3); } }
  if (D.facade === 'glass') { c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.moveTo(-34, C.y + 22); c.lineTo(-22, C.y + 26); c.lineTo(-16, C.y - H); c.lineTo(-28, C.y - H - 4); c.fill(); }
  if (D.suites !== 'standard') { const band = D.suites === 'luxury' ? 5 : 3; c.fillStyle = D.suites === 'luxury' ? 'rgba(20,35,55,.92)' : 'rgba(20,35,55,.7)';
    c.beginPath(); c.ellipse(C.x, C.y - H * .55, RX + 1, RY + 1, 0, 0, Math.PI); c.lineTo(C.x - RX - 1, C.y - H * .55 - band); c.ellipse(C.x, C.y - H * .55 - band, RX + 1, RY + 1, 0, Math.PI, 0, true); c.closePath(); c.fill();
    for (let i = 1; i < 30; i++) { const a = Math.PI * (i / 30); c.fillStyle = 'rgba(255,214,120,.75)'; c.fillRect(C.x + Math.cos(a) * RX - .5, C.y + Math.sin(a) * RY - H * .55 - band + 1, 1, band - 2); } }
  c.restore();
  c.fillStyle = st.c2; c.beginPath(); c.ellipse(C.x, C.y - H, RX, RY, 0, 0, Math.PI); c.lineTo(C.x - RX, C.y - H + 3); c.ellipse(C.x, C.y - H + 3, RX, RY, 0, Math.PI, 0, true); c.closePath(); c.fill();
  if (D.glow === 'ribbon') { c.save(); c.shadowColor = st.c2; c.shadowBlur = 6; c.strokeStyle = shade(st.c2, .35); c.lineWidth = 1.6; c.beginPath(); c.ellipse(C.x, C.y - H * .3, RX + .5, RY + .5, 0, .05, Math.PI - .05); c.stroke();
    c.strokeStyle = shade(st.c1, .5); c.lineWidth = 1; c.beginPath(); c.ellipse(C.x, C.y - H * .3 + 2.5, RX + .5, RY + .5, 0, .1, Math.PI - .1); c.stroke(); c.restore(); }
  const fy = C.y - H + 11;
  if (st.sport === 'arena' || D.roof === 'dome') {
    const col = st.sport === 'arena' ? st.c1 : '#e9edf0';
    const g = c.createRadialGradient(C.x - 15, C.y - H - 16, 4, C.x, C.y - H, RX); g.addColorStop(0, shade(col, .45)); g.addColorStop(1, shade(col, -.18));
    c.fillStyle = g; c.beginPath(); c.ellipse(C.x, C.y - H, RX, RY, 0, Math.PI, 0); c.quadraticCurveTo(C.x, C.y - H - 32, C.x - RX, C.y - H); c.fill();
    c.beginPath(); c.ellipse(C.x, C.y - H, RX, RY, 0, 0, Math.PI); c.fillStyle = shade(col, .05); c.fill();
    c.strokeStyle = st.sport === 'arena' ? 'rgba(255,255,255,.35)' : 'rgba(120,130,140,.5)'; c.lineWidth = .8; for (let i = -3; i <= 3; i++) { c.beginPath(); c.ellipse(C.x, C.y - H, Math.abs(i) * 8.5 + 3, RY, 0, Math.PI, 0); c.stroke(); }
    if (D.facade === 'glass') { c.fillStyle = 'rgba(140,200,240,.22)'; c.beginPath(); c.ellipse(C.x - 14, C.y - H - 8, 14, 6, -.3, 0, 7); c.fill(); }
  } else {
    c.fillStyle = shade(st.c1, .1); ell(RX - 3, RY - 1.5, -H); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = .6; for (let k = 1; k < 5; k++) { ell(RX - 3 - k * 4.5, RY - 1.5 - k * 2.25, -H + k * 2); c.stroke(); }
    c.fillStyle = D.field === 'turf' ? '#2fa84f' : D.field === 'hybrid' ? '#3b9a40' : '#3f8f3a'; c.beginPath(); c.ellipse(C.x, fy, RX * .58, RY * .58, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = D.field === 'turf' ? 'rgba(255,255,255,.2)' : 'rgba(255,255,255,.12)'; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(C.x + i * 7 - 9, fy - 7); c.lineTo(C.x + i * 7 + 9, fy + 7); c.lineWidth = 3; c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = .8;
    if (st.sport === 'baseball') {
      const hp = { x: C.x, y: fy + 9 }; c.fillStyle = '#b67b4a';
      c.beginPath(); c.moveTo(hp.x, hp.y); c.lineTo(hp.x + 13, hp.y - 6.5); c.lineTo(hp.x, hp.y - 13); c.lineTo(hp.x - 13, hp.y - 6.5); c.closePath(); c.fill();
      c.fillStyle = '#3f8f3a'; c.beginPath(); c.moveTo(hp.x, hp.y - 3); c.lineTo(hp.x + 8, hp.y - 6.5); c.lineTo(hp.x, hp.y - 10); c.lineTo(hp.x - 8, hp.y - 6.5); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(hp.x - 26, hp.y - 13); c.lineTo(hp.x, hp.y); c.lineTo(hp.x + 26, hp.y - 13); c.stroke();
    } else {
      const A = (u, v) => ({ x: C.x + (u - v) * 22, y: fy + (u + v) * 11 });
      poly(c, [A(-.55, -.3), A(.55, -.3), A(.55, .3), A(-.55, .3)], null, 'rgba(255,255,255,.85)', .8);
      if (st.sport === 'football') { for (let i = -4; i <= 4; i++) { const a = A(i * .12, -.3), b = A(i * .12, .3); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
        [[-.6, st.c1], [.6, st.c2]].forEach(([u, col]) => poly(c, [A(u - .05, -.3), A(u + .05, -.3), A(u + .05, .3), A(u - .05, .3)], col)); }
      else { const a = A(0, -.3), b = A(0, .3); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.beginPath(); c.ellipse(C.x, fy, 6, 3, 0, 0, Math.PI * 2); c.stroke(); }
    }
    if (D.feature === 'ivy') { c.strokeStyle = '#2f6b2a'; c.lineWidth = 3.2; c.beginPath(); c.ellipse(C.x, fy, RX * .6, RY * .6, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      c.fillStyle = '#4f9a3f'; for (let i = 0; i < 26; i++) { const a = Math.PI * (1.05 + .9 * i / 25); c.beginPath(); c.arc(C.x + Math.cos(a) * RX * .6, fy + Math.sin(a) * RY * .6 + (i % 2), 1.1, 0, 7); c.fill(); } }
    if (D.feature === 'monster') { c.fillStyle = '#245a2b'; c.beginPath(); c.moveTo(C.x - 34, fy - 4); c.lineTo(C.x - 10, fy - 16); c.lineTo(C.x - 10, fy - 24); c.lineTo(C.x - 34, fy - 12); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(C.x - 24, fy - 17, 5, 3); }
    if (D.feature === 'pool') { c.fillStyle = '#5bc6e8'; c.beginPath(); c.ellipse(C.x + 22, fy - 9, 6, 3, 0, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = .6; c.stroke(); }
    if (D.feature === 'sculpture') { const sx = C.x + 4, sy = fy - 15; const cols = ['#ef3340', '#00a3e0', '#f5c542', '#41b6e6', '#ff8c1a'];
      for (let i = 0; i < 5; i++) { c.fillStyle = cols[i]; c.beginPath(); c.moveTo(sx, sy - i * 3); c.quadraticCurveTo(sx + 9 - i * 2, sy - 6 - i * 3, sx + 2, sy - 13 - i * 2); c.lineTo(sx - 1, sy - i * 3); c.fill(); } }
    if (D.roof === 'canopy') { c.save(); c.beginPath(); c.ellipse(C.x, C.y - H - 6, RX + 1, RY + .5, 0, 0, Math.PI * 2); c.ellipse(C.x, C.y - H - 6, RX * .66, RY * .66, 0, 0, Math.PI * 2);
      c.fillStyle = 'rgba(236,240,244,.82)'; c.fill('evenodd'); c.strokeStyle = 'rgba(80,90,100,.6)'; c.lineWidth = .6;
      for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; c.beginPath(); c.moveTo(C.x + Math.cos(a) * RX * .66, C.y - H - 6 + Math.sin(a) * RY * .66); c.lineTo(C.x + Math.cos(a) * (RX + 1), C.y - H - 6 + Math.sin(a) * (RY + .5)); c.stroke(); } c.restore(); }
    if (D.roof === 'retractable') { const ry = C.y - H - 12; c.strokeStyle = '#5b6570'; c.lineWidth = 2;
      for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(C.x + sx * 20 - 30, ry + 14); c.lineTo(C.x + sx * 20 + 30, ry - 14); c.stroke(); }
      c.save(); c.beginPath(); c.ellipse(C.x, ry, RX + 2, RY + 1, 0, 0, Math.PI * 2); c.clip();
      for (let k = 0; k < 2; k++) { const ox = 10 + k * 22, oy = -k * 11; c.fillStyle = k ? '#c7ced5' : '#dbe1e6';
        c.beginPath(); c.moveTo(C.x + ox - 48, ry + oy - 2); c.lineTo(C.x + ox - 2, ry + oy - 25); c.lineTo(C.x + ox + 22, ry + oy - 13); c.lineTo(C.x + ox - 24, ry + oy + 10); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(90,100,110,.6)'; c.lineWidth = .5; for (let i = 1; i < 6; i++) { const t = i / 6; c.beginPath(); c.moveTo(C.x + ox - 48 + 46 * t, ry + oy - 2 - 23 * t); c.lineTo(C.x + ox - 24 + 46 * t, ry + oy + 10 - 23 * t); c.stroke(); } }
      c.restore(); }
  }
  if (D.feature === 'columns') { for (let i = 2; i <= 16; i++) { const a = Math.PI * (i / 18); const x = C.x + Math.cos(a) * RX, y = C.y + Math.sin(a) * RY - H;
    c.fillStyle = '#f3eedf'; c.fillRect(x - 1.2, y - 12, 2.4, 12); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x + .6, y - 12, .6, 12); }
    c.beginPath(); c.ellipse(C.x, C.y - H - 12, RX, RY, 0, Math.PI * .1, Math.PI * .9); c.lineWidth = 2.2; c.strokeStyle = '#e9e1cb'; c.stroke(); }
  if (D.roof === 'open' || D.roof === 'retractable') for (const [u, v] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const b = { x: C.x + u * RX * .95, y: C.y + v * RY * .95 - H };
    c.strokeStyle = '#c8ccd0'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x, b.y - 26); c.stroke();
    c.fillStyle = '#fff6cf'; c.fillRect(b.x - 4, b.y - 30, 8, 4); c.fillStyle = 'rgba(255,246,207,.18)'; c.beginPath(); c.arc(b.x, b.y - 28, 7, 0, 7); c.fill();
  } else if (D.roof === 'canopy') { for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; c.fillStyle = 'rgba(255,246,207,.95)'; c.beginPath(); c.arc(C.x + Math.cos(a) * RX * .67, C.y - H - 6 + Math.sin(a) * RY * .67, .9, 0, 7); c.fill(); } }
  const open = st.sport !== 'arena' && D.roof !== 'dome';
  const sb = { x: C.x - RX * .55, y: C.y - RY * .7 - H };
  if (D.board === 'manual' && open) { c.fillStyle = '#1f5130'; c.fillRect(sb.x - 14, sb.y - 18, 28, 14); c.fillStyle = '#e9efe7';
    for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) c.fillRect(sb.x - 12 + k * 3, sb.y - 16 + r * 4, 1.8, 2.4);
    c.fillStyle = '#c8a24a'; c.fillRect(sb.x - 3, sb.y - 22, 6, 4); c.strokeStyle = '#555'; c.beginPath(); c.moveTo(sb.x, sb.y - 4); c.lineTo(sb.x, sb.y + 2); c.stroke(); }
  else if (D.board === 'mega' && open) { const g = c.createLinearGradient(sb.x - 18, 0, sb.x + 18, 0); g.addColorStop(0, st.c1); g.addColorStop(1, st.c2);
    c.fillStyle = '#0b0b0b'; c.fillRect(sb.x - 20, sb.y - 22, 40, 18); c.fillStyle = g; c.fillRect(sb.x - 18.5, sb.y - 20.5, 37, 15); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(sb.x - 14, sb.y - 15, 12, 2.2); c.fillRect(sb.x + 2, sb.y - 15, 12, 2.2);
    c.fillStyle = '#ffd76a'; c.fillRect(sb.x - 6, sb.y - 10, 12, 2); c.strokeStyle = '#555'; c.beginPath(); c.moveTo(sb.x - 8, sb.y - 4); c.lineTo(sb.x - 8, sb.y + 2); c.moveTo(sb.x + 8, sb.y - 4); c.lineTo(sb.x + 8, sb.y + 2); c.stroke(); }
  else if (D.board === 'halo' && open) { const hy = fy - 26; c.strokeStyle = 'rgba(200,205,210,.6)'; c.lineWidth = .5;
    for (const [dx, dy] of [[-RX * .7, -RY * .4], [RX * .7, -RY * .4], [-RX * .5, RY * .5], [RX * .5, RY * .5]]) { c.beginPath(); c.moveTo(C.x + dx, C.y - H + dy - 14); c.lineTo(C.x + dx * .2, hy); c.stroke(); }
    c.fillStyle = '#111'; c.beginPath(); c.ellipse(C.x, hy + 4, 14, 7, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = st.c1; c.fillRect(C.x - 14, hy - 3, 28, 7);
    c.fillStyle = '#111'; c.beginPath(); c.ellipse(C.x, hy - 3, 14, 7, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(C.x - 7, hy, 14, 1.5); }
  else if (open) { c.fillStyle = '#111'; c.fillRect(sb.x - 9, sb.y - 14, 18, 10); c.fillStyle = st.c2; c.fillRect(sb.x - 8, sb.y - 13, 16, 3); c.fillStyle = '#ffd76a'; c.fillRect(sb.x - 6, sb.y - 9, 4, 2); c.fillRect(sb.x + 2, sb.y - 9, 4, 2);
    c.strokeStyle = '#555'; c.beginPath(); c.moveTo(sb.x, sb.y - 4); c.lineTo(sb.x, sb.y + 2); c.stroke(); }
  if (D.glow === 'crown') { c.save(); c.shadowColor = '#fff6cf'; c.shadowBlur = 5; for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; c.fillStyle = i % 2 ? '#fff6cf' : shade(st.c2, .3); c.beginPath(); c.arc(C.x + Math.cos(a) * (RX + 1), C.y - H - 3 + Math.sin(a) * (RY + .5), 1.1, 0, 7); c.fill(); } c.restore(); }
  if (D.feature === 'clock') { const tx = C.x - 30, ty = C.y + RY - 6; c.fillStyle = '#8e3b2a'; c.fillRect(tx - 3, ty - 34, 6, 34); c.fillStyle = '#5e2419'; c.fillRect(tx + 1, ty - 34, 2, 34);
    c.fillStyle = '#f5efe0'; c.beginPath(); c.arc(tx, ty - 28, 3.2, 0, 7); c.fill(); c.strokeStyle = '#222'; c.lineWidth = .5; c.beginPath(); c.moveTo(tx, ty - 28); c.lineTo(tx, ty - 30.4); c.moveTo(tx, ty - 28); c.lineTo(tx + 1.6, ty - 28); c.stroke();
    c.fillStyle = '#3d4a55'; c.beginPath(); c.moveTo(tx - 4, ty - 34); c.lineTo(tx, ty - 41); c.lineTo(tx + 4, ty - 34); c.fill(); }
  if (D.plaza !== 'none') { const py = C.y + RY + 4;
    const tree = (x, y) => { c.fillStyle = '#5a3a22'; c.fillRect(x - .6, y - 4, 1.2, 4); c.fillStyle = '#3f8f3a'; c.beginPath(); c.arc(x, y - 6, 3.4, 0, 7); c.fill(); c.fillStyle = '#5fb04f'; c.beginPath(); c.arc(x - 1, y - 7, 1.6, 0, 7); c.fill(); };
    c.fillStyle = 'rgba(220,212,190,.9)'; c.beginPath(); c.ellipse(C.x, py + 4, 34, 9, 0, 0, Math.PI * 2); c.fill();
    if (D.plaza === 'fan' || D.plaza === 'beer') { for (const [x, y] of [[-26, py + 2], [26, py + 2], [-12, py + 9], [12, py + 9]]) tree(C.x + x, y); }
    if (D.plaza === 'fan') { for (let i = 0; i < 14; i++) { c.fillStyle = [st.c1, st.c2, '#fff'][i % 3]; c.fillRect(C.x - 18 + (i * 7 % 36), py + 1 + (i * 3 % 7), 1.2, 2); } }
    if (D.plaza === 'beer') { for (const x of [-8, 6]) { c.fillStyle = '#7a4a2a'; c.fillRect(C.x + x, py + 2, 8, 2); c.fillStyle = st.c1; c.beginPath(); c.moveTo(C.x + x - 1, py + 2); c.lineTo(C.x + x + 4, py - 3); c.lineTo(C.x + x + 9, py + 2); c.fill(); }
      for (let i = 0; i < 8; i++) { c.fillStyle = '#ffe38a'; c.beginPath(); c.arc(C.x - 16 + i * 4.5, py - 4 + Math.sin(i) * .8, .6, 0, 7); c.fill(); } }
    if (D.plaza === 'statue') { c.fillStyle = '#9d937c'; c.fillRect(C.x - 3, py - 1, 6, 5); c.fillStyle = '#6b4a2a'; c.fillRect(C.x - 1.2, py - 9, 2.4, 8); c.beginPath(); c.arc(C.x, py - 10.5, 1.6, 0, 7); c.fill(); c.fillRect(C.x + 1, py - 8, 4, 1.2);
      for (const x of [-22, 22]) tree(C.x + x, py + 4); }
    if (D.plaza === 'fountain') { c.fillStyle = '#d9d2bf'; c.beginPath(); c.ellipse(C.x, py + 3, 9, 4, 0, 0, 7); c.fill(); c.fillStyle = '#6cc3e6'; c.beginPath(); c.ellipse(C.x, py + 3, 7, 3, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(230,248,255,.9)'; c.lineWidth = 1; c.beginPath(); c.moveTo(C.x, py + 3); c.quadraticCurveTo(C.x, py - 9, C.x - 4, py + 1); c.moveTo(C.x, py + 3); c.quadraticCurveTo(C.x, py - 9, C.x + 4, py + 1); c.stroke();
      for (const x of [-24, 24]) tree(C.x + x, py + 3); }
  }
  if (D.feature === 'marquee') { const mx = C.x + 14, my = C.y + RY - 2; c.fillStyle = '#333'; c.fillRect(mx - 1, my - 2, 2, 10);
    c.fillStyle = '#b8212b'; c.fillRect(mx - 16, my - 14, 32, 12); c.strokeStyle = '#ffe9a8'; c.lineWidth = .8; c.strokeRect(mx - 15, my - 13, 30, 10);
    c.fillStyle = '#fff'; c.font = 'bold 5px sans-serif'; c.textAlign = 'center'; c.fillText((st.name || '').split(' ')[0].toUpperCase().slice(0, 12), mx, my - 6.5);
    for (let i = 0; i < 9; i++) { c.fillStyle = '#ffe38a'; c.beginPath(); c.arc(mx - 14 + i * 3.5, my - 3.6, .6, 0, 7); c.fill(); } }
}

/* ---------- sprite cache ---------- */
function spriteKey(p) { return [p.mon ? p.mon.kind : '', p.st ? p.st.sport + p.st.c1 + p.st.c2 + p.st.name + (p.st.design ? Object.values(p.st.design).join('') : '') : '', p.size || 1, p.type, p.units, Math.round(p.cond / 12), p.tier, p.owner, p.forSale ? p.deal : 0, p.build ? p.build.type + p.build.m : '', p.reno ? 1 : 0].join('|'); }
function getSprite(p) {
  const key = spriteKey(p);
  if (p._sk === key && p._sp) return p._sp;
  const h = pHeight(p) + 70 + (p.size === 2 ? 40 : 0);
  const w = p.type === 'stadium' || p.size === 2 || (p.build && p.build.type === 'stadium') ? 170 : 84;
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * SPR_S); cv.height = Math.ceil((h + 24) * SPR_S);
  const c = cv.getContext('2d'); c.setTransform(SPR_S, 0, 0, SPR_S, w / 2 * SPR_S, h * SPR_S);
  drawProp(c, p);
  p._sp = { cv, ox: w / 2, oy: h, w, h: h + 24 }; p._sk = key;
  return p._sp;
}
function groundStyle(p) {
  if (!p) return null;
  if (p.build || p.type === 'land') return 'dirt';
  if (['strip', 'mall', 'motel', 'warehouse', 'industrial', 'garage'].includes(p.type)) return 'asphalt';
  if (['sfh', 'duplex', 'vacation', 'complex', 'resort'].includes(p.type)) return 'lawn';
  return 'plaza';
}

/* ---------- thumbnails for cards ---------- */
const THUMBS = new Map();
function thumb(p) {
  const key = spriteKey(p) + '|' + p.c;
  if (THUMBS.has(key)) return THUMBS.get(key);
  const sp = getSprite(p);
  const W = 160, H = 120; const cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2;
  const c = cv.getContext('2d'); c.scale(2, 2);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b2531'); g.addColorStop(1, '#0f151c'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const bh = pHeight(p) + 46; const wide = p.type === 'stadium' || p.size === 2;
  const sc = Math.min(clamp((H - 16) / bh, .22, 2.1), wide ? 1 : 9);
  c.save(); c.translate(W / 2, H - 4 - 32 * sc); c.scale(sc, sc);
  const gs = groundStyle(p);
  poly(c, [P(-.5, -.5), P(.5, -.5), P(.5, .5), P(-.5, .5)], { dirt: '#a68d64', asphalt: '#5b5c60', lawn: '#7da35a', plaza: '#b9b3a3' }[gs] || '#b9b3a3', 'rgba(0,0,0,.4)');
  c.drawImage(sp.cv, -sp.ox, -sp.oy, sp.w, sp.h);
  c.restore();
  const url = cv.toDataURL();
  if (THUMBS.size > 400) THUMBS.clear();
  THUMBS.set(key, url);
  return url;
}

/* ---------- terrain helpers ---------- */
function drawFreeway(c, cx, cy, d, t) {
  const ns = t.x % 5 === 2, ew = t.y % 5 === 2; const Q = (u, v) => QL(cx, cy, u, v);
  poly(c, d, '#4a4c50');
  if (ns && ew) { poly(c, d, '#505257'); return; }
  const lane = (u0, u1, v) => { const a = ns ? Q(v, u0) : Q(u0, v), b = ns ? Q(v, u1) : Q(u1, v); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); };
  c.setLineDash([3, 4]); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .7; lane(0, 1, .25); lane(0, 1, .75); c.setLineDash([]);
  c.strokeStyle = '#b9b3a3'; c.lineWidth = 2.2; lane(0, 1, .5);            // concrete median barrier
  c.strokeStyle = 'rgba(245,200,70,.6)'; c.lineWidth = .6; lane(0, 1, .46); lane(0, 1, .54);
}
function drawAirport(c, cx, cy, d, t, tiles) {
  poly(c, d, '#8f8c80');
  const Q = (u, v) => QL(cx, cy, u, v);
  poly(c, [Q(0, .28), Q(1, .28), Q(1, .72), Q(0, .72)], '#4c4e52');
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = .9; c.setLineDash([3, 3]);
  c.beginPath(); const a = Q(0, .5), b = Q(1, .5); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.setLineDash([]);
  c.strokeStyle = 'rgba(245,200,70,.6)'; c.lineWidth = .6; c.beginPath(); const e = Q(0, .85), f = Q(1, .85); c.moveTo(e.x, e.y); c.lineTo(f.x, f.y); c.stroke();
}
function drawPlane(c, cx, cy) {
  c.save(); c.translate(cx, cy);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(2, 6, 12, 4, .45, 0, 7); c.fill();
  c.fillStyle = '#f2f4f6'; c.strokeStyle = '#7d8590'; c.lineWidth = .5;
  c.beginPath(); c.moveTo(-12, -6); c.lineTo(12, 6); c.lineTo(10, 7); c.lineTo(-13, -4); c.closePath(); c.fill(); c.stroke();      // fuselage
  c.beginPath(); c.moveTo(-6, 1); c.lineTo(4, -6); c.lineTo(6, -5); c.lineTo(1, 2); c.closePath(); c.fill(); c.stroke();           // wing
  c.beginPath(); c.moveTo(-2, 0); c.lineTo(-6, 9); c.lineTo(-3, 9); c.lineTo(2, 2); c.closePath(); c.fill(); c.stroke();           // wing
  c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(-12, -6); c.lineTo(-13, -12); c.lineTo(-10, -11); c.lineTo(-9, -4); c.closePath(); c.fill(); // tail
  c.restore();
}
function drawWaterish(c, cx, cy, d, k, t, tiles) {
  if (k === 'wash') { poly(c, d, '#cdb68a'); c.fillStyle = 'rgba(120,100,70,.35)'; for (let i = 0; i < 5; i++) c.fillRect(cx - 14 + ((t.x * 13 + i * 7) % 28), cy + 10 + ((t.y * 5 + i * 3) % 12), 2, 1.3); return; }
  if (k === 'channel') { poly(c, d, '#a29e94'); poly(c, [{ x: cx, y: cy + 10 }, { x: cx + 12, y: cy + 16 }, { x: cx, y: cy + 22 }, { x: cx - 12, y: cy + 16 }], '#4f7f8f'); return; }
  if (k === 'canal') { poly(c, d, '#b7ae98'); poly(c, [{ x: cx, y: cy + 7 }, { x: cx + 18, y: cy + 16 }, { x: cx, y: cy + 25 }, { x: cx - 18, y: cy + 16 }], '#3d7f9a'); return; }
  poly(c, d, k === 'river' ? '#2f6c88' : '#2b5f7c');
  c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = .8; c.beginPath(); c.moveTo(cx - 10, cy + 14); c.lineTo(cx - 2, cy + 12); c.moveTo(cx + 4, cy + 20); c.lineTo(cx + 12, cy + 18); c.stroke();
  if (k === 'river') { // sandy banks where the river meets land
    const land = (dx, dy) => { const n = tiles[(t.y + dy) * N + (t.x + dx)]; return n && !WATERY.has(n.k) && t.x + dx >= 0 && t.x + dx < N && t.y + dy >= 0 && t.y + dy < N; };
    c.strokeStyle = '#8f8a6a'; c.lineWidth = 2;
    const edge = (a, b) => { const A = QL(cx, cy, a[0], a[1]), B = QL(cx, cy, b[0], b[1]); c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke(); };
    if (t.y > 0 && land(0, -1)) edge([0, 0], [1, 0]);
    if (t.x > 0 && land(-1, 0)) edge([0, 0], [0, 1]);
    if (t.y < N - 1 && land(0, 1)) edge([0, 1], [1, 1]);
    if (t.x < N - 1 && land(1, 0)) edge([1, 0], [1, 1]);
  }
}
function drawBridge(c, cx, cy, t) {
  const ns = t.x % 5 === 2, ew = t.y % 5 === 2;
  const Q = (u, v) => QL(cx, cy, u, v);   // tile-local (0..1) -> screen
  let deck;
  if (ns && ew) deck = [Q(0, 0), Q(1, 0), Q(1, 1), Q(0, 1)];
  else if (ns) deck = [Q(.18, 0), Q(.82, 0), Q(.82, 1), Q(.18, 1)];
  else deck = [Q(0, .18), Q(1, .18), Q(1, .82), Q(0, .82)];
  poly(c, deck.map(p => ({ x: p.x, y: p.y + 3 })), 'rgba(0,0,0,.35)');
  poly(c, deck, '#5d5f63', '#c9c3b4', 1.2);
  c.strokeStyle = 'rgba(240,215,110,.55)'; c.lineWidth = .8; c.setLineDash([4, 4]); c.beginPath();
  if (ns && !ew) { c.moveTo(Q(.5, 0).x, Q(.5, 0).y); c.lineTo(Q(.5, 1).x, Q(.5, 1).y); }
  else if (ew && !ns) { c.moveTo(Q(0, .5).x, Q(0, .5).y); c.lineTo(Q(1, .5).x, Q(1, .5).y); }
  c.stroke(); c.setLineDash([]);
}
function drawPier(c, cx, cy) {
  const Q = (u, v) => QL(cx, cy, u, v);
  poly(c, [Q(0, .2), Q(1, .2), Q(1, .8), Q(0, .8)], '#9c7a52', '#5e4630', .8);
  c.strokeStyle = 'rgba(60,40,20,.45)'; c.lineWidth = .5;
  for (let i = 1; i < 8; i++) { const a = Q(i / 8, .2), b = Q(i / 8, .8); c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
}
function drawRail(c, cx, cy, t, tiles) {
  const at = (dx, dy) => { const x = t.x + dx, y = t.y + dy; return x >= 0 && y >= 0 && x < N && y < N && tiles[y * N + x].k === 'rail'; };
  const alongX = at(1, 0) || at(-1, 0) || !(at(0, 1) || at(0, -1));
  const Q = (u, v) => QL(cx, cy, u, v);
  const seg = (a, b, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); };
  poly(c, alongX ? [Q(0, .3), Q(1, .3), Q(1, .7), Q(0, .7)] : [Q(.3, 0), Q(.7, 0), Q(.7, 1), Q(.3, 1)], '#7d766b');
  for (let i = 0; i < 8; i++) { const u = (i + .5) / 8; alongX ? seg(Q(u, .35), Q(u, .65), '#5a4632', 1.2) : seg(Q(.35, u), Q(.65, u), '#5a4632', 1.2); }
  for (const o of [.42, .58]) alongX ? seg(Q(0, o), Q(1, o), '#c8ccd0', .8) : seg(Q(o, 0), Q(o, 1), '#c8ccd0', .8);
}
function drawMountain(c, cx, cy, x, y, t) {
  const r = mulberry32(x * 131 + y * 17 + 7);
  const h = 22 + r() * 22, ox = (r() - .5) * 10;
  const apex = { x: cx + ox, y: cy - h };
  const L = { x: cx - 32, y: cy }, B = { x: cx, y: cy + 15 }, Rr = { x: cx + 32, y: cy };
  const base = t.snow ? '#7a7066' : '#a57d58';
  poly(c, [L, B, apex], shade(base, .08), 'rgba(0,0,0,.2)');
  poly(c, [B, Rr, apex], shade(base, -.22), 'rgba(0,0,0,.2)');
  if (t.snow || h > 38) {
    const s = .32; const sl = lerpP(apex, L, s), sb = lerpP(apex, B, s), sr = lerpP(apex, Rr, s);
    poly(c, [sl, sb, apex], '#f2f4f6'); poly(c, [sb, sr, apex], '#cfd5dc');
  }
}
function drawHill(c, cx, cy, x, y) {
  const r = mulberry32(x * 71 + y * 29 + 3);
  const h = 10 + r() * 10;
  c.fillStyle = '#7f8a4f'; c.beginPath(); c.ellipse(cx, cy + 4, 30, 13, 0, Math.PI, 0); c.lineTo(cx + 30, cy + 4); c.quadraticCurveTo(cx, cy - h * 2, cx - 30, cy + 4); c.fill();
  c.fillStyle = 'rgba(255,255,255,.08)'; c.beginPath(); c.ellipse(cx - 6, cy - h * .6, 12, 5, 0, 0, 7); c.fill();
  c.save(); c.translate(cx, cy - h * .3);
  for (let i = 0; i < 3; i++) if (r() < .7) tree(c, -.25 + r() * .5, -.15 + r() * .3, .6, pick(r, ['#4f6a2e', '#5d7a35']));
  if (r() < .5) { const hx = -6 + r() * 12, hy = -h * .4; c.fillStyle = '#e8e0d0'; c.fillRect(hx, hy - 4, 7, 4); c.fillStyle = '#9a4b35'; c.fillRect(hx - 1, hy - 6, 9, 2); }
  c.restore();
}


/* ---------- ground detail: roads + sea (static, baked into the city cache) ---------- */
function tHash(x, y) { let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function quadQL(c, cx, cy, pts, fill) { c.beginPath(); pts.forEach(([u, v], i) => { const q = QL(cx, cy, u, v); i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); }); c.closePath(); c.fillStyle = fill; c.fill(); }
function lineQL(c, cx, cy, a, b) { const A = QL(cx, cy, a[0], a[1]), B = QL(cx, cy, b[0], b[1]); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); }
const ROADISH = new Set(['road', 'bridge']);
function drawRoad(c, cx, cy, d, t, tiles) {
  const R = (x, y) => { if (x < 0 || y < 0 || x >= N || y >= N) return true; return ROADISH.has(tiles[y * N + x].k); };
  const xp = R(t.x + 1, t.y), xm = R(t.x - 1, t.y), yp = R(t.x, t.y + 1), ym = R(t.x, t.y - 1);
  const h = tHash(t.x, t.y);
  const asp = mixHex('#4b4e53', '#53565b', h); poly(c, d, asp, asp, .8);
  // asphalt patches / wear
  c.fillStyle = 'rgba(0,0,0,.07)'; const pp = QL(cx, cy, .2 + h * .5, .25 + ((h * 7) % 1) * .4); c.beginPath(); c.ellipse(pp.x, pp.y, 5 + h * 4, 2.2 + h * 2, 0, 0, Math.PI * 2); c.fill();
  // sidewalks on every edge that meets a block
  const SW = SNOW ? '#dde3e6' : '#b5b0a4', CURB = '#8e8a80', w = .16;
  if (!xp) { quadQL(c, cx, cy, [[1 - w, 0], [1, 0], [1, 1], [1 - w, 1]], SW); c.strokeStyle = CURB; c.lineWidth = .7; c.beginPath(); lineQL(c, cx, cy, [1 - w, 0], [1 - w, 1]); c.stroke(); }
  if (!xm) { quadQL(c, cx, cy, [[0, 0], [w, 0], [w, 1], [0, 1]], SW); c.strokeStyle = CURB; c.lineWidth = .7; c.beginPath(); lineQL(c, cx, cy, [w, 0], [w, 1]); c.stroke(); }
  if (!yp) { quadQL(c, cx, cy, [[0, 1 - w], [1, 1 - w], [1, 1], [0, 1]], SW); c.strokeStyle = CURB; c.lineWidth = .7; c.beginPath(); lineQL(c, cx, cy, [0, 1 - w], [1, 1 - w]); c.stroke(); }
  if (!ym) { quadQL(c, cx, cy, [[0, 0], [1, 0], [1, w], [0, w]], SW); c.strokeStyle = CURB; c.lineWidth = .7; c.beginPath(); lineQL(c, cx, cy, [0, w], [1, w]); c.stroke(); }
  const alongX = xp || xm, alongY = yp || ym;
  if (alongX && alongY) {
    // intersection: zebra crosswalks on each approach
    c.strokeStyle = 'rgba(235,235,225,.72)'; c.lineWidth = 1.3; c.beginPath();
    for (let k = .22; k <= .78; k += .11) {
      if (xp) lineQL(c, cx, cy, [.8, k], [.95, k]); if (xm) lineQL(c, cx, cy, [.05, k], [.2, k]);
      if (yp) lineQL(c, cx, cy, [k, .8], [k, .95]); if (ym) lineQL(c, cx, cy, [k, .05], [k, .2]);
    }
    c.stroke();
  } else {
    c.strokeStyle = 'rgba(240,206,90,.75)'; c.lineWidth = .9; c.setLineDash([3.5, 3.5]); c.beginPath();
    if (alongY) lineQL(c, cx, cy, [.5, 0], [.5, 1]); else lineQL(c, cx, cy, [0, .5], [1, .5]);
    c.stroke(); c.setLineDash([]);
    // faint lane edge lines
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = .5; c.beginPath();
    if (alongY) { lineQL(c, cx, cy, [.24, 0], [.24, 1]); lineQL(c, cx, cy, [.76, 0], [.76, 1]); } else { lineQL(c, cx, cy, [0, .24], [1, .24]); lineQL(c, cx, cy, [0, .76], [1, .76]); }
    c.stroke();
  }
}
function drawSea(c, cx, cy, d, t, tiles) {
  const h = tHash(t.x, t.y);
  // deeper water away from shore
  let shore = 9; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = t.x + dx, y = t.y + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue; if (!WATERY.has(tiles[y * N + x].k)) shore = Math.min(shore, Math.hypot(dx, dy)); }
  const deep = clamp((shore - 1) / 2.2, 0, 1);
  const sea = mixHex(mixHex('#357590', '#23546f', deep), '#2a6280', h * .15); poly(c, d, sea, sea, 1);
  c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = .8; c.beginPath();
  for (let i = 0; i < 2; i++) { const a = QL(cx, cy, .15 + ((h * 3 + i * .45) % .7), .2 + i * .45), b = QL(cx, cy, .35 + ((h * 3 + i * .45) % .7), .2 + i * .45); c.moveTo(a.x, a.y); c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 1.2, b.x, b.y); }
  c.stroke();
  // foam where the sea meets land
  const L = (x, y) => x >= 0 && y >= 0 && x < N && y < N && !WATERY.has(tiles[y * N + x].k);
  const f = .1, FOAM = 'rgba(225,242,250,.42)', SAND = 'rgba(214,196,150,.55)';
  const band = (pts, pts2) => { quadQL(c, cx, cy, pts2, SAND); quadQL(c, cx, cy, pts, FOAM); };
  if (L(t.x + 1, t.y)) band([[1 - f * 2, 0], [1 - f, 0], [1 - f, 1], [1 - f * 2, 1]], [[1 - f, 0], [1, 0], [1, 1], [1 - f, 1]]);
  if (L(t.x - 1, t.y)) band([[f, 0], [f * 2, 0], [f * 2, 1], [f, 1]], [[0, 0], [f, 0], [f, 1], [0, 1]]);
  if (L(t.x, t.y + 1)) band([[0, 1 - f * 2], [1, 1 - f * 2], [1, 1 - f], [0, 1 - f]], [[0, 1 - f], [1, 1 - f], [1, 1], [0, 1]]);
  if (L(t.x, t.y - 1)) band([[0, f], [1, f], [1, f * 2], [0, f * 2]], [[0, 0], [1, 0], [1, f], [0, f]]);
}
/* ---------- building shadows: one union path so overlaps don't stack ---------- */
function hull(pts) {
  pts = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  up.pop(); lo.pop(); return lo.concat(up);
}
const SUN = { x: .72, y: .2 };   // shadow offset per pixel of height (screen space — light stays put when you rotate)
function drawShadows(c, city) {
  c.save(); c.beginPath();
  for (const p of G.props) {
    if (p.c !== city || p.merged != null) continue;
    const t = p.build ? p.build.type : p.type; if (t === 'land' || t === 'parking') continue;
    const h = Math.min(260, pHeight(p) * (p.build ? clamp(p.build.m / Math.max(1, p.build.total), .15, 1) : 1)); if (h < 6) continue;
    const big = isBigP(p); const x0 = big ? p.x - .92 : p.x + .14, x1 = big ? p.x + .92 : p.x + .86, y0 = big ? p.y - .92 : p.y + .14, y1 = big ? p.y + .92 : p.y + .86;
    const base = [scr(x0, y0), scr(x1, y0), scr(x1, y1), scr(x0, y1)];
    const k = t === 'stadium' ? .45 : 1, dx = SUN.x * h * k, dy = SUN.y * h * k;
    const hl = hull(base.concat(base.map(q => ({ x: q.x + dx, y: q.y + dy }))));
    hl.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.closePath();
  }
  c.fillStyle = 'rgba(12,16,34,.24)'; c.fill('nonzero'); c.restore();
}
/* ---------- ambient: diorama base, water glints, drifting cloud shadows, vignette ---------- */
let CLOUD_SPR = null;
function cloudSprite() {
  if (CLOUD_SPR) return CLOUD_SPR;
  const cv = document.createElement('canvas'); cv.width = 420; cv.height = 200; const c = cv.getContext('2d'); const r = mulberry32(11);
  for (let i = 0; i < 9; i++) { const x = 90 + r() * 240, y = 70 + r() * 60, rad = 40 + r() * 50; const g = c.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, 'rgba(10,14,30,.55)'); g.addColorStop(1, 'rgba(10,14,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill(); }
  return (CLOUD_SPR = cv);
}
/* ============================================================
   CITY VIEW
   ============================================================ */
const CityView = {
  cv: null, ctx: null, cache: null, cctx: null, city: null, dirty: true,
  cam: { x: 0, y: 300, z: .85 }, tgt: { x: 0, y: 300, z: .85 }, vel: { x: 0, y: 0 }, anchor: null, onHover: null, hover: null, overlay: 'normal', cars: [], floats: [], t: 0,
  attach(canvas) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); if (ROT !== (G.rot || 0)) { ROT = G.rot || 0; this.dirty = true; }
    this.bind(); this.setCity(G.view, true);
  },
  detach() { this.cv = null; },
  setCity(id, keepCam) {
    const changed = this.city !== id;
    this.city = id; G.view = id; this.dirty = true;
    if (changed || !keepCam) { this.centerDefault(); this.cam.x = this.tgt.x; this.cam.y = this.tgt.y; }
    this.initCars();
  },
  centerDefault() {
    const mine = G.props.filter(p => p.c === this.city && p.owner === 0);
    const sel = G.sel != null ? G.props[G.sel] : null;
    const t = sel && sel.c === this.city ? sel : mine[0];
    if (t) this.centerOn(t.x, t.y); else { const [x, y] = CITY[this.city].center; this.centerOn(x, y); }
  },
  centerOn(x, y, instant) { const q = scr(x, y); this.tgt.x = q.x; this.tgt.y = q.y - 30; this.anchor = null; if (instant) { this.cam.x = this.tgt.x; this.cam.y = this.tgt.y; } },
  /* ---------- victory parade: buses in team colors roll down the nearest main street ---------- */
  startParade(tro) {
    const tm = (G.teams || []).find(t => tro.id && tro.id.indexOf(t.id) >= 0 && t.owner === 0) || null;
    const city = tro.city; const tiles = TILES[city]; if (!tiles) return;
    const hp = tm && tm.vp != null ? G.props[tm.vp] : null; const ox = hp ? hp.x : 15, oy = hp ? hp.y : 15;
    let best = null;   // longest straight run of road near the stadium
    for (const axis of ['x', 'y']) for (let k = 0; k < N; k++) {
      let run = []; const runs = [];
      for (let i = 0; i < N; i++) { const x = axis === 'x' ? i : k, y = axis === 'x' ? k : i; const t = tiles[y * N + x]; if (t && (t.k === 'road' || t.k === 'bridge')) run.push([x, y]); else { if (run.length) runs.push(run); run = []; } }
      if (run.length) runs.push(run);
      for (const r of runs) { if (r.length < 6) continue; const mid = r[Math.floor(r.length / 2)]; const d = Math.hypot(mid[0] - ox, mid[1] - oy); const sc = r.length - d * 1.6; if (!best || sc > best.sc) best = { sc, r }; }
    }
    if (!best) return;
    const path = best.r.slice(0, 16).map(([x, y]) => [x + .5, y + .5]);
    const rnd = mulberry32(7); const crowd = [];
    for (let i = 0; i < path.length; i++) for (let k = 0; k < 9; k++) { const side = k % 2 ? 1 : -1; const [x, y] = path[i]; const along = (rnd() - .5) * .9, off = side * (.36 + rnd() * .12);
      const horiz = path.length > 1 && Math.abs(path[1][0] - path[0][0]) > 0; crowd.push({ x: horiz ? x + along : x + off, y: horiz ? y + off : y + along, col: [tro.c1, tro.c2, '#fff', '#f5d76e'][k % 4], ph: rnd() * 6 }); }
    this.parade = { city, path, crowd, t: 0, c1: tro.c1, c2: tro.c2, name: tro.name, year: tro.year, dur: 26000 };
    const mid = path[Math.floor(path.length / 2)]; this.centerOn(mid[0], mid[1]); this.tgt.z = Math.max(this.tgt.z, 1.6);
  },
  drawBase(c) {   // the city sits on a diorama slab instead of floating in a void
    const cs = [scr(0, 0), scr(N, 0), scr(N, N), scr(0, N)];
    let B = cs[0], L = cs[0], Rr = cs[0]; for (const q of cs) { if (q.y > B.y) B = q; if (q.x < L.x) L = q; if (q.x > Rr.x) Rr = q; }
    const D = 46, def = CITY[this.city] || {};
    const top = def.desert ? '#b48d5c' : this._snow ? '#e4eaee' : '#6d8a45', soil = def.desert ? '#8a6a45' : '#5a4532', rock = def.desert ? '#6e5338' : '#3d3027';
    const face = (A, Bq, dark) => {
      const g = c.createLinearGradient(0, Math.min(A.y, Bq.y), 0, Math.max(A.y, Bq.y) + D); g.addColorStop(0, shade(soil, dark)); g.addColorStop(1, shade(rock, dark - .15));
      poly(c, [A, Bq, { x: Bq.x, y: Bq.y + D }, { x: A.x, y: A.y + D }], g);
      poly(c, [A, Bq, { x: Bq.x, y: Bq.y + 5 }, { x: A.x, y: A.y + 5 }], shade(top, dark));
      c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; c.beginPath();
      for (const f of [.45, .7]) { c.moveTo(A.x, A.y + D * f); c.lineTo(Bq.x, Bq.y + D * f); } c.stroke();
    };
    c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 40 * this.cam.z; c.shadowOffsetY = 18 * this.cam.z;
    poly(c, [L, B, Rr, { x: Rr.x, y: Rr.y + D }, { x: B.x, y: B.y + D }, { x: L.x, y: L.y + D }], '#000'); c.restore();
    face(L, B, -.05); face(B, Rr, -.3);
  },
  drawWaterFx(c) {   // sun glints that twinkle on open water
    const pts = this.waterPts; if (!pts || !pts.length) return;
    const t = this.t / 1000; c.lineCap = 'round'; c.lineWidth = 1.1;
    for (const p of pts) {
      const ph = Math.sin(t * 1.3 + p.h * 40); if (ph < .55) continue;
      const a = (ph - .55) / .45; c.strokeStyle = `rgba(255,255,240,${(a * .55).toFixed(3)})`;
      const ox = (p.h - .5) * 30, oy = ((p.h * 7) % 1 - .5) * 12; c.beginPath(); c.moveTo(p.x + ox - 3, p.y + oy); c.lineTo(p.x + ox + 3, p.y + oy - 1); c.stroke();
    }
    c.lineCap = 'butt';
  },
  drawClouds(c, k = 1) {   // slow cloud shadows drifting across the city
    const spr = cloudSprite(); const t = this.t / 1000; const span = N * 64 + 900;
    c.save(); c.globalAlpha = .5 * k;
    for (let i = 0; i < 4; i++) {
      const sp = 6 + i * 2.5, x = ((i * 523 + t * sp) % span) - span / 2 - 200, y = -60 + i * 230 + Math.sin(t / 20 + i) * 30;
      c.drawImage(spr, x, y + i * 40, 420 * (1 + i * .15), 200 * (1 + i * .15));
    }
    c.restore();
  },
  drawVignette(c, w, h) {
    if (!this._vig || this._vig.w !== w || this._vig.h !== h) { const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.38)'); this._vig = { w, h, g }; }
    c.fillStyle = this._vig.g; c.fillRect(0, 0, w, h);
  },
  drawBoats(c) {
    if (!this.boats || !this.deep) return;
    const now = this.t, dt = Math.min(.1, (now - (this._bt || now)) / 1000); this._bt = now;
    const isDeep = (x, y) => this.deep.has(Math.floor(y) * N + Math.floor(x));
    for (const b of this.boats) {
      const nx = b.x + b.dx * b.sp * dt, ny = b.y + b.dy * b.sp * dt;
      if (!isDeep(nx + b.dx * .45, ny + b.dy * .45)) {   // turn: try left/right, else reverse
        const opts = [[b.dy, -b.dx], [-b.dy, b.dx]].filter(([dx, dy]) => isDeep(b.x + dx * .9, b.y + dy * .9));
        [b.dx, b.dy] = opts.length ? opts[Math.floor(Math.random() * opts.length)] : [-b.dx, -b.dy];
      } else { b.x = nx; b.y = ny; }
      b.trail.push([b.x, b.y]); if (b.trail.length > 46) b.trail.shift();
      const p = scr(b.x, b.y), f = scr(b.x + b.dx, b.y + b.dy); let vx = f.x - p.x, vy = f.y - p.y; const L = Math.hypot(vx, vy) || 1; vx /= L; vy /= L; const nx2 = -vy, ny2 = vx;
      // wake
      if (b.trail.length > 3) { c.strokeStyle = 'rgba(235,248,255,.32)'; c.lineWidth = 1.2; c.beginPath();
        for (let i = 0; i < b.trail.length; i += 3) { const q = scr(b.trail[i][0], b.trail[i][1]); const spread = (b.trail.length - i) * .09; i ? c.lineTo(q.x + nx2 * spread, q.y + ny2 * spread) : c.moveTo(q.x + nx2 * spread, q.y + ny2 * spread); }
        c.lineTo(p.x, p.y);
        for (let i = b.trail.length - 1; i >= 0; i -= 3) { const q = scr(b.trail[i][0], b.trail[i][1]); const spread = (b.trail.length - i) * .09; c.lineTo(q.x - nx2 * spread, q.y - ny2 * spread); }
        c.stroke(); }
      const len = b.kind === 'ferry' ? 11 : b.kind === 'tug' ? 6 : 8, wid = b.kind === 'ferry' ? 3.6 : 2.6;
      const P2 = (a, n, z = 0) => ({ x: p.x + vx * a + nx2 * n, y: p.y + vy * a + ny2 * n - z });
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(p.x + 1.5, p.y + 1, len * .8, wid * .8, Math.atan2(vy, vx), 0, Math.PI * 2); c.fill();
      poly(c, [P2(len, 0), P2(len * .35, wid), P2(-len * .8, wid * .85), P2(-len * .8, -wid * .85), P2(len * .35, -wid)], b.kind === 'tug' ? '#c0392b' : '#f4f1ea', 'rgba(0,0,0,.35)', .5);
      if (b.kind === 'sail') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(p.x, p.y - 15); c.lineTo(p.x + 6, p.y - 2); c.lineTo(p.x - 1, p.y - 2); c.closePath(); c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = .5; c.stroke(); c.fillStyle = b.col; c.beginPath(); c.moveTo(p.x - 1.5, p.y - 12); c.lineTo(p.x - 6, p.y - 2); c.lineTo(p.x - 1.5, p.y - 2); c.closePath(); c.fill(); }
      else if (b.kind === 'ferry') { poly(c, [P2(len * .5, wid * .7, 4), P2(-len * .6, wid * .7, 4), P2(-len * .6, -wid * .7, 4), P2(len * .5, -wid * .7, 4)], '#e9edf2', 'rgba(0,0,0,.3)', .5); c.fillStyle = b.col; c.fillRect(p.x - 1, p.y - 8, 2.5, 3.5); }
      else if (b.kind === 'speed') { poly(c, [P2(len * .2, wid * .5, 2), P2(-len * .3, wid * .5, 2), P2(-len * .3, -wid * .5, 2)], b.col); }
      else { c.fillStyle = '#f4f1ea'; c.fillRect(p.x - 2, p.y - 6, 4, 4); c.fillStyle = '#333'; c.fillRect(p.x - .8, p.y - 9, 1.6, 3); }
    }
  },
  drawSnowfall(c, w, h) {
    const t = this.t / 1000; c.fillStyle = 'rgba(255,255,255,.8)';
    for (let i = 0; i < 140; i++) {
      const r1 = tHash(i, 7), r2 = tHash(i, 13), r3 = tHash(i, 29); const sp = 18 + r3 * 40;
      const y = (r2 * (h + 20) + t * sp) % (h + 20) - 10, x = (r1 * w + Math.sin(t * .8 + i) * 14 + t * 6) % w;
      c.globalAlpha = .35 + r3 * .5; c.beginPath(); c.arc(x, y, .8 + r3 * 1.6, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
  },
  /* ---------- day / night ---------- */
  todMode: (() => { try { return localStorage.getItem('aree_tod') || 'auto'; } catch (e) { return 'auto'; } })(),
  cycleTod() { const order = ['auto', 'day', 'sunset', 'night']; this.todMode = order[(order.indexOf(this.todMode) + 1) % order.length]; try { localStorage.setItem('aree_tod', this.todMode); } catch (e) {} return this.todMode; },
  tod() {
    if (this.overlay && this.overlay !== 'normal') return { d: 0, warm: 0 };   // data overlays stay in daylight
    const m = this.todMode;
    if (m === 'day') return { d: 0, warm: 0 }; if (m === 'night') return { d: 1, warm: 0 }; if (m === 'sunset') return { d: .22, warm: 1 };
    if (!this._todT0) this._todT0 = Date.now();
    const ph = (.12 + (Date.now() - this._todT0) / 1000 / 480) % 1;    // one full day every 8 minutes, always starting in the morning
    const ss = x => x * x * (3 - 2 * x);
    if (ph < .55) return { d: 0, warm: 0 };
    if (ph < .67) { const r = (ph - .55) / .12; return { d: ss(r), warm: Math.sin(r * Math.PI) }; }
    if (ph < .9) return { d: 1, warm: 0 };
    const r = (ph - .9) / .1; return { d: 1 - ss(r), warm: Math.sin(r * Math.PI) * .8 };
  },
  drawSky(c, w, h, tod) {
    if (tod.d <= 0 && tod.warm <= 0) return;
    if (tod.warm > 0) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(70,60,120,0)'); g.addColorStop(.5, 'rgba(232,120,90,.55)'); g.addColorStop(1, 'rgba(255,190,110,.65)'); c.globalAlpha = tod.warm; c.fillStyle = g; c.fillRect(0, 0, w, h); }
    if (tod.d > 0) {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#060a1c'); g.addColorStop(.6, '#10183a'); g.addColorStop(1, '#1d2752');
      c.globalAlpha = tod.d * .95; c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff'; const tw = this.t / 1000;
      for (let i = 0; i < 90; i++) { const x = tHash(i, 3) * w, y = tHash(i, 9) * h * .8; c.globalAlpha = tod.d * (.25 + .6 * Math.abs(Math.sin(tw * (.5 + tHash(i, 5)) + i))); c.fillRect(x, y, tHash(i, 2) < .15 ? 2 : 1.2, tHash(i, 2) < .15 ? 2 : 1.2); }
      // moon
      c.globalAlpha = tod.d; const mx = w * .82, my = h * .14; const mg = c.createRadialGradient(mx, my, 4, mx, my, 60); mg.addColorStop(0, 'rgba(255,250,225,.5)'); mg.addColorStop(1, 'rgba(255,250,225,0)'); c.fillStyle = mg; c.fillRect(mx - 60, my - 60, 120, 120);
      c.fillStyle = '#fbf6e2'; c.beginPath(); c.arc(mx, my, 11, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(200,195,170,.5)'; c.beginPath(); c.arc(mx - 3, my - 2, 2.5, 0, 7); c.arc(mx + 4, my + 3, 1.8, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  },
  dioramaPath(c) {
    const cs = [scr(0, 0), scr(N, 0), scr(N, N), scr(0, N)]; let B = cs[0], L = cs[0], Rr = cs[0], T = cs[0];
    for (const q of cs) { if (q.y > B.y) B = q; if (q.x < L.x) L = q; if (q.x > Rr.x) Rr = q; if (q.y < T.y) T = q; }
    const D = 46; c.beginPath(); c.moveTo(T.x, T.y - TOPM); c.lineTo(Rr.x, Rr.y - TOPM); c.lineTo(Rr.x, Rr.y + D); c.lineTo(B.x, B.y + D); c.lineTo(L.x, L.y + D); c.lineTo(L.x, L.y - TOPM); c.closePath();
  },
  drawNight(c, tod) {
    // 1. tint only what's been drawn (source-atop), so the sky behind stays clean
    c.save(); c.globalCompositeOperation = 'source-atop';
    if (tod.warm > 0) { c.fillStyle = `rgba(255,150,80,${(.2 * tod.warm).toFixed(3)})`; c.fillRect(-N * 40, -TOPM - 200, N * 80, N * 32 + TOPM + 400); }
    if (tod.d > 0) { c.fillStyle = `rgba(${tod.warm > .3 ? '70,30,80' : '12,18,52'},${(.72 * tod.d).toFixed(3)})`; c.fillRect(-N * 40, -TOPM - 200, N * 80, N * 32 + TOPM + 400); }
    c.restore();
    if (tod.d < .05 || !this.lights) return;
    const la = tod.d < .5 ? Math.min(1, tod.d * 2.4) : 1;
    // 2. lights: windows, streetlamps, floodlights — sharp layer + soft glow layer
    const W = N * 64, H = N * 32 + TOPM;
    c.save(); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = la; c.drawImage(this.lights, -N * 32, -TOPM, W, H);
    if (this.glow) { c.globalAlpha = la * .6; c.drawImage(this.glow, -N * 32, -TOPM, W, H); c.globalAlpha = la * .45; c.drawImage(this.glow2, -N * 32, -TOPM, W, H); }
    // 3. headlights
    c.globalAlpha = tod.d;
    for (const car of this.cars) { const s = car._s; if (!s) continue; const g = c.createRadialGradient(s.x, s.y - 2, 0, s.x, s.y - 2, 9); g.addColorStop(0, 'rgba(255,240,200,.85)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(s.x - 9, s.y - 11, 18, 18); }
    c.restore();
  },
  startLights() {
    const W = N * 64, H = N * 32 + TOPM;
    if (!this.lights) { this.lights = document.createElement('canvas'); this.lights.width = W; this.lights.height = H; this.lctx = this.lights.getContext('2d'); }
    const L = this.lctx; L.setTransform(1, 0, 0, 1, 0, 0); L.clearRect(0, 0, W, H); L.setTransform(1, 0, 0, 1, N * 32, TOPM);
  },
  glowDot(L, x, y, r, rgb, a) { const g = L.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.35, `rgba(${rgb},${a * .45})`); g.addColorStop(1, `rgba(${rgb},0)`); L.fillStyle = g; L.fillRect(x - r, y - r, r * 2, r * 2); },
  streetLamps(tiles) {
    const L = this.lctx; if (!L) return;
    for (const t of tiles) {
      if (t.k !== 'road' || t.fw) continue; const h = tHash(t.x + 101, t.y + 7); if (h > .55) continue;
      const { x: cx, y: cy } = tileTop(t.x, t.y); const q = QL(cx, cy, h < .27 ? .1 : .9, h < .27 ? .5 : .1 + (h * 3 % .8));
      this.glowDot(L, q.x, q.y, 14, '255,200,120', .28);         // pool of light on the street
      this.glowDot(L, q.x, q.y - 9, 4, '255,236,190', .95);      // the lamp head
    }
  },
  lightProp(p) {
    const L = this.lctx; if (!L || !p) return;
    const t = p.build ? p.build.type : p.type; if (t === 'land') return;
    const big = isBigP(p); const x0 = big ? p.x - .92 : p.x + .14, x1 = big ? p.x + .92 : p.x + .86, y0 = big ? p.y - .92 : p.y + .14, y1 = big ? p.y + .92 : p.y + .86;
    const base = [scr(x0, y0), scr(x1, y0), scr(x1, y1), scr(x0, y1)];
    let h = pHeight(p); if (p.build) h *= clamp(p.build.m / Math.max(1, p.build.total), .15, 1);
    // hide anything behind this building
    L.save(); L.globalCompositeOperation = 'destination-out'; L.beginPath(); hull(base.concat(base.map(q => ({ x: q.x, y: q.y - h * 1.05 })))).forEach((q, i) => i ? L.lineTo(q.x, q.y) : L.moveTo(q.x, q.y)); L.closePath(); L.fill(); L.restore();
    if (p.build || t === 'parking' || t === 'monument') return;
    if (t === 'stadium') {   // floodlights on four masts + the glowing bowl
      const cx = (base[0].x + base[2].x) / 2, cy = (base[0].y + base[2].y) / 2;
      this.glowDot(L, cx, cy - 14, 46, '200,230,255', .2);
      for (const q of base) { const mx = cx + (q.x - cx) * .85, my = cy + (q.y - cy) * .85 - 58; this.glowDot(L, mx, my, 11, '235,245,255', .75); }
      return;
    }
    let Lc = base[0], B = base[0], R = base[0]; for (const q of base) { if (q.x < Lc.x) Lc = q; if (q.y > B.y) B = q; if (q.x > R.x) R = q; }
    const roofy = ['sfh', 'duplex'].includes(t); const wallH = h * (roofy ? .5 : .88); const floors = Math.max(1, Math.round(wallH / 7));
    const office = ['office', 'tower', 'mixed', 'strip', 'industrial', 'warehouse', 'hotel'].includes(t);
    const rate = (t === 'warehouse' || t === 'industrial' ? .12 : office ? .27 : .42) * (floors > 14 ? .8 : 1);
    const cols2 = office ? ['255,246,214', '214,232,255'] : ['255,214,140', '255,190,110'];
    for (const [A, Bq] of [[Lc, B], [B, R]]) {
      const len = Math.hypot(Bq.x - A.x, Bq.y - A.y); const cols = Math.max(1, Math.round(len / 7));
      for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
        const r = tHash(p.id * 31 + f * 7 + (A === Lc ? 0 : 1000), k * 13 + 5); if (r > rate) continue;
        const u = (k + .5) / cols, x = A.x + (Bq.x - A.x) * u, y = A.y + (Bq.y - A.y) * u - (f + .55) * (wallH / floors) - 2;
        L.fillStyle = `rgba(${cols2[r < rate * .3 ? 1 : 0]},${(.75 + r * .5).toFixed(2)})`; L.fillRect(x - 1.3, y - 1, 2.6, 2.2);
      }
    }
    if (t === 'tower' && tHash(p.id, 77) < .6) { const top = { x: (base[0].x + base[2].x) / 2, y: (base[0].y + base[2].y) / 2 - h - 4 }; this.glowDot(L, top.x, top.y, 6, '255,60,60', .95); }   // aircraft beacon
  },
  finishLights() {
    if (!this.lights) return; const W = N * 64, H = N * 32 + TOPM;
    const mk = (k) => { const cv = document.createElement('canvas'); cv.width = Math.ceil(W / k); cv.height = Math.ceil(H / k); return cv; };
    if (!this.glow) { this.glow = mk(4); this.glow2 = mk(12); }
    for (const [cv, src] of [[this.glow, this.lights], [this.glow2, this.glow]]) { const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = true; g.drawImage(src, 0, 0, cv.width, cv.height); }
  },
  drawParade(c) {
    const P = this.parade; P.t += 16; if (P.t > P.dur) { this.parade = null; return; }
    const L = P.path.length; const at = u => { u = clamp(u, 0, L - 1.001); const i = Math.floor(u), f = u - i; const a = P.path[i], b = P.path[Math.min(L - 1, i + 1)]; return scr(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); };
    const bounce = k => Math.sin(this.t / 140 + k) * 1.2;
    for (const p of P.crowd) { const q = scr(p.x, p.y); const j = Math.abs(Math.sin(this.t / 160 + p.ph)) * 2.2;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(q.x, q.y + 1, 2, 1, 0, 0, 7); c.fill();
      c.fillStyle = p.col; c.fillRect(q.x - 1, q.y - 5 - j, 2, 4); c.fillStyle = '#e8b98f'; c.beginPath(); c.arc(q.x, q.y - 6.5 - j, 1.1, 0, 7); c.fill();
      if (p.ph > 4) { c.strokeStyle = p.col; c.lineWidth = .8; c.beginPath(); c.moveTo(q.x + 1, q.y - 6 - j); c.lineTo(q.x + 3, q.y - 10 - j); c.stroke(); } }
    const head = (P.t / 1000) * .9;   // tiles per second
    for (let k = 0; k < 5; k++) {
      const u = head - k * 1.05; if (u < 0 || u > L - 1) continue;
      const q = at(u), q2 = at(u + .05); const ang = Math.atan2(q2.y - q.y, q2.x - q.x);
      c.save(); c.translate(q.x, q.y - 3 + bounce(k)); c.rotate(ang * .25);
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(0, 4, 13, 4, 0, 0, 7); c.fill();
      const body = k === 0 ? P.c2 : P.c1, trim = k === 0 ? P.c1 : P.c2;
      c.fillStyle = shade(body, -.25); c.fillRect(-11, -4, 22, 7); c.fillStyle = body; c.fillRect(-11, -9, 22, 6);
      c.fillStyle = trim; c.fillRect(-11, -4.5, 22, 1.6); c.fillStyle = '#1b2430'; for (let i = 0; i < 5; i++) c.fillRect(-9 + i * 4, -8, 2.6, 2.6);
      c.fillStyle = '#222'; c.beginPath(); c.arc(-7, 3, 1.8, 0, 7); c.arc(7, 3, 1.8, 0, 7); c.fill();
      for (let i = 0; i < 6; i++) { c.fillStyle = [P.c1, P.c2, '#fff'][i % 3]; c.fillRect(-9 + i * 3.4, -12 - Math.abs(Math.sin(this.t / 120 + i + k)) * 2, 1.6, 3); }
      if (k === 0) { c.fillStyle = '#f5c542'; c.beginPath(); c.moveTo(-3, -13); c.lineTo(3, -13); c.lineTo(2, -18); c.lineTo(-2, -18); c.fill(); c.fillRect(-.7, -13, 1.4, 3); c.fillRect(-2.5, -10.5, 5, 1.2);
        c.strokeStyle = '#f5c542'; c.lineWidth = .8; c.beginPath(); c.arc(-3.4, -16, 1.4, 1.2, 4.8); c.stroke(); c.beginPath(); c.arc(3.4, -16, 1.4, -1.6, 1.9); c.stroke(); }
      c.restore();
    }
    const lead = at(Math.min(head, L - 1));
    for (let i = 0; i < 70; i++) { const s0 = (i * 97.13) % 1, s1 = (i * 31.7) % 1; const life = ((this.t / 1000 + s0 * 3) % 3) / 3;
      const x = lead.x + (s1 - .5) * 120 + Math.sin(this.t / 300 + i) * 6, y = lead.y - 70 + life * 90;
      c.fillStyle = [P.c1, P.c2, '#fff', '#f5d76e', '#ef4444'][i % 5]; c.save(); c.translate(x, y); c.rotate(this.t / 200 + i); c.fillRect(-1.5, -.8, 3, 1.6); c.restore(); }
    this.paradeBanner = { a: clamp(P.t / 1200, 0, 1) * clamp((P.dur - P.t) / 1500, 0, 1), l1: `🏆 ${P.year} CHAMPIONS`, l2: P.name.toUpperCase(), c1: P.c1, c2: P.c2 };
    this.anchor = null;
  },
  drawBig(c, p, cx, cy) {     // cx,cy = screen of the rotated front tile; sprite is anchored on its front corner
    const sp = getSprite(p);
    if (this.overlay === 'sale' && !(p.forSale && p.owner < 0)) c.globalAlpha = .28;
    if (this.overlay === 'owners' && p.owner < 0) c.globalAlpha = .45;
    c.drawImage(sp.cv, cx - sp.ox, cy - sp.oy, sp.w, sp.h); c.globalAlpha = 1;
  },
  rotate(dir) {               // quarter turn around whatever is in the middle of the screen
    const a = (this.cam.x / 32 + (this.cam.y + 30) / 16) / 2, b = ((this.cam.y + 30) / 16 - this.cam.x / 32) / 2;
    const [u, v] = iC(a, b);
    if (this.cv && this.cv.width) { try { const f = document.createElement('canvas'); f.width = this.cv.width; f.height = this.cv.height; f.getContext('2d').drawImage(this.cv, 0, 0); this.fade = { img: f, t: 0, dir }; } catch (e) {} }
    ROT = (ROT + (dir > 0 ? 1 : 3)) % 4; G.rot = ROT;
    this.dirty = true; this.centerOn(u, v, true); this.vel.x = this.vel.y = 0;
    window.haptic && haptic('light');
  },
  markDirty() { this.dirty = true; },
  buildCache() {
    const W = N * 64, H = N * 32 + TOPM;
    if (!this.cache) { this.cache = document.createElement('canvas'); this.cache.width = W * SPR_S; this.cache.height = H * SPR_S; this.cctx = this.cache.getContext('2d'); }
    const c = this.cctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.cache.width, this.cache.height);
    c.setTransform(SPR_S, 0, 0, SPR_S, N * 32 * SPR_S, TOPM * SPR_S);
    this.startLights();
    const tiles = TILES[this.city]; const def = CITY[this.city];
    SNOW = isSnowy(this.city); this._snow = SNOW;
    // ground
    for (const t of tiles) {
      const { x: cx, y: cy } = tileTop(t.x, t.y);
      const d = [{ x: cx, y: cy }, { x: cx + 32, y: cy + 16 }, { x: cx, y: cy + 32 }, { x: cx - 32, y: cy + 16 }];
      if (t.k === 'road' && t.fw) { drawFreeway(c, cx, cy, d, t); }
      else if (t.k === 'road') { drawRoad(c, cx, cy, d, t, tiles);       } else if (t.k === 'water') {
        drawSea(c, cx, cy, d, t, tiles);
      } else if (t.k === 'bridge' || t.k === 'river' || t.k === 'canal' || t.k === 'channel' || t.k === 'wash' || t.k === 'pier') {
        const under = t.k === 'bridge' ? (t.under || 'river') : t.k;
        drawWaterish(c, cx, cy, d, under, t, tiles);
        if (t.k === 'bridge') drawBridge(c, cx, cy, t);
        if (t.k === 'pier') drawPier(c, cx, cy);
      } else if (t.k === 'mountain') { poly(c, d, t.snow ? '#7d7466' : '#9a7a58'); }
      else if (t.k === 'hills') { poly(c, d, SNOW ? '#d8dfe3' : '#8c9558'); }
      else if (t.k === 'rail') { poly(c, d, '#a9a493'); drawRail(c, cx, cy, t, tiles); }
      else if (t.k === 'plaza') { poly(c, d, '#c9c3b4'); poly(c, [{ x: cx, y: cy + 6 }, { x: cx + 20, y: cy + 16 }, { x: cx, y: cy + 26 }, { x: cx - 20, y: cy + 16 }], '#e8d36a'); }
      else if (t.k === 'airport') drawAirport(c, cx, cy, d, t, tiles);
      else if (t.k === 'monument') { poly(c, d, '#cfc8b6'); poly(c, [{ x: cx, y: cy + 4 }, { x: cx + 24, y: cy + 16 }, { x: cx, y: cy + 28 }, { x: cx - 24, y: cy + 16 }], '#e4dece'); }
      else if (t.k === 'beach') poly(c, d, '#e6d39e');
      else if (t.k === 'park') { poly(c, d, SNOW ? '#dfe6ea' : '#5e8f3e'); poly(c, [{ x: cx, y: cy + 4 }, { x: cx + 24, y: cy + 16 }, { x: cx, y: cy + 28 }, { x: cx - 24, y: cy + 16 }], SNOW ? '#eef3f6' : '#679a45'); }
      else if (t.k === 'desert') { poly(c, d, '#d1b27e'); }
      else {
        let p = t.pid >= 0 ? G.props[t.pid] : null;
        if (p && p.merged != null) p = G.props[p.merged];
        poly(c, d, def.desert ? '#c2ad86' : '#a9a493');
        const inner = [{ x: cx, y: cy + 3 }, { x: cx + 26, y: cy + 16 }, { x: cx, y: cy + 29 }, { x: cx - 26, y: cy + 16 }];
        const gs = groundStyle(p);
        poly(c, inner, { dirt: '#a68d64', asphalt: '#5b5c60', lawn: def.desert ? '#b9a072' : SNOW ? '#e9eff2' : '#7da35a', plaza: '#b9b3a3' }[gs] || '#9b9682');
        if (gs === 'asphalt') { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = .5; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(cx + i * 7 - 4, cy + 18 + i * 3.5 - 2); c.lineTo(cx + i * 7 + 2, cy + 18 + i * 3.5 + 1); c.stroke(); } }
        if (p && this.overlay === 'owners' && p.owner >= 0) poly(c, inner, ownerColor(p.owner) + 'b0');
        if (p && this.overlay === 'value') { const v = p._v || value(p); const q = clamp(Math.log10(Math.max(1e5, v)) - 5, 0, 3.5) / 3.5; poly(c, inner, `hsla(${140 - q * 140},80%,50%,.55)`); }
        if (p && p.owner >= 0) poly(c, [{ x: cx, y: cy + 2 }, { x: cx + 28, y: cy + 16 }, { x: cx, y: cy + 30 }, { x: cx - 28, y: cy + 16 }], null, ownerColor(p.owner), 1.6);
      }
    }
    drawShadows(c, this.city);
    this.streetLamps(tiles);
    { const W = new Set(['water', 'river']); const deep = [];
      for (const t of tiles) { if (!W.has(t.k)) continue; let ok = true; for (let dy = -2; dy <= 2 && ok; dy++) for (let dx = -2; dx <= 2; dx++) { const x = t.x + dx, y = t.y + dy; if (x < 0 || y < 0 || x >= N || y >= N || !W.has(tiles[y * N + x].k)) { ok = false; break; } } if (ok) deep.push(t); }
      this.deep = new Set(deep.map(t => t.y * N + t.x));
      if (!this.boats || this.boatsCity !== this.city) { const r = mulberry32(this.city.length * 97 + 5); this.boatsCity = this.city; this.boats = [];
        const n = Math.min(8, Math.floor(deep.length / 12));
        for (let i = 0; i < n; i++) { const t = deep[Math.floor(r() * deep.length)]; const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]; const [dx, dy] = dirs[Math.floor(r() * 4)];
          this.boats.push({ x: t.x + .5, y: t.y + .5, dx, dy, sp: .18 + r() * .35, kind: ['sail', 'sail', 'ferry', 'speed', 'tug'][Math.floor(r() * 5)], col: ['#e85d5d', '#2f80ed', '#f2c94c', '#27ae60', '#ffffff'][Math.floor(r() * 5)], trail: [] }); } } }
    this.waterPts = tiles.filter(t => t.k === 'water' || t.k === 'river' || (t.k === 'bridge' && t.under !== 'channel')).map(t => { const q = tileTop(t.x, t.y); return { x: q.x, y: q.y + 16, h: tHash(t.x * 3, t.y * 5) }; });
    // objects back to front
    const bigAt = new Map();   // rotated front tile -> big prop to draw there
    for (const p of G.props) if (p.c === this.city && p.merged == null && isBigP(p)) { const [a, b] = bigFront(p); bigAt.set(b * N + a, p); }
    for (let s = 0; s <= 2 * N - 2; s++) {
      for (let rx = Math.max(0, s - N + 1); rx <= Math.min(N - 1, s); rx++) {
        const ry = s - rx; const [x, y] = iT(rx, ry); const t = tiles[y * N + x];
        const cx = (rx - ry) * 32, cy = (rx + ry) * 16 + 16;
        const big = bigAt.get(ry * N + rx);
        const own = t.pid >= 0 ? G.props[t.pid] : null;
        if (own && (own.merged != null || (isBigP(own) && own.merged == null))) {   // tiles covered by a big footprint draw nothing of their own
          if (big) { this.drawBig(c, big, cx, cy); this.lightProp(big); } continue; }
        if (t.pid >= 0) {
          const p = G.props[t.pid]; const sp = getSprite(p);
          if (!def.desert && ['sfh', 'duplex', 'smallapt', 'condo', 'complex', 'luxury'].includes(p.type) && (x * 7 + y * 3) % 4 === 0 && p.size !== 2) { c.save(); c.translate(cx, cy); tree(c, .42, -.38, .55, '#4a7f37'); c.restore(); }
          if (this.overlay === 'sale' && !(p.forSale && p.owner < 0)) c.globalAlpha = .28;
          if (this.overlay === 'owners' && p.owner < 0) c.globalAlpha = .45;
          c.drawImage(sp.cv, cx - sp.ox, cy - sp.oy, sp.w, sp.h);
          c.globalAlpha = 1; this.lightProp(p);
          if (big) { this.drawBig(c, big, cx, cy); this.lightProp(big); }
        } else if (t.k === 'park') {
          const r = mulberry32(x * 99 + y * 7 + 3);
          c.save(); c.translate(cx, cy);
          for (let i = 0; i < 3; i++) if (r() < .8) tree(c, -.3 + r() * .6, -.3 + r() * .6, .8 + r() * .5, pick(r, ['#3f7a35', '#4f8a37', '#2f6a2e']));
          c.restore();
        } else if (t.k === 'beach' && ((x + y) % 2 === 0)) {
          c.save(); c.translate(cx, cy); palm(c, 0, 0, 1);
          c.fillStyle = (x % 3 ? '#e85d5d' : '#4aa3df'); c.beginPath(); c.moveTo(-10, -4); c.lineTo(-4, -8); c.lineTo(2, -4); c.fill(); c.restore();
        } else if (t.k === 'airport' && (x * 3 + y * 5) % 7 === 0) {
          drawPlane(c, cx, cy - 2);
        } else if (t.k === 'monument') {
          drawMonument(c, cx, cy, t.mon.kind);
        } else if (t.k === 'mountain') {
          drawMountain(c, cx, cy, x, y, t);
        } else if (t.k === 'hills') {
          drawHill(c, cx, cy, x, y);
        } else if (t.k === 'wash' && (x * 7 + y) % 3 === 0) {
          c.fillStyle = '#7d8a4a'; c.beginPath(); c.arc(cx - 6, cy - 2, 3, 0, 7); c.arc(cx + 8, cy + 3, 2.4, 0, 7); c.fill();
        } else if (t.k === 'desert' && (x * y) % 3 === 0) {
          const q = { x: cx + 6, y: cy }; c.fillStyle = '#4f7a3a'; c.fillRect(q.x - 1.5, q.y - 12, 3, 12); c.fillRect(q.x - 5, q.y - 8, 2, 4); c.fillRect(q.x - 5, q.y - 8, 4, 2); c.fillRect(q.x + 3, q.y - 10, 2, 5); c.fillRect(q.x + 1, q.y - 7, 4, 2);
        }
      }
    }
    // geography labels
    for (const L of (GEO_LABELS[this.city] || [])) {
      const { x: sx, y: sy } = scr(L.x, L.y);
      if (L.style === 'mon') { c.font = '800 9px Inter, system-ui, sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = 'rgba(40,30,10,.85)'; c.strokeText('★ ' + L.text, sx, sy - 74); c.fillStyle = '#ffe2a1'; c.fillText('★ ' + L.text, sx, sy - 74); continue; }
      const water = L.style === 'water', river = L.style === 'river';
      c.font = water ? 'italic 700 15px "Cormorant Garamond", Georgia, serif' : river ? 'italic 700 12px "Cormorant Garamond", Georgia, serif' : '700 8.5px Inter, system-ui, sans-serif';
      c.textAlign = 'center'; c.lineJoin = 'round';
      const txt = water ? L.text.split('').join('\u2009') : L.text;
      c.lineWidth = 3; c.strokeStyle = water || river ? 'rgba(10,30,45,.75)' : 'rgba(20,35,15,.8)'; c.strokeText(txt, sx, sy);
      c.fillStyle = water ? '#cfe6f2' : river ? '#bfe0f0' : '#f1f7e4'; c.fillText(txt, sx, sy);
    }
    c.textAlign = 'left';
    this.finishLights();
    this.dirty = false;
  },
  initCars() {
    this.cars = []; const tiles = TILES[this.city]; const r = mulberry32(this.city.charCodeAt(0) * 13 + 5);
    const cols = ['#c0392b', '#ecf0f1', '#2c3e50', '#2b5fa8', '#f1c40f', '#7f8c8d', '#16a085', '#e67e22'];
    for (const L of ROAD_LINES) for (const axis of ['x', 'y']) {
      let lo = -1, hi = -1, a = -1;
      for (let i = 0; i <= N; i++) {
        const t = i < N ? (axis === 'x' ? tiles[L * N + i] : tiles[i * N + L]) : null;
        const ok = t && (t.k === 'road' || t.k === 'bridge');
        if (ok && a < 0) a = i;
        if (!ok && a >= 0) { if (i - a > hi - lo) { lo = a; hi = i; } a = -1; }
      }
      if (lo < 0 || hi - lo < 3) continue;
      const fw = (axis === 'y' ? tiles[lo * N + L] : tiles[L * N + lo]).fw || (axis === 'y' ? tiles[Math.floor((lo + hi) / 2) * N + L] : tiles[L * N + Math.floor((lo + hi) / 2)]).fw;
      for (let k = 0; k < (fw ? 6 : 2); k++) this.cars.push({ axis, L, lo, hi, pos: lo + r() * (hi - lo), dir: k % 2 ? 1 : -1, spd: fw ? 1.4 + r() * .8 : .5 + r() * .6, col: pick(r, cols) });
    }
  },
  carScreen(car) {
    const lane = car.dir > 0 ? .3 : .7;
    const tx = car.axis === 'y' ? car.L + lane : car.pos, ty = car.axis === 'y' ? car.pos : car.L + (1 - lane);
    const q = scr(tx, ty); return { tx, ty, x: q.x, y: q.y };
  },
  drawCar(c, car) {
    const s = this.carScreen(car);
    const o = scr(0, 0), ux = scr(1, 0), uy = scr(0, 1);
    const ex = { x: ux.x - o.x, y: ux.y - o.y }, ey = { x: uy.x - o.x, y: uy.y - o.y };
    const A = car.axis === 'x' ? ex : ey, B = car.axis === 'x' ? ey : ex;
    const pt = (a, b, z) => ({ x: s.x + A.x * a + B.x * b, y: s.y + A.y * a + B.y * b - z });
    const l = .13, w = .07;
    poly(c, [pt(-l, -w, 0), pt(l, -w, 0), pt(l, w, 0), pt(-l, w, 0)], 'rgba(0,0,0,.35)');
    poly(c, [pt(-l, -w, 2), pt(l, -w, 2), pt(l, w, 2), pt(-l, w, 2)], car.col, 'rgba(0,0,0,.4)', .4);
    poly(c, [pt(-l * .4, -w * .8, 3.6), pt(l * .45, -w * .8, 3.6), pt(l * .45, w * .8, 3.6), pt(-l * .4, w * .8, 3.6)], shade(car.col, .3));
    car._s = s; return s;
  },
  frame(dt) {
    if (!this.cv) return;
    this.t += dt;
    // camera easing: glide toward target, inertia after a drag, cursor-anchored zoom
    const k = 1 - Math.exp(-dt / 85);
    if (!this.dragging) {
      if (Math.abs(this.vel.x) + Math.abs(this.vel.y) > .02) { this.tgt.x += this.vel.x * dt; this.tgt.y += this.vel.y * dt; const f = Math.exp(-dt / 220); this.vel.x *= f; this.vel.y *= f; }
      this.cam.x += (this.tgt.x - this.cam.x) * k; this.cam.y += (this.tgt.y - this.cam.y) * k;
    }
    this.tgt.x = clamp(this.tgt.x, -N * 32, N * 32); this.tgt.y = clamp(this.tgt.y, -200, N * 32 + 40);
    const z0 = this.cam.z; this.cam.z += (this.tgt.z - this.cam.z) * k;
    if (this.anchor && Math.abs(this.cam.z - z0) > 1e-5) {
      const a = this.anchor; this.cam.x = a.wx - a.ox / this.cam.z; this.cam.y = a.wy - a.oy / this.cam.z; this.tgt.x = this.cam.x; this.tgt.y = this.cam.y;
    }
    if (Math.abs(this.tgt.z - this.cam.z) < 1e-3) this.anchor = null;
    for (const car of this.cars) { car.pos += car.dir * car.spd * dt / 1000; if (car.pos > car.hi) car.pos = car.lo; if (car.pos < car.lo) car.pos = car.hi; }
    this.floats = this.floats.filter(f => (f.life -= dt) > 0);
    this.draw();
  },
  resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.cv.clientWidth, h = this.cv.clientHeight;
    if (this.cv.width !== Math.round(w * dpr) || this.cv.height !== Math.round(h * dpr)) { this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr); }
    return { w, h, dpr };
  },
  draw() {
    const { w, h, dpr } = this.resize(); const c = this.ctx; if (!w || !h) return;
    if (this._snow !== undefined && this._snow !== isSnowy(this.city)) this.dirty = true;
    if (this.dirty) this.buildCache();
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const tod = this.tod();
    c.save(); c.translate(w / 2, h / 2); c.scale(this.cam.z, this.cam.z); c.translate(-this.cam.x, -this.cam.y);
    c.imageSmoothingEnabled = true;
    this.drawBase(c);
    c.drawImage(this.cache, -N * 32, -TOPM, N * 64, N * 32 + TOPM);
    const tiles = TILES[this.city];
    this.drawWaterFx(c);
    this.drawBoats(c);
    // cars + re-draw buildings that stand in front of them
    for (const car of this.cars) {
      const s = this.drawCar(c, car);
      const [ra, rb] = rC(s.tx, s.ty); const fx = Math.floor(ra), fy = Math.floor(rb);
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) {
        const ax = fx + dx, ay = fy + dy; if (ax >= N || ay >= N || ax < 0 || ay < 0) continue;
        const [xx, yy] = iT(ax, ay);
        const t = tiles[yy * N + xx]; if (t.pid < 0) continue;
        const p = G.props[t.pid]; if (p.merged != null || isBigP(p)) continue; const sp = getSprite(p); const cx = (ax - ay) * 32, cy = (ax + ay) * 16 + 16;
        if (this.overlay === 'sale' && !(p.forSale && p.owner < 0)) c.globalAlpha = .28;
        if (this.overlay === 'owners' && p.owner < 0) c.globalAlpha = .45;
        c.drawImage(sp.cv, cx - sp.ox, cy - sp.oy, sp.w, sp.h); c.globalAlpha = 1;
      }
    }
    if (this.parade && this.parade.city === this.city) this.drawParade(c);
    if (tod.d < .85) this.drawClouds(c, 1 - tod.d);
    if (tod.d > 0 || tod.warm > 0) this.drawNight(c, tod);
    const pulse = .5 + .5 * Math.sin(this.t / 260);
    // for-sale pulses
    if (this.overlay === 'sale') for (const t of tiles) { if (t.pid < 0) continue; const p = G.props[t.pid]; if (p.forSale && p.owner < 0) this.outline(c, t.x, t.y, `rgba(250,204,21,${.4 + .6 * pulse})`, 2); }
    if (this.hover != null) { const p = G.props[this.hover]; if (p && p.c === this.city) this.outline(c, p.x, p.y, 'rgba(255,255,255,.9)', 1.5); }
    if (G.sel != null) {
      const p = G.props[G.sel];
      if (p && p.c === this.city) {
        this.outline(c, p.x, p.y, `rgba(245,185,66,${.55 + .45 * pulse})`, 2.5);
        const h = pHeight(p);
        const pc = propCenter(p); const cx = pc.x, cy = pc.y - h - 30 - pulse * 5;
        c.fillStyle = '#f5b942'; c.beginPath(); c.moveTo(cx - 6, cy - 8); c.lineTo(cx + 6, cy - 8); c.lineTo(cx, cy); c.closePath(); c.fill();
        c.strokeStyle = '#1a1205'; c.lineWidth = 1; c.stroke();
      }
    }
    this.drawProjects(c, pulse);
    for (const t of tiles) { if (t.pid < 0) continue; const p = G.props[t.pid]; if (p.type !== 'stadium' || !p.st) continue;
      const q = scr(p.x, p.y); const cx = q.x, cy = q.y - 70;
      c.font = '800 10px Sora, Inter, system-ui, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(0,0,0,.85)'; c.strokeText(p.st.name.toUpperCase(), cx, cy);
      c.fillStyle = p.st.c2 === '#f2f2f2' || p.st.c2 === '#ffffff' ? '#fff' : shade(p.st.c2, .25); c.fillText(p.st.name.toUpperCase(), cx, cy);
      // ownership + tenant badge under the name
      const ten = (G.teams || []).filter(tm => tm.vp === p.id); const mine = p.owner === 0, myTeam = ten.some(tm => tm.owner === 0);
      if (mine || myTeam || ten.length) {
        const lab = (mine ? '🔑 YOURS' : myTeam ? '🏟 YOUR TEAM RENTS' : '') + (ten.length ? (mine || myTeam ? ' · ' : '') + ten.map(tm => tm.abbr || tm.name.split(' ').pop()).join(' / ') : '');
        c.font = '700 8px Inter, system-ui, sans-serif'; const w = c.measureText(lab).width + 12, by = cy + 6;
        c.fillStyle = mine ? 'rgba(245,185,66,.95)' : myTeam ? 'rgba(120,180,255,.92)' : 'rgba(15,20,30,.78)';
        c.beginPath(); if (c.roundRect) c.roundRect(cx - w / 2, by, w, 13, 6.5); else c.rect(cx - w / 2, by, w, 13); c.fill();
        c.fillStyle = mine || myTeam ? '#111' : '#e8ecf3'; c.fillText(lab, cx, by + 9.5);
      }
      c.textAlign = 'left'; }
    for (const f of this.floats) {
      const a = clamp(f.life / 1600, 0, 1); c.globalAlpha = a;
      c.font = 'bold 11px "JetBrains Mono", monospace'; c.textAlign = 'center';
      c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(f.text, f.x, f.y - (1600 - f.life) * .025);
      c.fillStyle = f.col; c.fillText(f.text, f.x, f.y - (1600 - f.life) * .025); c.globalAlpha = 1; c.textAlign = 'left';
    }
    c.restore();
    if (tod.d > 0 || tod.warm > 0) { c.save(); c.globalCompositeOperation = 'destination-over'; this.drawSky(c, w, h, tod); c.restore(); }
    this.drawVignette(c, w, h);
    if (this._snow) this.drawSnowfall(c, w, h);
    if (this.parade && this.paradeBanner && this.parade.city === this.city) {   // screen-space banner
      const B = this.paradeBanner; c.save(); c.globalAlpha = B.a; const bw = Math.min(w - 24, 340), bx = w / 2 - bw / 2, by = 14;
      c.fillStyle = 'rgba(8,12,17,.82)'; c.strokeStyle = B.c2 === '#ffffff' || B.c2 === '#f2f2f2' ? '#ffe38a' : B.c2; c.lineWidth = 2;
      c.beginPath(); c.roundRect ? c.roundRect(bx, by, bw, 52, 14) : c.rect(bx, by, bw, 52); c.fill(); c.stroke();
      c.textAlign = 'center'; c.fillStyle = '#ffe38a'; c.font = '900 16px Sora, Inter, sans-serif'; c.fillText(B.l1, w / 2, by + 22);
      c.fillStyle = '#fff'; c.font = '700 12px Inter, sans-serif'; c.fillText(B.l2, w / 2, by + 41); c.restore(); }
    else this.paradeBanner = null;
    if (this.fade) {   // swing transition between quarter turns
      this.fade.t += 16; const k = Math.min(1, this.fade.t / 320);
      c.setTransform(1, 0, 0, 1, 0, 0); c.save(); c.globalAlpha = 1 - k; c.translate(this.cv.width / 2, this.cv.height / 2); c.rotate(this.fade.dir * k * .5); c.scale(1 + k * .15, 1 + k * .15);
      c.drawImage(this.fade.img, -this.cv.width / 2, -this.cv.height / 2); c.restore();
      if (k >= 1) this.fade = null;
    }
  },
  drawProjects(c, pulse) {
    if (!G.projects) return;
    const plans = this.overlay === 'plans';
    for (const pr of G.projects) {
      if (pr.c !== this.city) continue;
      const st = projStatus(pr); if (st === 'canceled') continue; if (st === 'rumor' && !G.staff.analyst && pr.sponsor !== 0) continue;
      if (st === 'open' && !plans) continue;
      const { x: cx, y: cy } = scr(pr.x, pr.y);
      const good = pr.boost > 0; const col = st === 'rumor' || st === 'proposal' ? '180,140,255' : good ? '61,220,132' : '255,93,108';
      c.save();
      c.beginPath(); c.ellipse(cx, cy, pr.r * 45, pr.r * 22.6, 0, 0, Math.PI * 2);
      c.fillStyle = `rgba(${col},${plans ? .16 : .07 + .05 * pulse})`; c.fill();
      c.setLineDash(st === 'building' ? [] : [6, 5]); c.lineWidth = plans ? 2 : 1.4; c.strokeStyle = `rgba(${col},${plans ? .9 : .55})`; c.stroke(); c.setLineDash([]);
      const py = cy - 34 - (st === 'building' ? pulse * 3 : 0);
      c.strokeStyle = `rgba(${col},.9)`; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, py + 10); c.stroke();
      c.fillStyle = '#0d131a'; c.beginPath(); c.arc(cx, py, 11, 0, Math.PI * 2); c.fill(); c.strokeStyle = `rgb(${col})`; c.lineWidth = 2; c.stroke();
      c.font = '12px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(pr.icon, cx, py + 1);
      if (plans || this.cam.z > .9) {
        c.font = '700 9px Inter, system-ui, sans-serif'; c.textBaseline = 'alphabetic';
        const lbl = (st === 'proposal' ? 'VOTE IN ' + Math.max(0, pr.vote - G.t) + ' MO · ' : st === 'rumor' ? 'RUMOR · ' : st === 'building' ? `${Math.max(0, pr.done - G.t)} MO · ` : 'OPEN · ') + pr.name;
        c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.8)'; c.strokeText(lbl, cx, py - 16); c.fillStyle = `rgb(${col})`; c.fillText(lbl, cx, py - 16);
      }
      c.restore();
    }
  },
  outline(c, x, y, col, lw) {
    const { x: cx, y: cy } = tileTop(x, y);
    poly(c, [{ x: cx, y: cy + 1 }, { x: cx + 31, y: cy + 16 }, { x: cx, y: cy + 31 }, { x: cx - 31, y: cy + 16 }], null, col, lw);
  },
  spawnFloats() {
    if (!this.cv) return;
    for (const p of G.props) {
      if (p.owner !== 0 || p.c !== this.city || !p._cf) continue;
      const h = pHeight(p);
      const pc = propCenter(p); this.floats.push({ x: pc.x, y: pc.y - h - 18, text: (p._cf >= 0 ? '+' : '') + fmt(p._cf), col: p._cf >= 0 ? '#4ade80' : '#ff6b6b', life: 1600 });
    }
  },
  toWorld(sx, sy) { const r = this.cv.getBoundingClientRect(); return { x: (sx - r.left - r.width / 2) / this.cam.z + this.cam.x, y: (sy - r.top - r.height / 2) / this.cam.z + this.cam.y }; },
  pickAt(sx, sy) {
    const w = this.toWorld(sx, sy); const tiles = TILES[this.city];
    const bigAt = new Map(); for (const p of G.props) if (p.c === this.city && p.merged == null && isBigP(p)) { const [a, b] = bigFront(p); bigAt.set(b * N + a, p); }
    for (let s = 2 * N - 2; s >= 0; s--) {
      for (let rx = Math.min(N - 1, s); rx >= Math.max(0, s - N + 1); rx--) {
        const ry = s - rx; const [x, y] = iT(rx, ry); const t = tiles[y * N + x];
        const big = bigAt.get(ry * N + rx);
        if (big) { const pc = propCenter(big); const dx = w.x - pc.x, dy = w.y - pc.y; const h = pHeight(big);
          if (Math.abs(dx) <= 58 && dy <= 28 - Math.abs(dx) * .5 && dy >= -h - 14 + Math.abs(dx) * .5) return big.id; }
        if (t.pid < 0) continue;
        let p = G.props[t.pid];
        const tc = { x: (rx - ry) * 32, y: (rx + ry) * 16 + 16 };
        if (p.merged != null || isBigP(p)) { const root = p.merged != null ? G.props[p.merged] : p; const dx0 = w.x - tc.x, dy0 = w.y - tc.y; if (Math.abs(dx0) <= 28 && Math.abs(dy0) <= 14 - Math.abs(dx0) * .5) return root.id; continue; }
        const h = pHeight(p); const dx = w.x - tc.x, dy = w.y - tc.y;
        if (Math.abs(dx) > 28) continue;
        if (dy <= 14 - Math.abs(dx) * .5 && dy >= -h - 14 + Math.abs(dx) * .5) return p.id;
      }
    }
    return null;
  },
  bind() {
    const cv = this.cv; const pts = new Map(); let drag = null, pinch = null, moved = false;
    let last = null;
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = false;
      this.vel.x = this.vel.y = 0; this.anchor = null;
      if (pts.size === 1) { drag = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y }; last = { x: e.clientX, y: e.clientY, t: performance.now() }; }
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.cam.z, ang: Math.atan2(b.y - a.y, b.x - a.x) }; drag = null; } };
    cv.onpointermove = e => {
      if (pts.has(e.pointerId)) pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); this.cam.z = this.tgt.z = clamp(pinch.z * d / pinch.d, .3, 3.6); moved = true;
        let da = Math.atan2(b.y - a.y, b.x - a.x) - pinch.ang; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
        if (Math.abs(da) > .6) { this.rotate(da > 0 ? 1 : -1); pinch.ang += da > 0 ? .6 : -.6; pinch.ang = Math.atan2(b.y - a.y, b.x - a.x); }
        return; }
      if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
        if (moved) {
          this.dragging = true;
          this.cam.x = this.tgt.x = clamp(drag.cx - dx / this.cam.z, -N * 32, N * 32); this.cam.y = this.tgt.y = clamp(drag.cy - dy / this.cam.z, -200, N * 32 + 40); cv.style.cursor = 'grabbing';
          const now = performance.now(); const dtm = Math.max(1, now - last.t);
          this.vel.x = this.vel.x * .6 + (-(e.clientX - last.x) / this.cam.z / dtm) * .4; this.vel.y = this.vel.y * .6 + (-(e.clientY - last.y) / this.cam.z / dtm) * .4;
          last = { x: e.clientX, y: e.clientY, t: now };
          if (this.onHover) this.onHover(null);
        } return; }
      if (e.pointerType === 'mouse') { const id = this.pickAt(e.clientX, e.clientY); if (id !== this.hover) { this.hover = id; cv.style.cursor = id != null ? 'pointer' : 'grab'; } if (this.onHover) this.onHover(id, e.clientX, e.clientY); }
    };
    const end = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; this.dragging = false;
      if (last && performance.now() - last.t > 80) { this.vel.x = 0; this.vel.y = 0; }
      if (drag && !moved) { const id = this.pickAt(e.clientX, e.clientY); BUS.emit({ type: 'select', id }); }
      if (pts.size === 0) drag = null; cv.style.cursor = 'grab'; };
    cv.onpointerup = end; cv.onpointercancel = e => { pts.delete(e.pointerId); drag = null; pinch = null; };
    cv.onpointerleave = () => { this.hover = null; if (this.onHover) this.onHover(null); };
    cv.onwheel = e => { e.preventDefault();
      const r = cv.getBoundingClientRect(); const ox = e.clientX - r.left - r.width / 2, oy = e.clientY - r.top - r.height / 2;
      const w = this.toWorld(e.clientX, e.clientY);
      const step = Math.exp(-clamp(e.deltaY, -120, 120) * .0022);
      this.tgt.z = clamp(this.tgt.z * step, .3, 3.6); this.vel.x = this.vel.y = 0;
      this.anchor = { wx: w.x, wy: w.y, ox, oy }; };
  },
  zoom(f) { this.tgt.z = clamp(this.tgt.z * f, .3, 3.6); this.anchor = { wx: this.cam.x, wy: this.cam.y, ox: 0, oy: 0 }; },
};

/* ---------- mini-map ---------- */
function drawMini(canvas, cityId) {
  const c = canvas.getContext('2d'); const W = canvas.width, H = canvas.height; c.clearRect(0, 0, W, H);
  const s = W / (N * 2); const tiles = TILES[cityId];
  for (const t of tiles) {
    const [ra, rb] = rT(t.x, t.y); const cx = W / 2 + (ra - rb) * s, cy = (ra + rb) * s / 2 + 4;
    let col = { road: '#3a3f47', bridge: '#3a3f47', water: '#24506a', river: '#2c6584', canal: '#2c6584', channel: '#8d8a83', wash: '#c9b17f', pier: '#8a6a45', park: '#3f6e33', hills: '#6f7a45', mountain: '#7c6a55', rail: '#6d665c', airport: '#7a7870', plaza: '#c9b24a', beach: '#c9b98a', desert: '#a8916a' }[t.k];
    if (!col) { const p = G.props[t.pid]; col = p && p.owner >= 0 ? ownerColor(p.owner) : p && p.forSale ? '#8a7a30' : '#5b5e66'; }
    c.fillStyle = col; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + s, cy + s / 2); c.lineTo(cx, cy + s); c.lineTo(cx - s, cy + s / 2); c.closePath(); c.fill();
  }
}
