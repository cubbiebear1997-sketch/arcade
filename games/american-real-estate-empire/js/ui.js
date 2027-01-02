'use strict';
/* ============================================================
   AMERICAN REAL ESTATE EMPIRE — React UI (React 18 + htm, no build step)
   ============================================================ */
const { useState, useEffect, useRef, useMemo } = React;
const html = htm.bind(React.createElement);

/* ---------- loop & speed ---------- */
const SPEEDS = [0, 400, 100, 16];              // ms per game day
const SPEED_NAMES = ['Pause', 'Normal', 'Fast', 'Very Fast'];
const UI = { speed: 0, rerender: null, blocking: false, last: 0, pending: false, h: {} };
function rerender(force) {
  if (!UI.rerender) return;
  const now = performance.now();
  if (force || now - UI.last > 90) { UI.last = now; UI.pending = false; UI.rerender(); } else UI.pending = true;
}
let lastTs = 0, acc = 0;
function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(250, ts - lastTs || 16); lastTs = ts;
  if (G && !G.over && UI.speed > 0 && !UI.blocking) {
    acc += dt; const per = SPEEDS[UI.speed]; let n = 0; const m0 = G.t;
    while (acc >= per && n < 30) { acc -= per; advanceDay(); n++; if (UI.blocking) break; }
    if (n) { computeStats(); if (G.t !== m0) { CityView.markDirty(); CityView.spawnFloats(); } rerender(); }
  } else acc = 0;
  if (UI.pending && performance.now() - UI.last > 90) rerender(true);
  if (G) CityView.frame(dt);
}
requestAnimationFrame(loop);

BUS.on(e => {
  const h = UI.h;
  if (e.type === 'toast') h.toast && h.toast(e.text, e.kind, false);
  if (e.type === 'change') { if (e.map) CityView.markDirty(); rerender(true); }
  if (e.type === 'select') { if (e.id != null && G.props[e.id] && G.props[e.id].merged != null) e.id = G.props[e.id].merged; G.sel = e.id; if (e.id != null) h.openDrawer && h.openDrawer(); else h.closeDrawer && h.closeDrawer(); rerender(true); }
  if (e.type === 'offer') rerender(true);
  if (e.type === 'celebrate') h.celebrate && h.celebrate({ kind: 'rank', title: e.title, text: e.text, rank: e.rank });
  if (e.type === 'ach') { if (e.big) h.celebrate && h.celebrate({ kind: 'ach', title: e.name, text: e.desc }); else h.toast && h.toast('🏆 Achievement unlocked: ' + e.name, 'ach', false); }
  if (e.type === 'over') rerender(true);
  if (e.type === 'daily') { UI.speed = 0; rerender(true); h.burst && h.burst(); h.toast && h.toast(`🏁 Daily deal finished: ${fmt(G.daily.nw)} net worth. Keep building if you like.`, 'gold', true); shareEmpire(); }
  if (e.type === 'rentday' && G && ST.cnt[0] > 0 && UI.speed <= 1 && e.rev > 0) h.toast && h.toast(`💰 Rent day — collected ${fmt(e.rev)} · free cash flow ${e.fcf >= 0 ? '+' : ''}${fmt(e.fcf)}`, e.fcf >= 0 ? 'good' : 'bad', true);
  if (e.type === 'quest') { h.toast && h.toast(`🎯 Contract complete: ${e.q.t} — +${fmt(e.q.reward)}${e.q.rate ? ' & a lower loan rate' : ''}`, 'gold', true); h.burst && h.burst(); }
});
window.addEventListener('beforeunload', () => { if (G) save(); });

/* ---------- icons ---------- */
const ICONS = {
  teams: 'M12 2 4 5v6c0 5.2 3.4 9.9 8 11 4.6-1.1 8-5.8 8-11V5l-8-3zm0 4.2 2 4.1 4.5.6-3.3 3.1.8 4.4L12 16.3 8 18.4l.8-4.4-3.3-3.1 4.5-.6L12 6.2z',
  dash: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  map: 'M15 5.1 9 3 3 5v16l6-2 6 2 6-2V3l-6 2.1zM15 19l-6-2.1V5l6 2.1V19z',
  port: 'M10 3H4v18h6V3zm10 6h-8v12h8V9zM6 6h2v2H6V6zm0 4h2v2H6v-2zm0 4h2v2H6v-2zm8-2h2v2h-2v-2zm0 4h2v2h-2v-2z',
  market: 'M21.4 11.6 12.4 2.6C12 2.2 11.5 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .6.2 1.1.6 1.4l9 9c.4.4.9.6 1.4.6s1-.2 1.4-.6l7-7c.4-.4.6-.9.6-1.4s-.2-1-.6-1.4zM5.5 7C4.7 7 4 6.3 4 5.5S4.7 4 5.5 4 7 4.7 7 5.5 6.3 7 5.5 7z',
  fin: 'M3 3v18h18v-2H5V3H3zm4 12h2v3H7v-3zm4-4h2v7h-2v-7zm4-5h2v12h-2V6z',
  staff: 'M16 11c1.7 0 3-1.3 3-3s-1.3-3-3-3-3 1.3-3 3 1.3 3 3 3zm-8 0c1.7 0 3-1.3 3-3S9.7 5 8 5 5 6.3 5 8s1.3 3 3 3zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1 1.2.8 2 2 2 3.4V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z',
  comp: 'M7 21h10v-2h-4v-3.1c2.3-.4 4-2.3 4-4.6V4H7v7.3c0 2.3 1.7 4.2 4 4.6V19H7v2zM19 5v4c1.1 0 2-.9 2-2V5h-2zM3 7c0 1.1.9 2 2 2V5H3v2z',
  ach: 'M12 2l2.9 6.2 6.8.8-5 4.6 1.4 6.7L12 17l-6.1 3.3 1.4-6.7-5-4.6 6.8-.8L12 2z',
};
const Icon = ({ n }) => html`<svg viewBox="0 0 24 24" fill="currentColor"><path d=${ICONS[n]} /></svg>`;
const PAGES = [['dash', 'Dashboard'], ['map', 'Map'], ['port', 'Portfolio'], ['market', 'Marketplace'], ['teams', 'Teams'], ['fin', 'Financials'], ['staff', 'Employees'], ['comp', 'Competitors'], ['ach', 'Achievements']];

