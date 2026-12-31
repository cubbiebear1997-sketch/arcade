'use strict';
/* ============================================================
   LANDMARKS — original low-poly models of Chicago landmarks,
   placed at their real street addresses.
   ============================================================ */
// keep park trees out of the campus buildings and landmark sites
CLEAR.push({ x0: -1790, x1: -1650, y0: 9330, y1: 9520 }, { x0: -1680, x1: -1500, y0: 9520, y1: 9680 }, { x0: -1510, x1: -1430, y0: 9580, y1: 9700 }, { x0: -1750, x1: -1630, y0: 9800, y1: 9960 }, { x0: -1650, x1: -1510, y0: 9940, y1: 10045 }, { x0: -1770, x1: -1700, y0: 9680, y1: 9720 }, { x0: -1690, x1: -1610, y0: 9712, y1: 9748 }, { x0: -1600, x1: -1520, y0: 9742, y1: 9778 }, { x0: -1510, x1: -1430, y0: 9822, y1: 9858 }, { x0: -1560, x1: -1480, y0: 9892, y1: 9928 }, { x0: -1780, x1: -1700, y0: 10002, y1: 10038 }, { x0: -1800, x1: -1745, y0: 10215, y1: 10262 }, { x0: -2445, x1: -2410, y0: 10214, y1: 10240 });
function buildLandmarks() {
  const G = { glass: new GB(), stone: new GB(), brick: new GB(), deco: new GB(), terra: new GB(), mies: new GB(), conc: new GB(), flat: new GB(), neon: new GB() };
  const tb = (tex, X, Zw, w, d, y0, y1, col, roof) => G[tex].box(X - w / 2, X + w / 2, Zw - d / 2, Zw + d / 2, y0, y1, rgb(col), G.flat, rgb(roof || 0x4a4d52));
  const cyl = (X, Zw, r, h, color, y0, seg, r2) => addMesh(new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, h, seg || 16), color, X, (y0 || 0) + h / 2, Zw);
  const inst = (geo, mat, list, colors) => {
    const im = new THREE.InstancedMesh(geo, typeof mat === 'number' ? pm(mat) : mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    list.forEach((p, k) => { e.set(0, p[3] || 0, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(p[0], p[1], p[2]), q, new THREE.Vector3(p[4] || 1, p[5] || 1, p[6] || 1)); im.setMatrixAt(k, m4); if (colors) im.setColorAt(k, c.setHex(colors[k % colors.length])); });
    im.frustumCulled = false; scene.add(im); return im;
  };
  const sign = (text, X, Y, Zw, w, h, ry, fg, bg, vertical) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: textTex(text, fg, bg, vertical ? 64 : 512, vertical ? 512 : 128, vertical ? '700 60px "Big Shoulders Display", Arial' : '700 78px "Big Shoulders Display", Arial', vertical) })); m.position.set(X, Y, Zw); m.rotation.y = ry; scene.add(m); return m; };

  /* Willis Tower — nine bundled tubes stepping back as they rise */
  {
    const X = -347 * S, Zc = 247 * S, t = 13, hs = [[150, 195, 150], [195, 285, 285], [150, 195, 195]];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) tb('mies', X + (c - 1) * t, Zc + (r - 1) * t, t, t, 0, hs[r][c], 0x23272c, 0x1c1f24);
    cyl(X, Zc, .5, 74, 0xe8e8e8, 285, 6); cyl(X + t, Zc, .5, 60, 0xe8e8e8, 285, 6); addColl(X - 19.5, X + 19.5, Zc - 19.5, Zc + 19.5);
  }
  /* 875 North Michigan — tapered black tower with X-bracing and twin masts */
  {
    const X = 152 * S, Zc = -852 * S, bw = 20, bd = 15, tw = 12, td = 9, H = 215, c = rgb(0x2a2d33), g = G.glass, uw = 2 * bw / 12.8, ud = 2 * bd / 12.8, v = H / 13.6;
    g.quad([X - bw, 0, Zc + bd], [X + bw, 0, Zc + bd], [X + tw, H, Zc + td], [X - tw, H, Zc + td], [0, .1, 1], 0, 0, uw, v, c);
    g.quad([X + bw, 0, Zc - bd], [X - bw, 0, Zc - bd], [X - tw, H, Zc - td], [X + tw, H, Zc - td], [0, .1, -1], 0, 0, uw, v, c);
    g.quad([X + bw, 0, Zc + bd], [X + bw, 0, Zc - bd], [X + tw, H, Zc - td], [X + tw, H, Zc + td], [1, .1, 0], 0, 0, ud, v, c);
    g.quad([X - bw, 0, Zc - bd], [X - bw, 0, Zc + bd], [X - tw, H, Zc + td], [X - tw, H, Zc - td], [-1, .1, 0], 0, 0, ud, v, c);
    G.flat.quad([X - tw, H, Zc + td], [X + tw, H, Zc + td], [X + tw, H, Zc - td], [X - tw, H, Zc - td], [0, 1, 0], 0, 0, .01, .01, rgb(0x1c1f24));
    const L = [];
    for (let k = 0; k < 5; k++) {
      const a = k / 5, b = (k + 1) / 5, y0 = a * H, y1 = b * H, w0 = lerp(bw, tw, a), w1 = lerp(bw, tw, b), d0 = lerp(bd, td, a) + .2, d1 = lerp(bd, td, b) + .2;
      for (const s of [1, -1]) {
        L.push(X - w0, y0, Zc + s * d0, X + w1, y1, Zc + s * d1, X + w0, y0, Zc + s * d0, X - w1, y1, Zc + s * d1);
        L.push(X + s * (w0 + .2), y0, Zc - d0, X + s * (w1 + .2), y1, Zc + d1, X + s * (w0 + .2), y0, Zc + d0, X + s * (w1 + .2), y1, Zc - d1);
      }
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(L, 3)); scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x6f757c })));
    cyl(X - 4, Zc, .5, 78, 0xe8e8e8, H, 6); cyl(X + 4, Zc, .5, 78, 0xe8e8e8, H, 6); addColl(X - bw, X + bw, Zc - bd, Zc + bd);
  }
  /* Marina City — twin corncob towers on the river */
  {
    const a = cv(8, 16), g = a.getContext('2d'); g.fillStyle = '#e4dfd2'; g.fillRect(0, 0, 8, 16); g.fillStyle = '#5c6268'; g.fillRect(0, 9, 8, 7); g.fillStyle = '#e4dfd2'; g.fillRect(3, 9, 2, 7);
    const t = new THREE.CanvasTexture(a); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 32); const m = new THREE.MeshLambertMaterial({ map: t });
    for (const x of [-66, -34]) { const X = x * S, Zc = -375 * S; addMesh(new THREE.CylinderGeometry(9.5, 9.5, 108, 20), m, X, 54, Zc); cyl(X, Zc, 4, 8, 0xd8d3c6, 108, 12); addColl(X - 8.5, X + 8.5, Zc - 8.5, Zc + 8.5); }
  }
  /* Merchandise Mart */
  {
    const X = -252 * S, Zc = -374 * S; tb('stone', X, Zc, 56, 22, 0, 58, 0xd8cdb6, 0x8a8478);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) tb('stone', X + sx * 24, Zc + sz * 7.5, 8, 7, 58, 66, 0xd8cdb6, 0x7f8f7a);
    tb('stone', X, Zc - 3, 16, 14, 58, 80, 0xd8cdb6, 0x7f8f7a); addColl(X - 28, X + 28, Zc - 11, Zc + 11);
  }
  /* Chicago Theatre — vertical marquee over State Street */
  {
    const X = 28 * S, Zc = -177 * S; tb('stone', X, Zc, 18, 16, 0, 22, 0xe8e0cf, 0x6f6a60); addColl(X - 9, X + 9, Zc - 8, Zc + 8);
    bx(X - 10.3, Zc, 1.3, 13, 3.4, 0xb3121f, 7); sign('CHICAGO', X - 10.3, 13.5, Zc + 1.72, 1.3, 13, 0, '#fff7d6', '#b3121f', true); sign('CHICAGO', X - 10.3, 13.5, Zc - 1.72, 1.3, 13, Math.PI, '#fff7d6', '#b3121f', true);
    G.neon.box(X - 12.5, X - 9, Zc - 6, Zc + 6, 4.4, 5.4, rgb(0xffd77a), G.neon, rgb(0xffd77a));
  }
  /* Wrigley Field + Gallagher Way — home plate at Clark & Addison, bleachers on Waveland and Sheffield */
  {
    const x0 = -1090 * S, x1 = -1018 * S, z0 = -3688 * S, z1 = -3618 * S, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    // the playing field, drawn to a texture: mowing stripes, infield dirt, foul lines, warning track
    const fc = cv(1024, 1024), g = fc.getContext('2d'), px = X => (X - x0) / w * 1024, pz = Zw => (Zw - z0) / d * 1024, m = 1024 / w;
    g.fillStyle = '#3d7a34'; g.fillRect(0, 0, 1024, 1024); g.save(); g.translate(512, 512); g.rotate(-Math.PI / 4); for (let k = -16; k < 16; k += 2) { g.fillStyle = '#468a3b'; g.fillRect(k * 48, -1024, 48, 2048); } g.restore();
    g.strokeStyle = '#8a6a48'; g.lineWidth = 3.2 * m; g.strokeRect(px(x0 + 11) - 1.6 * m, pz(z0 + 7) + 1.6 * m, 2000, 2000); g.strokeRect(-1000, pz(z0 + 7) + 1.6 * m, px(x1 - 7) + 1000 - 1.6 * m, 2000);
    const hx = px(x0 + 14.5), hz = pz(z1 - 14.5), B = 11 * m;
    g.fillStyle = '#b08458'; g.beginPath(); g.moveTo(hx - 2 * m, hz + 2 * m); g.arc(hx, hz, 17.5 * m, -Math.PI / 2, 0); g.closePath(); g.fill(); g.fillRect(px(x0 + 11), hz - 2.4 * m, 22 * m, 5.5 * m); g.fillRect(hx - 3 * m, hz - 20 * m, 5.5 * m, 22 * m);
    g.fillStyle = '#468a3b'; g.fillRect(hx + 1.6 * m, hz - B + .2 * m, B - 1.8 * m, B - 1.8 * m);
    g.fillStyle = '#b08458'; g.beginPath(); g.arc(hx + B / 2, hz - B / 2, 1.5 * m, 0, 7); g.fill(); g.beginPath(); g.arc(hx, hz, 2.6 * m, 0, 7); g.fill();
    g.strokeStyle = '#f4f4ee'; g.lineWidth = .18 * m; g.beginPath(); g.moveTo(hx, hz); g.lineTo(px(x1 - 7), hz); g.moveTo(hx, hz); g.lineTo(hx, pz(z0 + 7)); g.stroke();
    g.fillStyle = '#fff'; for (const [bx2, bz] of [[hx + B, hz], [hx + B, hz - B], [hx, hz - B], [hx, hz]]) g.fillRect(bx2 - .45 * m, bz - .45 * m, .9 * m, .9 * m); g.fillRect(hx + B / 2 - .3 * m, hz - B / 2 - .1 * m, .6 * m, .2 * m);
    const ft = ctex(fc, true, false), fm = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: ft, roughness: .95 })); fm.rotation.x = -Math.PI / 2; fm.position.set(cx, .2, cz); fm.receiveShadow = true; scene.add(fm);
    // seating bowl
    const sc = cv(64, 64), sg = sc.getContext('2d'); sg.fillStyle = '#1c4a37'; sg.fillRect(0, 0, 64, 64); for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) { sg.fillStyle = (r + q) % 7 === 0 ? '#27604a' : '#245842'; sg.fillRect(q * 16 + 2, r * 16 + 3, 12, 9); } sg.fillStyle = '#9a9a92'; sg.fillRect(0, 0, 64, 2);
    const st = ctex(sc, true); MAT.seat = new THREE.MeshStandardMaterial({ map: st, roughness: .8, vertexColors: true }); const SG = new GB();
    const seat = (a, b, c, e, run, rows) => SG.quad(a, b, c, e, [0, 1, 0], 0, 0, run / 1.1, rows, WHITE);
    const zN = z0 + 7, zS = z1, xE = x1 - 7;
    seat([x0 + 11, 1.3, zS], [x0 + 11, 1.3, zN], [x0 + 2.2, 7.2, zN], [x0 + 2.2, 7.2, zS], d - 7, 9);                    // third-base lower deck
    seat([x0 + 7.6, 9.2, zS], [x0 + 7.6, 9.2, zN + 4], [x0 + .6, 15.2, zN + 4], [x0 + .6, 15.2, zS], d - 11, 8);         // third-base upper deck
    seat([x0, 7.2, z1 - 2.2], [xE, 7.2, z1 - 2.2], [xE, 1.3, z1 - 11], [x0, 1.3, z1 - 11], w - 7, 9);                    // first-base lower deck
    seat([x0, 15.2, z1 - .6], [xE - 4, 15.2, z1 - .6], [xE - 4, 9.2, z1 - 7.6], [x0, 9.2, z1 - 7.6], w - 11, 8);         // first-base upper deck
    seat([x0 + 11, 3.7, zN], [x1, 3.7, zN], [x1, 9, z0 + .8], [x0 + 11, 9, z0 + .8], w - 11, 7);                         // left-field bleachers
    seat([xE, 3.7, z1 - 11], [x1 - .8, 9, z1 - 11], [x1 - .8, 9, z0], [xE, 3.7, z0], d - 11, 7);                         // right-field bleachers
    const sm = SG.mesh(MAT.seat); scene.add(sm);
    // structure: brick shell, deck fascias, roof, ivy
    G.brick.box(x0 - .3, x0 + 2.2, z0, z1 + .3, 0, 9.2, rgb(0x9a4a36), G.flat, rgb(0x55585c)); G.brick.box(x0, x1 - 7, z1 - 2.2, z1 + .3, 0, 9.2, rgb(0x9a4a36), G.flat, rgb(0x55585c));
    G.brick.box(x0 + 9, x1 + .3, z0 - .3, z0 + .8, 0, 9, rgb(0x9a4a36), G.flat, rgb(0x55585c)); G.brick.box(x1 - .8, x1 + .3, z0, z1 - 9, 0, 9, rgb(0x9a4a36), G.flat, rgb(0x55585c));
    bx(x0 + 7.6, cz + 2, .35, 1.3, d - 4, 0xe9e6de, 8.4); bx(cx - 2, z1 - 7.6, w - 4, 1.3, .35, 0xe9e6de, 8.4);
    bx(x0 + 4.4, cz + 2, 9.4, .45, d - 3, 0x3a4046, 18.2); bx(cx - 2, z1 - 4.4, w - 3, .45, 9.4, 0x3a4046, 18.2);
    for (let k = 0; k < 9; k++) { bx(x0 + 8.4, lerp(zN + 5, zS - 1, k / 8), .25, 9, .25, 0x2f5f47, 9.2); bx(lerp(x0 + 1, xE - 5, k / 8), z1 - 8.4, .25, 9, .25, 0x2f5f47, 9.2); }
    bx((x0 + 11 + x1) / 2, zN + .2, w - 11, 3.5, .5, 0x2c6a2c); bx(xE - .2, (z0 + z1 - 11) / 2, .5, 3.5, d - 11, 0x2c6a2c); bx(x0 + 11.2, cz + 3.5, .5, 1.2, d - 7, 0x1f4d3a); bx(cx + 2, z1 - 11.2, w - 11, 1.2, .5, 0x1f4d3a);
    bx(x0 + 5, z1 - 5, 9, 3, 9, 0x2a3138, 15.2, Math.PI / 4);                                                             // press box behind home plate
    // centre-field scoreboard with its clock, foul poles, light standards
    bx(x1 - 8.5, z0 + 8.5, 17, 8, 1.3, 0x2a5a44, 10, -Math.PI / 4); bx(x1 - 6.6, z0 + 6.6, .7, 10, .7, 0x30343a); bx(x1 - 10.4, z0 + 10.4, .7, 10, .7, 0x30343a);
    sign('VISITOR  1 0 0 2 0 0 · · ·    CHICAGO  0 3 0 0 1 0 · · ·', x1 - 9, 14, z0 + 9, 16, 5.6, -Math.PI / 4, '#f4f4e6', '#2a5a44'); cyl(x1 - 8.5, z0 + 8.5, 1.5, .4, 0xf4f4e6, 18.2, 16); bx(x1 - 8.5, z0 + 8.5, .12, 6, .12, 0xdddddd, 18.6);
    cyl(xE - .4, z1 - 11.4, .14, 12, 0xf2c230, 0, 6); cyl(x0 + 11.4, zN + .4, .14, 12, 0xf2c230, 0, 6);
    for (const t of [.2, .5, .8]) { bx(x0 + 3, lerp(z0 + 8, z1, t), .5, 5, .5, 0x666a70, 18.6); bx(x0 + 3, lerp(z0 + 8, z1, t), .8, 3.2, 7, 0xd9dde2, 23); bx(lerp(x0, x1 - 8, t), z1 - 3, .5, 5, .5, 0x666a70, 18.6); bx(lerp(x0, x1 - 8, t), z1 - 3, 7, 3.2, .8, 0xd9dde2, 23); }
    // the red marquee at Clark and Addison
    bx(x0 - 1.4, z1 + 1.4, 12, 4.2, .8, 0xc8102e, 5.2, Math.PI * .75); sign('WRIGLEY FIELD', x0 - 1.75, 7.3, z1 + 1.75, 11.4, 3.2, -Math.PI / 4, '#ffffff', '#c8102e'); bx(x0 - 1.4, z1 + 1.4, .5, 5.2, .5, 0x30343a);
    addColl(x0 - .4, x1 + .4, z0 - .4, z1 + .4);
    const gx = -1109 * S, gz = -3670 * S; shapeMesh([[-1123, 3654], [-1095, 3654], [-1095, 3687], [-1123, 3687]], MAT.park, .14); bx(gx - 4, gz - 9, 9, 5, .5, 0x15181c, 3.5, .5); bx(gx - 4, gz - 9, .5, 3.5, .5, 0x444444);
  }
  /* United Center */
  { const X = -1897 * S, Zc = 50 * S; bx(X, Zc, 104, 20, 44, 0x8a8d92); bx(X, Zc, 98, 5, 40, 0x3e4d5c, 20); bx(X, Zc, 90, 2, 34, 0xd9dcdf, 25); addColl(X - 52, X + 52, Zc - 22, Zc + 22); }
  /* Soldier Field, Field Museum, Shedd, Adler */
  {
    const X = 300 * S, Zc = 1480 * S;
    const bowl = addMesh(new THREE.CylinderGeometry(50, 38, 20, 40, 1, true), pm(0xd4ccba, { side: THREE.DoubleSide }), X, 10, Zc); bowl.scale.set(1, 1, 1.35); bowl.updateMatrix();
    const up = addMesh(new THREE.CylinderGeometry(49, 44, 12, 40, 1, true), pm(0xa7b6c4, { side: THREE.DoubleSide }), X, 26, Zc); up.scale.set(.94, 1, 1.3); up.updateMatrix();
    const f = addMesh(new THREE.CircleGeometry(38, 32), 0x3f8f3f, X, .2, Zc); f.rotation.x = -Math.PI / 2; f.scale.set(1, 1.35, 1); f.updateMatrix();
    const colsL = []; for (let k = 0; k < 16; k++) for (const s of [-1, 1]) colsL.push([X + s * 51, 26, Zc - 45 + k * 6]); inst(new THREE.CylinderGeometry(.8, .8, 12, 8), 0xe2dccf, colsL);
    for (const s of [-1, 1]) { bx(X + s * 51, Zc, 4, 20, 96, 0xd4ccba); bx(X + s * 51, Zc, 4.5, 1.4, 98, 0xe2dccf, 32); }
    addColl(X - 53, X + 53, Zc - 68, Zc + 68);
    const fx = 300 * S, fz = 1285 * S; bx(fx, fz, 84, 16, 34, 0xe2dccf); bx(fx, fz, 26, 22, 38, 0xe8e2d6); bx(fx, fz, 88, 1.2, 38, 0xd0c9bb, 16);
    const fc = []; for (let k = 0; k < 8; k++) for (const s of [-1, 1]) fc.push([fx - 10.5 + k * 3, 8, fz + s * 20.5]); inst(new THREE.CylinderGeometry(.7, .7, 16, 8), 0xf0ebe0, fc); addColl(fx - 42, fx + 42, fz - 19, fz + 19);
    const sx = 580 * S, sz = 1300 * S; cyl(sx, sz, 20, 11, 0xe6e0d2, 0, 8); const sd = addMesh(new THREE.SphereGeometry(9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x9bb5a6, sx, 11, sz); addColl(sx - 17, sx + 17, sz - 17, sz + 17);
    const ax = 870 * S; cyl(ax, sz, 13, 8, 0xc9b9a6, 0, 12); addMesh(new THREE.SphereGeometry(9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x7d8c95, ax, 8, sz); addColl(ax - 11, ax + 11, sz - 11, sz + 11);
  }
  /* Buckingham Fountain with animated jets */
  {
    const X = 366 * S, Zc = 500 * S; cyl(X, Zc, 26, .8, 0xd8b8a6, 0, 32); cyl(X, Zc, 24.4, .1, 0x58a6c9, .8, 32); cyl(X, Zc, 9, 2.4, 0xd8b8a6, .8, 24); cyl(X, Zc, 5, 2, 0xd8b8a6, 3.2, 20); cyl(X, Zc, 2.4, 1.6, 0xd8b8a6, 5.2, 16);
    const N = 420, pos = new Float32Array(N * 3), pr = [];
    for (let k = 0; k < N; k++) pr.push(k < 300 ? { a: Math.floor(k / 10) * Math.PI * 2 / 30, r0: 23, r1: 10, h: 6, ph: (k % 10) / 10 + Math.random() * .05, y: 1 } : { a: Math.random() * 6.28, r0: 0, r1: 2 + Math.random() * 3, h: 17 + Math.random() * 3, ph: Math.random(), y: 6.5 });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xe4f6ff, size: .7, transparent: true, opacity: .85 })); pts.frustumCulled = false; scene.add(pts); SEASONAL.boats.push(pts);
    ANIM.push(t => { if (!pts.visible) return; for (let k = 0; k < N; k++) { const p = pr[k], u = (t * .55 + p.ph) % 1, r = lerp(p.r0, p.r1, u); pos[k * 3] = X + Math.cos(p.a) * r; pos[k * 3 + 1] = p.y + 4 * p.h * u * (1 - u); pos[k * 3 + 2] = Zc + Math.sin(p.a) * r; } g.attributes.position.needsUpdate = true; });
    addColl(X - 7, X + 7, Zc - 7, Zc + 7);
  }
  /* Navy Pier with its turning Ferris wheel */
  {
    const Zc = -600 * S; bx(497, Zc, 20, 12, 40, 0xa8452f); for (const s of [-1, 1]) { bx(497, Zc + s * 17, 7, 22, 7, 0xa8452f); bx(497, Zc + s * 17, 8, 2, 8, 0x3f5a52, 22); } addColl(487, 507, Zc - 20, Zc + 20);
    const wheel = new THREE.Group(); wheel.position.set(590, 27, Zc); scene.add(wheel);
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(21, .45, 6, 44), pm(0xf2f2f2))); wheel.add(new THREE.Mesh(new THREE.TorusGeometry(19, .2, 5, 44), pm(0xf2f2f2)));
    for (let k = 0; k < 12; k++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(.22, 42, .22), pm(0xf2f2f2)); sp.rotation.z = k * Math.PI / 12; wheel.add(sp); }
    for (let k = 0; k < 16; k++) { const gd = new THREE.Mesh(new THREE.BoxGeometry(2, 2.2, 2), pm(0x1e3f66)); const a = k * Math.PI / 8; gd.position.set(Math.cos(a) * 21, Math.sin(a) * 21, 0); wheel.add(gd); }
    ANIM.push(t => { wheel.rotation.z = t * .12; });
    for (const s of [-1, 1]) { const leg = bx(590 + s * 7, Zc, 1, 29, 3, 0xdcdcdc); leg.rotation.z = s * .25; leg.updateMatrix(); } addColl(583, 597, Zc - 3, Zc + 3);
    for (const s of [-1, 1]) { bx(770, Zc + s * 16, 300, 10, 11, 0xd8cfc0); bx(770, Zc + s * 16, 302, 1, 12, 0x9a4a3a, 10); addColl(620, 920, Zc + s * 16 - 5.5, Zc + s * 16 + 5.5); }
    bx(958, Zc, 40, 10, 42, 0xd8cfc0); addMesh(new THREE.SphereGeometry(18, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x9fb7c9, 958, 10, Zc); addColl(938, 978, Zc - 21, Zc + 21);
    cyl(996, Zc, 1.2, 14, 0xf2f2f2, 0, 8); cyl(996, Zc, 1.6, 1.6, 0xd22f2f, 14, 8);
  }
  /* Lincoln Park Zoo */
  {
    const X = -180 * S, Zc = -2200 * S; for (const s of [-1, 1]) bx(X - 36, Zc + s * 5, 1.6, 7, 1.6, 0x8c5a44); bx(X - 36, Zc, 1.2, 1.6, 12, 0x8c5a44, 6.4); sign('LINCOLN PARK ZOO', X - 36.7, 7.2, Zc, 10, 1.3, -Math.PI / 2, '#fff', '#3d5a3a');
    for (const [dx, dz, w, d] of [[-8, -30, 16, 10], [18, -16, 12, 12], [-10, 22, 18, 9], [22, 26, 12, 10], [0, -4, 9, 9]]) { bx(X + dx, Zc + dz, w, 4.5, d, 0xcdbf9f); bx(X + dx, Zc + dz, w + 1.6, .8, d + 1.6, 0x5f7f55, 4.5); addColl(X + dx - w / 2, X + dx + w / 2, Zc + dz - d / 2, Zc + dz + d / 2); }
    const pond = addMesh(new THREE.CircleGeometry(20, 24), MAT.river, X + 40, .11, Zc + 78); pond.rotation.x = -Math.PI / 2; pond.scale.set(1, 1.8, 1); pond.updateMatrix();
    for (const [dx, dz] of [[6, 10], [10, 13], [-22, 2]]) { bx(X + dx, Zc + dz, 2, 1.2, .8, 0xd9a441, 1.8); bx(X + dx + .9, Zc + dz, .5, 2.8, .5, 0xd9a441, 2.6); bx(X + dx, Zc + dz, 1.6, 1.8, .3, 0xb5852f, 0); }
  }
  /* Millennium Park pavilion and trellis */
  {
    const X = 200 * S, Zc = -70 * S; bx(X, Zc - 30, 30, 9, 9, 0xb9bec4);
    for (let k = 0; k < 4; k++) { const m = addMesh(new THREE.TorusGeometry(10 + k * 2, .7, 5, 16, Math.PI), 0xcfd4d9, X - 9 + k * 6, 6, Zc - 26 + k * .4); m.rotation.y = (k - 1.5) * .25; m.updateMatrix(); }
    for (let k = 0; k < 4; k++) addMesh(new THREE.TorusGeometry(24, .25, 5, 28, Math.PI), 0xcfd4d9, X, 0, Zc - 12 + k * 13);
    addColl(X - 15, X + 15, Zc - 34.5, Zc - 25.5);
  }
  /* Riverwalk promenade and bridges */
  {
    shapeMesh(rectPts({ x0: -395, x1: 560, y0: 311.5, y1: 321.5 }), pm(0xc7b393), .135);
    const um = []; for (let k = 0; k < 22; k++) um.push([(-360 + k * 41 + (k % 3) * 6) * S, 2.3, -316.5 * S]); inst(new THREE.ConeGeometry(1.7, 1, 8), 0xffffff, um, [0xd22f2f, 0x41b6e6, 0xf2c230]); inst(new THREE.CylinderGeometry(.06, .06, 2.3, 4), 0x444444, um.map(p => [p[0], 1.15, p[2]]));
    for (const l of LINES.ns) if (!l.exp && l.c > -430 && l.c < 600 && segOf(l, 340)) for (const s of [-1, 1]) { bx((l.c + s * (l.w / 2 + .8)) * S, -340 * S, .3, 1.15, 40 * S, 0x5a2626, .1); for (const q of [-1, 1]) bx((l.c + s * (l.w / 2 + 2.6)) * S, -(340 + q * 20.5) * S, 2.6, 6.5, 2.6, 0xcfc4b0); }
  }
  /* Harbors: docks and moored boats (pulled for the winter) */
  {
    const boats = [], docks = [], BY = WL + .5;
    for (let y = 3160; y < 3410; y += 34) { const sx = shoreX(y); docks.push([(sx + 26) * S, .25, -y * S, 0, 46 * S, 1, 1]); for (let k = 0; k < 4; k++) boats.push([(sx + 12 + k * 12) * S, BY, -(y + 9) * S, Math.PI / 2 * (k % 2 ? 1 : 1.03)]); }
    for (let y = 4270; y < 4375; y += 30) { const sx = shoreX(y); docks.push([(sx + 40) * S, .25, -y * S, 0, 74 * S, 1, 1]); for (let k = 0; k < 6; k++) boats.push([(sx + 12 + k * 12) * S, BY, -(y + 8) * S, Math.PI / 2]); }
    for (let k = 0; k < 46; k++) boats.push([(shoreX(-350) + 25 + hash(k, 1, 61) * 150) * S, BY, -(-820 + hash(k, 2, 63) * 900) * S, hash(k, 3, 65) * .5]);
    for (let k = 0; k < 28; k++) boats.push([(595 + hash(k, 4, 67) * 180) * S, BY, -(-1660 + hash(k, 5, 69) * 290) * S, hash(k, 6, 71) * .5]);
    const im1 = inst(new THREE.BoxGeometry(2.3, 1, 6.6), 0xffffff, boats, [0xffffff, 0xf4f1e6, 0xe9eef2, 0x2f4a6b]);
    const im2 = inst(new THREE.CylinderGeometry(.07, .07, 8, 4), 0xdddddd, boats.filter((b, k) => k % 2).map(b => [b[0], BY + 4, b[2]]));
    inst(new THREE.BoxGeometry(1, .5, 1.6), 0x8a7a66, docks); SEASONAL.boats.push(im1, im2);
    bx(700 * S, 375 * S, 2.2, 1.6, 1050 * S, 0x9a978f, WL - .3); cyl(700 * S, -150 * S, 1.6, 12, 0xf2f2f2, 1, 10); cyl(700 * S, -150 * S, 2, 1.8, 0xc22b2b, 13, 10);
    bx(-285 * S, -3285 * S, 2, 1.6, 270 * S, 0x9a978f, WL - .3);
  }
  /* Rail yard south of the Loop */
  {
    const z = ZONES.find(q => q.id === 'yard'); shapeMesh(rectPts(z), pm(0x6f6a62), .06);
    const cars = [], cc = [0x8c4a2f, 0xc9a227, 0x2f5f8c, 0x3f6b3f, 0x555a60, 0x9a3a2f];
    for (let k = 0; k < 9; k++) { const X = (z.x0 + 14 + k * 19) * S; bx(X, -(z.y0 + z.y1) / 2 * S, 1.7, .12, (z.y1 - z.y0) * S, 0x2c2a28, .06); for (let q = 0; q < 42; q++) if (hash(k, q, 73) < .5) cars.push([X, 2.2, -(z.y0 + 12 + q * 18) * S]); }
    inst(new THREE.BoxGeometry(2.9, 3.3, 13), 0xffffff, cars, cc);
  }
  /* Lakefront Links greens (the playable round is at the clubhouse) */
  for (let k = 0; k < 6; k++) { const y = 3722 + k * 50, X = (shoreX(y) - 18) * S, Zw = -y * S; const gr = addMesh(new THREE.CircleGeometry(6.5, 16), 0x86d46f, X, .12, Zw); gr.rotation.x = -Math.PI / 2; gr.updateMatrix(); cyl(X, Zw, .05, 2.4, 0xeeeeee, 0, 4); bx(X + .5, Zw, 1, .6, .05, 0xd22f2f, 1.8); const sd = addMesh(new THREE.CircleGeometry(3, 10), MAT.sand, X - 6, .125, Zw + 9); sd.rotation.x = -Math.PI / 2; sd.updateMatrix(); }
  /* Beach umbrellas — summer only */
  {
    const um = []; for (const b of [[950, 1130, 14], [1450, 1900, 34], [2330, 2480, 12]]) for (let k = 0; k < b[2]; k++) { const y = lerp(b[0], b[1], hash(k, b[0], 75)); um.push([(shoreX(y) - 5 - hash(k, b[0], 77) * 17) * S, 2.2, -y * S]); }
    SEASONAL.summer.push(inst(new THREE.ConeGeometry(1.8, 1, 8), 0xffffff, um, [0xe4002b, 0x41b6e6, 0xf2c230, 0xffffff, 0x2fa36b]), inst(new THREE.CylinderGeometry(.06, .06, 2.2, 4), 0x555555, um.map(p => [p[0], 1.1, p[2]])));
  }
  /* More of the skyline */
  {
    const P = (x, y) => [x * S, -y * S], GREEN = 0x6f8f7f;
    let [X, Zc] = P(227, 190);                                                      // Aon Center: plain white shaft
    tb('deco', X, Zc, 30, 30, 0, 250, 0xeceae2, 0x8a8d90); bx(X, Zc, 26, 5, 26, 0xd9d6cc, 250); addColl(X - 15, X + 15, Zc - 15, Zc + 15);
    [X, Zc] = P(154, 190);                                                          // Two Prudential Plaza: chevron setbacks and spire
    tb('deco', X, Zc, 34, 30, 0, 150, 0xb9bcc0, 0x6a6e72); tb('deco', X, Zc, 26, 24, 150, 185, 0xb9bcc0, 0x6a6e72); tb('deco', X, Zc, 16, 15, 185, 205, 0xb9bcc0, 0x6a6e72);
    const sp = addMesh(new THREE.ConeGeometry(7, 26, 4), pm(0xaeb3b8, { roughness: .35, metalness: .7 }), X, 218, Zc, Math.PI / 4); cyl(X, Zc, .3, 22, 0xe0e0e0, 229, 5); addColl(X - 17, X + 17, Zc - 15, Zc + 15);
    [X, Zc] = P(28, 374);                                                           // 401 North Wabash: glass tower stepping back toward the river
    tb('glass', X, Zc, 17, 22, 0, 90, 0x8fb3c9, 0x5a6a76); tb('glass', X, Zc - 2, 16, 18, 90, 165, 0x8fb3c9, 0x5a6a76); tb('glass', X, Zc - 4, 14, 14, 165, 235, 0x8fb3c9, 0x5a6a76); tb('glass', X, Zc - 5, 11, 11, 235, 262, 0x8fb3c9, 0x5a6a76); cyl(X, Zc - 5, .7, 38, 0xd9dde0, 262, 6, .15); addColl(X - 8.5, X + 8.5, Zc - 11, Zc + 11);
    [X, Zc] = P(73, 374);                                                           // Wrigley Building: white terra cotta and a clock tower
    tb('terra', X, Zc, 17, 22, 0, 62, 0xf6f4ee, 0x9a9a94); tb('terra', X, Zc + 4, 9, 9, 62, 96, 0xf6f4ee, 0x9a9a94); bx(X, Zc + 4, 10.5, 1.2, 10.5, 0xe9e6dc, 96); cyl(X, Zc + 4, 3, 6, 0xf2efe6, 97.2, 8); cyl(X, Zc + 4, 3.2, 4, 0x8f9a8a, 103.2, 8, 0);
    for (const s of [1, -1]) { const c = addMesh(new THREE.CircleGeometry(2.6, 20), new THREE.MeshBasicMaterial({ map: textTex('🕒', '#222', '#f4f1e6', 64, 64, '44px serif') }), X, 86, Zc + 4 + s * 4.56, s > 0 ? 0 : Math.PI); c.castShadow = false; } addColl(X - 8.5, X + 8.5, Zc - 11, Zc + 11);
    [X, Zc] = P(133, 429);                                                          // Tribune Tower: gothic crown and buttresses
    tb('deco', X, Zc, 24, 24, 0, 92, 0xcfc5ae, 0x6a6660); cyl(X, Zc, 9, 16, 0xcfc5ae, 92, 8); cyl(X, Zc, 6.5, 8, 0xc4baa2, 108, 8, 4);
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; bx(X + Math.cos(a) * 11, Zc + Math.sin(a) * 11, 1.6, 22, 1.6, 0xcfc5ae, 86, a); } addColl(X - 12, X + 12, Zc - 12, Zc + 12);
    [X, Zc] = P(-150, -352);                                                        // Board of Trade: deco setbacks under a pyramid roof
    tb('deco', X, Zc, 40, 52, 0, 62, 0xc9c0ac, 0x6a6660); tb('deco', X, Zc - 6, 26, 30, 62, 150, 0xc9c0ac, 0x6a6660); for (const s of [-1, 1]) tb('deco', X + s * 16, Zc - 6, 7, 24, 62, 96, 0xc9c0ac, 0x6a6660);
    addMesh(new THREE.ConeGeometry(20, 16, 4), pm(0x7f8a84, { roughness: .5, metalness: .3 }), X, 158, Zc - 6, Math.PI / 4); cyl(X, Zc - 6, .5, 9, 0xb9bcc0, 166, 6); addColl(X - 20, X + 20, Zc - 26, Zc + 26);
    [X, Zc] = P(73, 829);                                                           // Water Tower: the limestone survivor of 1871
    tb('stone', X, Zc, 13, 13, 0, 8, 0xd9cfae, 0x8a8478); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { bx(X + sx * 6, Zc + sz * 6, 1.6, 12, 1.6, 0xd9cfae); cyl(X + sx * 6, Zc + sz * 6, 1, 2.4, GREEN, 12, 6, 0); }
    cyl(X, Zc, 3, 22, 0xd9cfae, 8, 8, 2.4); cyl(X, Zc, 3.1, 1.2, 0xcfc5a4, 30, 8); cyl(X, Zc, 2.4, 5, GREEN, 31.2, 8, 0); addColl(X - 6.5, X + 6.5, Zc - 6.5, Zc + 6.5);
    [X, Zc] = P(506, 546);                                                          // Lake Point Tower: three dark curved wings
    const lm = pm(0x2a2622, { roughness: .12, metalness: .85 }); for (let k = 0; k < 3; k++) { const a = k * 2.094 + .4; addMesh(new THREE.CylinderGeometry(9.5, 9.5, 170, 20), lm, X + Math.cos(a) * 9, 85, Zc + Math.sin(a) * 9); } addMesh(new THREE.CylinderGeometry(7, 7, 176, 3), lm, X, 88, Zc, .4); bx(X, Zc, 40, 8, 40, 0xb9b6ae); addColl(X - 20, X + 20, Zc - 20, Zc + 20);
    [X, Zc] = P(150, -200);                                                         // Art Institute: steps, columns and two lions
    bx(X, Zc, 22, 13, 60, 0xd8d0bf); bx(X - 12.5, Zc, 3, 15, 22, 0xded7c7); bx(X - 15.5, Zc, 3.4, 1.2, 20, 0xc9c1b0); bx(X - 18, Zc, 2.4, .6, 20, 0xc9c1b0);
    const ac2 = []; for (let k = 0; k < 6; k++) ac2.push([X - 14.3, 7, Zc - 8.5 + k * 3.4]); inst(new THREE.CylinderGeometry(.6, .6, 11, 8), 0xe6e0d2, ac2);
    for (const s of [-1, 1]) { bx(X - 19, Zc + s * 12.5, 3.6, 1.8, 1.8, 0xb9b2a4); bx(X - 19, Zc + s * 12.5, 2.8, 1.3, 1, 0x4f7a68, 1.8); bx(X - 20.2, Zc + s * 12.5, .9, 1, .9, 0x4f7a68, 2.7); } addColl(X - 14, X + 11, Zc - 30, Zc + 30);
  }
  /* ================= Evanston and the North Shore ================= */
  {
    const P = (x, y) => [x * S, -y * S], LIME = 0xd8d2c0, CREAM = 0xf0e6c8, PURPLE = 0x4e2a84;
    const green = (r, col, Y) => shapeMesh(rectPts(r), pm(col || 0x6f9a4e, { roughness: 1 }), Y || .1);
    const spire = (X, Zc, r, h, y0, col, seg) => addMesh(new THREE.ConeGeometry(r, h, seg || 4), pm(col || 0x5f6f66, { roughness: .6 }), X, y0 + h / 2, Zc, Math.PI / 4);
    let X, Zc;
    /* --- Northwestern University --- */
    [X, Zc] = P(-1776, 9338);                                                       // the arch at Sheridan and Chicago
    for (const s of [-1, 1]) { bx(X + s * 3.4, Zc, 1.5, 6.2, 1.5, LIME); spire(X + s * 3.4, Zc, .9, 1.6, 6.2, 0x8a8478); }
    addMesh(new THREE.TorusGeometry(3.4, .14, 6, 18, Math.PI), pm(0x1d1f22, { metalness: .6, roughness: .4 }), X, 5.2, Zc); bx(X, Zc, 6.8, .14, .14, 0x1d1f22, 5.1);
    [X, Zc] = P(-1700, 9430);                                                       // University Hall: limestone gothic with a clock tower
    tb('stone', X, Zc, 30, 15, 0, 15, 0xcfc8b6, 0x5a5f66); tb('stone', X - 9, Zc + 2, 8, 19, 0, 17, 0xcfc8b6, 0x5a5f66); tb('stone', X + 9, Zc + 2, 8, 19, 0, 17, 0xcfc8b6, 0x5a5f66);
    tb('stone', X, Zc + 6, 6.5, 6.5, 0, 29, 0xcfc8b6, 0x5a5f66); spire(X, Zc + 6, 4.4, 11, 29, 0x4f5f58); for (const a of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) spire(X + a[0] * 3, Zc + 6 + a[1] * 3, .7, 3.4, 29, 0x4f5f58);
    addColl(X - 15, X + 15, Zc - 8, Zc + 10);
    [X, Zc] = P(-1640, 9560);                                                       // Deering Library: collegiate gothic, four corner turrets
    tb('stone', X, Zc, 22, 46, 0, 16, 0xd3ccba, 0x6a6660); for (const a of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { tb('stone', X + a[0] * 11, Zc + a[1] * 23, 3.4, 3.4, 0, 22, 0xd3ccba, 0x6a6660); spire(X + a[0] * 11, Zc + a[1] * 23, 1.9, 4, 22, 0x8a8478); }
    for (let k = -3; k <= 3; k++) bx(X - 11.4, Zc + k * 6, .9, 14, 1.2, 0xc4bca8);
    addColl(X - 12, X + 12, Zc - 24, Zc + 24);
    [X, Zc] = P(-1560, 9590);                                                       // University Library: three concrete pavilions
    for (const a of [[0, -17], [15, 0], [0, 17]]) { tb('conc', X + a[0], Zc + a[1], 19, 19, 3.2, 19, 0xb9b6ae, 0x8a8880); bx(X + a[0], Zc + a[1], 13, 3.2, 13, 0x3a4048); }
    tb('conc', X - 6, Zc, 14, 30, 0, 8, 0xb9b6ae, 0x8a8880); addColl(X - 13, X + 25, Zc - 27, Zc + 27);
    [X, Zc] = P(-1470, 9640);                                                       // Norris Center on the lakefill
    tb('conc', X, Zc, 22, 40, 0, 11, 0xc9c5bb, 0x6a6660); tb('glass', X + 6, Zc, 11, 26, 11, 15, 0x8fb3c9, 0x5a6a76); addColl(X - 11, X + 11.5, Zc - 20, Zc + 20);
    [X, Zc] = P(-1690, 9880);                                                       // Technological Institute: a long limestone block with wings
    tb('stone', X - 20, Zc, 16, 112, 0, 15, 0xd6cfbd, 0x6a6660); for (const q of [-48, -16, 16, 48]) tb('stone', X + 8, Zc + q, 44, 15, 0, 15, 0xd6cfbd, 0x6a6660);
    tb('stone', X - 20, Zc, 20, 20, 0, 19, 0xd6cfbd, 0x6a6660); addColl(X - 30, X + 30, Zc - 56, Zc + 56);
    for (const d of [[-1730, 9700, 0xa04a36], [-1650, 9730, 0x8c3f2e], [-1560, 9760, 0xb5694d], [-1470, 9840, 0xa04a36], [-1520, 9910, 0x8c3f2e], [-1740, 10020, 0xb5694d]]) { [X, Zc] = P(d[0], d[1]); tb('brick', X, Zc, 34, 13, 0, 13, d[2], 0x4a4744); addColl(X - 17, X + 17, Zc - 6.5, Zc + 6.5); }
    [X, Zc] = P(-1650, 9480); bx(X, Zc, 2.4, 1.5, 1.8, PURPLE);                         // the painted boulder
    green({ x0: -1640, x1: -1520, y0: 9950, y1: 10035 }, 0x4f8a3e); { const [a, b] = P(-1580, 9992); bx(a, b, 96 * S, .02, .25, 0xffffff, .12); bx(a, b, .25, .02, 68 * S, 0xffffff, .12); }
    /* --- Fountain Square, downtown Evanston --- */
    [X, Zc] = P(-1751, 9131); shapeMesh(rectPts({ x0: -1788, x1: -1714, y0: 9112, y1: 9150 }), pm(0xd8d2c4, { roughness: .9 }), .09);
    cyl(X, Zc, 5.2, .6, 0xb9b2a4, 0, 24); cyl(X, Zc, 4.7, .1, 0x5f9fc0, .55, 24); for (let k = 0; k < 5; k++) { const a = k * 1.2566; cyl(X + Math.cos(a) * 2.6, Zc + Math.sin(a) * 2.6, .07, 2.6, 0xeaf4fa, .6, 5); } cyl(X, Zc, .1, 4.2, 0xeaf4fa, .6, 5);
    for (const s of [-1, 1]) bx(X + s * 14, Zc, .5, 5.5, .5, 0x3a3d40), bx(X + s * 14, Zc, 1.6, .9, 1.6, 0xe9e6dc, 5.5);
    /* --- Ryan Field and the arena beside it --- */
    {
      [X, Zc] = P(-2230, 10285); const fw = 46, fl = 100, st = 0x7a7f86;
      green({ x0: -2290, x1: -2170, y0: 10216, y1: 10384 }, 0x8f9488, .08);
      bx(X, Zc, fw, .04, fl, 0x3f8a3a, .1); for (const s of [-1, 1]) bx(X, Zc + s * (fl / 2 - 4.5), fw, .04, 9, PURPLE, .12);
      for (let k = -5; k <= 5; k++) bx(X, Zc + k * 8.2, fw, .02, .18, 0xffffff, .15);
      for (let t = 0; t < 6; t++) { const o = 3 + t * 2.6, y = 1 + t * 2;
        for (const s of [-1, 1]) { bx(X + s * (fw / 2 + o + 1.3), Zc, 2.6, y + 1.2, fl + 6 + t * 2, t % 2 ? st : PURPLE); if (t < 4) bx(X, Zc + s * (fl / 2 + o + 1.3), fw + 6 + t * 5.2, y + 1.2, 2.6, t % 2 ? st : PURPLE); } }
      for (const s of [-1, 1]) { bx(X + s * (fw / 2 + 19.5), Zc, 1.2, 19, fl + 18, 0xc9c5bb); bx(X + s * (fw / 2 + 11), Zc, 20, .6, fl + 22, 0xe9eaec, 19.5); for (let k = -3; k <= 3; k++) bx(X + s * (fw / 2 + 19.5), Zc + k * 17, .8, 19.5, .8, 0x8a8d90); }
      for (const s of [-1, 1]) { cyl(X, Zc + s * (fl / 2 + 1), .12, 6, 0xf2c230, 0, 6); bx(X, Zc + s * (fl / 2 + 1), 5.6, .14, .14, 0xf2c230, 3); for (const q of [-1, 1]) bx(X + q * 2.8, Zc + s * (fl / 2 + 1), .12, 6, .12, 0xf2c230, 3); }
      sign('RYAN FIELD', X, 15, Zc + fl / 2 + 15.2, 26, 4.5, 0, '#ffffff', '#4e2a84'); sign('RYAN FIELD', X - fw / 2 - 20.2, 13, Zc, 30, 5, -Math.PI / 2, '#ffffff', '#4e2a84');
      addColl(X - fw / 2 - 20, X - fw / 2 - 3, Zc - fl / 2 - 8, Zc + fl / 2 + 8); addColl(X + fw / 2 + 3, X + fw / 2 + 20, Zc - fl / 2 - 8, Zc + fl / 2 + 8);
    }
    /* --- Grosse Point Lighthouse --- */
    [X, Zc] = P(-1765, 10240); cyl(X, Zc, 2.5, 27, CREAM, 0, 16, 1.7); cyl(X, Zc, 2.5, .5, 0x2a2d30, 27, 16); cyl(X, Zc, 1.4, 3.2, pm(0xcfe6ee, { roughness: .1, metalness: .3, emissive: 0xffe9a8, emissiveIntensity: .5 }), 27.5, 10); spire(X, Zc, 1.9, 2.4, 30.7, 0x6a2a22, 10);
    bx(X - 9, Zc + 3, 13, 6.5, 8, CREAM); bx(X - 9, Zc + 3, 13.6, .5, 8.6, 0x6a2a22, 6.5); bx(X - 9, Zc + 3, 9, 2.2, 5, 0x6a2a22, 7); bx(X - 3.5, Zc + 1, 5, 3, 3, CREAM); addColl(X - 15.5, X + 2.5, Zc - 2.5, Zc + 7);
    /* --- Bahá'í House of Worship, Wilmette --- */
    {
      [X, Zc] = P(-2038, 10760); const W = pm(0xf6f4ec, { roughness: .55 }), W2 = pm(0xe9e6da, { roughness: .6 });
      green({ x0: -2090, x1: -1985, y0: 10712, y1: 10808 }, 0x5f9a48, .08);
      cyl(X, Zc, 27, 1.1, W2, 0, 36); cyl(X, Zc, 24, 1.1, W2, 1.1, 36); cyl(X, Zc, 21.5, 1, W2, 2.2, 36);
      addMesh(new THREE.CylinderGeometry(17, 18, 12.5, 9), W, X, 3.2 + 6.25, Zc); addMesh(new THREE.CylinderGeometry(18.4, 18.4, .8, 9), W2, X, 15.9, Zc);
      addMesh(new THREE.CylinderGeometry(13, 13.6, 9.5, 9), W, X, 16.3 + 4.75, Zc, .349); addMesh(new THREE.CylinderGeometry(14, 14, .7, 9), W2, X, 26, Zc, .349);
      addMesh(new THREE.CylinderGeometry(10.6, 11, 6, 18), W, X, 26.4 + 3, Zc);
      const dome = addMesh(new THREE.SphereGeometry(10.6, 27, 14, 0, Math.PI * 2, 0, Math.PI / 2), W, X, 32.4, Zc); dome.scale.y = 1.22; cyl(X, Zc, .5, 2.6, W2, 45, 8, .1);
      for (let k = 0; k < 9; k++) { const a = k * .698, c = Math.cos(a), s2 = Math.sin(a); cyl(X + c * 18.3, Zc + s2 * 18.3, 1.05, 15, W, 3.2, 8, .8); spire(X + c * 18.3, Zc + s2 * 18.3, 1, 2.2, 18.2, 0xf6f4ec, 8);
        const a2 = a + .349; cyl(X + Math.cos(a2) * 13.8, Zc + Math.sin(a2) * 13.8, .7, 10.5, W, 16.3, 8, .5); bx(X + Math.cos(a2) * 17.6, Zc + Math.sin(a2) * 17.6, 2.2, 5.5, .3, 0x2a3540, 4, -a2 + Math.PI / 2);
        const rib = addMesh(new THREE.TorusGeometry(10.9, .22, 5, 12, Math.PI / 2), W2, X, 32.4, Zc); rib.rotation.set(0, -a, 0); rib.scale.y = 1.22;
        cyl(X + Math.cos(a2) * 32, Zc + Math.sin(a2) * 32, 3, .12, 0x5f9fc0, .1, 16); }
      addColl(X - 18, X + 18, Zc - 18, Zc + 18);
    }
    /* --- Evanston Township High School --- */
    [X, Zc] = P(-2860, 9100); tb('brick', X, Zc, 40, 112, 0, 13, 0xa5553a, 0x4a4744); for (const q of [-44, 0, 44]) tb('brick', X - 30, Zc + q, 26, 18, 0, 12, 0xa5553a, 0x4a4744);
    tb('brick', X + 14, Zc, 9, 9, 0, 27, 0xa5553a, 0x4a4744); bx(X + 14, Zc, 10, 1, 10, 0xd8cfbb, 27); spire(X + 14, Zc, 5.5, 7, 28, 0x4f5f58);
    for (let k = -4; k <= 4; k++) bx(X + 20.3, Zc + k * 11, .6, 12, 1.4, 0xd8cfbb); addColl(X - 43, X + 20, Zc - 56, Zc + 56);
    green({ x0: -2982, x1: -2925, y0: 9024, y1: 9176 }, 0x4f8a3e, .1); { const [a, b] = P(-2953, 9100); bx(a, b, 40, .02, .3, 0xffffff, .13); for (const s of [-1, 1]) bx(a + s * 21, b, 3, .03, 118, 0x9a4b38, .1), bx(a, b + s * 57, 45, .03, 3, 0x9a4b38, .1); }
    /* --- Canal Shores: greens and flags along the channel --- */
    { const gr = [], fl = []; for (const q of [[-2560, 10240], [-2520, 10350], [-2440, 10300], [-2445, 10370], [-2575, 10330], [-2500, 10235]]) { const [a, b] = P(q[0], q[1]); gr.push([a, .14, b]); fl.push([a, 1.2, b]); bx(a + .22, b, .45, .3, .02, 0xd22f2f, 2.1); }
      inst(new THREE.CylinderGeometry(6.5, 6.5, .05, 20), 0x8fce6a, gr); inst(new THREE.CylinderGeometry(.03, .03, 2.4, 4), 0xeeeeee, fl);
      [X, Zc] = P(-2428, 10226); bx(X, Zc, 9, 3.4, 6, 0xe9e0c4); bx(X, Zc, 9.8, .4, 6.8, 0x4a4744, 3.4); }
    /* --- Calvary Cemetery --- */
    { const hs = []; for (let x = -1570; x <= -1440; x += 11) for (let y = 7632; y <= 7972; y += 13) { if (hash(x, y, 3) < .25 || roadAt(x, y)) continue; hs.push([(x + hash(x, y, 5) * 4) * S, .45, -(y + hash(x, y, 7) * 4) * S, 0, 1, .7 + hash(x, y, 9) * .9, 1]); }
      inst(new THREE.BoxGeometry(.55, .9, .16), 0xb9b6ae, hs, [0xb9b6ae, 0xcfcbc0, 0x8f8c86, 0xd9d6cc]); }
    /* --- Wilmette Harbor: a few boats at the channel mouth --- */
    { const bs = []; for (let k = 0; k < 9; k++) bs.push([(-1935 + k * 9) * S, WL + .5, -(10643 + (k % 2) * 16) * S, Math.PI / 2]); SEASONAL.boats.push(inst(new THREE.BoxGeometry(2.1, 1, 6), 0xffffff, bs, [0xffffff, 0xf4f1e6, 0x2f4a6b])); }
  }
  for (const k in G) { const m = G[k].mesh(MAT[k]); if (m) scene.add(m); }
  for (const L of LANDMARKS) label(L[0], L[1] * S, L[3], -L[2] * S, L[3] > 100 ? 15 : 3, '#e4002b');
}
