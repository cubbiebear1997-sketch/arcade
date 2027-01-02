/* Saturday Dynasty — UI core: shell, badges, stadium renderer, maps, dialogs, saves, input. */
(function () {
  const SD = window.SD, D = SD.data, E = SD.eng, GEO = SD.geo;
  const U = (SD.ui = { tab: 'office', pick: 'WIS', goal: 'natty', year: 2026, seg: null, M: { x: 0, y: 0, w: 975, h: 610 }, rf: { stars: 0, pos: '', mine: false }, conf: null, q: '', nsel: null, nconf: '', nscap: 80000, siting: null, tilesOK: undefined });
  /* Licensed-asset hook: SD.assets.logos[schoolId] = image URL replaces the generated pennant everywhere. */
  SD.assets = { logos: {} };
  SD.views = {}; SD.after = {};
  const G = () => E.get();
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lum = (h) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  const on = (h) => (lum(h) > 0.6 ? '#14171c' : '#ffffff');
  const money = E.money;
  Object.assign(U, { esc, on, lum, money, $ });

  U.badge = (id, w) => {
    w = w || 34; const s = D.byId[id];
    if (SD.assets.logos[id]) return `<img class="pen" src="${SD.assets.logos[id]}" width="${w}" alt="">`;
    const c2 = lum(s.c2) > 0.92 && lum(s.c1) > 0.6 ? '#14171c' : s.c2, ab = s.ab || s.id;
    return `<svg class="pen" width="${w}" height="${Math.round(w * 0.78)}" viewBox="0 0 64 50" aria-hidden="true"><path d="M43 30h17c1 0 2 1 2 2v7c0 1-1 2-2 2H47M53 30v11M47 41l-7 5M43 35h19" fill="none" stroke="${lum(c2) > 0.5 ? '#9aa1ab' : c2}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 31C4 14 16 4 31 4c15 0 25 9 26 21l1 6H41c-3 0-4 4-7 8-2 3-5 4-9 4H13c-4 0-6-5-7-12Z" fill="${s.c1}" stroke="#14171c" stroke-width="1.8"/><path d="M8 34c1 5 3 8 6 8h11c3 0 6-1 8-4 2-3 4-6 6-7H22c-6 0-11 1-14 3Z" fill="#000" opacity=".16"/><path d="M10 22c1-4 3-7 6-9" fill="none" stroke="#fff" stroke-width="2.4" opacity=".3" stroke-linecap="round"/><path d="M11.5 14.5C17 8 24 6.2 31 6.2c8.5 0 16 3 21 8.3" fill="none" stroke="${c2}" stroke-width="3" stroke-linecap="round" opacity="${Math.abs(lum(s.c1) - lum(c2)) < 0.08 ? 0 : 1}"/><circle cx="34" cy="33" r="2.8" fill="#14171c"/><circle cx="34" cy="33" r="1.1" fill="${s.c1}"/><text x="27" y="27" text-anchor="middle" font-family="Graduate,Rockwell,Georgia,serif" font-weight="700" font-size="${ab.length > 3 ? 8.5 : ab.length > 2 ? 10.5 : 13}" fill="${on(s.c1)}" stroke="${on(s.c1) === '#ffffff' ? '#14171c' : '#ffffff'}" stroke-width=".35" paint-order="stroke">${ab}</text></svg>`;
  };
  U.team = (id, opt) => { opt = opt || {}; const t = G() && E.T(id); const rk = D.byId[id].fcs || (t && t.rank > 900) ? (opt.all ? '<span class="num mute">FCS</span>' : '') : t && (t.rank <= 25 || opt.all) && !opt.norank ? `<span class="num mute">${opt.all ? '#' : ''}${t.rank}</span>` : ''; return `<span class="team">${U.badge(id, opt.w || 30)}${rk}<span>${esc(D.byId[id].name)}</span></span>`; };
  U.stars = (n, of) => `<span class="stars" aria-label="${n} of ${of || 5}">${'★'.repeat(n)}<span style="color:#bcc3cc">${'★'.repeat((of || 5) - n)}</span></span>`;
  U.meter = (v, cls) => `<div class="meter ${cls || (v >= 60 ? 'good' : v >= 35 ? 'warn' : 'bad')}"><i style="width:${Math.max(2, Math.min(100, v))}%"></i></div>`;
  U.grade = (v) => (v >= 90 ? 'A+' : v >= 84 ? 'A' : v >= 78 ? 'A-' : v >= 73 ? 'B+' : v >= 68 ? 'B' : v >= 63 ? 'B-' : v >= 58 ? 'C+' : v >= 53 ? 'C' : v >= 47 ? 'C-' : v >= 40 ? 'D' : 'F');
  function theme(id) {
    const s = D.byId[id], r = document.documentElement.style;
    r.setProperty('--c1', s.c1); r.setProperty('--c2', s.c2); r.setProperty('--on1', on(s.c1));
    const usable = (c) => lum(c) > 0.3 && lum(c) < 0.93;
    r.setProperty('--acc', U.look === 'night' ? (usable(s.c1) ? s.c1 : usable(s.c2) ? s.c2 : '#e3bd55') : lum(s.c1) < 0.6 ? s.c1 : lum(s.c2) < 0.6 ? s.c2 : '#14171c');
  }

  // ---------- stadium renderer ----------
  U.stadiumSVG = (st, o) => {
    o = o || {}; const g = G(), s = D.byId[o.school || g.me];
    const fw = 104, fh = 216, TW = [30, 26, 22, 18], G0 = 12, gap = 3, x = fw / 2, y = fh / 2;
    const off = (t) => { let d = G0; for (let i = 0; i < t; i++) d += TW[i] + gap; return d; };
    const poly = (seg, t) => { const a = off(t), b = a + TW[t];
      if (seg.length === 2) { const sx = seg[1] === 'E' ? 1 : -1, sy = seg[0] === 'S' ? 1 : -1, sw = sx * sy > 0 ? 0 : 1; return `M${sx * x} ${sy * (y + a)}A${a} ${a} 0 0 ${sw} ${sx * (x + a)} ${sy * y}L${sx * (x + b)} ${sy * y}A${b} ${b} 0 0 ${1 - sw} ${sx * x} ${sy * (y + b)}Z`; }
      const r = { W: [-x - b, -y, -x - a, y], E: [x + a, -y, x + b, y], N: [-x, -y - b, x, -y - a], S: [-x, y + a, x, y + b] }[seg]; return `M${r[0]} ${r[1]}H${r[2]}V${r[3]}H${r[0]}Z`; };
    const cx = st.cx || {}, turfC = cx.turf === 'team' ? s.c1 : (E.LOOK.turf[1][cx.turf] || E.LOOK.turf[1].green)[1], si = { W: 0, E: 1, N: 2, S: 3, NW: 4, NE: 5, SW: 6, SE: 7 };
    const seatTint = (seg, t) => { const k = cx.seat || 'gray'; if (k === 'gray') return ''; const f = k === 'stripe' ? 'url(#sstripe)' : k === 'alt' && (si[seg] + t) % 2 ? (lum(s.c2) > 0.9 ? '#f1f3f5' : s.c2) : s.c1; return `<path d="${poly(seg, t)}" fill="${f}" opacity=".62" pointer-events="none"/>`; };
    const night = o.night, bgc = night ? '#10141b' : '#cdd2d9';
    const shade = ['#aeb5bf', '#9da5b0', '#8d96a2', '#7e8894'];
    let h = `<svg class="stad${night ? ' night' : ''}" viewBox="0 0 600 ${o.mini ? 520 : 540}" role="img" aria-label="Plan view of ${esc(st.name)}"><defs>
<pattern id="rows" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="none"/><path d="M0 2.5H5" stroke="rgba(20,23,28,.28)" stroke-width=".8"/></pattern>
<pattern id="crowd" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="${s.c1}"/><circle cx="3" cy="3" r=".9" fill="${lum(s.c2) > 0.9 ? s.c1 : s.c2}"/></pattern>
<pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#f3b33d"/><rect width="4" height="8" fill="#14171c"/></pattern>
<pattern id="sstripe" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="${s.c1}"/><rect width="5" height="10" fill="${lum(s.c2) > 0.9 ? '#f1f3f5' : s.c2}"/></pattern>
<pattern id="ezchk" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${s.c1}"/><rect width="6" height="6" fill="#fff"/><rect x="6" y="6" width="6" height="6" fill="#fff"/></pattern>
<pattern id="ezdiag" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${s.c1}"/><rect width="3" height="8" fill="#fff"/></pattern>
<pattern id="roofp" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(255,255,255,.72)"/><path d="M0 0V6" stroke="rgba(20,23,28,.35)" stroke-width="1.2"/></pattern>
<radialGradient id="glow"><stop offset="0" stop-color="#fff7c2" stop-opacity=".95"/><stop offset="1" stop-color="#fff7c2" stop-opacity="0"/></radialGradient></defs><g transform="translate(300 ${o.mini ? 262 : 268})">`;
    // parking and plaza
    for (let i = 0; i < st.lv.park; i++) { const px = i % 2 ? 222 : -282, py = -225 + Math.floor(i / 2) * 150; h += `<g opacity="${night ? 0.5 : 0.9}"><rect x="${px}" y="${py}" width="60" height="110" fill="#8b929c" rx="2"/>${[0, 1, 2, 3, 4, 5].map((k) => `<path d="M${px + 6} ${py + 12 + k * 17}h48" stroke="#d9dde2" stroke-width="5" stroke-dasharray="3 3"/>`).join('')}</g>`; }
    if (st.lv.plaza >= 2) h += `<rect x="-70" y="${y + off(st.tiers.S) + 14}" width="140" height="${10 + st.lv.plaza * 5}" rx="5" fill="${night ? '#3a4250' : '#e9e2d0'}" stroke="#6d7580" stroke-dasharray="2 3"/>`;
    // stands
    E.SEG.forEach((seg) => {
      for (let t = 0; t < 4; t++) {
        const built = t < st.tiers[seg], pr = (o.proj || []).find((p) => p.kind === 'tier' && p.seg === seg && p.t === t);
        const selq = o.sel === seg;
        if (built) { h += `<g class="seg" data-a="seg" data-seg="${seg}"><path d="${poly(seg, t)}" fill="${shade[t]}" stroke="${bgc}" stroke-width="2"/>${seatTint(seg, t)}<path d="${poly(seg, t)}" fill="url(#rows)" pointer-events="none"/>${o.fill !== undefined ? `<path d="${poly(seg, t)}" fill="url(#crowd)" opacity="${Math.min(1, o.fill * (t === 0 ? 1.15 : t === 1 ? 1 : 0.85)).toFixed(2)}" pointer-events="none"/>` : ''}${selq ? `<path d="${poly(seg, t)}" fill="none" stroke="#14171c" stroke-width="3" pointer-events="none"/>` : ''}</g>`; }
        else if (pr) h += `<path class="seg" data-a="seg" data-seg="${seg}" d="${poly(seg, t)}" fill="url(#hatch)" stroke="${bgc}" stroke-width="2" opacity=".9"><title>Under construction</title></path>`;
        else if (!o.mini && t === st.tiers[seg] && (selq || o.ghost)) h += `<path class="seg" data-a="seg" data-seg="${seg}" d="${poly(seg, t)}" fill="rgba(255,255,255,.35)" stroke="#14171c" stroke-width="1.5" stroke-dasharray="5 4"/>`;
      }
    });
    E.SEG.forEach((seg) => { const top = st.tiers[seg] - 1; if (top < 0) return;
      if (st.student === seg) h += `<path d="${poly(seg, 0)}" fill="url(#crowd)" opacity=".9" pointer-events="none"/><path d="${poly(seg, 0)}" fill="none" stroke="${lum(s.c2) > 0.9 ? '#fff' : s.c2}" stroke-width="2.5" stroke-dasharray="2 2" pointer-events="none"><title>Student section</title></path>`;
      if (st.roof && st.roof[seg]) h += `<path d="${poly(seg, top)}" fill="url(#roofp)" stroke="#14171c" stroke-width="1.2" pointer-events="none"><title>Canopy roof</title></path>`;
      else if ((o.proj || []).some((p) => p.key === 'roof:' + seg)) h += `<path d="${poly(seg, top)}" fill="none" stroke="#f3b33d" stroke-width="3" stroke-dasharray="6 4" pointer-events="none"/>`; });
    if (st.suites > 0) [-1, 1].forEach((k) => { const sx = k * (x + off(1) - gap / 2); h += `<path d="M${sx} ${-y + 6}V${y - 6}" stroke="#b8922e" stroke-width="${Math.min(4, 1.5 + st.suites / 40)}"/>`; });
    h += `<rect x="${-x - off(st.tiers.W) - 12}" y="-36" width="9" height="72" fill="#3d4450" rx="2"><title>Press box</title></rect>`;
    // field
    const ezF = cx.ez === 'checker' ? 'url(#ezchk)' : cx.ez === 'stripes' ? 'url(#ezdiag)' : cx.ez === 'plain' ? turfC : s.c1;
    h += `<rect x="${-x - 7}" y="${-y - 7}" width="${fw + 14}" height="${fh + 14}" fill="${turfC}" opacity=".8" rx="3"/><rect x="${-x}" y="${-y}" width="${fw}" height="${fh}" fill="${turfC}" stroke="#fff" stroke-width="1.5"/>`;
    h += `<rect x="${-x}" y="${-y}" width="${fw}" height="18" fill="${ezF}" stroke="#fff"/><rect x="${-x}" y="${y - 18}" width="${fw}" height="18" fill="${ezF}" stroke="#fff"/>`;
    for (let i = 1; i < 10; i++) h += `<path d="M${-x} ${-y + 18 + i * 18}h${fw}" stroke="rgba(255,255,255,.75)" stroke-width="${i === 5 ? 1.6 : 0.8}"/>`;
    const midC = cx.turf && cx.turf !== 'green' ? (lum(s.c2) > 0.9 ? '#ffffff' : s.c2) : s.c1;
    if (cx.mid === 'block') h += `<text y="9" text-anchor="middle" font-family="Graduate,Georgia,serif" font-size="${s.id.length > 3 ? 20 : 26}" fill="${midC}" stroke="#fff" stroke-width=".8" paint-order="stroke">${s.ab || s.id}</text>`;
    else if (cx.mid !== 'none') h += `<circle r="15" fill="${midC}" stroke="#fff" stroke-width="1.5"/><text y="4" text-anchor="middle" font-family="Sofia Sans Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="${s.id.length > 3 ? 9 : 11}" fill="${on(midC)}">${s.id}</text>`;
    // scoreboards
    const bw = 26 + st.lv.board * 11, bh = 5 + st.lv.board * 2;
    h += `<rect x="${-bw / 2}" y="${-y - off(st.tiers.N) - 10 - bh}" width="${bw}" height="${bh}" fill="#14171c" stroke="${night ? '#ffe680' : '#555'}"/>`;
    if (st.lv.board >= 3) h += `<rect x="${-bw / 2.6}" y="${y + off(st.tiers.S) + 4}" width="${bw / 1.3}" height="${bh - 2}" fill="#14171c" stroke="${night ? '#ffe680' : '#555'}"/>`;
    // lights
    if (st.lv.lights >= 2) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const lx = a * (x + off(4) * 0.72), ly = b * (y + off(4) * 0.72); h += (night ? `<circle cx="${lx * 0.55}" cy="${ly * 0.6}" r="150" fill="url(#glow)" opacity=".28" pointer-events="none"/>` : '') + `<circle cx="${lx}" cy="${ly}" r="${3 + st.lv.lights}" fill="${night ? '#fff7c2' : '#e9edf2'}" stroke="#14171c"/>`; });
    // cranes
    (o.proj || []).filter((p) => p.kind === 'tier' || p.kind === 'newstad').forEach((p, i) => { const cx2 = p.seg && p.seg.includes('W') ? -200 : p.seg && p.seg.includes('E') ? 200 : (i % 2 ? 60 : -60), cy2 = p.seg && p.seg.includes('N') ? -215 : p.seg && p.seg.includes('S') ? 215 : (i % 2 ? -40 : 40); h += `<g transform="translate(${cx2} ${cy2})"><circle r="5" fill="#f3b33d" stroke="#14171c"/><path d="M0 0L34 -14M0 0L-12 5" stroke="#f3b33d" stroke-width="3"/><path d="M34 -14v9" stroke="#14171c"/></g>`; });
    h += `</g>`;
    if (!o.mini) h += `<text x="300" y="16" text-anchor="middle" font-family="Sofia Sans Condensed,sans-serif" font-weight="700" font-size="11" fill="${night ? '#aab3bf' : '#56606c'}">N</text>`;
    return h + '</svg>';
  };

  // ---------- national map ----------
  const ABBR = { Alabama: 'AL', Alaska: 'AK', Arizona: 'AZ', Arkansas: 'AR', California: 'CA', Colorado: 'CO', Connecticut: 'CT', Delaware: 'DE', 'District of Columbia': 'DC', Florida: 'FL', Georgia: 'GA', Hawaii: 'HI', Idaho: 'ID', Illinois: 'IL', Indiana: 'IN', Iowa: 'IA', Kansas: 'KS', Kentucky: 'KY', Louisiana: 'LA', Maine: 'ME', Maryland: 'MD', Massachusetts: 'MA', Michigan: 'MI', Minnesota: 'MN', Mississippi: 'MS', Missouri: 'MO', Montana: 'MT', Nebraska: 'NE', Nevada: 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ', 'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', Ohio: 'OH', Oklahoma: 'OK', Oregon: 'OR', Pennsylvania: 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC', 'South Dakota': 'SD', Tennessee: 'TN', Texas: 'TX', Utah: 'UT', Vermont: 'VT', Virginia: 'VA', Washington: 'WA', 'West Virginia': 'WV', Wisconsin: 'WI', Wyoming: 'WY' };
  U.mapSVG = (o) => {
    o = o || {}; const M = U.M, k = M.w / 975, g = G();
    const fillOf = (n) => { if (!o.pipe || !g) return ''; const v = g.pipe[ABBR[n]] || 0; return v > 0 ? ` style="fill:color-mix(in srgb, var(--acc) ${Math.round(12 + v * 15)}%, #f1efe7)"` : ''; };
    let h = `<div class="mapbox"><svg class="usmap" viewBox="${M.x} ${M.y} ${M.w} ${M.h}" role="img" aria-label="Map of the United States with every FBS program at its stadium location">`;
    GEO.states.forEach((s) => (h += `<path d="${s.d}"${fillOf(s.n)}><title>${s.n}</title></path>`));
    const ids = D.schools.map((s) => s.id).sort((a, b) => (a === o.sel ? 1 : b === o.sel ? -1 : 0));
    ids.forEach((id) => {
      const s = D.byId[id], p = GEO.pts[id]; if (!p) return; const dim = o.conf && (g ? E.T(id).conf : s.conf) !== o.conf, big = id === o.sel || (g && id === g.me), r = big ? 8 : 5;
      h += `<circle data-a="${o.act || 'pickSchool'}" data-id="${id}" data-r="${r}" cx="${p[0]}" cy="${p[1]}" r="${r * k}" fill="${s.c1}" stroke-width="${big ? 2.5 : 1}" opacity="${dim ? 0.13 : 1}"><title>${esc(s.name)} — ${esc(s.stadium)}</title></circle>`;
      h += `<text x="${p[0]}" y="${p[1]}" dx="${7 * k}" dy="${3 * k}" font-size="${10 * k}" style="display:${k < 0.5 || big ? 'block' : 'none'}">${big || k < 0.5 ? esc(s.id) : ''}</text>`;
    });
    return h + `</svg><div class="zoom"><button data-a="zoom" data-d="0.6" aria-label="Zoom in">+</button><button data-a="zoom" data-d="1.6" aria-label="Zoom out">−</button><button data-a="zoom" data-d="0" aria-label="Reset map">⌂</button></div></div>`;
  };
  function applyVB() {
    const M = U.M, k = M.w / 975;
    document.querySelectorAll('svg.usmap').forEach((svg) => {
      svg.setAttribute('viewBox', `${M.x} ${M.y} ${M.w} ${M.h}`);
      svg.querySelectorAll('circle').forEach((c) => c.setAttribute('r', c.dataset.r * k));
      svg.querySelectorAll('text').forEach((t) => { const c = t.previousElementSibling; t.setAttribute('font-size', 10 * k); t.setAttribute('dx', 7 * k); t.setAttribute('dy', 3 * k); const show = k < 0.5 || c.dataset.r > 5; t.style.display = show ? 'block' : 'none'; if (show && !t.textContent) t.textContent = c.dataset.id; });
    });
  }
  function zoomAt(f, cx, cy) {
    const M = U.M; if (!f) { Object.assign(M, { x: 0, y: 0, w: 975, h: 610 }); return applyVB(); }
    const nw = Math.max(45, Math.min(975, M.w * f)), r = nw / M.w;
    M.x = cx - (cx - M.x) * r; M.y = cy - (cy - M.y) * r; M.w = nw; M.h = nw * 610 / 975; clampM(); applyVB();
  }
  function clampM() { const M = U.M; M.x = Math.max(-40, Math.min(1015 - M.w, M.x)); M.y = Math.max(-40, Math.min(650 - M.h, M.y)); }
  U.focusSchool = (id, w) => { const p = GEO.pts[id], M = U.M; M.w = w || 240; M.h = M.w * 610 / 975; M.x = p[0] - M.w / 2; M.y = p[1] - M.h / 2; clampM(); };
  const ptrs = new Map(); let drag = null, moved = false;
  document.addEventListener('wheel', (e) => { const svg = e.target.closest && e.target.closest('svg.usmap'); if (!svg) return; e.preventDefault(); const b = svg.getBoundingClientRect(), M = U.M; zoomAt(e.deltaY < 0 ? 0.8 : 1.25, M.x + (e.clientX - b.left) / b.width * M.w, M.y + (e.clientY - b.top) / b.height * M.h); }, { passive: false });
  document.addEventListener('pointerdown', (e) => { const svg = e.target.closest && e.target.closest('svg.usmap'); if (!svg) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]); drag = { svg, x: e.clientX, y: e.clientY, mx: U.M.x, my: U.M.y, d: 0 }; moved = false; });
  document.addEventListener('pointermove', (e) => {
    if (!drag || !ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    const b = drag.svg.getBoundingClientRect(), M = U.M;
    if (ptrs.size >= 2) { const [a, c] = [...ptrs.values()]; const d = Math.hypot(a[0] - c[0], a[1] - c[1]); if (drag.d) zoomAt(drag.d / d, M.x + ((a[0] + c[0]) / 2 - b.left) / b.width * M.w, M.y + ((a[1] + c[1]) / 2 - b.top) / b.height * M.h); drag.d = d; moved = true; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 5) moved = true;
    if (moved) { M.x = drag.mx - dx / b.width * M.w; M.y = drag.my - dy / b.height * M.h; clampM(); applyVB(); }
  });
  const up = (e) => { ptrs.delete(e.pointerId); if (!ptrs.size) drag = null; else if (drag) drag.d = 0; };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);

  // ---------- live campus map (OpenStreetMap through Leaflet) ----------
  U.checkTiles = (cb) => {
    if (U.tilesOK !== undefined) return cb(U.tilesOK);
    if (!window.L) { U.tilesOK = false; return cb(false); }
    const im = new Image(); let done = false; const fin = (v) => { if (done) return; done = true; U.tilesOK = v; cb(v); };
    im.onload = () => fin(true); im.onerror = () => fin(false); setTimeout(() => fin(false), 4500);
    im.src = 'https://tile.openstreetmap.org/5/8/12.png';
  };
  let lmap = null;
  U.campusMap = (el, id, own) => {
    const s = D.byId[id], g = G(), L = window.L; if (lmap) { try { lmap.remove(); } catch (e) {} lmap = null; }
    lmap = L.map(el, { scrollWheelZoom: true }).setView([s.lat, s.lon], 16);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(lmap);
    L.circleMarker([s.lat, s.lon], { radius: 11, color: '#14171c', weight: 2, fillColor: s.c1, fillOpacity: 0.9 }).addTo(lmap).bindTooltip(esc(own ? g.st.name : s.stadium), { permanent: true, direction: 'top' });
    if (!own) return;
    L.circle([s.lat, s.lon], { radius: 1500, color: '#14171c', weight: 1.5, dashArray: '6 6', fill: false }).addTo(lmap);
    Object.keys(g.pins).forEach((k) => L.circleMarker(g.pins[k], { radius: 8, color: '#14171c', weight: 2, fillColor: '#b8922e', fillOpacity: 1 }).addTo(lmap).bindTooltip(E.FAC[k][0] + ' · level ' + g.fac[k], { direction: 'top' }));
    g.proj.filter((p) => p.pin).forEach((p) => L.circleMarker(p.pin, { radius: 8, color: '#14171c', weight: 2, fillColor: '#f3b33d', fillOpacity: 1, dashArray: '3 3' }).addTo(lmap).bindTooltip(p.label + ' (under construction)', { direction: 'top' }));
    lmap.on('click', (e) => {
      if (!U.siting) return; const mi = E.miles({ lat: s.lat, lon: s.lon }, { lat: e.latlng.lat, lon: e.latlng.lng });
      if (mi > 0.94) return U.flash('Pick a site inside the dashed athletics district, within 1.5 km of the stadium.');
      const opt = E.options().find((x) => x.key === U.siting); U.siting = null; if (opt) { opt.pin = [+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)]; U.projDlg(opt); }
    });
  };

  // ---------- dialogs ----------
  U.modal = (html) => { const m = $('#modal'); m.innerHTML = `<div class="dlg" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; const b = m.querySelector('button'); try { b && b.focus({ preventScroll: true }); } catch (e) {} m.firstChild.scrollTop = 0; };
  U.close = () => { clearInterval(liveT); liveT = null; if (U.hold) { U.hold = 0; U.render(); } $('#modal').hidden = true; $('#modal').innerHTML = ''; U.dlg = null; if (U.nextModal) { const f = U.nextModal; U.nextModal = null; U.modal(f()); } else if (G() && G().heisCele && !U.heisSeen) { U.heisSeen = 1; U.modal(SD.views.heisman()); U.confetti(); } else { U.heisSeen = 0; U.scenPop(); } };
  // scenario results: shown once, and the medal is kept on this device so the list remembers it
  U.medals = () => { try { return JSON.parse(localStorage.getItem('satdyn.medals') || '{}'); } catch (e) { return {}; } };
  U.scenPop = () => { const g = G(); if (!g || !g.scen || !g.scen.res || g.scen.seen || !$('#modal').hidden) return; g.scen.seen = 1; if (g.scen.res !== 'fail') { const m = U.medals(); if (m[g.scen.name] !== 'gold') { m[g.scen.name] = g.scen.res; try { localStorage.setItem('satdyn.medals', JSON.stringify(m)); } catch (e) {} } U.confetti(); } U.save('auto'); U.modal(SD.views.scenEnd()); };
  U.flash = (t) => { U.msg = t; const el = $('.ticker'); if (el) el.textContent = t; };
  U.projDlg = (opt, st) => {
    st = st || { opt, gift: 0, note: '' }; U.dlg = st; const g = G();
    const need = Math.max(0, opt.cost - st.gift), room = E.debtRoom();
    const done = new Date(g.year, 1 + (g.phase === 'offseason' ? 0 : g.phase === 'preseason' ? 6 : 7 + Math.round(g.week / 4)) + opt.months, 1);
    const b = (f, label, ok) => `<button class="btn ${ok ? 'pri' : ''}" data-a="fund" data-f="${f}" ${ok ? '' : 'disabled'}>${label}</button>`;
    U.modal(`<h2>${esc(opt.label)}</h2>
<p class="mute">${esc(opt.fx)}${opt.pin ? ' · Sited at ' + opt.pin[0] + ', ' + opt.pin[1] : ''}</p>
<div class="grid g3" style="margin:10px 0"><div class="tile"><span class="mute">Cost</span><span class="big">${money(opt.cost)}</span></div><div class="tile"><span class="mute">Build time</span><span class="big">${opt.months} mo</span><span class="mute">Opens about ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][done.getMonth()]} ${done.getFullYear()}</span></div><div class="tile"><span class="mute">Still to fund</span><span class="big">${money(need)}</span><span class="mute">${st.gift ? money(st.gift) + ' pledged' : 'No gift yet'}</span></div></div>
<h3 class="hd">Ask a donor for the lead gift</h3>
${g.donors.map((d, i) => `<div class="row sb" style="padding:4px 0;border-bottom:1px solid var(--line)"><span><b>${esc(d.n)}</b> <span class="mute">${d.biz} · gives up to ${money(d.cap)} · confidence ${Math.round(d.conf)}${d.love === opt.kind || (d.love === 'tier' && /newstad|suite|club/.test(opt.kind)) ? ' · <b>cares about this</b>' : ''}</span></span><button class="btn xs" data-a="ask" data-i="${i}" ${d.cool > 0 || st.gift ? 'disabled' : ''}>${d.cool > 0 ? 'Resting' : 'Make the ask'}</button></div>`).join('')}
${st.note ? `<p><b>${esc(st.note)}</b></p>` : ''}
<h3 class="hd" style="margin-top:14px">Pay for the rest</h3>
<p class="mute">Cash on hand ${money(g.cash)}. Borrowing room ${money(room)} at 5.5% over 25 years.</p>
<div class="row">${b('cash', 'All cash', need <= g.cash + 1e-6)}${b('mix', 'Half cash, half bonds', need / 2 <= g.cash + 1e-6 && need / 2 <= room + 1e-6)}${b('bond', 'All bonds', need <= room + 1e-6)}<button class="btn" data-a="close">Not now</button></div>`);
  };
  let liveT = null;
  U.gameday = (gm, live) => {
    const g = G(), d = gm.gd; if (!d) return; const home = gm.h === g.me && !gm.neu, opp = gm.h === g.me ? gm.a : gm.h, hs = D.byId[gm.h];
    if (live && (!d.plays || !d.plays.length || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches))) live = false;
    const nq = d.ot ? 5 : 4, as = D.byId[gm.a], ezL = gm.neu ? as : hs, venue = gm.neu ? (gm.post || 'Neutral site') : gm.h === g.me ? g.st.name : hs.stadium || hs.name;
    const myHome = gm.h === g.me && !gm.neu, mycx = (myHome && g.st.cx) || {}, myTurf = myHome && mycx.turf && mycx.turf !== 'green' ? (mycx.turf === 'team' ? hs.c1 : E.LOOK.turf[1][mycx.turf][1]) : '';
    const ink = (hex) => { const n = parseInt(hex.slice(1), 16), l = ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000; return l > 150 ? '#14171c' : '#fff'; };
    const row = (id, side, q, f) => { const sc = D.byId[id], tc = sc.c1 || '#59616d', tt = sc.fcs ? null : E.T(id); return `<div class="sbr" style="--tc:${tc};--to:${ink(tc)};grid-template-columns:minmax(0,1fr) repeat(${nq}, 30px) 58px"><div class="sbn">${U.badge(id, 34)}<div><b>${esc(sc.name)}</b><small>${tt ? (tt.rank <= 25 ? 'No. ' + tt.rank + ' · ' : '') + esc(sc.nick || '') : 'FCS'}</small></div></div>${q.slice(0, nq).map((v, i) => `<div class="q num" id="q${side}${i}">${live ? '' : v}</div>`).join('')}<div class="f num" id="f${side}">${live ? 0 : f}</div></div>`; };
    const bunt = (a, b) => `<svg class="bunt" viewBox="0 0 400 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 1H400" stroke="#8892a0" stroke-width="1"/>${Array.from({ length: 25 }, (_, k) => `<path d="M${k * 16} 1h16l-8 12z" fill="${k % 2 ? b : a}" stroke="rgba(0,0,0,.18)" stroke-width=".5"/>`).join('')}</svg>`;
    const stands = (n) => `<div class="stands" style="--s1:${hs.c1 || '#59616d'};--s2:${hs.c2 || '#c9ced6'}"><i style="width:${Math.round((d.fill || 0.8) * 100)}%"></i></div>`;
    const slot = { noon: '11:00 a.m. kickoff', afternoon: '2:30 p.m. kickoff', night: 'Night game' }[d.slot];
    U.modal(`<div class="row sb"><span class="pill ${d.won ? 'w' : 'l'}" id="gdres" ${live ? 'hidden' : ''}>${d.won ? 'Win' : 'Loss'}${d.ot ? ' in overtime' : ''}</span><span class="pill riv" id="gdlive" ${live ? '' : 'hidden'}>Live</span><span class="mute">${gm.post ? esc(gm.post) : 'Week ' + (gm.w + 1) + ' · ' + E.fmtDate(E.weekDate(gm.w))} · ${slot} · ${d.temp}°F, ${d.sky}</span></div>