/* ---------- helpers ---------- */
const Money = ({ v, cls, sign }) => html`<span className=${'mono ' + (cls || (sign ? (v >= 0 ? 'pos' : 'neg') : ''))}>${sign && v > 0 ? '+' : ''}${fmt(v)}</span>`;
function riskOf(p) {
  const s = TYPES[p.type].risk + (p.cond < 40 ? 1 : 0) + (desOf(p) < .3 ? 1 : 0) - (desOf(p) > .75 ? 1 : 0);
  return s <= 1 ? ['Low', '#3ddc84'] : s === 2 ? ['Moderate', '#8cc3ff'] : s === 3 ? ['High', '#ff9f43'] : ['Very High', '#ff5d6c'];
}
function minDown(p) { return p.type === 'land' ? .5 : isSmallRes(p.type) ? .15 : TYPES[p.type].nightly ? .3 : .25; }
function dealEst(p, price) {
  const fx = staffFx(); price = price || p.ask || value(p);
  const f = fin(p, fx);
  const noi = p.type === 'land' ? -landVal(p) * .012 / 12 : stabNOI(p, p.cond, p.tier) * (1 - .06 * fx.cov) - value(p) * .014 / 12 * fx.tax;
  const ml = maxLoan(p, price, 'fixed30', 0).amt; const loan = Math.min(ml, price * (1 - minDown(p)));
  const pmt = loan > 0 ? amort(loan, loanRate('fixed30', 0), 360) : 0;
  const cash = price - loan + price * fx.close;
  return { noi, cap: noi * 12 / price, loan, pmt, cf: noi - pmt, cash, coc: (noi - pmt) * 12 / cash, f };
}
function dealPill(p, analyst) {
  if (!p.forSale && !p.neg) return null;
  if (p.deal === 'rare') return html`<span className="pill rare">★ RARE</span>`;
  if (!analyst) return html`<span className="pill" title="Hire an Investment Analyst to rate deals">? Unrated</span>`;
  return p.deal === 'bargain' ? html`<span className="pill bargain">▼ BARGAIN</span>` : p.deal === 'over' ? html`<span className="pill over">▲ OVERPRICED</span>` : html`<span className="pill fair">FAIR PRICE</span>`;
}
function useForce() { const [, s] = useState(0); return () => s(x => x + 1); }
/* smoothly tweened number (eases toward the new value instead of jumping) */
function Num({ v, f = fmt, cls, sign }) {
  const ref = useRef(null); const st = useRef({ cur: v, from: v, to: v, t0: 0, raf: 0 });
  useEffect(() => {
    const S = st.current; if (S.to === v) return;
    S.from = S.cur; S.to = v; S.t0 = performance.now(); cancelAnimationFrame(S.raf);
    const tick = now => { const k = Math.min(1, (now - S.t0) / 450); const e = 1 - Math.pow(1 - k, 3); S.cur = S.from + (S.to - S.from) * e;
      if (ref.current) ref.current.textContent = (sign && S.cur > 0 ? '+' : '') + f(S.cur); if (k < 1) S.raf = requestAnimationFrame(tick); };
    S.raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(S.raf);
  }, [v]);
  return html`<span ref=${ref} className=${cls}>${(sign && st.current.cur > 0 ? '+' : '') + f(st.current.cur)}</span>`;
}
function Spark({ data, w = 120, h = 34, col = '#f5b942' }) {
  if (!data || data.length < 2) return html`<span className="mute" style=${{ fontSize: 11 }}>history builds monthly</span>`;
  const mn = Math.min(...data), mx = Math.max(...data), rg = mx - mn || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1) * w).toFixed(1)},${(h - 3 - (v - mn) / rg * (h - 6)).toFixed(1)}`).join(' ');
  const up = data[data.length - 1] >= data[0];
  return html`<svg width=${w} height=${h} viewBox=${`0 0 ${w} ${h}`} style=${{ display: 'block' }}><polyline points=${pts} fill="none" stroke=${up ? col : '#ff5d6c'} strokeWidth="1.8" strokeLinejoin="round" /><polyline points=${`0,${h} ${pts} ${w},${h}`} fill=${(up ? col : '#ff5d6c') + '22'} stroke="none" /></svg>`;
}
const fmtX = v => v == null || !isFinite(v) ? '—' : v.toFixed(2) + 'x';
const fmtP = v => v == null || !isFinite(v) ? '—' : pct(v);

/* ---------- canvas charts ---------- */
function LineChart({ series, height = 200, log = true, startT = 1 }) {
  const ref = useRef();
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const dpr = Math.min(2, devicePixelRatio || 1); const W = cv.clientWidth, H = height;
    cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr); c.clearRect(0, 0, W, H);
    const all = series.flatMap(s => s.data).filter(v => v != null);
    if (all.length < 2) { c.fillStyle = '#5d6c7e'; c.font = '12px Inter, system-ui, sans-serif'; c.fillText('Chart fills in as months pass…', 12, H / 2); return; }
    const tf = v => log ? Math.log10(Math.max(1e4, v)) : v;
    let mn = Math.min(...all.map(tf)), mx = Math.max(...all.map(tf)); if (mx - mn < .2) { mx += .1; mn -= .1; }
    const L = 58, Rr = 10, T = 10, B = 22; const n = Math.max(...series.map(s => s.data.length));
    const X = i => L + (W - L - Rr) * (n <= 1 ? 0 : i / (n - 1)), Y = v => T + (H - T - B) * (1 - (tf(v) - mn) / (mx - mn));
    c.strokeStyle = '#1c2733'; c.fillStyle = '#5d6c7e'; c.font = '10px "JetBrains Mono", ui-monospace, monospace'; c.lineWidth = 1;
    for (let k = 0; k <= 4; k++) { const tv = mn + (mx - mn) * k / 4; const y = T + (H - T - B) * (1 - k / 4); c.beginPath(); c.moveTo(L, y); c.lineTo(W - Rr, y); c.stroke(); c.fillText(fmt(log ? Math.pow(10, tv) : tv), 4, y + 3); }
    const years = Math.max(1, Math.round(n / 12 / 6));
    for (let i = 0; i < n; i += 12 * years) { const yr = START_YEAR + Math.floor((startT + i) / 12); c.fillText(String(yr), X(i) - 12, H - 6); }
    for (const s of series) {
      c.strokeStyle = s.color; c.lineWidth = s.w || 1.6; c.beginPath();
      s.data.forEach((v, i) => { const x = X(i), y = Y(v); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      if (s.fill) { c.lineTo(X(s.data.length - 1), H - B); c.lineTo(X(0), H - B); c.closePath(); const g = c.createLinearGradient(0, T, 0, H - B); g.addColorStop(0, s.color + '44'); g.addColorStop(1, s.color + '00'); c.fillStyle = g; c.fill(); }
    }
  });
  return html`<canvas ref=${ref} style=${{ width: '100%', height: height + 'px', display: 'block' }} />`;
}
function BarChart({ data, height = 160 }) {
  const ref = useRef();
  useEffect(() => {
    const cv = ref.current; const dpr = Math.min(2, devicePixelRatio || 1); const W = cv.clientWidth, H = height;
    cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr); c.clearRect(0, 0, W, H);
    if (!data.length) { c.fillStyle = '#5d6c7e'; c.font = '12px Inter, system-ui, sans-serif'; c.fillText('No months closed yet.', 12, H / 2); return; }
    const mx = Math.max(1, ...data.map(Math.abs)); const L = 56, B = 8; const zero = (H - B) / 2 + 4;
    c.fillStyle = '#5d6c7e'; c.font = '10px "JetBrains Mono", ui-monospace, monospace'; c.fillText(fmt(mx), 2, 12); c.fillText(fmt(-mx), 2, H - B); c.strokeStyle = '#2a3a4d'; c.beginPath(); c.moveTo(L, zero); c.lineTo(W, zero); c.stroke();
    const bw = (W - L) / data.length;
    data.forEach((v, i) => { const h = Math.abs(v) / mx * ((H - B) / 2 - 6); c.fillStyle = v >= 0 ? '#3ddc84' : '#ff5d6c'; c.fillRect(L + i * bw + 1, v >= 0 ? zero - h : zero, Math.max(1, bw - 2), h); });
  });
  return html`<canvas ref=${ref} style=${{ width: '100%', height: height + 'px', display: 'block' }} />`;
}

/* ============================================================
   START SCREEN
   ============================================================ */
function Skyline() {
  const ref = useRef();
  useEffect(() => {
    const cv = ref.current; const dpr = Math.min(2, devicePixelRatio || 1); const W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2b3a52'); g.addColorStop(1, '#c98a5a'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const types = ['tower', 'office', 'hotel', 'luxury', 'smallapt', 'condo', 'tower', 'mixed', 'office', 'storefront', 'tower', 'hotel', 'complex', 'duplex', 'sfh'];
    const saved = G; G = { cpi: 1, ec: { price: 1, res: 1, office: 1, retail: 1, hotel: 1, ind: 1, park: 1 }, ci: { chi: 1 }, hood: { chi: Array(9).fill(0) }, t: 0 };
    const sc = H / 330; c.save(); c.translate(W / 2, H - 20 * sc); c.scale(sc, sc);
    const items = [];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) items.push([i - 4, j - 1]);
    items.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
    let k = 0;
    for (const [x, y] of items) {
      const type = types[(k * 7 + x * 3 + y * 5 + 99) % types.length]; k++;
      const p = { id: k * 13, c: 'chi', x: 0, y: 0, hood: 0, type, v: (k * .37) % 1, units: unitsFor(type, (k * .37) % 1, 'chi'), cond: 92, tier: 0, owner: k % 5 === 0 ? 0 : -1, forSale: false, build: null, reno: null };
      c.save(); const s = P(x, y); c.translate(s.x * 1.1, s.y * 1.1 - 60);
      poly(c, [P(-.5, -.5), P(.5, -.5), P(.5, .5), P(-.5, .5)], '#8d8a7c'); drawProp(c, p); c.restore();
    }
    c.restore(); G = saved;
  }, []);
  return html`<div className="skyline"><canvas ref=${ref} /></div>`;
}
function StartScreen({ onStart }) {
  const [name, setName] = useState(''); const [arm, setArm] = useState(false);
  useEffect(() => { let auto = false; try { auto = localStorage.getItem('aree_autocontinue') === '1'; localStorage.removeItem('aree_autocontinue'); } catch (e) {}
    if (auto && hasSave() && load()) { onStart(false); setTimeout(() => UI.h.toast && UI.h.toast('📂 Save file loaded. Welcome back.', 'good'), 300); }
    let go = false; try { go = localStorage.getItem('aree_daily_go') === '1'; localStorage.removeItem('aree_daily_go'); } catch (e) {}
    if (go && window.CBShare) { newGame('Daily Deal', CBShare.today()); CBShare.hit('daily-start'); onStart(true); } }, []);
  const can = hasSave(); const hall = getHall();
  const td = window.CBShare ? CBShare.today() : null, di = td ? dailyInfo() : null, live = !!(di && di.key === td.key && !di.done), dBest = td ? dailyBest(td.key) : null;
  return html`<div className="start"><div className="wrap">
    <div className="row" style=${{ gap: 12 }}><div className="logo" style=${{ padding: 0 }}><div className="mark">${LogoMark()}</div></div><span className="pill gold">TYCOON SIM · 1995 → ∞</span></div>
    <div className="ttl">AMERICAN<br/><span>REAL ESTATE EMPIRE</span></div>
    <p className="mute" style=${{ fontSize: 16, maxWidth: 640, lineHeight: 1.5 }}>Chicago, January 1995. You have <b className="gold">$50,000</b>, no portfolio and no reputation. Buy a duplex. Fix it up. Collect rent. Refinance. Expand — across 18 American cities, against 5 rival dynasties, through every boom and bust — until you own a <b className="gold">$10 billion</b> empire.</p>
    <${Skyline} />
    <div className="grid" style=${{ gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))', marginTop: 16 }}>
      ${td && html`<div className="card" style=${{ borderColor: 'var(--gold,#f5b942)' }}><h3>Daily deal <span className="pill gold" style=${{ marginLeft: 6 }}>${td.label}</span></h3>
        <p className="mute" style=${{ fontSize: 13.5, lineHeight: 1.5, margin: '2px 0 12px' }}>Five years, 1995 to 2000. Everyone gets the same Chicago and the same listings today. Highest net worth wins. Your saved empire isn't touched.</p>
        <button className="btn pri" onClick=${() => { if (live) { if (load(DAILY_KEY)) onStart(false); } else { let ok = false; try { localStorage.setItem('aree_daily_go', '1'); ok = true; } catch (e) {} if (ok) location.reload(); else { newGame('Daily Deal', td); CBShare.hit('daily-start'); onStart(true); } } }}>${live ? "Resume today's deal" : dBest ? "Play today's deal again" : "Play today's deal"}</button>
        <p className="mute" style=${{ fontSize: 12, marginTop: 10 }}>${dBest ? `Your best today: ${fmt(dBest.nw)} in ${dBest.tries} ${dBest.tries === 1 ? 'try' : 'tries'}.` : 'About 10 minutes on fast speed.'}${CBShare.daily.line('american-real-estate-empire') ? ' ' + CBShare.daily.line('american-real-estate-empire') + '.' : ''}</p>
      </div>`}
      <div className="card"><h3>New empire</h3>
        <input placeholder="Company name (e.g. Lakeview Holdings)" value=${name} maxLength=${32} onInput=${e => setName(e.target.value)} />
        <div className="row" style=${{ marginTop: 12, gap: 8 }}>
          <button className=${'btn ' + (can && arm ? 'red' : 'pri')} onClick=${() => { if (can && !arm) { setArm(true); return; } newGame(name.trim() || 'Lakefront Holdings'); onStart(true); }}>${can && arm ? 'Confirm: replace saved game' : 'Start new game'}</button>
          ${can && html`<button className="btn grn" onClick=${() => { if (load()) onStart(false); }}>Continue saved game</button>`}
        </div>
        <button className="btn sm ghost" style=${{ marginTop: 10 }} onClick=${() => window.AREE_restore && AREE_restore()}>📂 Load a save file</button>
        <p className="mute" style=${{ fontSize: 12, marginTop: 12 }}>Autosaves every quarter and whenever you leave the app. Export your save from the menu to keep a backup or move it to another device.</p>
      </div>
      <div className="card"><h3>Your rivals</h3><div className="list">
        ${RIVALS.map(r => html`<div className="li" key=${r.id}><span className="dot" style=${{ background: r.color }}></span><div><b>${r.firm}</b> <span className="mute">· ${r.name}</span><div className="mute" style=${{ fontSize: 12 }}>${r.bio}</div></div></div>`)}
      </div></div>
      ${hall.length > 0 && html`<div className="card"><h3>Hall of fame</h3><div className="list">${hall.slice(0, 6).map((h, i) => html`<div className="li" key=${i}><b className="mono">#${i + 1}</b><div style=${{ flex: 1 }}><b>${h.name}</b><div className="mute" style=${{ fontSize: 12 }}>${h.rank} · ${h.years} yrs · ${h.ach} achievements</div></div><b className="mono gold">${fmt(h.peak)}</b></div>`)}</div></div>`}
    </div>
  </div></div>`;
}
function LogoMark() { return html`<svg viewBox="0 0 24 24" width="22" height="22" fill="#1b1205"><path d="M3 21V10l5-3v14H3zm6 0V4l6-2v19H9zm7 0V9l5 2v10h-5z" /></svg>`; }

/* ============================================================
   APP SHELL
   ============================================================ */
function App() {
  const [, setT] = useState(0);
  UI.rerender = () => setT(t => t + 1);
  const [started, setStarted] = useState(false);
  const [page, setPage] = useState('dash');
  const [drawer, setDrawer] = useState(false);
  const [dlg, setDlg] = useState(null);
  const [toast, setToast] = useState(null);
  const [inbox, setInbox] = useState(false);
  const [keys, setKeys] = useState(false);
  const tRef = useRef(null);
  const [cele, setCele] = useState([]);
  const [confirmNew, setConfirmNew] = useState(false);
  const [help, setHelp] = useState(false);
  const [burst, setBurst] = useState(0);
  UI.h.burst = () => setBurst(b => b + 1);
  UI.h.toast = (text, kind, force = true) => {
    if (!force) {
      const mode = UI.pop;                       // 'all' | 'important' | 'off'
      if (mode === 'off') return;
      const important = kind === 'gold' || kind === 'bad' || kind === 'ach';
      if (mode === 'important' && !important) return;
      if (UI.speed >= 2 && kind !== 'gold' && kind !== 'ach') return;   // don't spam during fast-forward
    }
    setToast(prev => ({ text, kind, more: prev ? prev.more + 1 : 0 }));
    clearTimeout(tRef.current); tRef.current = setTimeout(() => setToast(null), 4500);
  };
  UI.h.inbox = () => setInbox(v => !v);
  UI.h.keys = () => setKeys(v => !v);
  UI.h.celebrate = c => setCele(cs => [...cs, c]);
  UI.h.openDrawer = () => setDrawer(true);
  UI.h.closeDrawer = () => setDrawer(false);
  UI.h.dlg = setDlg;
  const nav = pg => { setDrawer(false); setPage(pg); };   // leaving a page closes the property panel
  UI.h.go = nav;
  const [tut, setTut] = useState(false); UI.h.tutorial = () => { setHelp(false); setTut(true); };
  UI.blocking = !!(dlg || cele.length || (G && (G.offers.length || G.over)) || confirmNew || help || keys);
  UI.h.state = { page, drawer, dlg, inbox, keys, help, confirmNew, cele: cele.length, setDrawer, setDlg, setInbox, setKeys, setHelp, setConfirmNew, setPage, closeCele: () => setCele(cs => cs.slice(1)) };
  useEffect(() => { const f = e => onKey(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);

  if (!started || !G) return html`<${StartScreen} onStart=${(fresh) => { setStarted(true); setPage(fresh ? 'map' : 'dash'); if (fresh) { setDrawer(false); let seen = false; try { seen = !!localStorage.getItem(TUT_KEY); } catch (e) {} if (seen) setHelp(true); else setTut(true); } CityView.dirty = true; }} />`;

  const sel = G.sel != null ? G.props[G.sel] : null;
  const pages = { dash: Dashboard, map: MapPage, port: Portfolio, market: Market, fin: Financials, staff: Employees, comp: Competitors, ach: Achievements, teams: TeamsPage };
  const Page = pages[page] || Dashboard;
  return html`<div className="shell">
    <${Sidebar} page=${page} setPage=${setPage} onNew=${() => setConfirmNew(true)} onHelp=${() => setHelp(true)} />
    <${TopBar} />
    <${Ticker} flash=${toast} onOpen=${() => { setToast(null); setInbox(true); }} />
    <main className=${"main scroll " + (drawer && sel ? "withdrawer" : "")}>${page === 'map' ? html`<${MapPage} />` : html`<div className="page" key=${page}><${Page} /></div>`}</main>
    ${burst > 0 && html`<${Burst} key=${burst} />`}
    <nav className="bottomnav">${PAGES.map(([k, n]) => html`<button key=${k} className=${page === k ? 'on' : ''} onClick=${() => nav(k)}><${Icon} n=${k} />${n}</button>`)}</nav>
    ${drawer && sel && html`<${Drawer} p=${sel} onClose=${() => { setDrawer(false); }} />`}
    ${dlg && html`<${Dialog} d=${dlg} close=${() => setDlg(null)} />`}
    ${!dlg && G.offers.length > 0 && html`<${OfferModal} />`}
    ${cele.length > 0 && html`<${Celebrate} c=${cele[0]} close=${() => setCele(cs => cs.slice(1))} />`}
    ${G.over && html`<${GameOver} />`}
    ${confirmNew && html`<${Modal} close=${() => setConfirmNew(false)}><h2>Start a new game?</h2><p className="sub">Your current empire will be recorded in the Hall of Fame and replaced.</p>
      <div className="foot"><button className="btn" onClick=${() => setConfirmNew(false)}>Cancel</button><button className="btn red" onClick=${() => { recordHall(); wipeSave(); G = null; UI.speed = 0; setConfirmNew(false); setStarted(false); }}>New game / reset</button></div><//>`}
    ${help && html`<${HelpModal} close=${() => setHelp(false)} />`}
    ${tut && html`<${Tutorial} page=${page} onClose=${() => setTut(false)} />`}
    ${inbox && html`<${Inbox} close=${() => setInbox(false)} />`}
    ${keys && html`<${KeysModal} close=${() => setKeys(false)} />`}

  </div>`;
}

function Sidebar({ page, setPage, onNew, onHelp }) {
  const listed = listings().filter(p => isUnlockedCity(p.c)).length;
  return html`<aside className="side">
    <div className="logo"><div className="mark">${LogoMark()}</div><div><b>AMERICAN<br/>REAL ESTATE EMPIRE</b><span>${G.name.toUpperCase()}</span></div></div>
    ${PAGES.map(([k, n]) => html`<button key=${k} className=${'nav ' + (page === k ? 'on' : '')} onClick=${() => UI.h.go(k)}><${Icon} n=${k} />${n}${k === 'market' && html`<span className="badge" style=${{ background: '#2a3a4d' }}>${listed}</span>`}</button>`)}
    <div className="spacer"></div>
    <div className="card" style=${{ padding: 12, marginBottom: 8 }}>
      <div className="mute" style=${{ fontSize: 11 }}>Rank</div><b style=${{ fontFamily: 'var(--display)' }}>${RANKS[G.rank].n}</b>
      <div className="mute" style=${{ fontSize: 11, marginTop: 6 }}>Leaderboard</div><b className="mono">#${ST.place} of ${NOWNERS}</b>
    </div>
    <div className="sys">
      <button className="btn sm" onClick=${() => { const ok = save(); UI.h.toast(ok ? '💾 Game saved.' : 'Could not save (storage blocked).', ok ? 'good' : 'bad'); }}>💾 Save</button>
      <button className="btn sm" onClick=${onHelp}>? Help</button>
      <button className="btn sm" onClick=${() => window.AREE_backup && AREE_backup()} title="Download your save as a file">⬇ Export save</button>
      <button className="btn sm" onClick=${() => window.AREE_restore && AREE_restore()} title="Load a save file (replaces this game)">⬆ Import save</button>
      <button className="btn sm" style=${{ gridColumn: '1/3' }} onClick=${() => UI.h.keys()}>⌨ Hotkeys <span className="kbd">?</span></button>
      <a className="btn sm ghost" style=${{ gridColumn: '1/3', textAlign: 'center' }} href=${AREE_bugUrl()} target="_blank" rel="noopener">🐞 Report a bug</a>
${window.CBShare && html`<button className="btn sm pri" style=${{ gridColumn: '1/3' }} onClick=${shareEmpire}>🖼 Share my empire</button>`}
      ${G.daily && html`<button className="btn sm" style=${{ gridColumn: '1/3' }} onClick=${() => { save(); G = null; UI.speed = 0; rerender(true); }}>⏏ Leave daily deal (saved)</button>`}
      <button className="btn sm red" style=${{ gridColumn: '1/3' }} onClick=${onNew}>New game / Reset</button>
    </div>
  </aside>`;
}

function TopBar() {
  const ms = monthlySummary(); const nw = ST.nw[0];
  const cur = RANKS[G.rank], nxt = RANKS[G.rank + 1];
  const prog = nxt ? clamp((Math.log10(Math.max(1, nw)) - Math.log10(Math.max(1, cur.nw || 1e4))) / (Math.log10(nxt.nw) - Math.log10(Math.max(1, cur.nw || 1e4))), 0, 1) : 1;
  const setSpeed = s => { UI.speed = s; rerender(true); };
  return html`<header className="top">
    <div className="date">${dateStr(G.day)}<small>${G.daily ? (G.daily.done ? 'Daily deal finished · ' : 'Daily deal · ' + Math.max(0, DAILY_MONTHS - G.t) + ' mo left · ') : ''}${G.econLabel || 'Steady'} market · 30-yr ${G.rate.toFixed(2)}%</small></div>
    <div className="speed">${SPEED_NAMES.map((n, i) => html`<button key=${i} className=${UI.speed === i ? 'on' : ''} onClick=${() => setSpeed(i)} title=${n + ' (' + (i === 0 ? 'Space' : i) + ')'}>${['❚❚', '▶', '▶▶', '▶▶▶'][i]}<span className="hide-m lbl">${i ? ' ' + n : ''}</span></button>`)}</div>
    <div className="speed"><button title="+1 day (.)" onClick=${() => advanceDays(1)}><span className="full">+1 Day</span><span className="short">+1d</span></button><button title="+1 month (M)" onClick=${() => { advanceToNextMonth(); CityView.spawnFloats(); }}><span className="full">+1 Month</span><span className="short">+1mo</span></button></div>
    <button className="bell" title="Notifications (N)" onClick=${() => UI.h.inbox()}>🔔${unreadCount() > 0 && html`<span className="badge">${Math.min(99, unreadCount())}</span>`}</button>
    <div className="kpis">
      <div className="kpi"><label>Cash</label><b className=${G.cash[0] < 0 ? 'neg' : ''}><${Num} v=${G.cash[0]} /></b></div>
      <div className="kpi"><label>Net worth</label><b className="gold"><${Num} v=${nw} /></b></div>
      <div className="kpi"><label>Free cash flow /mo</label><b className=${ms.fcf >= 0 ? 'pos' : 'neg'}><${Num} v=${ms.fcf} sign=${true} /></b></div>
      ${(G.streak || 0) > 0 && html`<div className="kpi streak" title="Consecutive months of positive cash flow — every 12 pays a loyalty bonus"><label>Streak</label><b>🔥 ${G.streak}<small className="mute"> mo</small></b></div>`}
      <div className="rankchip"><div style=${{ flex: 1 }}><label className="mute" style=${{ fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase' }}>${cur.n}</label>
        <div className="bar"><i style=${{ width: prog * 100 + '%' }}></i></div>
        <div className="mute" style=${{ fontSize: 10.5, marginTop: 3 }}>${nxt ? 'Next: ' + nxt.n + ' at ' + fmt(nxt.nw) : 'Maximum rank'}</div></div></div>
    </div>
  </header>`;
}
function Ticker({ flash, onOpen }) {
  const n = G.news[0];
  if (flash) return html`<div className=${'ticker flash ' + (flash.kind || '')} onClick=${onOpen}><span className="tag">${{ bad: 'ALERT', gold: 'BIG NEWS', good: 'NICE', ach: 'ACHIEVEMENT' }[flash.kind] || 'NOTICE'}</span><span style=${{ overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>${flash.text}</span>${flash.more > 0 && html`<span className="more">+${flash.more} more</span>`}</div>`;
  return html`<div className="ticker" onClick=${onOpen}><span className="tag">${n ? dateStr(n.d).replace(/, \d{4}$/, '') : 'NEWS'}</span><span style=${{ overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>${n ? n.text : 'Markets open.'}</span></div>`;
}

/* ---------- notifications inbox ---------- */
UI.pop = (() => { try { return localStorage.getItem('aree_pop') || 'important'; } catch (e) { return 'important'; } })();
UI.seen = null;
function unreadCount() { if (!G || !G.news.length) return 0; const i = UI.seen ? G.news.indexOf(UI.seen) : G.news.length; return i < 0 ? G.news.length : i; }
const KIND_COL = { bad: '#ffb3ba', good: '#a8f0c6', gold: '#ffe2a1', rival: '#d6c5ff', macro: '#8cc3ff' };
function Inbox({ close }) {
  const [f, setF] = useState('all'); const force = useForce();
  useEffect(() => () => { UI.seen = G.news[0] || null; }, []);
  const unread = unreadCount();
  const list = G.news.filter(n => f === 'all' || (f === 'mine' ? ['good', 'bad', 'gold'].includes(n.kind) : n.kind === f)).slice(0, 80);
  const setPop = m => { UI.pop = m; try { localStorage.setItem('aree_pop', m); } catch (e) {} force(); };
  return html`<div className="inboxwrap" onMouseDown=${e => { if (e.target === e.currentTarget) close(); }}><div className="inbox">
    <div className="between"><b style=${{ fontFamily: 'var(--display)' }}>Notifications</b><button className="btn xs ghost" onClick=${close}>Close · Esc</button></div>
    <div className="seg" style=${{ margin: '10px 0' }}>${[['all', 'All'], ['mine', 'Your empire'], ['rival', 'Rivals'], ['macro', 'Economy']].map(([k, n]) => html`<button key=${k} className=${f === k ? 'on' : ''} onClick=${() => setF(k)}>${n}</button>`)}</div>
    <div className="list scroll" style=${{ flex: 1, minHeight: 0 }}>${list.map((n, i) => html`<div className="li" key=${i} style=${{ alignItems: 'flex-start', opacity: G.news.indexOf(n) < unread ? 1 : .62 }}>
      <span className="mono mute" style=${{ fontSize: 11, minWidth: 78 }}>${dateStr(n.d)}</span><span style=${{ fontSize: 12.5, color: KIND_COL[n.kind] || '#c6d2df' }}>${n.text}</span></div>`)}
      ${!list.length && html`<p className="mute">Nothing here yet.</p>`}</div>
    <div className="between" style=${{ marginTop: 10, fontSize: 12 }}><span className="mute">Pop-ups:</span>
      <div className="seg">${[['all', 'All'], ['important', 'Important only'], ['off', 'Off']].map(([k, n]) => html`<button key=${k} className=${UI.pop === k ? 'on' : ''} onClick=${() => setPop(k)}>${n}</button>`)}</div></div>
  </div></div>`;
}

/* ---------- hotkeys ---------- */
const HOTKEYS = [
  ['Time', [['Space', 'Pause / resume'], ['1 · 2 · 3', 'Normal · Fast · Very fast'], ['.', '+1 day'], ['M', '+1 month']]],
  ['Go to', [['D', 'Dashboard'], ['C', 'City map'], ['U', 'USA map'], ['P', 'Portfolio'], ['B', 'Marketplace (buy)'], ['F', 'Financials'], ['E', 'Employees'], ['R', 'Rivals'], ['A', 'Achievements'], ['T', 'Teams']]],
  ['Map', [['[  ]', 'Previous / next city'], ['+  −', 'Zoom'], ['Q  W', 'Rotate the map'], ['O', 'Cycle overlay (incl. City plans)'], ['Arrows', 'Pan']]],
  ['General', [['N', 'Notifications'], ['S', 'Save'], ['Esc', 'Close panel / dialog'], ['?', 'This list']]],
];
function KeysModal({ close }) {
  return html`<${Modal} close=${close} wide=${true}><h2>Hotkeys</h2><p className="sub">Work anywhere except while you're typing in a box.</p>
    <div className="grid" style=${{ gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))' }}>${HOTKEYS.map(([g, ks]) => html`<div key=${g}><div className="section-t" style=${{ marginBottom: 8 }}>${g}</div>
      ${ks.map(([k, d]) => html`<div className="between" key=${k} style=${{ padding: '5px 0', fontSize: 13 }}><span className="mute">${d}</span><span className="kbd">${k}</span></div>`)}</div>`)}</div>
    <div className="foot"><button className="btn pri" onClick=${close}>Got it</button></div><//>`;
}
let lastSpeed = 1;
function onKey(e) {
  if (!G || !UI.h.state) return;
  const t = e.target; if (t && (t.tagName === 'INPUT' && t.type !== 'range' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const S = UI.h.state; const k = e.key;
  if (k === 'Escape') {
    if (S.keys) S.setKeys(false); else if (S.dlg) S.setDlg(null); else if (S.inbox) S.setInbox(false); else if (S.help) S.setHelp(false);
    else if (S.confirmNew) S.setConfirmNew(false); else if (S.cele) S.closeCele(); else if (S.drawer) { S.setDrawer(false); } else { G.sel = null; rerender(true); }
    e.preventDefault(); return;
  }
  if (k === '?' || (k === '/' && e.shiftKey)) { S.setKeys(v => !v); e.preventDefault(); return; }
  if (S.dlg || S.keys || S.help || S.confirmNew || S.cele || G.offers.length || G.over) return;   // modal open: only Esc / ?
  const go = pg => { UI.h.go(pg); };
  const map = UI.h.map;
  const lk = k.length === 1 ? k.toLowerCase() : k;
  switch (lk) {
    case ' ': if (UI.speed) { lastSpeed = UI.speed; UI.speed = 0; } else UI.speed = lastSpeed || 1; rerender(true); break;
    case '0': UI.speed = 0; rerender(true); break;
    case '1': case '2': case '3': UI.speed = +lk; lastSpeed = UI.speed; rerender(true); break;
    case '.': case '>': advanceDays(1); break;
    case 'm': advanceToNextMonth(); CityView.spawnFloats(); break;
    case 'd': go('dash'); break;
    case 'p': go('port'); break;
    case 'b': go('market'); break;
    case 'f': go('fin'); break;
    case 'e': go('staff'); break;
    case 'r': go('comp'); break;
    case 'a': go('ach'); break;
    case 't': go('teams'); break;
    case 'n': S.setInbox(v => !v); break;
    case 's': { const ok = save(); UI.h.toast(ok ? '💾 Game saved.' : 'Could not save.', ok ? 'good' : 'bad'); break; }
    case 'c': if (S.page !== 'map') go('map'); setTimeout(() => UI.h.map && UI.h.map.goCity(UI.h.map.cityId), 0); break;
    case 'u': if (S.page !== 'map') go('map'); setTimeout(() => UI.h.map && UI.h.map.setMode('usa'), 0); break;
    case '[': case ']': if (S.page === 'map' && map) { const i = CITIES.findIndex(c => c.id === map.cityId); const n = CITIES[(i + (lk === ']' ? 1 : CITIES.length - 1)) % CITIES.length]; map.goCity(n.id); } else return; break;
    case 'q': if (S.page === 'map') CityView.rotate(-1); else return; break;
    case 'w': if (S.page === 'map') CityView.rotate(1); else return; break;
    case 'n': if (S.page === 'map') { CityView.cycleTod(); rerender(true); } else return; break;
    case '+': case '=': if (S.page === 'map') CityView.zoom(1.2); else return; break;
    case '-': case '_': if (S.page === 'map') CityView.zoom(1 / 1.2); else return; break;
    case 'o': if (S.page === 'map' && map && map.mode === 'city') { const o = ['normal', 'owners', 'sale', 'value', 'plans']; map.setOverlay(o[(o.indexOf(map.ov) + 1) % o.length]); } else return; break;
    case 'ArrowLeft': case 'ArrowRight': case 'ArrowUp': case 'ArrowDown':
      if (S.page !== 'map') return;
      { const st = 90 / CityView.cam.z; if (k === 'ArrowLeft') CityView.tgt.x -= st; if (k === 'ArrowRight') CityView.tgt.x += st; if (k === 'ArrowUp') CityView.tgt.y -= st; if (k === 'ArrowDown') CityView.tgt.y += st; CityView.anchor = null; } break;
    default: return;
  }
  e.preventDefault();
}

/* ============================================================
   DASHBOARD
   ============================================================ */
function Dashboard() {
  const ms = monthlySummary(); const nw = ST.nw[0]; const h = G.hist[0];
  const nw12 = h.length > 12 ? h[h.length - 13] : 50000; const ch = nw - nw12;
  const de = nw > 0 ? ST.debt[0] / nw : 0;
  const [cmp, setCmp] = useState(true);
  const deals = listings().filter(p => isUnlockedCity(p.c) && isUnlockedType(p.type)).map(p => [p, dealEst(p)]).sort((a, b) => (b[0].deal === 'rare') - (a[0].deal === 'rare') || (b[0].deal === 'bargain') - (a[0].deal === 'bargain') || b[1].cap - a[1].cap).slice(0, 4);
  const goals = ACH.filter(a => !G.ach[a[0]]).slice(0, 4);
  const nxt = RANKS[G.rank + 1];
  const series = [{ data: h, color: '#f5b942', w: 2.4, fill: true }];
  if (cmp) RIVALS.forEach(r => series.push({ data: G.hist[r.id], color: r.color, w: 1.2 }));
  return html`
    <h1>Good ${['morning', 'afternoon', 'evening'][G.day % 3]}, ${G.name}.</h1>
    <p className="sub">${RANKS[G.rank].n} · ${ST.cnt[0]} propert${ST.cnt[0] === 1 ? 'y' : 'ies'} in ${ST.cities[0]} cit${ST.cities[0] === 1 ? 'y' : 'ies'} · #${ST.place} in America</p>
    ${ST.cnt[0] === 0 && html`<div className="note" style=${{ marginBottom: 14 }}>👋 Your first move: a <b>bargain duplex in Chicago</b> is on the market. Open it from <a href="#" onClick=${e => { e.preventDefault(); BUS.emit({ type: 'select', id: G.starter }); }} style=${{ color: '#8cc3ff' }}>here</a> or the Marketplace — put 15% down with a 30-yr mortgage, then let the rent roll in.</div>`}
    <div className="kgrid">
      <div className="card stat"><label>Net worth</label><b className="gold"><${Num} v=${nw} /></b><small className=${ch >= 0 ? 'pos' : 'neg'}>${ch >= 0 ? '▲' : '▼'} ${fmt(Math.abs(ch))} 12-mo</small></div>
      <div className="card stat"><label>Cash</label><b className=${G.cash[0] < 0 ? 'neg' : ''}>${fmt(G.cash[0])}</b><small className="mute">${G.od ? '⚠ Overdrawn' : 'Liquid'}</small></div>
      <div className="card stat"><label>Monthly income</label><b>${fmt(ms.rev)}</b><small className="mute">expenses ${fmt(ms.exp)}</small></div>
      <div className="card stat"><label>Free cash flow</label><b className=${ms.fcf >= 0 ? 'pos' : 'neg'}>${fmt(ms.fcf)}</b><small className="mute">per month after debt</small></div>
      <div className="card stat"><label>Debt-to-equity</label><b className=${de > 3 ? 'neg' : ''}>${de.toFixed(2)}x</b><small className="mute">debt ${fmt(ST.debt[0])}</small></div>
      <div className="card stat"><label>Properties</label><b>${ST.cnt[0]}</b><small className="mute">${fmt(ST.assets[0])} in assets</small></div>
    </div>
    <div className="grid" style=${{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)', marginTop: 14 }}>
      <div className="card"><h3>Net worth<span className="r"><button className=${'btn xs ' + (cmp ? '' : 'ghost')} onClick=${() => setCmp(!cmp)}>${cmp ? 'Hide rivals' : 'Compare rivals'}</button></span></h3><${LineChart} series=${series} height=${230} /></div>
      <div className="card"><h3>🎯 Contracts<span className="r mute" style=${{ fontSize: 11 }}>${G.st.quests || 0} completed</span></h3>
        <${Contracts} />
        <div style=${{ height: 14 }}></div><h3>Objectives</h3>
        ${nxt && html`<div style=${{ marginBottom: 14 }}><div className="between"><b>Become ${nxt.n}</b><span className="mono mute">${fmt(nxt.nw)}</span></div>
          <div className="bar2" style=${{ margin: '8px 0 6px' }}><i style=${{ width: clamp(nw / nxt.nw, 0, 1) * 100 + '%', background: 'linear-gradient(90deg,#f5b942,#ffd27a)' }}></i></div>
          <div className="mute" style=${{ fontSize: 12 }}>Unlocks: ${nxt.perk}</div></div>`}
        <div className="list">${goals.map(a => html`<div className="li" key=${a[0]}><span style=${{ fontSize: 16 }}>🏆</span><div><b style=${{ fontSize: 13 }}>${a[1]}</b><div className="mute" style=${{ fontSize: 12 }}>${a[2]}</div></div></div>`)}</div>
      </div>
    </div>
    <div className="grid" style=${{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)', marginTop: 14 }}>
      <div className="card"><h3>Opportunities<span className="r"><button className="btn xs" onClick=${() => UI.h.go('market')}>Open marketplace →</button></span></h3>
        <div className="cards" style=${{ gridTemplateColumns: 'repeat(auto-fill,minmax(230px,1fr))' }}>${deals.map(([p]) => html`<${ListingCard} key=${p.id} p=${p} compact=${true} />`)}</div>
        ${!deals.length && html`<p className="mute">No listings right now. New ones hit the market daily.</p>`}
      </div>
      <div className="grid">
        <div className="card"><h3>City projects<span className="r mute" style=${{ fontSize: 11 }}>buy before the boom</span></h3><${ProjectsFeed} /></div>
        <div className="card"><h3>Footprint & market power</h3><${Allocation} /></div>
        <div className="card"><h3>Leaderboard</h3><${Leader} compact=${true} /></div>
        <div className="card"><h3>Market feed</h3><div className="list scroll" style=${{ maxHeight: 260 }}>${G.news.slice(0, 14).map((n, i) => html`<div className="li" key=${i} style=${{ alignItems: 'flex-start' }}><span className="mono mute" style=${{ fontSize: 11, minWidth: 48 }}>${dateStr(n.d).slice(0, 6)}</span><span style=${{ fontSize: 12.5, color: n.kind === 'bad' ? '#ffb3ba' : n.kind === 'good' ? '#a8f0c6' : n.kind === 'gold' ? '#ffe2a1' : n.kind === 'rival' ? '#d6c5ff' : '#c6d2df' }}>${n.text}</span></div>`)}</div></div>
      </div>
    </div>`;
}
function Contracts() {
  const qs = G.quests || []; if (!qs.length) return html`<p className="mute">New contracts arrive monthly.</p>`;
  const c = questCtx();
  return html`<div className="quests">${qs.map(q => { const pr = questProgress(q, c); const left = q.until - G.t;
    return html`<div className="quest" key=${q.id}><div className="between"><b>${q.t}</b><span className="pill gold">+${fmt(q.reward)}${q.rate ? ' · −0.05% rate' : ''}</span></div>
      <div className="mute" style=${{ fontSize: 12.5, margin: '3px 0 7px' }}>${questDesc(q)}</div>
      <div className="bar2"><i style=${{ width: pr * 100 + '%', background: 'linear-gradient(90deg,#b48cff,#f5b942)' }}></i></div>
      <div className="between mute" style=${{ fontSize: 11, marginTop: 4 }}><span>${pct(pr, 0)}</span><span className=${left <= 2 ? 'neg' : ''}>${left} mo left</span></div></div>`; })}</div>`;
}
function ProjectsFeed() {
  const list = (G.projects || []).filter(pr => !['open', 'canceled'].includes(projStatus(pr)) && isUnlockedCity(pr.c) && (projStatus(pr) !== 'rumor' || G.staff.analyst > 0)).sort((a, b) => a.done - b.done).slice(0, 6);
  if (!list.length) return html`<p className="mute" style=${{ fontSize: 12.5 }}>No public works announced in your cities yet. ${G.staff.analyst ? '' : 'Hire an analyst to hear about projects before they’re public.'}</p>`;
  return html`<div className="list">${list.map(pr => { const st = projStatus(pr);
    return html`<div className="li click" key=${pr.id} onClick=${() => UI.h.dlg({ kind: 'project', prid: pr.id })}>
      <span style=${{ fontSize: 18 }}>${pr.icon}</span><div style=${{ flex: 1, minWidth: 0 }}><b style=${{ fontSize: 13 }}>${pr.name}</b>
      <div className="mute" style=${{ fontSize: 11.5 }}>${pr.hood}, ${CITY[pr.c].name} · ${st === 'rumor' ? 'rumor' : 'opens ' + MON3[pr.done % 12] + ' ' + (START_YEAR + Math.floor(pr.done / 12))}</div></div>
      <span className=${'pill ' + (st === 'rumor' || st === 'proposal' ? 'rare' : pr.boost > 0 ? 'bargain' : 'over')}>${st === 'proposal' ? 'YOUR PITCH' : st === 'rumor' ? 'RUMOR' : (pr.boost > 0 ? '+' : '') + Math.round(pr.boost * 100) + ' des'}</span></div>`; })}</div>`;
}
function Allocation() {
  const by = {}; let tot = 0;
  for (const p of G.props) if (p.owner === 0) { const v = p._v || value(p); by[p.c] = (by[p.c] || 0) + v; tot += v; }
  const rows = Object.entries(by).sort((a, b) => b[1] - a[1]);
  if (!rows.length) return html`<p className="mute">Buy something to see your footprint.</p>`;
  return html`<div>${rows.map(([c, v]) => { const tier = powerTier(0, c);
    return html`<div key=${c} style=${{ marginBottom: 9 }}><div className="between" style=${{ fontSize: 12.5 }}><span>${CITY[c].name} ${tier ? html`<span className="pill gold" title="Market power: rent premium">⚡ +${[0, 2, 4.5, 8][tier]}% rents</span>` : ''}</span><span className="mono">${fmt(v)} · ${pct(share(0, c), 1)} of city</span></div>
      <div className="bar2" style=${{ marginTop: 4 }}><i style=${{ width: v / tot * 100 + '%', background: '#f5b942' }}></i></div></div>`; })}
    <div className="mute" style=${{ fontSize: 11.5 }}>Own 7% / 15% / 25% of a city's real estate for +2% / +4.5% / +8% pricing power on rents.</div></div>`;
}
function Leader({ compact }) {
  return html`<div className="list">${ST.order.map((o, i) => {
    const h = G.hist[o]; const prev = h.length > 12 ? h[h.length - 13] : h[0] || ST.nw[o]; const ch = prev ? ST.nw[o] / prev - 1 : 0;
    return html`<div className="li" key=${o} style=${o === 0 ? { background: 'rgba(245,185,66,.06)', margin: '0 -8px', padding: '9px 8px', borderRadius: 8 } : null}>
      <b className="mono" style=${{ width: 22 }}>${i + 1}</b><span className="dot" style=${{ background: ownerColor(o) }}></span>
      <div style=${{ flex: 1, minWidth: 0 }}><b style=${{ fontSize: 13 }}>${o === 0 ? G.name + ' (you)' : RIVALS[o - 1].firm}</b>${!compact && html`<div className="mute" style=${{ fontSize: 11.5 }}>${ST.cnt[o]} properties · ${ST.cities[o]} cities${G.struggle[o] > 0 ? ' · ⚠ distressed' : ''}</div>`}</div>
      <div style=${{ textAlign: 'right' }}><b className="mono">${fmt(ST.nw[o])}</b><div className=${'mono ' + (ch >= 0 ? 'pos' : 'neg')} style=${{ fontSize: 11 }}>${ch >= 0 ? '+' : ''}${pct(ch, 0)}</div></div></div>`;
  })}</div>`;
}

/* ============================================================
   MAP
   ============================================================ */
function MapPage() {
  const [mode, setMode] = useState(G.view === 'usa' ? 'usa' : 'city');
  const [, setOv] = useState(CityView.overlay); const ov = CityView.overlay;   // read live so outside changes (e.g. 'Develop the district') show up
  const ref = useRef();
  const cityId = G.view === 'usa' ? 'chi' : G.view;
  useEffect(() => { if (mode === 'city' && ref.current) { if (G.view === 'usa') G.view = 'chi'; CityView.attach(ref.current); } return () => CityView.detach(); }, [mode]);
  const goCity = id => { setMode('city'); if (CityView.cv) CityView.setCity(id); else G.view = id; rerender(true); };
  const setOverlay = o => { CityView.overlay = o; CityView.markDirty(); setOv(o); };
  const locked = !isUnlockedCity(cityId);
  UI.h.map = { setMode, goCity, setOverlay, cityId, mode, ov };
  const [hov, setHov] = useState(null); const hovRef = useRef(null);
  useEffect(() => { CityView.onHover = (id, x, y) => {
    if (id == null) { setHov(null); return; }
    setHov(h => h === id ? h : id);
    const el = hovRef.current; if (el) { const r = el.parentElement.getBoundingClientRect(); const left = Math.min(x - r.left + 16, r.width - 250); el.style.transform = `translate(${left}px, ${Math.max(8, y - r.top - 20)}px)`; }
  }; return () => { CityView.onHover = null; }; }, []);
  const hp = hov != null ? G.props[hov] : null;
  const projs = (G.projects || []).filter(pr => pr.c === cityId && !['open', 'canceled'].includes(projStatus(pr)) && (projStatus(pr) !== 'rumor' || G.staff.analyst));
  const now = new Date();
  return html`<div className="mapwrap">
    <div className="maptop">
      <div className="seg"><button className=${mode === 'usa' ? 'on' : ''} onClick=${() => setMode('usa')}>🇺🇸 USA</button><button className=${mode === 'city' ? 'on' : ''} onClick=${() => goCity(cityId)}>🏙 ${CITY[cityId].name}</button></div>
      ${mode === 'city' && html`<div className="seg">${[['normal', 'City'], ['owners', 'Ownership'], ['sale', 'For sale'], ['value', 'Value heat'], ['plans', '🚧 City plans']].map(([k, n]) => html`<button key=${k} className=${ov === k ? 'on' : ''} onClick=${() => setOverlay(k)}>${n}</button>`)}</div>`}
      <div className="row hide-m" style=${{ marginLeft: 'auto', gap: 12, fontSize: 12 }}>${[0, ...RIVALS.map(r => r.id)].map(o => html`<span key=${o} className="row" style=${{ gap: 5 }}><span className="dot" style=${{ background: ownerColor(o) }}></span>${o === 0 ? 'You' : RIVALS[o - 1].firm.split(' ')[0]}</span>`)}</div>
    </div>
    ${mode === 'usa' ? html`<${USMap} goCity=${goCity} />` : html`<div className="mapcanvas">
      <canvas ref=${ref}></canvas>
      ${locked && html`<div className="lockbanner">🔒 ${CITY[cityId].name} unlocks at ${RANKS[CITY[cityId].stage].n} (${fmt(RANKS[CITY[cityId].stage].nw)} net worth) — look, but you can't buy yet</div>`}
      <div className="maphud hide-m"><b>${CITY[cityId].name}, ${CITY[cityId].st}</b>
        <div className="mute" style=${{ marginTop: 4 }}>Your share: <b className="gold mono">${pct(share(0, cityId))}</b> of ${fmt(ST.tot[cityId])} ${powerTier(0, cityId) ? html`<span className="pill gold">⚡ +${[0, 2, 4.5, 8][powerTier(0, cityId)]}% rents</span>` : ''}</div>
        <div className="mute">Next power tier: ${pct([.07, .15, .25, 1][powerTier(0, cityId)], 0)} · Listings: ${listings(cityId).length}</div>
        ${projs.length > 0 && html`<div style=${{ marginTop: 6 }}>${projs.slice(0, 3).map(pr => html`<div key=${pr.id} className="row click" style=${{ gap: 6, fontSize: 11.5, marginTop: 3 }} onClick=${() => UI.h.dlg({ kind: 'project', prid: pr.id })}><span>${pr.icon}</span><span style=${{ color: projStatus(pr) === 'rumor' ? '#d3bcff' : pr.boost > 0 ? '#5ff0a0' : '#ff8d98' }}>${pr.name}</span><span className="mute">${projStatus(pr) === 'rumor' ? 'rumor' : (pr.done - G.t) + ' mo'}</span></div>`)}</div>`}</div>
      <div ref=${hovRef} className=${'hovercard ' + (hp ? 'on' : '')}>${hp && html`<${HoverCard} p=${hp} />`}</div>
      <div className="zoombtns"><button onClick=${() => { const m = CityView.cycleTod(); UI.h.toast({ auto: '🌗 Time of day: live cycle', day: '☀️ Always day', sunset: '🌇 Golden hour', night: '🌙 Night lights' }[m]); rerender(true); }} title="Time of day (N)">${{ auto: '🌗', day: '☀️', sunset: '🌇', night: '🌙' }[CityView.todMode]}</button><button onClick=${() => CityView.rotate(-1)} title="Rotate left (Q)">⟲</button><button onClick=${() => CityView.rotate(1)} title="Rotate right (W)">⟳</button><button onClick=${() => CityView.zoom(1.25)}>+</button><button onClick=${() => CityView.zoom(1 / 1.25)}>−</button><button onClick=${() => CityView.centerDefault()} title="Recenter">⌖</button></div>
    </div>`}
    <div className="citybar">${CITIES.map(c => {
      const lk = !isUnlockedCity(c.id); let tm = '';
      try { tm = now.toLocaleTimeString('en-US', { timeZone: c.tz, hour: '2-digit', minute: '2-digit', hour12: false }); } catch (e) {}
      return html`<button key=${c.id} className=${'cityt ' + (mode === 'city' && cityId === c.id ? 'on ' : '') + (lk ? 'lock' : '')} onClick=${() => goCity(c.id)}>
        <div className="nm">${lk ? '🔒 ' : ''}${c.name}</div><div className="tm"><span>${tm}</span><span>${ST.citySets[0].has(c.id) ? pct(share(0, c.id), 1) : lk ? RANKS[c.stage].n.split(' ')[0] : '—'}</span></div>
        <div className="sh"><i style=${{ width: Math.min(100, share(0, c.id) * 250) + '%' }}></i></div></button>`;
    })}</div>
  </div>`;
}
function HoverCard({ p }) {
  const v = value(p); const f = fin(p, p.owner === 0 ? staffFx() : NEUTRAL_FX); const sale = p.forSale && p.owner < 0; const bldg = p.type !== 'land' && !p.build;
  const nb = projBonus(p.c, p.x, p.y);
  return html`<div className="row" style=${{ gap: 10, alignItems: 'flex-start' }}><img src=${thumb(p)} /><div style=${{ minWidth: 0, flex: 1 }}>
    <b style=${{ fontSize: 13 }}>${propName(p)}</b><div className="mute" style=${{ fontSize: 11.5 }}>${addr(p)} · ${hoodName(p)}</div>
    <div style=${{ fontSize: 11.5, color: ownerColor(p.owner), marginTop: 2 }}>● ${ownerName(p.owner)}</div></div></div>
    <div className="hkv"><span>${sale ? 'Asking' : 'Value'}</span><b className="gold">${fmt(sale ? p.ask : v)}</b>
      ${bldg && html`<span>Condition</span><b className=${p.cond < 45 ? 'neg' : ''}>${Math.round(p.cond)}%</b><span>Occupancy</span><b>${pct(p.occ, 0)}</b><span>Cap rate</span><b>${pct(f.noi * 12 / (sale ? p.ask : v))}</b>`}
      ${nb !== 0 && html`<span>Nearby project</span><b className=${nb > 0 ? 'pos' : 'neg'}>${nb > 0 ? '▲' : '▼'} ${Math.abs(nb * 100).toFixed(0)} des</b>`}</div>
    ${sale && html`<div className="mute" style=${{ fontSize: 11, marginTop: 6 }}>Click to view · ${p.deal === 'rare' ? '★ rare deal' : G.staff.analyst ? p.deal : 'unrated'}</div>`}`;
}
const LBL = { la: { end: 1, dy: -6 }, lv: { end: 1, dy: -8 }, sd: { end: 1, dy: 12 }, sf: { dy: -10 }, phx: { dy: 4 }, ny: { dy: 16 }, phl: { end: 1, dy: -4 }, dc: { end: 1, dy: 16 }, aus: { end: 1, dy: 6 }, hou: { dy: 16 }, bos: { dy: -8 }, nsh: { dy: 6 }, atl: { dy: 6 } };
function USMap({ goCity }) {
  const W = 960, H = 560;
  const proj = (lon, lat) => [(lon + 125) / 58.5 * (W - 40) + 20, (49.6 - lat) / 25 * (H - 40) + 20];
  const path = US_OUTLINE.map(([lo, la], i) => (i ? 'L' : 'M') + proj(lo, la).map(v => v.toFixed(1)).join(',')).join('') + 'Z';
  return html`<div className="usmap"><svg viewBox=${`0 0 ${W} ${H}`}>
    <defs><radialGradient id="glow"><stop offset="0" stopColor="#f5b942" stopOpacity=".55" /><stop offset="1" stopColor="#f5b942" stopOpacity="0" /></radialGradient>
      <pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="1.1" fill="#1f3348" /></pattern></defs>
    <path d=${path} fill="#0f1c2a" stroke="#2c4a66" strokeWidth="1.5" />
    <path d=${path} fill="url(#dots)" />
    ${CITIES.map(c => {
      const [x, y] = proj(c.lon, c.lat); const lk = !isUnlockedCity(c.id); const mine = ST.own[c.id][0]; const sh = share(0, c.id);
      const r = 7 + Math.min(26, Math.sqrt(mine / 1e5));
      let a0 = -Math.PI / 2; const arcs = [];
      for (let o = 0; o < NOWNERS; o++) { const s = share(o, c.id); if (s <= 0) continue; const a1 = a0 + s * Math.PI * 2; const R0 = r + 6;
        arcs.push(html`<path key=${o} d=${`M${x + Math.cos(a0) * R0},${y + Math.sin(a0) * R0} A${R0},${R0} 0 ${s > .5 ? 1 : 0} 1 ${x + Math.cos(a1) * R0},${y + Math.sin(a1) * R0}`} stroke=${ownerColor(o)} strokeWidth="4" fill="none" />`); a0 = a1; }
      return html`<g key=${c.id} style=${{ cursor: 'pointer' }} onClick=${() => goCity(c.id)}>
        ${mine > 0 && html`<circle cx=${x} cy=${y} r=${r * 2.4} fill="url(#glow)" />`}
        <circle cx=${x} cy=${y} r=${r + 6} fill="none" stroke="#22364a" strokeWidth="4" />${arcs}
        <circle cx=${x} cy=${y} r=${r} fill=${mine > 0 ? '#f5b942' : lk ? '#2a3542' : '#3e5873'} stroke="#0a0e13" strokeWidth="2" />
        <text x=${(LBL[c.id] || {}).end ? x - r - 12 : x + r + 12} textAnchor=${(LBL[c.id] || {}).end ? 'end' : 'start'} y=${y - 2 + ((LBL[c.id] || {}).dy || 0)} fill=${lk ? '#5d6c7e' : '#e8eef5'} fontSize="14" fontWeight="700" fontFamily="Sora, Inter, system-ui, sans-serif">${lk ? '🔒 ' : ''}${c.name}</text>
        <text x=${(LBL[c.id] || {}).end ? x - r - 12 : x + r + 12} textAnchor=${(LBL[c.id] || {}).end ? 'end' : 'start'} y=${y + 14 + ((LBL[c.id] || {}).dy || 0)} fill="#8797aa" fontSize="11" fontFamily="JetBrains Mono, ui-monospace, monospace">${mine > 0 ? fmt(mine) + ' · ' + pct(sh, 1) : lk ? RANKS[c.stage].n : 'No holdings'}</text>
      </g>`;
    })}
  </svg>
  <div className="maphud"><b>Your national footprint</b><div className="mute" style=${{ marginTop: 4 }}>${ST.cities[0]} of ${CITIES.length} cities · ${fmt(ST.assets[0])} in property</div><div className="mute">Ring = market share by owner. Click a city to fly in.</div></div>
  </div>`;
}

/* ============================================================
   LISTING CARD & MARKET
   ============================================================ */
function ListingCard({ p, compact }) {
  const e = dealEst(p); const analyst = G.staff.analyst > 0; const blk = canBuyHere(p); const [rk, rc] = riskOf(p);
  const v = value(p); const ap = apprec12(p);
  return html`<div className="lcard">
    <div className="img" onClick=${() => BUS.emit({ type: 'select', id: p.id })}><img src=${thumb(p)} alt="" />
      <div className="tags">${dealPill(p, analyst)}${p.offMkt && html`<span className="pill gold">OFF-MARKET</span>`}${blk && html`<span className="pill lock">🔒 LOCKED</span>`}</div>
      <span className="days">${Math.round(p.listed)}d listed</span></div>
    <div className="body">
      <div><div className="nm">${TYPES[p.type].name}</div><div className="loc">${addr(p)} · ${hoodName(p)}, ${CITY[p.c].name}</div></div>
      <div className="between"><span className="price">${fmt(p.ask)}</span>${analyst && html`<span className="mono mute" style=${{ fontSize: 12 }}>value ${fmt(v)}</span>`}</div>
      <div className="metrics">
        <div><label>Cap rate</label><b className=${e.cap > .08 ? 'pos' : ''}>${p.type === 'land' ? '—' : pct(e.cap)}</b></div>
        <div><label>Cash flow*</label><b className=${e.cf >= 0 ? 'pos' : 'neg'}>${fmt(e.cf)}</b></div>
        <div><label>Cash to close</label><b>${fmt(e.cash)}</b></div>
        ${!compact && html`<div><label>Occupancy</label><b>${p.type === 'land' ? '—' : pct(p.occ, 0)}</b></div>`}
        ${!compact && html`<div><label>Condition</label><b className=${p.cond < 45 ? 'neg' : ''}>${Math.round(p.cond)}%</b></div>`}
        ${!compact && html`<div><label>Risk</label><b style=${{ color: rc }}>${rk}</b></div>`}
        ${!compact && html`<div><label>Units</label><b>${p.units || '—'} ${p.units ? TYPES[p.type].un : ''}</b></div>`}
        ${!compact && html`<div><label>Apprec. 12m</label><b className=${ap >= 0 ? 'pos' : 'neg'}>${pct(ap)}</b></div>`}
        ${!compact && html`<div><label>Class</label><b>${p.type === 'land' ? '—' : 'CBA'[p.tier]}</b></div>`}
      </div>
      <div className="row" style=${{ marginTop: 'auto' }}>
        <button className="btn sm" style=${{ flex: 1 }} onClick=${() => BUS.emit({ type: 'select', id: p.id })}>Details</button>
        <button className="btn sm pri" style=${{ flex: 1 }} disabled=${!!blk} onClick=${() => UI.h.dlg({ kind: 'buy', pid: p.id, price: p.ask })}>${blk ? 'Locked' : 'Buy'}</button>
      </div>
    </div></div>`;
}
const SORTS = { score: 'Best yield', bargain: 'Deal rating', priceA: 'Price ↑', priceD: 'Price ↓', new: 'Newest', cf: 'Cash flow' };
function Market() {
  const [city, setCity] = useState('all'); const [cat, setCat] = useState('all'); const [sort, setSort] = useState('score');
  const [afford, setAfford] = useState(false); const [showLocked, setShowLocked] = useState(false);
  let ls = listings().filter(p => (city === 'all' ? (showLocked || isUnlockedCity(p.c)) : p.c === city) && (cat === 'all' || TYPES[p.type].cat === cat) && (showLocked || !canBuyHere(p)));
  const est = new Map(ls.map(p => [p.id, dealEst(p)]));
  if (afford) ls = ls.filter(p => est.get(p.id).cash <= G.cash[0]);
  const rate = { rare: 3, bargain: 2, fair: 1, over: 0 };
  ls.sort((a, b) => sort === 'priceA' ? a.ask - b.ask : sort === 'priceD' ? b.ask - a.ask : sort === 'new' ? a.listed - b.listed : sort === 'cf' ? est.get(b.id).cf - est.get(a.id).cf
    : sort === 'bargain' ? (rate[b.deal] - rate[a.deal]) || est.get(b.id).cap - est.get(a.id).cap : est.get(b.id).cap - est.get(a.id).cap);
  const shown = ls.slice(0, 60);
  return html`<h1>Property Marketplace</h1><p className="sub">${ls.length} listings · new properties hit the market every day — bargains don't last, rivals are shopping too. *Cash flow assumes max financing on a 30-yr fixed.</p>
    ${(() => { const aff = ls.filter(p => !canBuyHere(p) && buyCost(p, p.ask, minDown(p)).cashNeeded <= G.cash[0]).length;
      return html`<div className="note" style=${{ marginBottom: 10 }}>${UI.speed === 0 ? html`⏸ <b>The clock is paused.</b> Press ▶ up top — new listings appear every day. ` : ''}You can afford <b>${aff}</b> of these right now (at minimum down payment).${aff === 0 ? ' Let rent build up, refinance a property, or wait for cheaper listings.' : ''}</div>`; })()}
    <div className="fs">
      <select className="sel" value=${city} onChange=${e => setCity(e.target.value)}><option value="all">All cities</option>${CITIES.map(c => html`<option key=${c.id} value=${c.id}>${isUnlockedCity(c.id) ? '' : '🔒 '}${c.name}</option>`)}</select>
      <div className="seg">${['all', ...CATS].map(k => html`<button key=${k} className=${cat === k ? 'on' : ''} onClick=${() => setCat(k)}>${k === 'all' ? 'All types' : k}</button>`)}</div>
      <select className="sel" value=${sort} onChange=${e => setSort(e.target.value)}>${Object.entries(SORTS).map(([k, n]) => html`<option key=${k} value=${k}>Sort: ${n}</option>`)}</select>
      <button className=${'btn sm ' + (afford ? 'pri' : '')} onClick=${() => setAfford(!afford)}>💵 I can afford it</button>
      <button className=${'btn sm ' + (showLocked ? 'pri' : '')} onClick=${() => setShowLocked(!showLocked)}>🔒 Show locked</button>
    </div>
    ${G.staff.analyst === 0 && html`<div className="note" style=${{ marginBottom: 14 }}>Tip: hire an <b>Investment Analyst</b> (Employees) to see which listings are bargains and which are overpriced.</div>`}
    <div className="cards">${shown.map(p => html`<${ListingCard} key=${p.id} p=${p} />`)}</div>
    ${!ls.length && html`<div className="card"><p className="mute">Nothing matches. Try another city or wait a few days for new listings.</p></div>`}`;
}

/* ============================================================
   PORTFOLIO
   ============================================================ */
function CondBar({ v, w = 70 }) {
  const col = v >= 75 ? '#3ddc84' : v >= 50 ? '#f5b942' : v >= 35 ? '#ff9f43' : '#ff5d6c';
  return html`<span className="condbar" style=${{ width: w }}><i style=${{ width: clamp(v, 0, 100) + '%', background: col }}></i></span>`;
}
function Portfolio() {
  const [city, setCity] = useState('all'); const [sort, setSort] = useState('value'); const [selIds, setSelIds] = useState([]);
  const fx = staffFx();
  let mine = G.props.filter(p => p.owner === 0 && (city === 'all' || p.c === city)).map(p => ({ p, f: fin(p, fx), v: value(p) }));
  const key = { value: r => -r.v, cf: r => -r.f.cf, city: r => r.p.c, type: r => r.p.type, ltv: r => -(r.p.loan ? r.p.loan.bal / r.v : 0), cond: r => r.p.type === 'land' ? 999 : r.p.cond, occ: r => r.p.occ };
  mine.sort((a, b) => { const ka = key[sort](a), kb = key[sort](b); return ka < kb ? -1 : ka > kb ? 1 : 0; });
  const tot = mine.reduce((s, r) => ({ v: s.v + r.v, d: s.d + (r.p.loan ? r.p.loan.bal : 0), noi: s.noi + r.f.noi, cf: s.cf + r.f.cf }), { v: 0, d: 0, noi: 0, cf: 0 });
  const H = (k, n, cls) => html`<th className=${cls} style=${{ cursor: 'pointer', color: sort === k ? '#f5b942' : '' }} onClick=${() => setSort(k)}>${n}${sort === k ? ' ▾' : ''}</th>`;
  const ids = mine.map(r => r.p.id); const sel = selIds.filter(id => ids.includes(id));
  const allOn = sel.length && sel.length === ids.length;
  const toggle = id => setSelIds(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const target = sel.length ? sel : ids;
  const worn = target.filter(id => { const p = G.props[id]; return p.type !== 'land' && !p.build && !p.reno && p.cond < 70; });
  const bulkReno = () => { let n = 0, c = 0; for (const id of worn) { const p = G.props[id]; const cost = renoCost(p, fx); if (cost <= G.cash[0]) { const r = doRenovate(id, false); if (r.ok) { n++; c += cost; } } } UI.h.toast(n ? `🛠 Started ${n} renovation${n > 1 ? 's' : ''} — ${fmt(c)}.` : 'Not enough cash for those renovations.', n ? 'good' : 'bad'); };
  const bulkRent = rl => { target.forEach(id => doRent(id, rl)); UI.h.toast(`Rent set to ${rl < 1 ? 'Low' : rl > 1 ? 'Premium' : 'Market'} on ${target.length} properties.`, 'good'); };
  return html`<div className="between" style=${{ alignItems: 'flex-end', flexWrap: 'wrap' }}><div><h1>Portfolio</h1><p className="sub" style=${{ marginBottom: 0 }}>${ST.cnt[0]} properties · managed capacity ${Math.min(ST.cnt[0], fx.cap)}/${fx.cap}${fx.over > 0 ? ' — ⚠ understaffed: occupancy & expenses suffering' : ''}</p></div>
      ${ids.length > 0 && html`<button className="btn pri" onClick=${() => UI.h.dlg({ kind: 'bulkrefi', ids: target })}>⚡ Lever up ${sel.length ? sel.length + ' selected' : 'entire portfolio'}</button>`}</div>
    <div className="kgrid" style=${{ margin: '14px 0' }}>
      <div className="card stat"><label>Market value</label><b>${fmt(tot.v)}</b></div>
      <div className="card stat"><label>Mortgage debt</label><b>${fmt(tot.d)}</b></div>
      <div className="card stat"><label>Equity</label><b className="gold">${fmt(tot.v - tot.d)}</b></div>
      <div className="card stat"><label>NOI / month</label><b>${fmt(tot.noi)}</b></div>
      <div className="card stat"><label>Cash flow / month</label><b className=${tot.cf >= 0 ? 'pos' : 'neg'}>${fmt(tot.cf)}</b></div>
      <div className="card stat"><label>Loan-to-value</label><b>${tot.v ? pct(tot.d / tot.v, 0) : '—'}</b></div>
    </div>
    ${!mine.length ? html`<div className="card"><p className="mute">You don't own anything yet. Head to the <a href="#" style=${{ color: '#f5b942' }} onClick=${e => { e.preventDefault(); UI.h.go('market'); }}>Marketplace</a>.</p></div>` : html`
    <div className="bulkbar">
      <select className="sel" value=${city} onChange=${e => { setCity(e.target.value); setSelIds([]); }}><option value="all">All cities</option>${CITIES.filter(c => ST.citySets[0].has(c.id)).map(c => html`<option key=${c.id} value=${c.id}>${c.name}</option>`)}</select>
      <span className="mute" style=${{ fontSize: 12.5 }}>${sel.length ? html`<b className="gold">${sel.length} selected</b> · <a href="#" style=${{ color: '#8cc3ff' }} onClick=${e => { e.preventDefault(); setSelIds([]); }}>clear</a>` : 'Bulk actions apply to all shown — tick boxes to pick specific ones'}</span>
      <div className="row" style=${{ marginLeft: 'auto', flexWrap: 'wrap', gap: 6 }}>
        <button className="btn sm" onClick=${() => UI.h.dlg({ kind: 'bulkrefi', ids: target })}>⚡ Max leverage</button>
        <button className="btn sm" disabled=${!worn.length} onClick=${bulkReno}>🛠 Renovate worn (${worn.length})</button>
        <div className="seg"><span className="mute" style=${{ fontSize: 11, padding: '6px 6px 0 8px' }}>Rent</span>${[[.9, 'Low'], [1, 'Market'], [1.12, 'Premium']].map(([rl, n]) => html`<button key=${rl} onClick=${() => bulkRent(rl)}>${n}</button>`)}</div>
      </div>
    </div>
    <div className="card scroll" style=${{ padding: 0, overflowX: 'auto' }}><table className="t"><thead><tr>
      <th style=${{ width: 30 }}><input type="checkbox" checked=${!!allOn} onChange=${() => setSelIds(allOn ? [] : ids)} /></th><th></th>${H('type', 'Property')}${H('cond', 'Condition')}${H('occ', 'Occ.', 'n')}${H('cf', 'Cash flow', 'n')}${H('value', 'Value', 'n')}${H('ltv', 'LTV', 'n')}<th className="n">Loan</th><th className="n">NOI/mo</th><th className="n" title="Cash out + equity, ÷ cash in">Multiple</th>${H('city', 'Location')}<th>Status</th></tr></thead>
    <tbody>${mine.map(({ p, f, v }) => html`<tr key=${p.id} className=${'click ' + (G.sel === p.id ? 'selrow' : '')} onClick=${() => BUS.emit({ type: 'select', id: p.id })}>
      <td onClick=${e => e.stopPropagation()}><input type="checkbox" checked=${sel.includes(p.id)} onChange=${() => toggle(p.id)} /></td>
      <td style=${{ padding: '4px 6px' }}><img src=${thumb(p)} style=${{ width: 50, height: 38, objectFit: 'contain', borderRadius: 6, display: 'block', background: '#0f151c' }} /></td>
      <td><b>${propName(p)}</b><div className="mute" style=${{ fontSize: 11.5 }}>${addr(p)}</div></td>
      <td>${p.type === 'land' || p.build ? html`<span className="mute">—</span>` : html`<div className="row" style=${{ gap: 8 }}><${CondBar} v=${p.cond} /><span className=${'mono ' + (p.cond < 45 ? 'neg' : '')} style=${{ fontSize: 12 }}>${Math.round(p.cond)}%</span></div>`}</td>
      <td className="n">${p.type === 'land' || p.build ? '—' : pct(p.occ, 0)}</td>
      <td className=${'n ' + (f.cf >= 0 ? 'pos' : 'neg')}>${fmt(f.cf)}</td>
      <td className="n">${fmt(v)}</td><td className="n">${p.loan ? pct(p.loan.bal / v, 0) : '0%'}</td><td className="n">${p.loan ? fmt(p.loan.bal) : '—'}</td>
      <td className="n">${fmt(f.noi)}</td><td className="n">${(() => { const r = propReturns(p); return r ? html`<span className=${r.mult >= 1 ? 'pos' : 'neg'}>${fmtX(r.mult)}</span>` : '—'; })()}</td><td>${CITY[p.c].name}<div className="mute" style=${{ fontSize: 11.5 }}>${hoodName(p)}</div></td>
      <td>${p.build ? html`<span className="pill gold">🏗 ${p.build.total - p.build.m} mo</span>` : p.reno ? html`<span className="pill fair">🛠 ${p.reno.m} mo</span>` : p.type === 'land' ? html`<span className="pill">Land</span>` : html`<span className="pill">Class ${'CBA'[p.tier]}</span>`}</td></tr>`)}</tbody></table></div>`}`;
}

/* ============================================================
   FINANCIALS
   ============================================================ */
function Financials() {
  const [per, setPer] = useState('pm');
  const L = G.led[per] || {}; const g = k => L[k] || 0;
  const ms = monthlySummary(); const nw = ST.nw[0];
  const rev = g('rent') + g('hotel') + g('other');
  const opx = g('opex') + g('tax') + g('payroll') + g('repairs');
  const noi = rev - opx; const net = noi - g('int');
  const capital = -g('purch') - g('constr') - g('reno') - g('fees') + g('sales');
  const financing = g('loanIn') - g('prin');
  const loans = G.props.filter(p => p.owner === 0 && p.loan);
  const invested = 50000; const roi = (nw - invested) / invested;
  const Line = (n, v, o = {}) => html`<div className="between" style=${{ padding: '6px 0', borderBottom: '1px solid #18222e', fontWeight: o.b ? 700 : 400, paddingLeft: o.i ? 14 : 0 }}><span className=${o.b ? '' : 'mute'}>${n}</span><span className=${'mono ' + (o.c ? (v >= 0 ? 'pos' : 'neg') : '')}>${fmt(v)}</span></div>`;
  return html`<h1>Financials</h1><p className="sub">Every rent check, repair, tax bill and loan payment flows through these books.</p>
    <div className="grid" style=${{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }}>
      <div className="card"><h3>Balance sheet</h3>
        ${Line('Cash', G.cash[0])}${Line('Real estate (market value)', ST.assets[0])}${Line('Total assets', G.cash[0] + ST.assets[0], { b: 1 })}
        ${Line('Mortgage debt', -ST.debt[0])}${Line('Net worth (equity)', nw, { b: 1, c: 1 })}
        <div className="kv" style=${{ marginTop: 12 }}>
          <div><span>Debt-to-equity</span><b>${nw > 0 ? (ST.debt[0] / nw).toFixed(2) + 'x' : '∞'}</b></div>
          <div><span>Portfolio LTV</span><b>${ST.assets[0] ? pct(ST.debt[0] / ST.assets[0], 0) : '—'}</b></div>
          <div><span>DSCR</span><b>${ms.int + ms.prin > 0 ? ((ms.rev - ms.opex - ms.tax) / (ms.int + ms.prin)).toFixed(2) + 'x' : '—'}</b></div>
          <div><span>ROI since start</span><b className=${roi >= 0 ? 'pos' : 'neg'}>${pct(roi, 0)}</b></div>
          <div><span>Peak net worth</span><b>${fmt(G.peak)}</b></div>
          <div><span>Your loan spread</span><b>+${RANKS[G.rank].spread.toFixed(2)}%</b></div>
        </div></div>
      <div className="card"><h3>Run-rate (this month)</h3>
        ${Line('Monthly income', ms.rev, { b: 1 })}${Line('Operating expenses', -ms.opex, { i: 1 })}${Line('Property taxes', -ms.tax, { i: 1 })}${Line('Payroll', -ms.payroll, { i: 1 })}${Line('Mortgage interest', -ms.int, { i: 1 })}
        ${Line('Monthly expenses', -ms.exp, { b: 1 })}${Line('Net income', ms.net, { b: 1, c: 1 })}${Line('Principal repayment', -ms.prin, { i: 1 })}${Line('Monthly free cash flow', ms.fcf, { b: 1, c: 1 })}
        <div className="mute" style=${{ fontSize: 12, marginTop: 10 }}>Cash-on-cash: ${ST.assets[0] - ST.debt[0] > 0 ? pct(ms.fcf * 12 / (ST.assets[0] - ST.debt[0])) : '—'} on equity</div></div>
      <div className="card"><h3>Income statement<span className="r"><div className="seg">${[['pm', 'Last month'], ['m', 'Month to date'], ['y', 'Year to date'], ['a', 'All-time']].map(([k, n]) => html`<button key=${k} className=${per === k ? 'on' : ''} onClick=${() => setPer(k)}>${n}</button>`)}</div></span></h3>
        ${Line('Rental income', g('rent'), { i: 1 })}${Line('Hospitality income', g('hotel'), { i: 1 })}${Line('Other income', g('other'), { i: 1 })}${Line('Total revenue', rev, { b: 1 })}
        ${Line('Operating expenses', -g('opex'), { i: 1 })}${Line('Property taxes', -g('tax'), { i: 1 })}${Line('Repairs & casualty', -g('repairs'), { i: 1 })}${Line('Payroll', -g('payroll'), { i: 1 })}${Line('Leasing (build-outs & commissions)', -g('leasing'), { i: 1 })}
        ${Line('Net operating income', noi - g('leasing'), { b: 1, c: 1 })}${Line('Interest expense', -g('int'), { i: 1 })}${Line('Net income', net, { b: 1, c: 1 })}
        <div className="section-t" style=${{ margin: '12px 0 4px' }}>Investing & financing</div>
        ${Line('Property purchases', -g('purch'), { i: 1 })}${Line('Construction & demolition', -g('constr'), { i: 1 })}${Line('Renovations', -g('reno'), { i: 1 })}${Line('Sale proceeds', g('sales'), { i: 1 })}${Line('Closing costs & commissions', -g('fees'), { i: 1 })}
        ${Line('Loan proceeds', g('loanIn'), { i: 1 })}${Line('Principal repaid', -g('prin'), { i: 1 })}${Line('Net change in cash', net + capital + financing, { b: 1, c: 1 })}</div>
    </div>
    <div className="grid" style=${{ gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))', marginTop: 14 }}>
      <div className="card"><h3>Monthly free cash flow (last 36 months)</h3><${BarChart} data=${G.fcf.slice(-36)} /></div>
      <div className="card"><h3>Net worth</h3><${LineChart} series=${[{ data: G.hist[0], color: '#f5b942', w: 2, fill: true }]} height=${160} /></div>
    </div>
    <div className="card scroll" style=${{ marginTop: 14, padding: 0, overflowX: 'auto' }}><div style=${{ padding: '14px 16px 0' }}><h3>Debt schedule</h3></div>
      ${!loans.length ? html`<p className="mute" style=${{ padding: '0 16px 12px' }}>No mortgages.</p>` : html`<table className="t"><thead><tr><th>Property</th><th>Product</th><th className="n">Rate</th><th className="n">Balance</th><th className="n">Payment</th><th className="n">Months left</th><th className="n">LTV</th></tr></thead><tbody>
      ${loans.map(p => html`<tr key=${p.id} className="click" onClick=${() => BUS.emit({ type: 'select', id: p.id })}><td>${addr(p)}, ${CITY[p.c].name}</td><td>${p.loan.kind === 'constr' ? 'Construction (I/O)' : LOANS[p.loan.kind] ? LOANS[p.loan.kind].name : p.loan.kind}${p.loan.kind === 'arm' && p.loan.armM > 0 ? ` · resets in ${p.loan.armM}mo` : ''}</td><td className="n">${p.loan.rate.toFixed(2)}%</td><td className="n">${fmt(p.loan.bal)}</td><td className="n">${fmt(loanPmt(p))}</td><td className="n">${p.loan.term}</td><td className="n">${pct(p.loan.bal / value(p), 0)}</td></tr>`)}</tbody></table>`}</div>`;
}

/* ============================================================
   EMPLOYEES
   ============================================================ */
function Employees() {
  const fx = staffFx(); const n = ST.cnt[0];
  return html`<h1>Employees</h1><p className="sub">${staffCount()} employees · payroll ${fmt(payrollOf())}/month. You alone can personally manage 5 properties.</p>
    <div className="card" style=${{ marginBottom: 14 }}><div className="between"><b>Management capacity</b><span className="mono">${n} / ${fx.cap} properties</span></div>
      <div className="bar2" style=${{ marginTop: 8 }}><i style=${{ width: Math.min(100, n / fx.cap * 100) + '%', background: fx.over > 0 ? '#ff5d6c' : '#3ddc84' }}></i></div>
      <div className="mute" style=${{ fontSize: 12, marginTop: 8 }}>${fx.over > 0 ? `⚠ Overloaded by ${pct(fx.over, 0)} — occupancy −${pct(.12 * fx.over, 0)}, expenses +${pct(.15 * fx.over, 0)}. Hire property managers.` : 'Fully staffed.'} Maintenance coverage: ${pct(fx.cov, 0)} · Concurrent developments: ${fx.projects}</div></div>
    <div className="grid" style=${{ gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))' }}>
      ${Object.entries(ROLES).map(([k, r]) => html`<div className="card" key=${k}>
        <div className="row"><span style=${{ fontSize: 26 }}>${r.icon}</span><div style=${{ flex: 1 }}><b style=${{ fontSize: 15 }}>${r.name}</b><div className="mute mono" style=${{ fontSize: 12 }}>${fmt(r.sal * G.cpi)}/mo each</div></div><b className="mono" style=${{ fontSize: 26 }}>${G.staff[k]}</b></div>
        <p className="mute" style=${{ fontSize: 12.5, lineHeight: 1.45 }}>${r.desc}</p>
        <div className="row"><button className="btn sm red" disabled=${!G.staff[k]} onClick=${() => doFire(k)}>Let go</button><button className="btn sm pri" style=${{ flex: 1 }} disabled=${G.staff[k] >= r.max} onClick=${() => { const res = doHire(k); if (res.ok) UI.h.toast(`Hired a ${r.name}.`, 'good'); }}>Hire ${G.staff[k] >= r.max ? '(max)' : ''}</button></div>
      </div>`)}
    </div>`;
}

/* ============================================================
   COMPETITORS
   ============================================================ */
function Competitors() {
  const series = [{ data: G.hist[0], color: '#f5b942', w: 2.6 }, ...RIVALS.map(r => ({ data: G.hist[r.id], color: r.color, w: 1.5 }))];
  return html`<h1>Competitors</h1><p className="sub">Five dynasties racing you to become the wealthiest real estate investor in America.</p>
    <div className="grid" style=${{ gridTemplateColumns: 'minmax(0,1.3fr) minmax(0,1fr)' }}>
      <div className="card"><h3>Net worth race</h3><${LineChart} series=${series} height=${260} /></div>
      <div className="card"><h3>Rankings</h3><${Leader} /></div>
    </div>
    <div className="grid" style=${{ gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', marginTop: 14 }}>
      ${RIVALS.map(r => html`<div className="card" key=${r.id} style=${{ borderTop: '3px solid ' + r.color }}>
        <div className="between"><div><b style=${{ fontSize: 15 }}>${r.firm}</b><div className="mute" style=${{ fontSize: 12 }}>${r.name} · ${RANKS[rankOf(ST.nw[r.id])].n}</div></div><b className="mono">${fmt(ST.nw[r.id])}</b></div>
        <p className="mute" style=${{ fontSize: 12.5 }}>${r.bio}</p>
        <div className="kv"><div><span>Properties</span><b>${ST.cnt[r.id]}</b></div><div><span>Cities</span><b>${ST.cities[r.id]}</b></div><div><span>Debt</span><b>${fmt(ST.debt[r.id])}</b></div><div><span>Status</span><b className=${G.struggle[r.id] > 0 ? 'neg' : 'pos'}>${G.struggle[r.id] > 0 ? 'Distressed' : 'Healthy'}</b></div></div>
      </div>`)}
    </div>
    <div className="grid" style=${{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', marginTop: 14 }}>
      <div className="card"><h3>Recent moves</h3><div className="list scroll" style=${{ maxHeight: 320 }}>${G.rmoves.slice(0, 30).map((m, i) => html`<div className="li" key=${i}><span className="dot" style=${{ background: ownerColor(m.o) }}></span><span style=${{ fontSize: 12.5, flex: 1 }}><b>${RIVALS[m.o - 1].firm}</b> ${m.text}</span><span className="mono mute" style=${{ fontSize: 11 }}>${dateStr(m.d).slice(0, 6)}</span></div>`)}${!G.rmoves.length && html`<p className="mute">Quiet so far.</p>`}</div></div>
      <div className="card scroll" style=${{ overflowX: 'auto' }}><h3>Market share by city</h3><table className="t"><thead><tr><th>City</th>${[0, ...RIVALS.map(r => r.id)].map(o => html`<th key=${o} className="n"><span className="dot" style=${{ background: ownerColor(o) }}></span></th>`)}</tr></thead>
        <tbody>${CITIES.map(c => html`<tr key=${c.id}><td>${c.name}</td>${[0, ...RIVALS.map(r => r.id)].map(o => { const s = share(o, c.id); return html`<td key=${o} className="n" style=${{ color: s > 0 ? ownerColor(o) : '#3a4655' }}>${s > 0 ? pct(s, 1) : '·'}</td>`; })}</tr>`)}</tbody></table></div>
    </div>`;
}

/* ============================================================
   ACHIEVEMENTS
   ============================================================ */
function Achievements() {
  const got = ACH.filter(a => G.ach[a[0]]).length; const hall = getHall();
  return html`<h1>Achievements & Career</h1><p className="sub">${got} of ${ACH.length} unlocked</p>
    <div className="bar2" style=${{ marginBottom: 16, height: 8 }}><i style=${{ width: got / ACH.length * 100 + '%', background: 'linear-gradient(90deg,#b48cff,#f5b942)' }}></i></div>
    <${TrophyRoom} />
    <div className="achs" style=${{ marginTop: 16 }}>${ACH.map(([id, name, desc]) => html`<div key=${id} className=${'ach ' + (G.ach[id] ? 'on' : '')}><div className="ic">${id.startsWith('rank') ? '🎖' : id.startsWith('nw') ? '💰' : id.startsWith('t_') ? '🏢' : id.startsWith('c') && /^c\d/.test(id) ? '🗺' : id.startsWith('p') && /^p\d/.test(id) ? '🏘' : '🏆'}</div>
      <div><b>${name}</b><small>${G.ach[id] ? 'Unlocked ' + dateStr(G.ach[id] - 1) : desc}</small></div></div>`)}</div>
    <div className="grid" style=${{ gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)', marginTop: 16 }}>
      <div className="card"><h3>Career history</h3><div className="timeline scroll" style=${{ maxHeight: 420 }}>${G.career.map((e, i) => html`<div className="ev" key=${i}><span className="d">${dateStr(e.d)}</span><span style=${{ color: e.kind === 'gold' ? '#ffe2a1' : e.kind === 'bad' ? '#ffb3ba' : e.kind === 'ach' ? '#d6c5ff' : '' }}>${e.text}</span></div>`)}</div></div>
      <div className="card"><h3>Hall of fame</h3>${hall.length ? html`<div className="list">${hall.map((h, i) => html`<div className="li" key=${i}><b className="mono">#${i + 1}</b><div style=${{ flex: 1 }}><b>${h.name}</b><div className="mute" style=${{ fontSize: 12 }}>${h.rank} · ${h.years} yrs</div></div><b className="mono gold">${fmt(h.peak)}</b></div>`)}</div>` : html`<p className="mute">Finished empires are recorded here when you start a new game.</p>`}</div>
    </div>`;
}

/* ============================================================
   PROPERTY DRAWER
   ============================================================ */
function ImprovePanel({ p }) {
  const fx = staffFx(); const v = value(p);
  if (p.reno) {
    const tot = p.reno.total || (p.reno.up ? (p.units > 40 ? 6 : 4) : (p.units > 40 ? 3 : 2)); const done = clamp(1 - p.reno.m / tot, 0, 1);
    const tier2 = p.reno.up ? Math.min(2, p.tier + 1) : p.tier;
    const after = value(Object.assign({}, p, { cond: 100, tier: tier2 }));
    return html`<div className="improve active">
      <div className="between"><b>${p.reno.up ? `⬆ Upgrading to Class ${'CBA'[tier2]}` : '🛠 Renovating'}</b><span className="mono">${p.reno.m} mo left</span></div>
      <div className="timeline">${Array.from({ length: tot }, (_, i) => html`<i key=${i} className=${i < tot - p.reno.m ? 'done' : i === tot - p.reno.m ? 'now' : ''}></i>`)}</div>
      <div className="ba"><div><label>Today</label><b>${fmt(v)}</b><small>Class ${'CBA'[p.tier]} · ${Math.round(p.cond)}%</small></div><div className="arrow">→</div><div><label>On completion</label><b className="pos">${fmt(after)}</b><small>Class ${'CBA'[tier2]} · 100%</small></div></div>
      <div className="mute" style=${{ fontSize: 11.5 }}>Crews on site: occupancy runs ~38% lower until the work finishes. Paid: ${fmt(p.reno.cost || 0)}.</div></div>`;
  }
  const opts = [];
  if (p.cond < 97) opts.push({ up: false, t: 'Renovate', cost: renoCost(p, fx), mo: p.units > 40 ? 3 : 2, cond: 100, tier: p.tier });
  if (p.tier < 2 && p.type !== 'stadium') opts.push({ up: true, t: `Upgrade to Class ${'CBA'[p.tier + 1]}`, cost: upgradeCost(p, fx), mo: p.units > 40 ? 6 : 4, cond: 100, tier: p.tier + 1 });
  if (!opts.length && p.type === 'stadium') return html`<div className="improve"><b>🎨 Improve it your way</b><div className="mute" style=${{ fontSize: 12 }}>Stadiums grow through Customize stadium — seats, suites, roof, scoreboard, plaza. Each option adds game-day revenue.</div></div>`;
  if (!opts.length) return html`<div className="improve"><b>✨ Fully improved</b><div className="mute" style=${{ fontSize: 12 }}>Class A at full condition — top of the market.</div></div>`;
  return html`<div><div className="section-t" style=${{ marginBottom: 8 }}>Improve</div><div className="improves">${opts.map(o => {
    const after = value(Object.assign({}, p, { cond: o.cond, tier: o.tier })); const gain = after - v;
    const rentD = grossAt(p, o.cond, o.tier, p.rl) - grossAt(p, p.cond, p.tier, p.rl); const roc = gain / Math.max(1, o.cost);
    const can = o.cost <= G.cash[0];
    return html`<div key=${o.t} className="improve">
      <div className="between"><b>${o.up ? '⬆' : '🛠'} ${o.t}</b><span className=${'pill ' + (roc > 1.15 ? 'bargain' : roc > .9 ? 'fair' : 'over')}>${roc > 1.15 ? 'GOOD BET' : roc > .9 ? 'BREAK-EVEN' : 'POOR RETURN'}</span></div>
      <div className="ba"><div><label>Class · cond.</label><b>${'CBA'[p.tier]} · ${Math.round(p.cond)}%</b></div><div className="arrow">→</div><div><label>After</label><b className="pos">${'CBA'[o.tier]} · ${o.cond}%</b></div></div>
      <div className="hkv"><span>Cost</span><b>${fmt(o.cost)}</b><span>Time</span><b>${o.mo} mo</b><span>Rent</span><b className="pos">+${fmt(rentD)}/mo</b><span>Value</span><b className=${gain >= o.cost ? 'pos' : 'neg'}>+${fmt(gain)}</b><span>Value per $1</span><b>${fmtX(roc)}</b></div>
      <button className=${'btn ' + (o.up ? 'pri' : '') + ' block'} disabled=${!can} onClick=${() => { const r = doRenovate(p.id, o.up); if (r.ok === false) UI.h.toast(r.msg || 'Not possible', 'bad'); }}>${can ? `Start · ${fmt(o.cost)}` : `Need ${fmt(o.cost - G.cash[0])} more`}</button></div>`; })}</div></div>`;
}
function ReturnsPanel({ p }) {
  const r = propReturns(p); if (!r) return null;
  return html`<div><div className="section-t" style=${{ marginBottom: 8 }}>Your returns on this property</div>
    <div className="returns"><div className="rbig"><label>Equity multiple</label><b className=${r.mult >= 1 ? 'pos' : 'neg'}>${r.tiny ? '∞' : fmtX(r.mult)}</b><small>${r.tiny ? 'others paid nearly all of it' : r.yrs >= 1 ? pct(r.ann) + '/yr annualized' : 'first year'}</small></div>
      <div className="rspark"><label>Value · ${(p.vh || []).length} mo</label><${Spark} data=${p.vh} w=${150} h=${42} /></div></div>
    <div className="kv" style=${{ marginTop: 8 }}><div><span>Cash you put in</span><b>${fmt(r.inv)}</b></div><div><span>Cash taken out</span><b className="pos">${fmt(r.out)}</b></div>
      <div><span>Equity today</span><b className="gold">${fmt(r.eq)}</b></div><div><span>Total profit</span><b className=${r.profit >= 0 ? 'pos' : 'neg'}>${fmt(r.profit)}</b></div></div></div>`;
}
function RentRoll({ p }) {
  const w = walt(p); const ls = leasedShare(p);
  return html`<div><div className="section-t between" style=${{ marginBottom: 8 }}><span>Rent roll</span><span className="mute" style=${{ textTransform: 'none', letterSpacing: 0 }}>${pct(ls, 0)} leased · WALT ${w.toFixed(1)} yrs</span></div>
    <div className="rentroll">${p.leases.map((l, i) => { const mk = marketTrancheRent(p, l.sh, 1); const mtm = l.on ? l.rent / mk - 1 : 0; const left = l.exp - G.t;
      return html`<div key=${i} className=${'rr ' + (l.on ? '' : 'vac')}>
        <div className="rrbar" style=${{ width: l.sh * 100 + '%' }}></div>
        <div style=${{ flex: 1, minWidth: 0 }}><b>${l.on ? l.name : 'Vacant'}</b><div className="mute" style=${{ fontSize: 11 }}>${pct(l.sh, 0)} of building · ${i === 0 ? 'anchor' : 'in-line'}</div></div>
        <div style=${{ textAlign: 'right' }}>${l.on ? html`<b className="mono">${fmt(l.rent)}/mo</b><div style=${{ fontSize: 11 }} className=${left <= 6 ? 'neg' : 'mute'}>${left <= 0 ? 'expiring' : left < 12 ? left + ' mo left' : (left / 12).toFixed(1) + ' yrs left'} · <span className=${mtm >= 0 ? 'pos' : 'neg'}>${mtm >= 0 ? '+' : ''}${pct(mtm, 0)} vs mkt</span></div>`
          : html`<b className="mono mute">${fmt(mk)}/mo mkt</b><div className="mute" style=${{ fontSize: 11 }}>leasing up…</div>`}</div></div>`; })}</div></div>`;
}
const SPORTS = [['baseball', '⚾ Baseball'], ['football', '🏈 Football'], ['soccer', '⚽ Soccer'], ['arena', '🏀 Arena']];
const TEAM_COLORS = ['#0b2a5b', '#1f4e9c', '#7a1f2b', '#c0392b', '#14532d', '#16a34a', '#4c1d95', '#111827', '#f97316', '#e8b923', '#f2f2f2', '#0e7490'];
function StadiumCard({ p, mine }) {
  const st = p.st; const f = fin(p, mine ? staffFx() : NEUTRAL_FX);
  return html`<div className="stadcard" style=${{ background: `linear-gradient(135deg, ${st.c1}, ${shade(st.c1, -.45)})`, borderColor: st.c2 }}>
    <div className="between"><div><div style=${{ fontSize: 10.5, letterSpacing: '.14em', opacity: .8 }}>${SPORTS.find(x => x[0] === st.sport)[1].toUpperCase()} · ${st.seats}K SEATS</div><b style=${{ fontFamily: 'var(--display)', fontSize: 19, color: '#fff' }}>${st.name}</b>${st.home && html`<div style=${{ fontSize: 11.5, opacity: .85, marginTop: 2 }}>Home of the ${st.home}</div>`}</div>
      <span style=${{ width: 30, height: 30, borderRadius: 8, background: st.c2, display: 'inline-block', boxShadow: '0 0 0 2px rgba(255,255,255,.4)' }}></span></div>
    <div style=${{ fontSize: 12, marginTop: 4, color: '#fff', opacity: .9 }}>${p.owner === 0 ? '🔑 Owned by you' : '🏛 Owned by ' + venueOwner(p)[1]}${p.st.nr ? ' · naming-rights deal' : ''}</div>
    <div className="row" style=${{ gap: 14, marginTop: 8, fontSize: 12.5, color: '#fff' }}><span>Game-day revenue <b className="mono">${fmt(f.rev)}</b>/mo</span><span>NOI <b className="mono">${fmt(f.noi)}</b>/mo</span></div>
    ${canControl(p) ? html`<button className="btn sm" style=${{ marginTop: 10, background: 'rgba(0,0,0,.35)', borderColor: 'rgba(255,255,255,.3)', color: '#fff' }} onClick=${() => UI.h.dlg({ kind: 'propose', pid: p.id, customize: true })}>${p.owner === 0 ? '🎨 Customize stadium' : '🎨 Renovate, rename & expand (your team\'s home)'}</button>` : html`<div style=${{ fontSize: 11.5, marginTop: 8, opacity: .85, color: '#fff' }}>${venueOfProp(p) && venueOfProp(p).partner ? `You own ${Math.round(venueOfProp(p).partner.stake * 100)}% as development partner` : 'City-owned landmark · not for sale'}</div>`}
    ${p.owner !== 0 && controlTeam(p) && html`<button className="btn sm" style=${{ marginTop: 8, marginRight: 6, background: 'rgba(0,0,0,.35)', borderColor: 'rgba(255,255,255,.3)', color: '#fff' }} disabled=${stadiumBuyPrice(p) > G.cash[0]} onClick=${() => { const r = doBuyStadium(p.id); if (r.ok === false) UI.h.toast(r.msg, 'bad'); rerender(true); }}>🔑 Buy it from the city · ${fmt(stadiumBuyPrice(p))}</button>`}
    ${venueOfProp(p) && html`<button className="btn sm" style=${{ marginTop: 8, background: 'rgba(0,0,0,.35)', borderColor: 'rgba(255,255,255,.3)', color: '#fff' }} onClick=${() => UI.h.dlg({ kind: 'project', prid: venueOfProp(p).id })}>🏟 Venue history & stake</button>`}</div>`;
}
function Vital({ label, children, sub }) { return html`<div className="vital"><label>${label}</label><div className="vv">${children}</div>${sub && html`<small>${sub}</small>`}</div>`; }
function Drawer({ p, onClose }) {
  const fx = staffFx(); const mine = p.owner === 0; const v = value(p); const f = fin(p, mine ? fx : NEUTRAL_FX);
  const blk = canBuyHere(p); const analyst = G.staff.analyst > 0; const [rk, rc] = riskOf(p); const ap = apprec12(p);
  const isLand = p.type === 'land' && !p.build; const bldg = !isLand && !p.build;
  const cxS = typeof stadOf === 'function' ? stadOf(p) : null; const lotOf = cxS && cxS !== p ? cxS : null; const isStad = p.type === 'stadium';
  const renoUp = bldg ? Math.max(0, value(Object.assign({}, p, { cond: 100 })) - v) : 0;
  const upUp = bldg && p.tier < 2 ? Math.max(0, value(Object.assign({}, p, { cond: 100, tier: p.tier + 1 })) - v) : 0;
  const d = (k, n) => UI.h.dlg(Object.assign({ kind: k, pid: p.id }, n || {}));
  const bal = p.loan ? p.loan.bal : 0; const price = p.neg ? p.neg.price : p.ask;
  const shownV = analyst || mine ? fmt(v) : '~' + fmt(Math.round(v * (.9 + (p.id % 7) * .03) / 1000) * 1000);
  return html`<div className="drawer">
    <div className="dhead">
      <img src=${thumb(p)} />
      <div style=${{ flex: 1, minWidth: 0 }}>
        <div className="row" style=${{ gap: 6, flexWrap: 'wrap' }}><span className="pill" style=${{ color: ownerColor(p.owner) }}>● ${p.landmark && p.owner < 0 ? (p.st && p.st.home ? p.st.home : 'City of ' + CITY[p.c].name) : ownerName(p.owner)}</span>${dealPill(p, analyst)}</div>
        <h2>${propName(p)}${p.build ? ' 🏗' : ''}</h2><div className="mute" style=${{ fontSize: 12.5 }}>${addr(p)} · ${hoodName(p)}, ${CITY[p.c].name}</div>
      </div>
      <button className="x" onClick=${onClose} title="Close (Esc)">×</button>
    </div>
    <div className="vitals">
      ${bldg ? html`
        <${Vital} label="Condition" sub=${p.cond < 45 ? 'Needs work' : p.cond < 70 ? 'Wearing' : 'Good'}><span className=${'mono ' + (p.cond < 45 ? 'neg' : '')}>${Math.round(p.cond)}%</span><${CondBar} v=${p.cond} w=${'100%'} /><//>
        <${Vital} label="Occupancy" sub=${p.units + ' ' + TYPES[p.type].un}><span className="mono">${pct(p.occ, 0)}</span><${CondBar} v=${p.occ * 100} w=${'100%'} /><//>
        <${Vital} label="Class" sub=${(p.type === 'stadium' || isComplexLot(p)) ? (p.type === 'stadium' ? 'Customize to improve' : 'Stadium parking') : p.tier < 2 ? 'Upgrade +' + fmt(upUp) : 'Top tier'}><span className="mono">${'CBA'[p.tier]}</span><//>` : html`
        <${Vital} label="Land value"><span className="mono">${fmt(landVal(p))}</span><//>
        <${Vital} label="Desirability"><span>${'★'.repeat(Math.max(1, Math.round(desOf(p) * 5)))}</span><//>
        <${Vital} label=${p.build ? 'Construction' : 'Holding cost'} sub=${p.build ? (p.build.total - p.build.m) + ' mo left' : 'per month'}><span className="mono">${p.build ? pct(p.build.m / p.build.total, 0) : fmt(-f.tax)}</span><//>`}
      <${Vital} label=${p.forSale && p.owner < 0 ? 'Asking' : 'Value'} sub=${p.forSale && p.owner < 0 ? 'value ' + shownV : 'Apprec. ' + pct(ap)}><span className="mono gold">${p.forSale && p.owner < 0 ? fmt(p.ask) : shownV}</span><//>
      <${Vital} label="Cash flow /mo" sub=${'NOI ' + fmt(f.noi)}><span className=${'mono ' + (f.cf >= 0 ? 'pos' : 'neg')}>${fmt(f.cf)}</span><//>
      <${Vital} label=${mine ? 'LTV' : 'Risk'} sub=${mine ? (p.loan ? fmt(bal) + ' @ ' + p.loan.rate.toFixed(2) + '%' : 'Free & clear') : ''}><span className="mono" style=${!mine ? { color: rc } : null}>${mine ? pct(bal / Math.max(1, v), 0) : rk}</span><//>
    </div>
    <div className="dbody scroll">
      ${p.build && html`<div className="note">🏗 ${TYPES[p.build.type].name} · ${p.build.units} ${TYPES[p.build.type].un} · ${p.build.total - p.build.m} months left · budget ${fmt(p.build.cost)}</div>`}
      ${lotOf && html`<div className="note row" style=${{ justifyContent: 'space-between', gap: 8 }}><span>🅿️ Part of the ${lotOf.st ? lotOf.st.name : 'stadium'} complex — it's sold, financed and renovated with the stadium.</span><button className="btn sm" onClick=${() => BUS.emit({ type: 'select', id: lotOf.id })}>🏟 Open stadium</button></div>`}
      ${mine && bldg && !lotOf && html`<${ImprovePanel} p=${p} />`}
      ${mine && html`<${ReturnsPanel} p=${p} />`}
      ${(() => { const nb = projBonus(p.c, p.x, p.y); const near = (G.projects || []).filter(pr => pr.c === p.c && Math.hypot(pr.x - p.x, pr.y - p.y) <= pr.r && (projStatus(pr) !== 'rumor' || G.staff.analyst));
        return near.length ? html`<div className=${nb >= 0 ? 'note' : 'warn'}>${near.map(pr => html`<div key=${pr.id}>${pr.icon} <b>${pr.name}</b> — ${projStatus(pr) === 'rumor' ? 'rumored' : projStatus(pr) === 'building' ? `opens in ${pr.done - G.t} mo` : 'open'}. ${pr.boost > 0 ? 'Lifting values here.' : 'Dragging values down.'}</div>`)}</div>` : null; })()}
      ${p.neg && html`<div className="note">🤝 Offer accepted at <b>${fmt(p.neg.price)}</b> — close within ${p.neg.until - G.day} days.</div>`}
      ${blk && !mine && html`<div className="warn">🔒 ${blk}</div>`}
      ${p.leases && html`<${RentRoll} p=${p} />`}
      ${p.type === 'stadium' && p.st && html`<${StadiumCard} p=${p} mine=${mine} />`}
      ${mine && bldg && p.type !== 'stadium' && p.type !== 'parking' && html`<div><div className="section-t" style=${{ marginBottom: 8 }}>${p.leases ? 'Leasing stance' : 'Rent strategy'}</div><div className="seg">${(p.leases ? [[.9, 'Retain · −10%'], [1, 'Market'], [1.12, 'Push · +12%']] : [[.9, 'Low · fill units'], [1, 'Market'], [1.12, 'Premium']]).map(([rl, n]) => html`<button key=${rl} className=${p.rl === rl ? 'on' : ''} onClick=${() => doRent(p.id, rl)} style=${{ flex: 1 }}>${n}</button>`)}</div>
        ${p.leases && html`<div className="mute" style=${{ fontSize: 11.5, marginTop: 6 }}>Applies to renewals and new leases. Retain keeps tenants; Push earns more but more of them walk.</div>`}</div>`}
      ${mine && !p.build && !lotOf && !isStad && G.rank >= 2 && assemblyOptions(p).length > 0 && html`<div className="note row" style=${{ justifyContent: 'space-between' }}><span>🧩 You own a full 2×2 block here. Combine it into one big development site.</span><button className="btn sm pri" onClick=${() => d('assemble')}>Assemble</button></div>`}
      ${bldg && html`<div><div className="section-t" style=${{ marginBottom: 8 }}>Monthly operations</div><div className="kv">
        <div><span>Revenue</span><b>${fmt(f.rev)}</b></div><div><span>Operating exp.</span><b>${fmt(-f.opex)}</b></div>
        <div><span>Property tax</span><b>${fmt(-f.tax)}</b></div><div><span>Debt service</span><b>${fmt(-f.debt)}</b></div>
        <div><span>Cap rate</span><b>${pct(f.noi * 12 / (p.forSale && p.owner < 0 ? p.ask : v))}</b></div><div><span>Cash-on-cash</span><b>${mine ? pct(f.cf * 12 / Math.max(1, v - bal)) : '—'}</b></div></div></div>`}
      <div><div className="section-t" style=${{ marginBottom: 8 }}>Value</div><div className="kv">
        <div><span>${mine ? 'Purchase price' : 'Last sale'}</span><b>${p.basis ? fmt(p.basis) : '—'}</b></div><div><span>Risk</span><b style=${{ color: rc }}>${rk}</b></div>
        ${bldg && html`<div><span>Renovation upside</span><b className="pos">+${fmt(renoUp)}</b></div>`}${bldg && p.type !== 'stadium' && !isComplexLot(p) && html`<div><span>Upgrade upside</span><b className="pos">${p.tier < 2 ? '+' + fmt(upUp) : '—'}</b></div>`}
        ${mine && html`<div><span>Gain vs. cost</span><b className=${v - p.basis >= 0 ? 'pos' : 'neg'}>${fmt(v - p.basis)}</b></div>`}${mine && html`<div><span>Equity</span><b className="gold">${fmt(v - bal)}</b></div>`}</div></div>
      ${mine && p.loan && html`<div><div className="section-t" style=${{ marginBottom: 8 }}>Mortgage</div><div className="kv"><div><span>Product</span><b>${p.loan.kind === 'constr' ? 'Construction' : LOANS[p.loan.kind].name}</b></div><div><span>Payment</span><b>${fmt(loanPmt(p))}</b></div><div><span>Max cash-out</span><b className="pos">${fmt(Math.max(0, maxLoan(p, v, 'fixed30', 0, true).amt - bal))}</b></div><div><span>Months left</span><b>${p.loan.term}</b></div></div></div>`}
    </div>
    <div className="dfoot">
      ${!mine && p.owner < 0 && (p.forSale || p.neg) && html`<button className="btn pri wide" disabled=${!!blk} onClick=${() => d('buy', { price })}>Buy for ${fmt(price)}</button>`}
      ${!mine && p.owner > 0 && p.neg && html`<button className="btn pri wide" disabled=${!!blk} onClick=${() => d('buy', { price: p.neg.price })}>Close at ${fmt(p.neg.price)}</button>`}
      ${!mine && !p.neg && !p.build && html`<button className=${'btn ' + (p.forSale ? '' : 'wide')} disabled=${!!blk} onClick=${() => d('offer')}>${p.owner > 0 ? 'Takeover offer' : p.forSale ? 'Offer below ask' : 'Make an offer'}</button>`}
      ${mine && isLand && html`<button className="btn pri" onClick=${() => d('build')}>🏗 Develop</button>`}
      ${mine && !p.build && !lotOf && html`<button className="btn" onClick=${() => d('refi')}>🏦 Refinance</button>`}
      ${mine && p.loan && !p.build && html`<button className="btn" onClick=${() => d('paydown')}>Pay down</button>`}
      ${mine && bldg && !lotOf && !isStad && G.rank >= 2 && html`<button className="btn" onClick=${() => d('demo')}>🧨 Demolish</button>`}
      ${mine && !p.build && G.rank >= 1 && p.type !== 'stadium' && p.type !== 'parking' && html`<button className="btn" onClick=${() => d('propose')}>🏛 Pitch a project</button>`}
      ${mine && !p.build && !lotOf && html`<button className="btn red" onClick=${() => d('sell')}>${isStad ? 'Sell to the city' : 'Sell'}</button>`}
      <button className="btn ghost" onClick=${() => { UI.h.go('map'); setTimeout(() => { if (CityView.cv) { CityView.setCity(p.c, true); CityView.centerOn(p.x, p.y); CityView.tgt.z = Math.max(CityView.tgt.z, 1.1); } else G.view = p.c; }, 30); }}>📍 Map</button>
    </div></div>`;
}

/* ============================================================
   DIALOGS
   ============================================================ */
function Modal({ children, close, wide }) {
  return html`<div className="modal" onMouseDown=${e => { if (e.target === e.currentTarget && close) close(); }}><div className=${'mcard ' + (wide ? 'wide' : '')}>${children}</div></div>`;
}
function Dialog({ d, close }) {
  const p = G.props[d.pid];
  const done = (res, keep) => { if (res && res.ok === false) { UI.h.toast(res.msg || 'Not possible.', 'bad'); return; } if (keep) rerender(true); else close(); };
  const C = { assemble: AssembleDlg, propose: ProposeDlg, project: ProjectDlg, bulkrefi: BulkRefiDlg, vdesign: VenueDesigner, team: TeamDlg, teamexp: ExpDlg, buy: BuyDlg, offer: OfferDlg, refi: RefiDlg, paydown: PaydownDlg, sell: SellDlg, reno: RenoDlg, build: BuildDlg, demo: DemoDlg }[d.kind];
  return html`<${Modal} close=${close} wide=${d.kind === 'build' || d.kind === 'bulkrefi' || d.kind === 'propose' || d.kind === 'vdesign'}><${C} p=${p} d=${d} close=${close} done=${done} /><//>`;
}
function BulkRefiDlg({ d, close }) {
  const [kind, setKind] = useState('fixed30'); const [cap, setCap] = useState(.85);
  const plans = d.ids.map(id => refiPlan(G.props[id], kind, cap)).filter(x => x && x.net > 1000).sort((a, b) => b.net - a.net);
  const t = plans.reduce((s, x) => ({ net: s.net + x.net, fee: s.fee + x.fee, dp: s.dp + x.pmt - x.oldPmt, amt: s.amt + x.amt }), { net: 0, fee: 0, dp: 0, amt: 0 });
  const ms = monthlySummary(); const newFcf = ms.fcf - t.dp; const newDebt = ST.debt[0] + plans.reduce((s, x) => s + x.amt - x.cur, 0);
  const done = () => { const r = doBulkRefi(plans.map(x => x.p.id), kind, cap); UI.h.toast(`⚡ Refinanced ${r.n} properties — ${fmt(r.cash)} cash out.`, 'good'); close(); };
  return html`<h2>⚡ Max leverage</h2><p className="sub">Cash-out refinance ${d.ids.length} propert${d.ids.length === 1 ? 'y' : 'ies'} up to the most the bank will lend (LTV and 1.15x income coverage limits). 1% fee per loan.</p>
    <${LoanPicker} kind=${kind} setKind=${setKind} />
    <div className="between" style=${{ margin: '14px 0 4px' }}><b>Leverage cap: ${pct(cap, 0)} LTV</b><span className="mute" style=${{ fontSize: 12 }}>Banks still cap each loan at their own max</span></div>
    <input type="range" className="slider" min="40" max="85" value=${Math.round(cap * 100)} onInput=${e => setCap(+e.target.value / 100)} />
    <div className="kgrid" style=${{ gridTemplateColumns: 'repeat(4,minmax(0,1fr))', margin: '12px 0' }}>
      <div className="card stat"><label>Cash out</label><b className="pos">${fmt(t.net)}</b></div>
      <div className="card stat"><label>Payments</label><b className="neg">+${fmt(t.dp)}/mo</b></div>
      <div className="card stat"><label>New FCF</label><b className=${newFcf >= 0 ? 'pos' : 'neg'}>${fmt(newFcf)}/mo</b></div>
      <div className="card stat"><label>Portfolio LTV</label><b>${ST.assets[0] ? pct(newDebt / ST.assets[0], 0) : '—'}</b></div>
    </div>
    ${newFcf < 0 && html`<div className="warn" style=${{ marginBottom: 10 }}>This puts your monthly cash flow negative. One bad month and you're overdrawn — keep a cash cushion.</div>`}
    ${plans.length ? html`<div className="scroll" style=${{ maxHeight: 260, overflow: 'auto', border: '1px solid var(--line)', borderRadius: 10 }}><table className="t"><thead><tr><th>Property</th><th className="n">Value</th><th className="n">Current</th><th className="n">New loan</th><th className="n">Cash out</th><th className="n">Payment</th></tr></thead><tbody>
      ${plans.map(x => html`<tr key=${x.p.id}><td><b>${propName(x.p)}</b><div className="mute" style=${{ fontSize: 11 }}>${addr(x.p)}, ${CITY[x.p.c].name}${x.capped ? ' · DSCR-limited' : ''}</div></td><td className="n">${fmt(x.v)}</td><td className="n">${fmt(x.cur)}</td><td className="n">${fmt(x.amt)}</td><td className="n pos">${fmt(x.net)}</td><td className="n">${fmt(x.oldPmt)} → ${fmt(x.pmt)}</td></tr>`)}
    </tbody></table></div>` : html`<div className="note">Nothing to pull — these properties are already at or above the bank's limit. Let them appreciate, renovate, or raise rents first.</div>`}
    <div className="foot"><button className="btn" onClick=${close}>Cancel</button><button className="btn pri" disabled=${!plans.length} onClick=${done}>Refinance ${plans.length} · take ${fmt(t.net)}</button></div>`;
}
function LoanPicker({ kind, setKind }) {
  return html`<div className="lopts">${Object.entries(LOANS).map(([k, L]) => html`<button key=${k} className=${'lopt ' + (kind === k ? 'on' : '')} onClick=${() => setKind(k)}><b>${L.name} · ${loanRate(k, 0).toFixed(2)}%</b><span>${L.desc}</span></button>`)}</div>`;
}
function BuyDlg({ p, d, close, done }) {
  const price = d.price; const [kind, setKind] = useState('fixed30');
  const ml = maxLoan(p, price, kind, 0); const md = Math.max(minDown(p), 1 - ml.amt / price);
  const [down, setDown] = useState(Math.min(1, Math.max(md, .2)));
  const dn = Math.max(down, md);
  const { loan, close: cc, cashNeeded } = buyCost(p, price, dn);
  const L = LOANS[kind]; const rate = loanRate(kind, 0); const pmt = loan > 0 ? (L.io ? loan * rate / 1200 : amort(loan, rate, L.term)) : 0;
  const e = dealEst(p, price); const cf = e.noi - pmt; const ok = cashNeeded <= G.cash[0] && !canBuyHere(p);
  return html`<h2>Buy ${TYPES[p.type].name}</h2><p className="sub">${addr(p)}, ${CITY[p.c].name} · price ${fmt(price, false)}</p>
    <div className="section-t" style=${{ marginBottom: 8 }}>Financing</div><${LoanPicker} kind=${kind} setKind=${setKind} />
    <div style=${{ margin: '16px 0 6px' }} className="between"><b>Down payment ${pct(dn, 0)}</b><span className="mono">${fmt(price * dn)}</span></div>
    <input type="range" className="slider" min=${Math.round(md * 100)} max="100" step="1" value=${Math.round(dn * 100)} onInput=${e => setDown(+e.target.value / 100)} />
    ${ml.dscrCapped && md > minDown(p) + .001 && html`<div className="warn" style=${{ marginTop: 8 }}>The bank caps this loan at ${fmt(ml.amt)} — the property's income only covers so much debt (1.15x DSCR). Fix it up or pick a cheaper loan.</div>`}
    <div className="kv" style=${{ marginTop: 12 }}>
      <div><span>Loan amount</span><b>${fmt(loan)}</b></div><div><span>Rate</span><b>${loan > 0 ? rate.toFixed(2) + '%' : '—'}</b></div>
      <div><span>Monthly payment</span><b>${fmt(pmt)}</b></div><div><span>Closing costs</span><b>${fmt(cc)}</b></div>
      <div><span>Est. NOI / mo</span><b>${fmt(e.noi)}</b></div><div><span>Est. cash flow / mo</span><b className=${cf >= 0 ? 'pos' : 'neg'}>${fmt(cf)}</b></div>
      <div><span>Cash to close</span><b>${fmt(cashNeeded)}</b></div><div><span>Cash after</span><b className=${G.cash[0] - cashNeeded < 0 ? 'neg' : ''}>${fmt(G.cash[0] - cashNeeded)}</b></div>
      <div><span>Cash-on-cash</span><b>${pct(cf * 12 / cashNeeded)}</b></div><div><span>DSCR</span><b>${pmt > 0 ? (e.noi / pmt).toFixed(2) + 'x' : '—'}</b></div>
    </div>
    ${cashNeeded > G.cash[0] && html`<div className="warn" style=${{ marginTop: 10 }}>You need ${fmt(cashNeeded - G.cash[0])} more cash. Refinance a property, sell something, or put less down.</div>`}
    <${Analyzer} p=${p} price=${price} down=${dn} kind=${kind} />
    <div className="foot"><button className="btn" onClick=${close}>Cancel</button><button className="btn pri" disabled=${!ok} onClick=${() => done(doBuy(p.id, price, dn, kind))}>Close the deal</button></div>`;
}
function Analyzer({ p, price, down, kind }) {
  const [open, setOpen] = useState(true);
  const a = proForma(p, price, down, kind);
  const grade = a.irr == null ? ['—', 'mute'] : a.irr > .2 ? ['A · Strong', 'pos'] : a.irr > .12 ? ['B · Solid', 'pos'] : a.irr > .06 ? ['C · Thin', 'gold'] : ['D · Pass', 'neg'];
  return html`<div className="analyzer">
    <button className="between block" onClick=${() => setOpen(!open)} style=${{ width: '100%' }}><b>📐 Deal analyzer — 5-year hold</b><span className=${'mono ' + grade[1]}>${grade[0]} ${open ? '▾' : '▸'}</span></button>
    ${open && html`<div>
      <div className="agrid">
        <div><label>IRR (5-yr)</label><b className=${a.irr > .12 ? 'pos' : a.irr > .06 ? 'gold' : 'neg'}>${fmtP(a.irr)}</b></div>
        <div><label>Equity multiple</label><b>${fmtX(a.mult)}</b></div>
        <div><label>Going-in cap</label><b>${p.type === 'land' ? '—' : pct(a.capIn)}</b></div>
        <div><label>Cash-on-cash yr 1</label><b className=${a.coc >= 0 ? 'pos' : 'neg'}>${pct(a.coc)}</b></div>
        <div><label>DSCR</label><b className=${a.dscr != null && a.dscr < 1.15 ? 'neg' : ''}>${fmtX(a.dscr)}</b></div>
        <div><label>Break-even occ.</label><b className=${a.breakEven > .9 ? 'neg' : ''}>${a.breakEven == null ? '—' : pct(a.breakEven, 0)}</b></div>
        <div><label>Gross rent multiplier</label><b>${a.grm == null ? '—' : a.grm.toFixed(1)}</b></div>
        <div><label>Price / ${TYPES[p.type].un.replace(/s$/, '')}</label><b>${a.ppu ? fmt(a.ppu) : '—'}</b></div>
      </div>
      ${p.type !== 'land' && html`<table className="t pf"><thead><tr><th>Year</th>${a.years.map(y => html`<th key=${y.y} className="n">${y.y}</th>`)}<th className="n">Exit</th></tr></thead><tbody>
        <tr><td>NOI</td>${a.years.map(y => html`<td key=${y.y} className="n">${fmt(y.noi)}</td>`)}<td className="n"></td></tr>
        <tr><td>Debt service</td>${a.years.map(y => html`<td key=${y.y} className="n">${fmt(-y.debt)}</td>`)}<td className="n"></td></tr>
        <tr><td>Cash flow</td>${a.years.map(y => html`<td key=${y.y} className=${'n ' + (y.cf >= 0 ? 'pos' : 'neg')}>${fmt(y.cf)}</td>`)}<td className="n pos">${fmt(a.sale)}</td></tr>
      </tbody></table>`}
      <div className="mute" style=${{ fontSize: 11 }}>Assumes ${pct(a.g)} annual rent & value growth for ${CITY[p.c].name}, expenses +2.5%/yr, exit at a cap rate 0.25% wider than today, ${pct(staffFx().comm, 1)} selling costs, loan balance ${fmt(a.bal5)} at exit. Doesn't include renovations or project upside.</div>
    </div>`}</div>`;
}
function ProposeDlg({ p, d, close, done }) {
  const cust = !!d.customize;
  const [kind, setKind] = useState(cust ? 'stadium' : 'stadium');
  const [name, setName] = useState(cust ? p.st.name : `${CITY[p.c].name} ${['Ballpark', 'Field', 'Stadium', 'Arena', 'Park'][p.id % 5]}`);
  const [sport, setSport] = useState(cust ? p.st.sport : 'baseball');
  const [c1, setC1] = useState(cust ? p.st.c1 : '#1f4e9c'); const [c2, setC2] = useState(cust ? p.st.c2 : '#e8b923');
  const [seats, setSeats] = useState(cust ? p.st.seats : 40);
  const [ds, setDs] = useState(cust ? (p.st.design || defaultDesign('', p.st.sport)) : defaultDesign('', 'baseball'));
  const [mon, setMon] = useState('statue'); const [monName, setMonName] = useState(`${G.name} Memorial`);
  const monUrl = useMemo(() => thumb({ id: 99999, c: p.c, x: 0, y: 0, type: 'monument', units: 0, v: .5, cond: 100, tier: 0, owner: -1, mon: { kind: mon }, forSale: false }), [mon]);
  const K = PROPOSALS[kind]; const site = kind === 'stadium' && !cust ? stadiumSite(p) : null;
  const buy = site ? siteBuyout(site) : 0; const cost = cust ? designUpgradeCost(p, ds) + seatCost(p, seats) : proposalCost(kind, p.c, seats) * (kind === 'stadium' ? designMults(ds).cost : 1) + buy; const odds = proposalOdds(kind, p.c);
  const preview = { id: p.id, c: p.c, x: 0, y: 0, type: 'stadium', units: seats, v: .5, cond: 100, tier: 0, owner: 0, st: { name, sport, c1, c2, seats }, forSale: false };
  const prevUrl = useMemo(() => stadiumPreview({ name, sport, c1, c2, seats, design: ds }, 380, 240), [sport, c1, c2, seats, JSON.stringify(ds)]);
  const estRev = grossAt(Object.assign({}, p, { type: 'stadium', units: seats, cond: 100, tier: 0, owner: 0 }), 100, 0, 1) * .9;
  const ownSt = cust && p.owner === 0; const renamed = cust && name.trim() && name.trim() !== p.st.name;
  const [askCity, setAskCity] = useState(false); const PD = cust && !ownSt ? publicDeal(p) : null;
  if (cust) return html`<h2>🎨 ${ownSt ? 'Customize' : 'Renovate'} ${p.st.name}</h2><p className="sub">${ownSt ? 'Rename it, repaint it, switch sports — free.' : `You run this building as owner of the ${controlTeam(p).name}.`} Building upgrades and extra seats are billed as a renovation. ${renamed ? '' : 'Rename it to sell the naming rights.'}</p>
    ${!ownSt && html`<div className="note" style=${{ marginBottom: 10 }}>🏛 Owned by the City of ${CITY[p.c].name} — your team is the tenant.</div>`}
    ${renamed && html`<div className="note" style=${{ marginBottom: 10 }}>🏷 Naming rights deal: <b className="gold">${fmt(namingDeal(Object.assign({}, p, { st: Object.assign({}, p.st, { seats }) })) * (ownSt ? 1 : .5))}/yr</b> to you for renaming it “${name.trim()}”${ownSt ? '' : ' (the city keeps the other half)'}.</div>`}
    <div className="between" style=${{ margin: '0 0 4px' }}><b>Capacity: ${seats},000 seats</b><span className="mono mute">${seats > p.st.seats ? '+' + fmt(seatCost(p, seats)) : 'expand only'}</span></div>
    <input type="range" className="slider" min=${p.st.seats} max="80" value=${seats} onInput=${e => setSeats(+e.target.value)} />
    <${StadiumEditor} name=${name} setName=${setName} sport=${sport} setSport=${setSport} c1=${c1} setC1=${setC1} c2=${c2} setC2=${setC2} prevUrl=${prevUrl} ds=${ds} setDs=${setDs} lockSport=${!ownSt} />
    <div className="foot"><button className="btn" onClick=${close}>Cancel</button>${PD && cost > 0 && html`<div className="seg" style=${{ marginRight: 'auto' }}><button className=${!askCity ? 'on' : ''} onClick=${() => setAskCity(false)}>You pay</button><button className=${askCity ? 'on' : ''} onClick=${() => setAskCity(true)}>Ask the city · ${Math.round(PD.share * 100)}% · ${pct(PD.odds, 0)} odds${PD.threat ? ' 🚚' : ''}</button></div>`}
    <button className="btn pri" disabled=${(askCity && PD ? cost * (1 - PD.share) : cost) > G.cash[0]} onClick=${() => done(doCustomizeStadium(p.id, { name: name.trim() || p.st.name, sport, c1, c2, design: ds, seats, publicAsk: askCity && !!PD }))}>${cost ? 'Renovate · ' + fmt(askCity && PD ? cost * (1 - PD.share) : cost) + (askCity && PD ? ' your share' : '') : 'Save'}</button></div>`;
  return html`<h2>🏛 Pitch a city project</h2><p className="sub">Put up the money, win the council vote, and the whole neighborhood around ${addr(p)} rises — including everything you own nearby.</p>
    <div className="bopts" style=${{ maxHeight: 'none' }}>${Object.values(PROPOSALS).map(o => html`<button key=${o.k} className=${'bopt ' + (kind === o.k ? 'on' : '')} onClick=${() => setKind(o.k)}><span style=${{ fontSize: 26 }}>${o.icon}</span><div><b style=${{ fontSize: 12.5 }}>${o.t}</b><small>${o.desc}</small></div></button>`)}</div>
    ${kind === 'stadium' && html`<div style=${{ marginTop: 14 }}><${StadiumEditor} name=${name} setName=${setName} sport=${sport} setSport=${setSport} c1=${c1} setC1=${setC1} c2=${c2} setC2=${setC2} prevUrl=${prevUrl} ds=${ds} setDs=${setDs} />
      <div className="between" style=${{ margin: '12px 0 4px' }}><b>Capacity: ${seats},000 seats</b><span className="mono mute">~${fmt(estRev)}/mo game-day revenue</span></div>
      <input type="range" className="slider" min="20" max="75" value=${seats} onInput=${e => setSeats(+e.target.value)} />
      ${!site ? html`<div className="warn">A stadium needs a 2×2 block of lots (not split by a road) that includes this property. Try a property in the middle of a block.</div>` : buy > 0 ? html`<div className="note">Site: 4 lots. You'll buy out the other owners at 125% of value (${fmt(buy)}, included below). The other three become your stadium parking.</div>` : html`<div className="note">Site: you already own all 4 lots — they become the stadium and its parking.</div>`}</div>`}
    ${kind === 'monument' && html`<div className="stadedit" style=${{ marginTop: 14 }}><img src=${monUrl} /><div style=${{ flex: 1, display: 'flex', flexDirection: 'column', gap: 9 }}>
      <input className="txt" value=${monName} maxLength=${36} onInput=${e => setMonName(e.target.value)} placeholder="Monument name" />
      <div className="seg">${[['statue', '🗽 Statue'], ['obelisk', '🏛 Obelisk'], ['fountain', '⛲ Fountain'], ['column', '🏛 Column']].map(([k, n]) => html`<button key=${k} className=${mon === k ? 'on' : ''} onClick=${() => setMon(k)}>${n}</button>`)}</div>
      <div className="warn">You donate ${addr(p)} to the city (its mortgage is paid off from your cash). In return the whole area becomes a landmark district.</div></div></div>`}
    <div className="kv" style=${{ marginTop: 12 }}><div><span>Your contribution</span><b>${fmt(cost)}</b></div><div><span>Council approval odds</span><b className=${odds > .6 ? 'pos' : odds > .4 ? 'gold' : 'neg'}>${pct(odds, 0)}</b></div>
      <div><span>Vote</span><b>in 3 months</b></div><div><span>Build time</span><b>${K.mo} months</b></div>
      <div><span>Neighborhood lift</span><b className="pos">+${Math.round(K.boost * 100)} des · ${K.r} tiles</b></div><div><span>If rejected</span><b>50% refunded</b></div></div>
    <div className="mute" style=${{ fontSize: 11.5, marginTop: 8 }}>Odds rise with your market share in ${CITY[p.c].name} (${pct(share(0, p.c), 1)} now) and your rank. You can lobby the council before the vote.</div>
    <div className="foot"><button className="btn" onClick=${close}>Cancel</button><button className="btn pri" disabled=${cost > G.cash[0] || (kind === 'stadium' && !site)} onClick=${() => done(doPropose(p.id, kind, { name: kind === 'monument' ? monName.trim() : name.trim(), sport, c1, c2, seats, mon, design: ds }))}>Pitch it · ${fmt(cost)}</button></div>`;
}
function StadiumEditor({ name, setName, sport, setSport, c1, setC1, c2, setC2, prevUrl, ds, setDs, lockSport }) {
  const Sw = ({ v, set }) => html`<div className="swatches">${TEAM_COLORS.map(col => html`<button key=${col} className=${'sw ' + (v === col ? 'on' : '')} style=${{ background: col }} onClick=${() => set(col)}></button>`)}</div>`;
  const arena = sport === 'arena';
  return html`<div className="stadedit2"><img className="vprev" src=${prevUrl} />
    <div style=${{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 10 }}>
      <input className="txt" value=${name} maxLength=${32} onInput=${e => setName(e.target.value)} placeholder="Stadium name" />
      ${!lockSport && html`<div className="seg">${SPORTS.map(([k, n]) => html`<button key=${k} className=${sport === k ? 'on' : ''} onClick=${() => setSport(k)}>${n}</button>`)}</div>`}
      <div className="row" style=${{ gap: 8, fontSize: 11.5 }}><span className="mute" style=${{ width: 70 }}>Primary</span><${Sw} v=${c1} set=${setC1} /></div>
      <div className="row" style=${{ gap: 8, fontSize: 11.5 }}><span className="mute" style=${{ width: 70 }}>Accent</span><${Sw} v=${c2} set=${setC2} /></div>
      ${ds && Object.keys(VOPTS).filter(k => !(arena && (k === 'roof' || k === 'field'))).map(k => html`<div key=${k} className="vgroup"><label>${VOPT_LABEL[k]}</label><div className="vopts">
        ${VOPTS[k].filter(o => !(arena && ['ivy', 'monster', 'pool', 'sculpture'].includes(o[0]))).map(([id, n, cst, rev]) => html`<button key=${id} className=${ds[k] === id ? 'on' : ''} onClick=${() => setDs(Object.assign({}, ds, { [k]: id }))}>${n}<small>${cst ? (cst > 0 ? '+' : '−') + Math.abs(Math.round(cst * 100)) + '% cost' : 'no cost'} · ${rev ? '+' + Math.round(rev * 100) + '% rev' : '—'}</small></button>`)}</div></div>`)}
      <div className="mute" style=${{ fontSize: 11.5 }}>A pro team moving in adds +35% to the stadium's revenue — check the Teams page.</div></div></div>`;
}
function ProjectDlg({ d, close, done }) {
  const pr = G.projects.find(x => x.id === d.prid); if (!pr) return html`<p>Project gone.</p>`;
  if (pr.real) return html`<${VenueDlg} pr=${pr} close=${close} done=${done} />`;
  const st = projStatus(pr); const lc = lobbyCost(pr); const cc = challengeCost(pr);
  const mine = G.props.filter(q => q.owner === 0 && q.c === pr.c && q.merged == null && Math.hypot(q.x - pr.x, q.y - pr.y) <= pr.r);
  const exposure = mine.reduce((s, q) => s + value(q), 0);
  const odds = st === 'proposal' ? pr.prob : clamp(pr.prob + pr.lobby, 0, 1);
  return html`<div className="row" style=${{ gap: 12 }}><span style=${{ fontSize: 40 }}>${pr.icon}</span><div><h2>${pr.name}</h2><p className="sub" style=${{ margin: 0 }}>${pr.hood}, ${CITY[pr.c].name} · ${pr.sponsor === 0 ? 'your proposal' : 'city project'}</p></div></div>
    <div className="kv" style=${{ marginTop: 14 }}>
      <div><span>Status</span><b>${{ proposal: 'Awaiting council vote', rumor: 'Rumored', building: 'Under construction', open: 'Open', canceled: 'Canceled' }[st]}</b></div>
      <div><span>${st === 'proposal' || st === 'rumor' ? 'Vote' : st === 'building' ? 'Opens' : 'Opened'}</span><b>${st === 'proposal' ? 'in ' + Math.max(0, pr.vote - G.t) + ' mo' : st === 'rumor' ? 'in ' + Math.max(0, pr.ann - G.t) + ' mo' : MON3[pr.done % 12] + ' ' + (START_YEAR + Math.floor(pr.done / 12))}</b></div>
      ${(st === 'proposal' || st === 'rumor') && html`<div><span>Approval odds</span><b className=${odds > .6 ? 'pos' : odds > .4 ? 'gold' : 'neg'}>${pct(odds, 0)}</b></div>`}
      <div><span>Effect</span><b className=${pr.boost > 0 ? 'pos' : 'neg'}>${pr.boost > 0 ? '+' : ''}${Math.round(pr.boost * 100)} des · ${pr.r} tiles</b></div>
      <div><span>Your properties in range</span><b>${mine.length}</b></div><div><span>Their value</span><b className="gold">${fmt(exposure)}</b></div></div>
    ${(st === 'rumor' || st === 'proposal') && html`<div className="note" style=${{ marginTop: 12 }}>${pr.boost > 0 || pr.sponsor === 0 ? 'Buy nearby before the vote — or lobby to make sure it passes.' : 'This would drag nearby values down. Lobby against it before the vote.'} Each lobbying push costs ${fmt(lc)} (max 3).</div>`}
    ${st === 'building' && pr.boost < 0 && !pr.challenged && html`<div className="warn" style=${{ marginTop: 12 }}>You can sue to stop it: ${fmt(cc)}, about a ${pct(.32 + Math.min(.15, share(0, pr.c)), 0)} chance a judge halts it.</div>`}
    <div className="foot"><button className="btn" onClick=${close}>Close</button>
      ${(st === 'rumor' || st === 'proposal') && (pr.boost > 0 || pr.sponsor === 0) && html`<button className="btn pri" disabled=${lc > G.cash[0] || (pr.lobbied || 0) >= 3} onClick=${() => done(doLobby(pr.id, 1))}>🗳 Lobby for it · ${fmt(lc)}</button>`}
      ${st === 'rumor' && pr.boost < 0 && html`<button className="btn red" disabled=${lc > G.cash[0] || (pr.lobbied || 0) >= 3} onClick=${() => done(doLobby(pr.id, -1))}>🗳 Lobby against · ${fmt(lc)}</button>`}
      ${st === 'building' && pr.boost < 0 && !pr.challenged && html`<button className="btn red" disabled=${cc > G.cash[0]} onClick=${() => done(doChallenge(pr.id))}>⚖️ Sue · ${fmt(cc)}</button>`}
      <button className="btn ghost" onClick=${() => { close(); UI.h.go('map'); setTimeout(() => { if (UI.h.map) { UI.h.map.goCity(pr.c); UI.h.map.setOverlay('plans'); CityView.centerOn(pr.x - .5, pr.y - .5); } }, 40); }}>📍 Show on map</button></div>`;
}
function AssembleDlg({ p, close, done }) {
  const opts = assemblyOptions(p); const o = opts[0];
  if (!o) return html`<p>No 2×2 site available.</p>`;
  return html`<h2>🧩 Assemble a development site</h2><p className="sub">Merge the four lots you own into one 2×2 parcel. Big parcels hold ~4× the units — mega towers, malls, resorts, stadiums.</p>
    <div className="kv"><div><span>Lots</span><b>4</b></div><div><span>Demolition</span><b>${fmt(o.demo)}</b></div><div><span>Building value lost</span><b className="neg">${fmt(o.lost)}</b></div><div><span>New land value</span><b className="gold">${fmt(landVal(Object.assign({}, o.front, { size: 2 })))}</b></div></div>
    <div className="mute" style=${{ fontSize: 12, marginTop: 8 }}>Existing mortgages roll into one loan on the new parcel. Then hit Develop to build big.</div>
    <div className="foot"><button className="btn" onClick=${close}>Cancel</button><button className="btn pri" disabled=${o.demo > G.cash[0]} onClick=${() => done(doAssemble(o.front.id))}>Assemble · ${fmt(o.demo)}</button></div>`;
}
function OfferDlg({ p, close }) {
  const v = value(p); const base = p.forSale && p.owner < 0 ? p.ask : v;
  const [amt, setAmt] = useState(Math.round(base * (p.forSale ? .92 : 1.1) / 1000) * 1000);
  const [res, setRes] = useState(null);
  const odds = offerOdds(p, amt); const word = odds > .75 ? ['Very likely', 'pos'] : odds > .45 ? ['Decent shot', 'gold'] : odds > .15 ? ['Long shot', 'mute'] : ['No chance', 'neg'];
  return html`<h2>${p.owner > 0 ? 'Takeover offer' : 'Make an offer'}</h2><p className="sub">${TYPES[p.type].name} at ${addr(p)} · owner: ${ownerName(p.owner)}${p.forSale ? ' · asking ' + fmt(p.ask) : ''}</p>
    ${p.owner > 0 && html`<div className="note" style=${{ marginBottom: 12 }}>${RIVALS[p.owner - 1].firm} doesn't want to sell. It'll take a serious premium.</div>`}
    <div className="between"><b>Your offer</b><b className="mono" style=${{ fontSize: 20 }}>${fmt(amt)}</b></div>
    <input type="range" className="slider" min=${Math.round(base * .75)} max=${Math.round(v * 1.9)} step=${Math.max(1000, Math.round(v / 400))} value=${amt} onInput=${e => setAmt(+e.target.value)} />
    <div className="between mute" style=${{ fontSize: 12 }}><span>${pct(amt / v - 1, 0)} vs. ${G.staff.analyst ? 'market value' : 'est. value'}</span><span className=${word[1]}>Read: ${word[0]}</span></div>
    ${res && html`<div className=${res.accepted ? 'note' : 'warn'} style=${{ marginTop: 12 }}>${res.msg}</div>`}
    <div className="foot">${res && res.accepted ? html`<button className="btn pri" onClick=${() => UI.h.dlg({ kind: 'buy', pid: p.id, price: p.neg.price })}>Arrange financing →</button>` : html`<button className="btn" onClick=${close}>Close</button><button className="btn pri" disabled=${!!res} onClick=${() => setRes(doOffer(p.id, amt))}>Submit offer</button>`}</div>`;
}
function RefiDlg({ p, close, done }) {
  const v = value(p); const [kind, setKind] = useState('fixed30'); const ml = maxLoan(p, v, kind, 0, true);
  const cur = p.loan ? p.loan.bal : 0; const [amt, setAmt] = useState(Math.round(Math.max(cur, ml.amt)));
  const a = Math.min(amt, ml.amt); const L = LOANS[kind]; const rate = loanRate(kind, 0);
  const pmt = a > 0 ? (L.io ? a * rate / 1200 : amort(a, rate, L.term)) : 0; const net = a - cur - a * .01;
  return html`<h2>Refinance</h2><p className="sub">${addr(p)} · value ${fmt(v)} · current loan ${fmt(cur)}${p.loan ? ' at ' + p.loan.rate.toFixed(2) + '%' : ''}</p>
    <${LoanPicker} kind=${kind} setKind=${setKind} />
    <div className="between" style=${{ margin: '16px 0 6px' }}><b>New loan</b><b className="mono">${fmt(a)} · ${pct(a / v, 0)} LTV</b></div>
    <input type="range" className="slider" min="0" max=${Math.max(1, Math.round(ml.amt))} step=${Math.max(1000, Math.round(ml.amt / 300))} value=${Math.min(amt, ml.amt)} onInput=${e => setAmt(+e.target.value)} />
    ${ml.dscrCapped && html`<div className="mute" style=${{ fontSize: 12 }}>Max loan limited by income coverage (DSCR 1.15x).</div>`}
    <div className="kv" style=${{ marginTop: 12 }}><div><span>${net >= 0 ? 'Cash out' : 'Cash in'}</span><b className=${net >= 0 ? 'pos' : 'neg'}>${fmt(Math.abs(net))}</b></div><div><span>Fee (1%)</span><b>${fmt(a * .01)}</b></div>
      <div><span>New payment</span><b>${fmt(pmt)}</b></div><div><span>Old payment</span><b>${fmt(loanPmt(p))}</b></div></div>
    <div className="foot"><button className="btn" onClick=${close}>Cancel</button><button className="btn pri" disabled=${net < 0 && -net > G.cash[0]} onClick=${() => done(doRefi(p.id, a, kind))}>Refinance</button></div>`;
}
function PaydownDlg({ p, close, done }) {
  const max = Math.min(p.loan.bal, Math.max(0, G.cash[0])); const [amt, setAmt] = useState(Math.round(max / 2));
  return html`<h2>Pay down mortgage</h2><p className="sub">${addr(p)} · balance ${fmt(p.loan.bal)} at ${p.loan.rate.toFixed(2)}%</p>
    <div className="between"><b>Payment</b><b className="mono">${fmt(amt)}</b></div>
    <input type="range" className="slider" min="0" max=${Math.max(1, Math.round(max))} step="500" value=${amt} onInput=${e => setAmt(+e.target.value)} />
    <div className="foot"><button className="btn" onClick=${close}>Cancel</button><button className="btn pri" disabled=${amt <= 0} onClick=${() => done(doPaydown(p.id, amt))}>Pay ${fmt(amt)}</button></div>`;
}
function SellDlg({ p, close, done }) {
  if (p.type === 'stadium') { const lots = complexOf(p).slice(1); const v = value(p) + lots.reduce((a, q) => a + value(q), 0); const bal = complexOf(p).reduce((a, q) => a + (q.loan ? q.loan.bal : 0), 0);
    const buyer = stadBuyer(p); const ten = (G.teams || []).filter(t => t.vp === p.id);
    return html`<h2>Sell ${p.st.name}</h2><p className="sub">Stadiums aren't sold on the open market. The whole complex (stadium + ${lots.length} parking lots) goes to ${buyer}.${ten.length ? ' ' + ten.map(t => t.name).join(' & ') + ' stay on as tenants.' : ''}</p>
      <div className="kv"><div><span>Sale price</span><b>${fmt(v)}</b></div><div><span>Loan payoff</span><b>${fmt(-bal)}</b></div><div><span>Net proceeds</span><b className=${v - bal >= 0 ? 'pos' : 'neg'}>${fmt(v - bal)}</b></div></div>
      ${ten.some(t => t.owner === 0) && html`<div className="warn" style=${{ marginTop: 10 }}>Your own team will start paying rent here.</div>`}
      <div className="foot"><button className="btn" onClick=${close}>Keep it</button><button className="btn red" onClick=${() => done(doSell(p.id))}>Sell for ${fmt(v)}</button></div>`; }
  const v = value(p); const comm = v * staffFx().comm; const payoff = p.loan ? p.loan.bal : 0; const net = v - comm - payoff;
  return html`<h2>Sell property</h2><p className="sub">${propName(p)} at ${addr(p)}, ${CITY[p.c].name}</p>
    <div className="kv"><div><span>Sale price</span><b>${fmt(v)}</b></div><div><span>Commission</span><b>${fmt(-comm)}</b></div><div><span>Loan payoff</span><b>${fmt(-payoff)}</b></div><div><span>Net proceeds</span><b className=${net >= 0 ? 'pos' : 'neg'}>${fmt(net)}</b></div>
      <div><span>Your cost basis</span><b>${fmt(p.basis)}</b></div><div><span>Profit</span><b className=${v - p.basis >= 0 ? 'pos' : 'neg'}>${fmt(v - p.basis - comm)}</b></div></div>
    <div className="foot"><button className="btn" onClick=${close}>Keep it</button><button className="btn red" onClick=${() => done(doSell(p.id))}>Sell for ${fmt(v)}</button></div>`;
}
function RenoDlg({ p, d, close, done }) {
  const fx = staffFx(); const cost = d.up ? upgradeCost(p, fx) : renoCost(p, fx);
  const after = value(Object.assign({}, p, { cond: 100, tier: d.up ? Math.min(2, p.tier + 1) : p.tier }));
  const rev = grossAt(p, 100, d.up ? Math.min(2, p.tier + 1) : p.tier, p.rl) - grossAt(p, p.cond, p.tier, p.rl);
  return html`<h2>${d.up ? `Upgrade to Class ${'CBA'[Math.min(2, p.tier + 1)]}` : 'Renovate'}</h2><p className="sub">${addr(p)} · condition ${Math.round(p.cond)}% · Class ${'CBA'[p.tier]}</p>
    <div className="kv"><div><span>Cost</span><b>${fmt(cost)}</b></div><div><span>Duration</span><b>${d.up ? (p.units > 40 ? 6 : 4) : (p.units > 40 ? 3 : 2)} months</b></div>
      <div><span>Value today</span><b>${fmt(value(p))}</b></div><div><span>Value after</span><b className="pos">${fmt(after)}</b></div>
      <div><span>Rent potential</span><b className="pos">+${fmt(rev)}/mo</b></div><div><span>Return on cost</span><b className=${after - value(p) > cost ? 'pos' : 'neg'}>${pct((after - value(p)) / Math.max(1, cost) - 1, 0)}</b></div></div>
    <p className="mute" style=${{ fontSize: 12 }}>Occupancy drops while crews work. ${d.up ? 'Upgrades raise rents by roughly 25–60% at full condition.' : ''}</p>
    <div className="foot"><button className="btn" onClick=${close}>Cancel</button><button className="btn pri" disabled=${cost > G.cash[0]} onClick=${() => done(doRenovate(p.id, d.up))}>Start for ${fmt(cost)}</button></div>`;
}
function BuildDlg({ p, close, done }) {
  const opts = buildOptions(p); const fx = staffFx();
  const first = opts.filter(o => !o.lock).sort((a, b) => b.yoc - a.yoc)[0];
  const [type, setType] = useState(first ? first.type : null); const [fp, setFp] = useState(.6);
  const o = opts.find(x => x.type === type);
  const loan = o ? o.cost * fp : 0; const eq = o ? o.cost - loan : 0;
  return html`<h2>Develop this lot</h2><p className="sub">${addr(p)} · ${hoodName(p)}, ${CITY[p.c].name} · land ${fmt(landVal(p))} · desirability ${'★'.repeat(Math.round(desOf(p) * 5))}</p>
    ${ST.projects >= fx.projects && html`<div className="warn" style=${{ marginBottom: 10 }}>You're at your limit of ${fx.projects} concurrent project(s). Hire a Construction Manager.</div>`}
    <div className="bopts">${opts.map(x => {
      const tmp = Object.assign({}, p, { type: x.type, units: x.units, build: null, cond: 100, tier: 0, owner: 0, forSale: false });
      return html`<button key=${x.type} disabled=${!!x.lock} className=${'bopt ' + (type === x.type ? 'on' : '')} onClick=${() => setType(x.type)}><img src=${thumb(tmp)} /><div><b style=${{ fontSize: 12.5 }}>${TYPES[x.type].name}</b>
        <small>${x.lock ? '🔒 ' + x.lock : `${fmt(x.cost)} · ${x.months} mo`}</small>${!x.lock && html`<small className=${x.val > x.cost + landVal(p) ? 'pos' : 'neg'}>→ worth ${fmt(x.val)}</small>`}</div></button>`;
    })}</div>
    ${o && html`<div style=${{ marginTop: 14 }}>
      <div className="kv"><div><span>Build cost</span><b>${fmt(o.cost)}</b></div><div><span>Construction time</span><b>${o.months} months</b></div><div><span>${TYPES[o.type].un}</span><b>${o.units}</b></div><div><span>Projected value</span><b className="pos">${fmt(o.val)}</b></div>
        <div><span>Stabilized NOI</span><b>${fmt(o.noi)}/yr</b></div><div><span>Yield on cost</span><b>${pct(o.yoc)}</b></div><div><span>Profit on completion</span><b className=${o.val - o.cost - landVal(p) >= 0 ? 'pos' : 'neg'}>${fmt(o.val - o.cost - landVal(p))}</b></div><div><span>Your equity</span><b>${fmt(eq)}</b></div></div>
      <div className="between" style=${{ margin: '14px 0 6px' }}><b>Construction loan ${pct(fp, 0)} of cost</b><span className="mono">${fmt(loan)} @ ${(G.rate + spreadOf(0) + .75).toFixed(2)}% I/O</span></div>
      <input type="range" className="slider" min="0" max="65" value=${Math.round(fp * 100)} onInput=${e => setFp(+e.target.value / 100)} /></div>`}
    <div className="foot"><button className="btn" onClick=${close}>Cancel</button><button className="btn pri" disabled=${!o || !!o.lock || eq > G.cash[0] || ST.projects >= fx.projects} onClick=${() => done(doBuild(p.id, type, fp))}>Break ground</button></div>`;
}
function DemoDlg({ p, close, done }) {
  return html`<h2>Demolish & redevelop?</h2><p className="sub">Tear down the ${propName(p)} at ${addr(p)} and turn it into a buildable lot.</p>
    <div className="kv"><div><span>Demolition cost</span><b>${fmt(demoCost(p))}</b></div><div><span>Building value lost</span><b className="neg">${fmt(value(p) - landVal(p))}</b></div><div><span>Land value</span><b>${fmt(landVal(p))}</b></div><div><span>Existing loan</span><b>${fmt(p.loan ? p.loan.bal : 0)}</b></div></div>
    <div className="foot"><button className="btn" onClick=${close}>Cancel</button><button className="btn red" disabled=${demoCost(p) > G.cash[0]} onClick=${() => done(doDemolish(p.id))}>Demolish</button></div>`;
}
function OfferModal() {
  const off = G.offers[0]; const p = G.props[off.pid];
  if (!p || p.owner !== 0) { G.offers.shift(); return null; }
  const v = value(p);
  return html`<${Modal}><div className="row" style=${{ gap: 14, alignItems: 'flex-start' }}><img src=${thumb(p)} style=${{ width: 120, borderRadius: 10 }} /><div>
    <span className="pill gold">PURCHASE OFFER</span><h2 style=${{ marginTop: 8 }}>${off.from} wants your ${propName(p)}</h2>
    <p className="sub">${addr(p)}, ${CITY[p.c].name}</p></div></div>
    <div className="kv"><div><span>Offer</span><b className="gold">${fmt(off.price)}</b></div><div><span>Market value</span><b>${fmt(v)}</b></div><div><span>Premium</span><b className="pos">${pct(off.price / v - 1, 0)}</b></div><div><span>Your cost</span><b>${fmt(p.basis)}</b></div>
      <div><span>Loan payoff</span><b>${fmt(p.loan ? p.loan.bal : 0)}</b></div><div><span>Net to you</span><b>${fmt(off.price * (1 - staffFx().comm) - (p.loan ? p.loan.bal : 0))}</b></div></div>
    <div className="foot"><button className="btn" onClick=${() => answerOffer(0, false)}>Decline</button><button className="btn grn" onClick=${() => answerOffer(0, true)}>Accept ${fmt(off.price)}</button></div><//>`;
}
function Confetti() {
  const bits = useMemo(() => Array.from({ length: 90 }, (_, i) => ({ l: Math.random() * 100, d: 2.2 + Math.random() * 2.5, del: Math.random() * .8, c: ['#f5b942', '#3ddc84', '#4ea1ff', '#ff5d6c', '#b48cff', '#fff'][i % 6], r: Math.random() * 360 })), []);
  return html`<div className="confetti">${bits.map((b, i) => html`<i key=${i} style=${{ left: b.l + '%', background: b.c, animationDuration: b.d + 's', animationDelay: b.del + 's', transform: `rotate(${b.r}deg)` }}></i>`)}</div>`;
}
function Burst() {
  const bits = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ a: (i / 26) * Math.PI * 2 + Math.random() * .3, d: 90 + Math.random() * 120, s: .7 + Math.random() * .6 })), []);
  return html`<div className="burst">${bits.map((b, i) => html`<i key=${i} style=${{ '--dx': Math.cos(b.a) * b.d + 'px', '--dy': Math.sin(b.a) * b.d * .7 - 40 + 'px', '--s': b.s }}>🪙</i>`)}</div>`;
}
function Celebrate({ c, close }) {
  return html`<${Confetti} /><${Modal} close=${close}><div className="cele">
    <div style=${{ fontSize: 46 }}>${c.kind === 'rank' ? '🎖' : '🏆'}</div>
    <div className="mute" style=${{ letterSpacing: '.18em', fontSize: 11, fontWeight: 700 }}>${c.kind === 'rank' ? 'PROMOTION' : 'MILESTONE'}</div>
    <div className="big">${c.title}</div><p className="mute" style=${{ fontSize: 14, lineHeight: 1.5 }}>${c.text}</p>
    <div className="foot" style=${{ justifyContent: 'center' }}>${window.CBShare && html`<button className="btn" onClick=${shareEmpire}>🖼 Share card</button>`}<button className="btn pri" onClick=${close}>Keep building</button></div></div><//>`;
}
function shareEmpire() {
  if (!window.CBShare || !G) return;
  const d = G.daily, fin = d && d.done, nw = fin ? d.nw : ST.nw[0], fcf = monthlySummary().fcf;
  CBShare.open({ id: 'american-real-estate-empire', game: 'Real Estate Empire', daily: d ? d.label : null,
    headline: G.over ? `${G.name} went bankrupt in ${curYear()}` : d ? `${fmt(nw)} from $50K in ${fin ? 'five years' : (G.t / 12).toFixed(1) + ' years'}` : `${G.name}: ${fmt(nw)} from a $50K start`,
    sub: d ? `Chicago, 1995 to 2000 · ${RANKS[G.rank].n}${fin && d.tries > 1 ? ' · try ' + d.tries : ''}` : `${RANKS[G.rank].n} · ${curYear()} · #${ST.place} of ${NOWNERS} dynasties`,
    big: fmt(G.over ? G.peak : nw), bigLabel: G.over ? 'Peak net worth' : 'Net worth', bigNote: G.over ? 'before the bank took it' : d ? 'started with $50,000' : 'peak ' + fmt(G.peak),
    bigColor: G.over ? '#f87171' : '#f5b942',
    stats: [['Properties', ST.cnt[0]], ['Cities', ST.cities[0]], ['Monthly cash', (fcf >= 0 ? '+' : '') + fmt(fcf)], ['Debt', fmt(ST.debt[0])]],
    dare: d ? 'Same Chicago for everyone today. Beat it.' : 'Start with $50K and a duplex.',
    text: d ? `Real Estate Empire daily deal, ${d.label}: ${fmt(nw)} net worth from $50K${fin ? ' in five years' : ''}. Same Chicago and listings for everyone today.` : G.over ? `I built ${fmt(G.peak)} in American Real Estate Empire, then the bank took it all. Can you do better?` : `I turned $50K into ${fmt(nw)} in American Real Estate Empire. Can you beat it?`,
    theme: { bg: '#080c11', bg2: '#17222f', ink: '#f2f5f9', dim: '#93a1b3', accent: '#f5b942' } });
}
function GameOver() {
  return html`<${Modal}><h2>Bankrupt.</h2><p className="sub">The bank took the last building. Every empire has its downturn — the Hall of Fame remembers your peak of ${fmt(G.peak)}.</p>
    <div className="foot">${window.CBShare && html`<button className="btn" onClick=${shareEmpire}>🖼 Share card</button>`}<button className="btn pri" onClick=${() => { recordHall(); wipeSave(); location.reload(); }}>Start over</button></div><//>`;
}
function HelpModal({ close }) {
  return html`<${Modal} close=${close} wide=${true}><h2>How to build an empire</h2><p className="sub">The loop: <b className="gold">Buy → Improve → Collect rent → Refinance → Expand.</b></p>
    <div className="grid" style=${{ gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))' }}>
      <div><b>1 · Buy</b><p className="mute" style=${{ fontSize: 13 }}>Small residential needs 15% down, commercial 25%. Banks cap loans at what the rent can cover (DSCR 1.15x). Bargains get sniped by rivals within days.</p></div>
      <div><b>2 · Improve</b><p className="mute" style=${{ fontSize: 13 }}>Renovate run-down buildings to lift rent and value. Upgrade class C → B → A for 25–60% higher rents. Condition decays every month.</p></div>
      <div><b>3 · Collect</b><p className="mute" style=${{ fontSize: 13 }}>Rent lands on the 1st of each month. Set rent Low / Market / Premium to trade occupancy for price. Hire managers past 5 properties.</p></div>
      <div><b>4 · Refinance</b><p className="mute" style=${{ fontSize: 13 }}>As values and rents rise, pull cash out (up to ~70–80% LTV) and redeploy it. Watch ARM resets and bridge-loan balloons.</p></div>
      <div><b>5 · Expand</b><p className="mute" style=${{ fontSize: 13 }}>Net worth unlocks ranks → new cities, property types and development. Build skyscrapers on land you own.</p></div>
      <div><b>Survive</b><p className="mute" style=${{ fontSize: 13 }}>History runs 1995 → 2025 (dot-com, 9/11, 2008, COVID, rate shock), then the market moves on its own. Overdraw for 3 months and the bank forecloses.</p></div>
    </div>
    <p className="mute" style=${{ fontSize: 12.5 }}>Time: pause, play at three speeds, or step +1 day / +1 month. Click any building on the city map to inspect it. Press <span className="kbd">?</span> anytime for hotkeys — Space pauses, 1/2/3 set speed.</p>
    <div className="foot"><a className="btn ghost" href=${AREE_bugUrl()} target="_blank" rel="noopener">🐞 Report a bug</a><button className="btn" onClick=${() => UI.h.tutorial()}>🎓 Replay tutorial</button><button className="btn pri" onClick=${close}>Let's go</button></div><//>`;
}


/* ---------- bug reports → GitHub Issues ---------- */
const AREE_REPO = 'cubbiebear1997-sketch/american-real-estate-empire';
window.AREE_bugUrl = function () {
  let repo = AREE_REPO;
  const hn = location.hostname; if (hn.endsWith('.github.io')) { const seg = location.pathname.split('/').filter(Boolean)[0]; if (seg) repo = hn.split('.')[0] + '/' + seg; }
  let ctx = '';
  try { if (G) ctx = `- Game date: ${dateStr(G.day)}\n- Company: ${G.name}\n- Rank: ${RANKS[G.rank].n}\n- Cash: ${fmt(G.cash[0])}\n- City on map: ${CITY[CityView.city] ? CITY[CityView.city].name : '-'}\n`; } catch (e) {}
  const body = `**What happened?**\n\n\n**What did you expect?**\n\n\n**Steps to reproduce**\n1. \n\n---\n${ctx}- Device: ${navigator.userAgent}\n- Screen: ${innerWidth}×${innerHeight}\n- Page: ${(UI.h.state && UI.h.state.page) || '-'}\n`;
  return `https://github.com/${repo}/issues/new?labels=bug&title=${encodeURIComponent('Bug: ')}&body=${encodeURIComponent(body)}`;
};

/* ---------- first-five-minutes tutorial ---------- */
const TUT_KEY = 'aree_tut_done';
function tutTarget(sel, text) {   // the first visible element matching sel (and containing text)
  for (const el of document.querySelectorAll(sel)) { if (el.offsetParent === null) continue; if (!text || el.textContent.includes(text)) return el; }
  return null;
}
const TUT_STEPS = [
  { t: '👋 Welcome, mogul', b: 'It\'s January 1995 in Chicago. You have $50,000 and no properties yet. This 5-minute tour gets you to your first rent check.', next: 'Show me' },
  { t: '1 · Open the Marketplace', b: 'Every property for sale is listed here, with the cash you\'d need and what it should earn each month.', target: () => tutTarget('button.nav, .bottomnav button', 'Market'), done: st => st.page === 'market' },
  { t: '2 · Buy your first property', b: 'Turn on 💵 "I can afford it", pick a listing and tap Buy. Small homes need just 15% down; the bank lends the rest.', target: () => tutTarget('button.btn.sm.pri:not([disabled])', 'Buy'), done: st => st.owned > st.owned0 },
  { t: '3 · Start the clock', b: 'Time is paused. Press ▶ at the top. Rent lands on the 1st of every month, and loan payments and upkeep come out.', target: () => tutTarget('.speed button:nth-child(2)'), done: () => UI.speed > 0 },
  { t: '4 · Collect your first rent', b: 'Let a month roll over. Watch your cash and the news ticker. Use ⏩ to speed up.', target: () => tutTarget('.speed'), done: st => G.t > st.t0 },
  { t: '5 · Inspect a building', b: 'Open the Map and tap one of your buildings (gold outline) to see its rent, value, loan and upgrade options.', target: () => tutTarget('button.nav, .bottomnav button', 'Map'), done: st => st.page === 'map' && G.sel != null && G.props[G.sel] && G.props[G.sel].owner === 0 },
  { t: '🏆 You\'re in business', b: 'The loop: Buy → Improve → Collect rent → Refinance → Expand. Growing your net worth raises your rank, which unlocks new cities, skyscrapers, stadiums and pro teams. Back up your save from the menu so you never lose your empire.', next: 'Let\'s build' },
];
function Tutorial({ page, onClose }) {
  const [i, setI] = useState(0); const [, tick] = useState(0);
  const st0 = useRef(null);
  if (!st0.current && G) st0.current = { owned0: G.props.filter(p => p.owner === 0).length, t0: G.t };
  const step = TUT_STEPS[i];
  const st = { page, owned: G ? G.props.filter(p => p.owner === 0).length : 0, owned0: st0.current ? st0.current.owned0 : 0, t0: st0.current ? st0.current.t0 : 0 };
  useEffect(() => { const h = setInterval(() => tick(x => x + 1), 400); return () => clearInterval(h); }, []);
  useEffect(() => {   // spotlight the target
    const el = step.target && step.target(); if (!el) return; el.classList.add('tutglow'); return () => el.classList.remove('tutglow');
  });
  useEffect(() => {
    if (step.done && step.done(st)) {
      if (i === 4) st0.current.t0 = G.t;   // nothing else to carry over
      const nx = i + 1; setTimeout(() => setI(nx), 450);
    }
  });
  const finish = () => { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) {} onClose(); };
  return html`<div className="tut" role="dialog" aria-label="Tutorial">
    <div className="tutbar">${TUT_STEPS.map((_, k) => html`<i key=${k} className=${k < i ? 'd' : k === i ? 'on' : ''}></i>`)}</div>
    <b className="tutt">${step.t}</b><p>${step.b}</p>
    <div className="row" style=${{ gap: 8, justifyContent: 'space-between' }}>
      <button className="btn sm ghost" onClick=${finish}>${i === TUT_STEPS.length - 1 ? 'Close' : 'Skip tutorial'}</button>
      ${step.next ? html`<button className="btn sm pri" onClick=${() => i === TUT_STEPS.length - 1 ? finish() : setI(i + 1)}>${step.next}</button>` : html`<span className="mute" style=${{ fontSize: 12 }}>Step ${i} of ${TUT_STEPS.length - 2}</span>`}
    </div></div>`;
}
/* ---------- boot ---------- */
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