${bunt(hs.c1 || '#59616d', hs.c2 && hs.c2.toLowerCase() !== '#ffffff' ? hs.c2 : '#e9ecf0')}<h2 style="margin-top:8px">${esc(venue)}${d.riv ? ' · ' + esc(d.riv.name) : ''}</h2><div class="mute" style="margin-top:-4px">${gm.neu ? 'Neutral site' : esc(hs.city + ', ' + hs.st)}${!gm.neu && D.trad[gm.h] ? ' · Home of ' + esc(D.trad[gm.h][0]) : ''}</div>
<div class="pgs">${!gm.neu && D.trad[gm.h] ? `<span class="pg" style="--pc:${hs.c1}"><b>Tradition</b> ${esc(D.trad[gm.h][0])}</span>` : ''}${d.riv && d.riv.trophy ? `<span class="pg" style="--pc:#b8922e"><b>For</b> ${esc(d.riv.trophy)}</span>` : d.riv ? '<span class="pg" style="--pc:#b8922e"><b>Rivalry</b> week</span>' : ''}${gm.hc ? '<span class="pg" style="--pc:#b8922e"><b>Homecoming</b></span>' : ''}${gm.show ? `<span class="pg" style="--pc:#c8102e"><b>${E.SHOW}</b> on site</span>` : ''}${d.slot === 'night' ? '<span class="pg" style="--pc:#3b4a6b"><b>Under the lights</b></span>' : ''}${!gm.neu ? `<span class="pg" style="--pc:#59616d"><b>Crowd</b> ${d.att ? d.att.toLocaleString() : ''}</span>` : ''}</div>
<div class="bowl">${stands()}<div class="lf ${d.slot === 'night' ? 'night' : ''} ${/now/i.test(d.sky) ? 'snow' : ''} ${myHome && mycx.ez && mycx.ez !== 'solid' ? 'ez-' + mycx.ez : ''}" ${myTurf ? `style="--turf:${myTurf}"` : ''}><div class="ez" style="background:${ezL.c1 || '#59616d'};color:${ink(ezL.c1 || '#59616d')}"><span>${esc(ezL.name)}</span></div><div class="lfm">${[10, 20, 30, 40, 50, 40, 30, 20, 10].map((n, k) => `<i style="left:${(k + 1) * 10}%"><em>${n}</em></i>`).join('')}<div class="mid">${U.badge(gm.neu ? g.me : gm.h, 48)}</div><div class="ball" id="lfball" ${live ? '' : 'hidden'}></div><div class="call" id="lfcall"></div></div><div class="ez r" style="background:${hs.c1 || '#59616d'};color:${ink(hs.c1 || '#59616d')}"><span>${esc(gm.neu ? hs.name : hs.nick || hs.name)}</span></div></div>${stands()}</div>
<div class="sb2"><div class="sbh" style="grid-template-columns:minmax(0,1fr) repeat(${nq}, 30px) 58px"><span></span>${[1, 2, 3, 4, 'OT'].slice(0, nq).map((x) => `<span>${x}</span>`).join('')}<span>Final</span></div>${row(gm.a, 'a', d.qa, gm.as)}${row(gm.h, 'h', d.qh, gm.hs)}</div>
<div class="meter wp2" style="background:${D.byId[opp].c1 || '#8892a0'}" title="Win probability"><i id="gdwp" style="width:50%;background:${D.byId[g.me].c1}"></i></div><div class="row sb mute" style="margin:2px 0 8px"><span>${esc(D.byId[g.me].name)} win probability</span><span id="gdclk">${live ? 'Kickoff' : 'Final'}</span></div>
<ul class="feed" id="gdplays" style="max-height:170px">${live ? '' : d.plays ? d.plays.map((p) => `<li><i>${p.q === 4 ? 'OT' : 'Q' + (p.q + 1) + ' ' + p.clk}</i>${esc(p.txt)}</li>`).join('') : ''}</ul>
<div id="gdfinal" ${live ? 'hidden' : ''}>
${home ? SD.views.gameStad(d.fill, d.slot === 'night') + `<div class="grid g3" style="margin:10px 0"><div class="tile"><span class="mute">Attendance</span><span class="big">${d.att.toLocaleString()}</span><span class="mute">${Math.round(d.fill * 100)}% of capacity</span></div><div class="tile"><span class="mute">Crowd noise</span><span class="big">${d.db} dB</span></div><div class="tile"><span class="mute">Atmosphere</span><span class="big">${Math.round(d.atm)}</span>${U.meter(d.atm)}</div></div>` : ''}
${d.trad ? `<p><b>${esc(d.trad[0])}.</b> ${esc(d.trad[1])}</p>` : ''}
${d.riv ? `<p class="rivp">${d.riv.trophy ? U.trophyArt(d.riv.trophy, 54, !d.riv.won) : ''}<span class="pill riv">Rivalry</span> ${d.riv.trophy ? (d.riv.won ? (d.riv.changed ? 'You take ' : 'You keep ') + esc(d.riv.trophy) + '.' : esc(d.riv.trophy) + ' goes home with ' + esc(D.byId[opp].name) + '.') : d.riv.won ? 'Bragging rights are yours for a year.' : 'A long year of hearing about it.'} ${Math.abs(d.riv.streak) > 1 ? (d.riv.streak > 0 ? 'That is ' + d.riv.streak + ' straight.' : 'That is ' + -d.riv.streak + ' straight losses. Donors are counting.') : ''}</p>` : ''}
${d.impact ? `<div class="desk" style="margin-top:10px"><p style="margin:0"><b>Your call: ${esc(d.impact[0])}.</b> ${esc(d.impact[1])}</p></div>` : ''}${(d.lines || []).map((l) => `<p>${esc(l)}</p>`).join('')}</div>
<div class="row"><button class="btn pri" data-a="${live ? 'gdskip' : 'close'}" id="gdbtn">${live ? 'Skip to the final' : 'Back to the office'}</button></div>`);
    const wp = (my, op, frac) => 1 / (1 + Math.exp(-(my - op) / (3 + 11 * (1 - frac))));
    const mineH = gm.h === g.me, bar = $('#gdwp');
    if (!live) { bar.style.width = (d.won ? 100 : 0) + '%'; if (U.pendConf) { U.pendConf = 0; U.confetti(); } if (U.hold) { U.hold = 0; U.render(); } return; }
    let i = 0, sh = 0, sa = 0; const qs = { h: [0, 0, 0, 0, 0], a: [0, 0, 0, 0, 0] };
    const finish = () => { clearInterval(liveT); liveT = null; if (!$('#gdfinal')) return; if (U.hold) { U.hold = 0; U.render(); } d.plays.slice(i).forEach(step); $('#gdfinal').hidden = false; $('#gdres').hidden = false; $('#gdlive').hidden = true; $('#gdclk').textContent = 'Final'; bar.style.width = (d.won ? 100 : 0) + '%'; const b = $('#gdbtn'); b.dataset.a = 'close'; b.textContent = 'Back to the office'; if (U.pendConf) { U.pendConf = 0; U.confetti(); } for (let q = 0; q < nq; q++) { $('#qh' + q).textContent = d.qh[q]; $('#qa' + q).textContent = d.qa[q]; } };
    const step = (p) => { if (p.side === 'h') sh += p.pts; else sa += p.pts; qs[p.side][p.q] += p.pts; $('#q' + p.side + p.q).textContent = qs[p.side][p.q]; $('#fh').textContent = sh; $('#fa').textContent = sa; const sch = D.byId[p.side === 'h' ? gm.h : gm.a], bl = $('#lfball'), cl = $('#lfcall'); if (bl && cl) { document.querySelectorAll('.stands').forEach((x) => { x.classList.remove('roar'); if (p.side === 'h' && !gm.neu) { void x.offsetWidth; x.classList.add('roar'); } }); const hm = p.side === 'h', st0 = hm ? 15 + Math.random() * 45 : 85 - Math.random() * 45; bl.style.transition = 'none'; bl.style.left = st0 + '%'; void bl.offsetWidth; bl.style.transition = 'left .26s ease-in'; bl.style.left = (hm ? 97 : 3) + '%'; cl.textContent = (p.pts >= 6 ? 'Touchdown ' : p.pts === 3 ? 'Field goal ' : 'Safety ') + (sch.nick || sch.name); cl.style.background = sch.c1 || '#59616d'; cl.style.color = ink(sch.c1 || '#59616d'); cl.classList.remove('show'); void cl.offsetWidth; cl.classList.add('show'); } const li = document.createElement('li'); li.style.borderLeft = '4px solid ' + (sch.c1 || '#59616d'); li.style.paddingLeft = '8px'; li.innerHTML = `<i>${p.q === 4 ? 'OT' : 'Q' + (p.q + 1) + ' ' + p.clk} · ${sa}-${sh}</i>${esc(p.txt)}`; $('#gdplays').prepend(li); $('#gdclk').textContent = p.q === 4 ? 'Overtime' : 'Q' + (p.q + 1) + ' ' + p.clk; bar.style.width = Math.round(wp(mineH ? sh : sa, mineH ? sa : sh, Math.min(1, (p.q + 1) / 4)) * 100) + '%'; i++; };
    U.liveFinish = finish; clearInterval(liveT);
    liveT = setInterval(() => { if (!$('#gdplays')) { clearInterval(liveT); return; } if (i >= d.plays.length) return finish(); step(d.plays[i]); }, Math.max(200, Math.min(520, 4200 / d.plays.length)));
  };

  // ---------- saves ----------
  const KEY = 'satdyn.';
  U.save = (slot) => { try { localStorage.setItem(KEY + slot, JSON.stringify(G())); return true; } catch (e) { return false; } };
  U.peek = (slot) => { try { const r = localStorage.getItem(KEY + slot); if (!r) return null; const g = JSON.parse(r); return g && g.v === 3 ? g : null; } catch (e) { return null; } };
  U.load = (slot) => { const g = U.peek(slot); if (!g) return false; E.set(g); U.tab = 'office'; return true; };
  U.confetti = () => { const s = D.byId[G().me], c = document.createElement('div'); c.className = 'confetti'; for (let i = 0; i < 90; i++) { const p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = [s.c1, s.c2, '#b8922e'][i % 3]; p.style.animationDelay = Math.random() * 1.2 + 's'; c.appendChild(p); } document.body.appendChild(c); setTimeout(() => c.remove(), 4800); };

  // ---------- shell ----------
  const TABS = [['office', 'Front Office'], ['season', 'Season'], ['stadium', 'Stadium'], ['campus', 'Campus'], ['recruit', 'Recruiting'], ['staff', 'Team'], ['finance', 'Finance'], ['nation', 'Nation'], ['vault', 'Vault']];
  try { U.look = localStorage.getItem('satdyn.look') || 'press'; U.pres = localStorage.getItem('satdyn.pres') || 'big'; } catch (e) { U.look = 'press'; U.pres = 'big'; }
  U.shut = {};
  U.render = () => {
    const g = G(), app = $('#app');
    ['night', 'clean', 'varsity'].forEach((k) => document.body.classList.toggle('t-' + k, !!g && U.look === k));
    document.body.classList.toggle('mob', window.SD_MODE === 'mobile' || window.innerWidth < 900);
    if (!g) { ['--c1', '--c2', '--on1', '--acc'].forEach((k) => document.documentElement.style.removeProperty(k)); const os = $('.start'), ot = os ? os.scrollTop : 0; app.innerHTML = SD.views.start(); if ($('.start')) $('.start').scrollTop = ot; const on = $('.years .on'); if (on && document.body.classList.contains('mob')) { const yr = on.parentNode; yr.scrollLeft = on.offsetLeft - yr.clientWidth / 2 + on.clientWidth / 2; } return; }
    theme(g.me);
    const old = $('main'), sc = old && old.dataset.tab === U.tab ? old.scrollTop : 0;
    const t = E.T(g.me), s = D.byId[g.me], cf = E.conf(g.me);
    const tick = U.msg || (g.news[0] ? g.news[0].t : ''); U.msg = '';
    const mob = document.body.classList.contains('mob');
    if (mob) {
      const IC = { office: 'M3 11l9-7 9 7v9h-6v-6H9v6H3z', season: 'M4 5h16v15H4zM4 9h16M8 3v4M16 3v4', stadium: 'M3 9c0-2 4-4 9-4s9 2 9 4v7c0 2-4 4-9 4s-9-2-9-4zM3 9c0 2 4 4 9 4s9-2 9-4', finance: 'M12 3v18M16 7c-1-1.500-6-2.500-7 0-1 3 7 2.500 7 6s-6 3-8 1', more: 'M5 12h.01M12 12h.01M19 12h.01' };
      const prim = ['office', 'season', 'stadium', 'finance'], lab = { office: 'Office', season: 'Season', stadium: 'Stadium', finance: 'Money', more: 'More' };
      const nb = (k, on) => `<button data-a="${k === 'more' ? 'more' : 'tab'}" data-t="${k}" class="${on ? 'on' : ''}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="${k === 'more' ? 3.4 : 1.9}" stroke-linecap="round" stroke-linejoin="round"><path d="${IC[k]}"/></svg>${lab[k]}</button>`;
      const simBtns = g.phase === 'season' || g.phase === 'preseason' ? `<button class="go sm" data-a="sim" data-k="home">Next<br>home</button><button class="go sm" data-a="sim" data-k="season">Sim<br>season</button>` : '';
      app.innerHTML = `<div class="mhead"><div class="mtop">${U.badge(g.me, 34)}<div class="mt" data-a="tab" data-t="office"><b>${esc(s.name)}</b><span>${E.when()}</span></div><div class="ms"><b>${t.w}-${t.l}</b><i>${t.rank <= 25 ? 'No. ' + t.rank : cf.name}</i></div><div class="ms" data-a="tab" data-t="finance"><b>${money(g.cash)}</b><i>Cash</i></div><div class="ms" data-a="tab" data-t="vault"><b>#${E.adRank()}</b><i>AD rank</i></div></div><div class="ticker" role="status">${esc(tick)}</div></div>
<div class="wrap"><main data-tab="${U.tab}">${SD.views[U.tab]()}</main></div>
<div class="mbot"><div class="mact">${simBtns}<button class="go" data-a="adv">${E.nextLabel()} ›</button></div><nav class="mnav" aria-label="Departments">${prim.map((k) => nb(k, U.tab === k)).join('')}${nb('more', !prim.includes(U.tab))}</nav></div>`;
      $('main').scrollTop = sc;
      $('main').querySelectorAll('.card').forEach((el, i) => { const h = el.querySelector(':scope > h3'); if (!h) return; const key = U.tab + i, def = (U.tab === 'finance' && i >= 3) || (U.tab === 'vault' && i >= 2); el.dataset.ck = key; if (key in U.shut ? U.shut[key] : def) el.classList.add('shut'); h.classList.add('tog'); });
      if (SD.after[U.tab]) SD.after[U.tab]();
      return;
    }
    app.innerHTML = `<div><div class="top"><div class="id">${U.badge(g.me, 54)}<div><b>${esc(s.name)}</b><span>Director of Athletics · ${cf.name}</span></div></div>
<div class="stat"><i>${g.phase === 'season' ? g.year + ' season' : 'Calendar'}</i><b>${E.when()}</b></div>
<div class="stat"><i>Record</i><b>${t.w}-${t.l}${t.rank <= 25 ? ' · No. ' + t.rank : ''}</b></div>
<div class="stat"><i>Cash</i><b>${money(g.cash)}</b></div>
<div class="stat hide"><i>Donors</i><b>${Math.round(g.donor)}</b></div><div class="stat hide"><i>Board</i><b>${Math.round(g.board)}</b></div><div class="stat" data-a="tab" data-t="vault" style="cursor:pointer"><i>AD rank</i><b>No. ${E.adRank()}</b></div>
<span class="sp"></span>
${g.phase === 'season' || g.phase === 'preseason' ? `<button class="go sm" data-a="sim" data-k="home" title="Hotkey H: next home game">Next home</button><button class="go sm" data-a="sim" data-k="season" title="Hotkey S: sim the regular season">Sim season</button>` : ''}
<button class="go" data-a="adv" title="Hotkey: space bar">${E.nextLabel()} ›</button></div>
<div class="tickrow"><div class="ticker" role="status">${esc(tick)}</div><label class="pres" for="pres">Game screens <select id="pres" data-i="pres"><option value="big" ${U.pres === 'big' ? 'selected' : ''}>Big games only</option><option value="all" ${U.pres === 'all' ? 'selected' : ''}>Every game</option><option value="none" ${U.pres === 'none' ? 'selected' : ''}>Never, just results</option></select></label></div></div>
<div class="wrap"><nav class="side" aria-label="Departments">${TABS.map((x, i) => `<button data-a="tab" data-t="${x[0]}" class="${U.tab === x[0] ? 'on' : ''}"><kbd>${i + 1}</kbd>${x[1]}</button>`).join('')}</nav><main data-tab="${U.tab}">${U.tab !== 'office' ? '<button class="back" data-a="tab" data-t="office" title="Hotkey: Esc or Backspace">‹ Front Office</button>' : ''}${SD.views[U.tab]()}</main></div>`;
    $('main').scrollTop = sc;
    if (SD.after[U.tab]) SD.after[U.tab]();
  };

  // ---------- actions ----------
  const A = (U.actions = {});
  A.wrap = (d) => { const p = d && d.p !== undefined ? +d.p : 0; if (d && d.from === 'fired') U.nextModal = SD.views.fired; U.wpage = p; U.modal(SD.views.wrap()); if (p === SD.views.WRAPN - 1) U.confetti(); };
  A.share = () => {
    if (!window.CBShare) return; const g = G(), c = E.career(), n = E.legacy(), s = D.byId[g.me], stops = (g.stops || []).length || 1;
    CBShare.open({ id: 'saturday-dynasty', game: 'Saturday Dynasty',
      headline: g.over ? `Fired after ${c.seasons} seasons as an athletic director` : stops > 1 ? `${c.seasons} seasons, ${stops} schools, last stop ${s.name}` : `${c.seasons} seasons running ${s.name} athletics`,
      sub: `No. ${E.adRank()} of ${D.schools.length} on the all-time AD leaderboard · ${c.w}–${c.l} on the field`,
      big: n, bigLabel: 'Legacy score', bigNote: E.legacyTier(n), bigColor: '#f2b84b',
      stats: [['Natl titles', g.titles], ['Conf titles', g.ctitles], ['Projects', g.built], ['Schools', stops]],
      dare: 'Run a real FBS athletic department.',
      text: `Saturday Dynasty: ${c.seasons} seasons as an athletic director, ${g.titles} national title${g.titles === 1 ? '' : 's'}, legacy ${n} (${E.legacyTier(n)}). Can you top the AD leaderboard?`,
      theme: { bg: '#0d1520', bg2: '#182636', ink: '#f1f4f8', dim: '#9aa9bb', accent: '#f2b84b' } });
  };
  A.guide = (d) => { U.gpage = d && d.p !== undefined ? +d.p : 0; U.modal(SD.views.guide()); };
  A.starteroff = () => { G().starterOff = 1; U.render(); };
  A.tab = (d) => { U.tab = d.t; U.siting = null; if (G()) { G().seen = G().seen || {}; G().seen[d.t] = 1; } if (!$('#modal').hidden && document.body.classList.contains('mob') && U.moreOpen) { U.moreOpen = 0; U.close(); } U.render(); };
  A.more = () => { const g = G(); U.moreOpen = 1; U.modal(`<h2>More</h2><div class="morel">${[['campus', 'Campus', 'The map and what is built around the stadium'], ['recruit', 'Recruiting', 'This year’s class and your one strategy call'], ['staff', 'Team', 'Depth chart, roster and coaches'], ['nation', 'Nation', 'Every program on the map'], ['vault', 'Vault', 'Legacy, leaderboard, records, saves and looks']].map((x) => `<button data-a="tab" data-t="${x[0]}" class="${U.tab === x[0] ? 'on' : ''}"><b>${x[1]}</b><small>${x[2]}</small></button>`).join('')}</div><button class="btn" data-a="guide" style="margin-top:10px;width:100%">How to play</button><div class="fld" style="margin-top:12px"><label for="pres">Game screens</label><select id="pres" data-i="pres"><option value="big" ${U.pres === 'big' ? 'selected' : ''}>Big games only</option><option value="all" ${U.pres === 'all' ? 'selected' : ''}>Every game</option><option value="none" ${U.pres === 'none' ? 'selected' : ''}>Never, just results</option></select></div><button class="btn" data-a="close" style="margin-top:12px">Close</button>`); };
  A.ssec = (d) => { U.ssec = d.v; U.render(); };
  A.close = () => U.close();
  A.zoom = (d) => { const M = U.M; zoomAt(+d.d, M.x + M.w / 2, M.y + M.h / 2); };
  A.pickSchool = (d) => { if (moved) return; U.pick = d.id; U.render(); };
  U.mkOffers = () => { const pool = D.schools.filter((x) => x.pres <= 42).sort(() => Math.random() - 0.5); U.offers = pool.slice(0, 3).sort((a, b) => b.pres - a.pres).map((x) => x.id); if (U.offers.length) U.pick = U.offers[0]; };
  A.year = (d) => { U.year = +d.y; D.setEra(U.year); if (!D.act[U.pick]) U.pick = D.act.WIS ? 'WIS' : D.schools[0].id; if (U.mode === 'career') U.mkOffers(); if (U.mode === 'scen') U.scen = -1; U.render(); };
  A.scen = (d) => { const x = SD.views.SCEN[+d.i]; U.scen = +d.i; U.year = x[2]; D.setEra(U.year); U.pick = x[1]; U.goal = x[3]; U.render(); };
  A.rand = () => { U.mode = 'free'; U.year = D.years[Math.floor(Math.random() * D.years.length)]; D.setEra(U.year); const a = D.schools; U.pick = a[Math.floor(Math.random() * a.length)].id; U.render(); };
  A.mode = (d) => { U.mode = d.v; if (d.v === 'career') { U.pitch = U.pitch || 'fund'; U.mkOffers(); } U.render(); };
  A.pitch = (d) => { U.pitch = d.v; U.render(); };
  A.start = () => { if (U.mode === 'career' && !(U.offers || []).includes(U.pick)) return; E.newGame(U.pick, U.goal, U.year); E.applyTwist(U.twist || 'none');
    if (U.mode === 'scen' && SD.views.SCEN[U.scen]) { const x = SD.views.SCEN[U.scen]; E.scenSet(x[0], x[5], x[6]); if (x[7]) G().tut = 1; }
    if (U.mode === 'career') { const g = G(); g.career = 1; g.pitch = U.pitch;
      SD.views.ivApply(g); } U.tab = 'office'; Object.assign(U.M, { x: 0, y: 0, w: 975, h: 610 }); U.save('auto'); U.render(); U.modal(SD.views.welcome()); };
  A.cont = (d) => { if (U.load(d.s || 'auto')) U.render(); };
  A.gdskip = () => U.liveFinish && U.liveFinish();
  A.adv = (d) => {
    d = d || {}; const g = G(); if (!g) return;
    if (d.go) { g.gdPick = d.go; U.nextModal = null; U.close(); }
    if (!$('#modal').hidden) return;
    const ph = g.phase, mine = (ph === 'season' && g.sched.find((x) => x.w === g.week && (x.h === g.me || x.a === g.me))) || (ph === 'an' && g.sched.find((x) => x.an && !x.done));
    const oppRank = mine ? E.T(mine.h === g.me ? mine.a : mine.h).rank || 999 : 999;
    const show = U.pres === 'all' || (U.pres === 'big' && (ph !== 'season' || (mine && (mine.riv >= 0 || oppRank <= 25))));
    if (!d.go && show) { const pre = SD.views.pregame(); if (pre) return U.modal(pre); }
    const hadTitle = g.titles, goalBefore = E.goalDone();
    E.advance(); U.save('auto'); const cele = g.titles > hadTitle || (!goalBefore && E.goalDone());
    const liveGm = mine || (ph === 'post' && g.sched.filter((x) => x.post && x.w >= 15 && x.gd && !x.seen).pop()) || (ph === 'ccg' && g.sched.find((x) => x.w === 14 && x.post && (x.h === g.me || x.a === g.me)));
    const fired = g.over && !g.over.ack;
    if (liveGm && liveGm.gd && !show) { const x = liveGm, home = x.h === g.me, opp = home ? x.a : x.h, my = home ? x.hs : x.as, op = home ? x.as : x.hs; U.msg = 'Final: ' + (my > op ? 'W ' : 'L ') + my + '-' + op + (x.neu ? ' vs ' : home ? ' vs ' : ' at ') + D.byId[opp].name + (x.post ? ' (' + x.post + ')' : '') + '. Click the game on the schedule for the report.'; }
    if (ph === 'ccg' && !liveGm) { const c = E.T(g.me).conf, n = D.confs[c].name, ch = g.cc[c], had = g.sched.some((x) => x.w === 14 && x.post && x.post.indexOf(n + ' Championship') === 0); U.msg = c === 'IND' ? 'Championship week is over. Independents have no title game.' : !had ? 'The ' + n + ' has no title game in ' + g.year + '. ' + (ch === g.me ? 'You win the league on the regular-season standings.' : D.byId[ch].name + ' takes the league on the standings.') : D.byId[ch].name + ' wins the ' + n + ' Championship. You finished outside the top two.'; }
    if (liveGm && liveGm.gd && show && !fired) U.hold = 1; else U.render();
    if (fired) return U.modal(SD.views.fired());
    if (ph === 'post') g.sched.forEach((x) => { if (x.post) x.seen = 1; });
    if (liveGm && liveGm.gd && show) { if (ph === 'post' && g.phase === 'carousel') U.nextModal = SD.views.review; U.pendConf = cele; U.gameday(liveGm, true); }
    else if (ph === 'post') { if (g.phase === 'carousel') U.modal(SD.views.review()); else { U.tab = 'season'; U.ssec = 'post'; U.render(); } }
    else if (ph === 'carousel') { if (g.year - (g.start || 2026) === (g.limit || 30) && !g.retired) { g.retired = 1; U.wpage = 0; U.modal(SD.views.wrap()); } else U.modal(SD.views.books()); }
    if (U.hold && $('#modal').hidden) { U.hold = 0; U.render(); }
    if (g.heisCele && $('#modal').hidden) { U.modal(SD.views.heisman()); U.confetti(); }
    U.scenPop();
    if (cele && !(liveGm && liveGm.gd && show)) U.confetti();
  };
  A.sim = (d) => { const g = G(); if (!$('#modal').hidden) return; const w0 = E.T(g.me).w, l0 = E.T(g.me).l; E.simTo(d.k); U.save('auto'); const t = E.T(g.me); U.msg = 'Simulated ahead. ' + (t.w - w0) + ' wins and ' + (t.l - l0) + ' losses in that stretch. You are ' + t.w + '-' + t.l + '.'; U.render(); if (g.over && !g.over.ack) U.modal(SD.views.fired()); };
  A.seg = (d) => { if (U.tab !== 'stadium') { U.tab = 'stadium'; } U.seg = d.seg; U.render(); };
  A.dsize = (d) => { U.dsize = d.v; U.render(); };
  A.stlook = (d) => { E.setLook(d.k, d.v); U.save('auto'); U.render(); };
  A.student = (d) => { const err = E.setStudent(d.seg); if (err) U.msg = err; U.save('auto'); U.render(); };
  A.rename = () => { const el = $('#stname'), err = E.renameStadium(el ? el.value : ''); U.msg = err || 'Renamed.'; U.save('auto'); U.render(); };
  A.build = (d) => { const o = d.key === 'newstad' ? E.newStadiumQuote(U.nscap) : d.key.indexOf('tier:') === 0 ? E.tierOpt(d.key.slice(5), U.dsize) : E.options().find((x) => x.key === d.key); if (!o || o.block) return; if (o.kind === 'fac' && U.tilesOK && !G().pins[o.f]) { U.siting = o.key; U.tab = 'campus'; U.msg = 'Click the map to choose a site for the ' + E.FAC[o.f][0] + '.'; return U.render(); } U.projDlg(o); };
  A.ask = (d) => { const st = U.dlg; if (!st) return; const r = E.askDonor(+d.i, st.opt); st.note = r.msg; if (r.ok) st.gift = r.gift; U.projDlg(st.opt, st); };
  A.fund = (d) => { const st = U.dlg; if (!st) return; const err = E.startProject(st.opt, d.f, st.gift); if (err) { st.note = err; return U.projDlg(st.opt, st); } U.close(); U.save('auto'); U.render(); };
  A.decide = (d) => { E.decide(+d.i, +d.o); U.render(); };
  A.poach = (d) => { E.resolvePoach(d.m === '1'); U.render(); };
  A.fire = (d) => { const c = G().staff[d.r]; if (!c) return; U.modal(`<h2>Dismiss ${esc(c.n)}?</h2><p>${E.ROLE[d.r][0]}. ${c.yrs} years left at ${money(c.sal)} a year. The buyout is <b>${money(E.buyout(c))}</b>, paid now.</p><div class="row"><button class="btn pri" data-a="fire2" data-r="${d.r}">Pay the buyout</button><button class="btn" data-a="close">Keep him</button></div>`); };
  A.fire2 = (d) => { const err = E.fire(d.r); U.close(); if (err) U.msg = err; U.render(); };
  A.hire = (d) => { const err = E.hire(+d.id, d.deal); if (err) U.msg = err; U.render(); };
  A.tg = (d) => { const p = G().recruits[+d.id]; if (p && !p.com) { p.tg = !p.tg; G().auto = false; } U.render(); };
  A.visit = (d) => { const g = G(), p = g.recruits[+d.id]; if (p && !p.com && p.visit === 0 && g.visitsLeft > 0) { p.visit = 1; p.tg = true; g.visitsLeft--; g.auto = false; } U.render(); };
  A.offer = (d) => { const p = G().recruits[+d.id]; if (p && !p.com) { p.offer = Math.max(0, Math.round(p.offer * (d.d === '+' ? 1.25 : 0.8))); p.tg = true; G().auto = false; } U.render(); };
  A.tre = (d) => { const g = G(), x = +d.x; const err = { pay: () => E.payDebt(x || Math.min(g.cash, g.debt)), bor: () => E.borrow(x), camp: () => E.campaign(), name: () => E.naming(), ein: () => E.endowIn(x || g.cash), eout: () => E.endowOut(x || g.endow || 0) }[d.k](); if (err) U.msg = err; U.save('auto'); U.render(); };
  A.look = (d) => { U.look = d.v; try { localStorage.setItem('satdyn.look', d.v); } catch (e) {} U.render(); };
  A.heis = (d) => { E.heisPick(+d.o); U.close(); U.save('auto'); U.render(); };
  A.story = (d) => { E.storyPick(+d.o); U.close(); U.save('auto'); U.render(); };
  A.rstrat = (d) => { const g = G(); g.rstrat = d.v; g.auto = true; if (g.recruits.length) E.autoRecruit(); U.render(); };
  A.rboard = () => { U.rboard = !U.rboard; U.render(); };
  A.auto = () => { const g = G(); g.auto = !g.auto; if (g.auto && g.recruits.length) E.autoRecruit(); U.render(); };
  A.rf = (d) => { if (d.k === 'stars') U.rf.stars = U.rf.stars === +d.v ? 0 : +d.v; else if (d.k === 'pos') U.rf.pos = U.rf.pos === d.v ? '' : d.v; else U.rf.mine = !U.rf.mine; U.render(); };
  A.portal = (d) => { const err = E.signPortal(+d.id); if (err) U.msg = err; U.render(); };
  A.move = (d) => { const o = E.confOptions().find((x) => x.c === d.c); U.modal(`<h2>Leave for ${d.c === 'IND' ? 'independence' : 'the ' + D.confs[d.c].name}?</h2><p>Exit fee <b>${money(o.exit)}</b>, paid now. Media money becomes about <b>${money(o.tv)}</b> a year${d.c !== 'IND' && D.confs[d.c].tier < E.conf(G().me).tier ? ', at a half share for the first three seasons' : ''}. Your rivalry games stay on the schedule as non-conference dates where there is room.</p><div class="row"><button class="btn pri" data-a="move2" data-c="${d.c}">Sign the paperwork</button><button class="btn" data-a="close">Stay put</button></div>`); };
  A.move2 = (d) => { const err = E.moveConf(d.c); U.close(); if (err) U.msg = err; U.render(); };
  A.nsel = (d) => { if (moved) return; U.nsel = d.id; U.render(); };
  A.nconf = (d) => { U.nconf = U.nconf === d.c ? '' : d.c; U.render(); };
  A.scout = (d) => { U.modal(`<h2>${esc(D.byId[d.id].name)} — ${esc(D.byId[d.id].stadium)}</h2><div id="campus"></div><p class="mute">Live street map from OpenStreetMap, centered on the stadium’s coordinates.</p><button class="btn pri" data-a="close">Close</button>`); U.campusMap($('#modal #campus'), d.id, false); };
  A.dcpos = (d) => U.modal(SD.views.dcGroup(d.p));
  A.dcstart = (d) => { E.dcStart(d.p, d.n); U.render(); U.modal(SD.views.dcGroup(d.p)); };
  A.dcreset = (d) => { E.dcReset(d.p); U.render(); U.modal(SD.views.dcGroup(d.p)); };
  A.gd = (d) => { const gm = G().sched.find((x) => x.id === +d.id); if (gm && gm.gd) U.gameday(gm); };
  A.save = (d) => { U.msg = U.save(d.s) ? 'Saved to slot ' + d.s.replace('slot', '') + '.' : 'This browser would not store the save. Use Copy save code instead.'; U.render(); };
  A.load = (d) => { if (U.load(d.s)) U.render(); };
  A.exp = () => { const t = $('#savecode'); t.value = JSON.stringify(G()); t.select(); try { navigator.clipboard.writeText(t.value).then(() => U.flash('Save code copied to the clipboard.'), () => U.flash('Save code is in the box. Select all and copy it.')); } catch (e) { U.flash('Save code is in the box. Select all and copy it.'); } };
  A.imp = () => { try { const g = JSON.parse($('#savecode').value); if (!g || g.v !== 3 || !g.teams) throw 0; E.set(g); U.tab = 'office'; U.render(); } catch (e) { U.flash('That is not a Saturday Dynasty save code. Paste the full code and try again.'); } };
  A.quit = () => { U.modal(`<h2>Start a new career?</h2><p>Your current career stays in its save slot and in the autosave until you overwrite them.</p><div class="row"><button class="btn pri" data-a="quit2">Pick a new school</button><button class="btn" data-a="close">Keep going</button></div>`); };
  A.quit2 = () => { U.close(); E.set(null); D.setEra(U.year); U.render(); };
  A.job = (d) => { const s = D.byId[d.id]; U.modal(`<h2>Take the ${esc(s.name)} job?</h2><p>${esc(s.stadium)}, ${s.cap.toLocaleString()} seats, ${D.confs[E.T(d.id).conf].name}. You start over with their roster, staff, donors and books. Your legacy score, titles and milestones come with you.</p><div class="row"><button class="btn pri" data-a="job2" data-id="${d.id}">Sign the contract</button><button class="btn" data-a="close">Stay</button></div>`); };
  A.apply = (d) => { const r = E.applyJob(d.id); U.save('auto'); if (r.ok) { U.render(); return A.job({ id: d.id }); } U.msg = r.msg; U.render(); };
  A.job2 = (d) => { E.takeJob(d.id); U.close(); U.tab = 'office'; U.seg = null; U.save('auto'); U.render(); };
  A.keep = () => { const g = G(); g.over.ack = 1; g.board = 45; U.close(); U.render(); };
  A.site = () => { U.siting = null; U.render(); };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-a]');
    if (!el) { if (e.target.id === 'modal') U.close(); const h = e.target.closest('h3.tog'); if (h && !e.target.closest('select,button,a,input,label')) { const cd = h.parentNode; cd.classList.toggle('shut'); U.shut[cd.dataset.ck] = cd.classList.contains('shut'); } return; }
    const fn = A[el.dataset.a]; if (fn) fn(el.dataset, el);
  });
  const setPath = (path, v) => { const g = G(), k = path.split('.'); if (k[0] !== 'bud') return; if (g.frozen && k[1] === 'nil' && v > g.bud.nil) { U.msg = 'The president has capped the player pool until the department is back in the black.'; return; } g.bud[k[1]] = v; };
  document.addEventListener('input', (e) => {
    const el = e.target, d = el.dataset; if (!d || !d.i) return;
    if (d.i === 'q') { U.q = el.value; const l = $('#slist'); if (l) l.innerHTML = SD.views.schoolList(); return; }
    if (el.type === 'range') { const o = document.getElementById(el.id + '-v'); if (o) o.textContent = d.fmt === '$' ? money(+el.value) : d.fmt === '%' ? el.value + '%' : d.fmt === 'p' ? '$' + el.value : (+el.value).toLocaleString(); }
  });
  document.addEventListener('change', (e) => {
    const el = e.target, d = el.dataset; if (!d || !d.i || d.i === 'q') return;
    if (d.i === 'pres') { U.pres = el.value; try { localStorage.setItem('satdyn.pres', U.pres); } catch (e2) {} } else if (d.i === 'goal') U.goal = el.value; else if (d.i === 'twist') U.twist = el.value; else if (d.i === 'year') { U.year = +el.value; D.setEra(U.year); if (!D.act[U.pick]) U.pick = 'WIS'; if (U.mode === 'career') U.mkOffers(); } else if (d.i === 'nscap') U.nscap = +el.value; else if (d.i === 'conf') U.conf = el.value;
    else if (d.i === 'bud.sched') { G().bud.sched = el.value; if (G().phase === 'offseason') { E.makeSchedule(); U.msg = 'Schedule rebuilt with the new non-conference philosophy.'; } else U.msg = 'The new philosophy applies to next season’s schedule.'; }
    else setPath(d.i, +el.value);
    U.render();
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea, select')) return;
    if (e.key === 'Escape' && !$('#modal').hidden) return U.close();
    if ((e.key === 'Escape' || e.key === 'Backspace') && G() && U.tab !== 'office') { e.preventDefault(); return A.tab({ t: 'office' }); }
    const g = G(), m = $('#modal');
    if (!m.hidden) {
      const opts = m.querySelectorAll('.opt button'), btns = opts.length ? opts : m.querySelectorAll('.row .btn:not([disabled])');
      if (e.key >= '1' && e.key <= '9') { const b = btns[+e.key - 1]; if (b) { e.preventDefault(); b.click(); } }
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); const pri = m.querySelectorAll('.btn.pri:not([disabled])'); if (pri.length === 1) pri[0].click(); else if (!opts.length && !pri.length) U.close(); }
      return;
    }
    if (!g) return;
    if (e.key === ' ') { e.preventDefault(); A.adv({}); }
    else if (e.key >= '1' && e.key <= '9') A.tab({ t: TABS[+e.key - 1][0] });
    else if (e.key === 's' || e.key === 'S') A.sim({ k: 'season' });
    else if (e.key === 'h' || e.key === 'H') A.sim({ k: 'home' });
  });
  window.addEventListener('resize', () => document.body.classList.toggle('mob', window.SD_MODE === 'mobile' || window.innerWidth < 900));
  window.addEventListener('DOMContentLoaded', () => { U.render(); U.checkTiles(() => { if (G() && U.tab === 'campus') U.render(); }); });
})();
