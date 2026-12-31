'use strict';
/* ============================================================
   VENUES UI — partnership bids, stadium designer, ribbon-cutting
   ceremony with the mayor, and the Trophy Room.
   ============================================================ */

/* ---------- big live preview of a stadium design ---------- */
function stadiumPreview(st, W = 360, H = 250) {
  const cv = document.createElement('canvas'); const s = 2; cv.width = W * s; cv.height = H * s;
  const c = cv.getContext('2d'); c.scale(s, s);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1e3247'); g.addColorStop(1, '#0d151d'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save(); c.translate(W / 2, H * .62); const k = Math.min(W / 190, H / 150); c.scale(k, k);
  c.fillStyle = '#5b5c60'; c.beginPath(); c.moveTo(0, -48); c.lineTo(86, -5); c.lineTo(0, 38); c.lineTo(-86, -5); c.closePath(); c.fill();
  c.fillStyle = '#b9b3a3'; c.beginPath(); c.moveTo(0, -40); c.lineTo(72, -5); c.lineTo(0, 30); c.lineTo(-72, -5); c.closePath(); c.fill();
  c.translate(0, 16); drawStadium(c, { st, units: st.seats }); c.restore();
  return cv.toDataURL();
}
function StadiumPreview({ st, h = 230 }) {
  const url = useMemo(() => stadiumPreview(st, 380, h), [JSON.stringify(st)]);
  return html`<img className="vprev" src=${url} alt=${st.name} />`;
}

/* ---------- venue dialog (replaces the generic project dialog for real venues) ---------- */
function venueOfProp(p) { return (G.projects || []).find(pr => pr.real && pr.stadiumId === p.id); }
function ymStr(t) { return MON3[((t % 12) + 12) % 12] + ' ' + (START_YEAR + Math.floor(t / 12)); }
function VenueDlg({ pr, close, done }) {
  const f = pr.stadiumId != null ? G.props[pr.stadiumId] : null;
  const st = (f && f.st) || venueSt(pr.spec, pr.done);
  const bs = bidStatus(pr);
  const [stake, setStake] = useState(.15); const [prem, setPrem] = useState(.1);
  const pay = Math.round(pr.cost * stake * (1 + prem)); const odds = bidOdds(pr, stake, prem);
  const status = pr.opened ? 'Open' : !pr.announced ? 'Not yet announced' : 'Under construction';
  const steps = [['Announced', pr.ann], ['Bids close', pr.bidT], ['Ribbon cutting', pr.done]];
  const P0 = pr.partner;
  return html`<div className="vdlg">
    <${StadiumPreview} st=${st} />
    <div className="vhead"><div className="mute" style=${{ letterSpacing: '.14em', fontSize: 10.5 }}>${(SPORT_ICON[st.sport] || '🏟')} ${st.sport.toUpperCase()} · ${st.seats}K SEATS · ${CITY[pr.c].name.toUpperCase()}</div>
      <h2 style=${{ margin: '2px 0' }}>${st.name}</h2>
      <div className="mute" style=${{ fontSize: 12.5 }}>${st.home ? 'Home of the ' + st.home + ' · ' : ''}${f ? addr(f) : ''}${pr.hood ? ' · ' + pr.hood : ''}</div></div>
    <div className="kv" style=${{ marginTop: 12 }}>
      <div><span>Status</span><b>${status}</b></div>
      <div><span>${pr.opened ? 'Opened' : 'Opens'}</span><b>${ymStr(pr.done)}</b></div>
      ${pr.cost > 0 && html`<div><span>Project cost</span><b className="gold">${fmt(pr.cost)}</b></div>`}
      <div><span>Mayor</span><b>${mayorAt(pr.c, pr.opened ? G.t : Math.max(G.t, 0))}</b></div>
      ${pr.retire != null && html`<div><span>Scheduled demolition</span><b className="neg">${ymStr(pr.retire)}</b></div>`}
    </div>
    ${!pr.opened && pr.ann > 0 && html`<div className="vtl">${steps.map(([n, t], i) => html`<div key=${i} className=${'vstep ' + (G.t >= t ? 'done' : '')}><i></i><b>${n}</b><small>${ymStr(t)}</small></div>`)}</div>`}
    ${bs === 'soon' && html`<div className="note" style=${{ marginTop: 12 }}>🕵️ Not public yet. When it's announced, partner bids open — and the city buys the land under it at 125% of value. Owning lots right there when the news drops is the jackpot.</div>`}
    ${bs === 'locked' && html`<div className="warn" style=${{ marginTop: 12 }}>🔒 Unlock ${CITY[pr.c].name} before bids close (${ymStr(pr.bidT)}) to get in on this one.</div>`}
    ${bs === 'lost' && html`<div className="warn" style=${{ marginTop: 12 }}>📭 Your bid lost. A rival got the partnership — your escrow was refunded.</div>`}
    ${bs === 'closed' && !pr.opened && html`<div className="mute" style=${{ marginTop: 12, fontSize: 12.5 }}>Partner bidding closed ${ymStr(pr.bidT)}.</div>`}
    ${bs === 'open' && html`<div className="bidbox">
      <div className="between"><b>🤝 Bid to be a development partner</b><span className="pill gold">closes ${ymStr(pr.bidT)}</span></div>
      <p className="mute" style=${{ fontSize: 12.5, margin: '6px 0 10px' }}>Put up part of the cost. Win and you design it, cut the ribbon with the mayor, take home the trophy, and earn your share of its income forever. Lose and you get every dollar back.</p>
      <label className="slab">Your stake <b className="mono">${pct(stake, 0)}</b></label>
      <input type="range" min="5" max="40" step="1" value=${Math.round(stake * 100)} onInput=${e => setStake(+e.target.value / 100)} />
      <label className="slab">Bid premium (sweetener) <b className="mono">+${pct(prem, 0)}</b></label>
      <input type="range" min="0" max="30" step="1" value=${Math.round(prem * 100)} onInput=${e => setPrem(+e.target.value / 100)} />
      <div className="kv" style=${{ marginTop: 8 }}><div><span>Escrow</span><b className=${pay > G.cash[0] ? 'neg' : 'gold'}>${fmt(pay)}</b></div><div><span>Win odds</span><b className=${odds > .5 ? 'pos' : odds > .3 ? 'gold' : 'neg'}>${pct(odds, 0)}</b></div>
        <div><span>Est. income at open</span><b className="pos">${fmt(pr.cost * stake * .055 * (1 + designMults(defaultDesign(pr.vid, st.sport)).rev) / 12)}/mo</b></div></div>
      <div className="mute" style=${{ fontSize: 11.5, marginTop: 6 }}>Odds rise with your share of ${CITY[pr.c].name}, your rank, the premium, past ribbons, and wining & dining the committee. Smaller stakes are easier to win.</div>
    </div>`}
    ${bs === 'pending' && html`<div className="bidbox"><b>📨 Bid in — ${fmt(pr.bid.pay)} for ${pct(pr.bid.stake, 0)}</b><div className="mute" style=${{ fontSize: 12.5, marginTop: 4 }}>Decision ${ymStr(pr.bidT)} · current odds <b className="gold">${pct(pr.bid.odds, 0)}</b></div></div>`}
    ${P0 && html`<div className="bidbox partner"><div className="between"><b>🏆 You're a ${pct(P0.stake, 0)} development partner</b>${pr.opened && html`<span className="pill gold">trophy earned</span>`}</div>
      <div className="kv" style=${{ marginTop: 8 }}><div><span>Invested</span><b>${fmt(P0.paid)}</b></div><div><span>Stake value</span><b className="gold">${fmt(stakeValue(pr))}</b></div>
        <div><span>${pr.opened ? 'Income' : 'Income at open'}</span><b className="pos">${fmt(pr.opened ? stakeIncome(pr) : stakeValue(pr) * stakeYield(pr) / 12)}/mo</b></div>${pr.opened && html`<div><span>Earned so far</span><b className="pos">${fmt(P0.inc)}</b></div>`}</div></div>`}
    <div className="foot"><button className="btn" onClick=${close}>Close</button>
      ${(bs === 'open' || bs === 'pending') && html`<button className="btn ghost" disabled=${lobbyCost(pr) * 2 > G.cash[0] || (pr.lobbied || 0) >= 3} onClick=${() => done(doVenueBidLobby(pr.id))}>🍷 Wine & dine · ${fmt(lobbyCost(pr) * 2)}</button>`}
      ${bs === 'open' && html`<button className="btn pri" disabled=${pay > G.cash[0]} onClick=${() => done(doVenueBid(pr.id, stake, prem))}>Submit bid · ${fmt(pay)}</button>`}
      ${P0 && !pr.opened && html`<button className="btn pri" onClick=${() => UI.h.dlg({ kind: 'vdesign', prid: pr.id })}>🎨 Design it</button>`}
      ${P0 && pr.opened && html`<button className="btn ghost" onClick=${() => done(doSellStake(pr.id))}>Sell stake · ${fmt(stakeValue(pr) * .95)}</button>`}
      <button className="btn ghost" onClick=${() => { close(); UI.h.go('map'); setTimeout(() => { if (UI.h.map) { UI.h.map.goCity(pr.c); CityView.centerOn(pr.x - .5, pr.y - .5); CityView.tgt.z = Math.max(CityView.tgt.z, 1.3); } }, 40); }}>📍 Map</button></div>
  </div>`;
}

/* ---------- the designer ---------- */
function VenueDesigner({ d, close, done }) {
  const pr = G.projects.find(x => x.id === d.prid); if (!pr || !pr.partner) return html`<p>Design locked.</p>`;
  const f = G.props[pr.stadiumId]; const base = (f && f.st) || venueSt(pr.spec, pr.done);
  const [ds, setDs] = useState(Object.assign({}, pr.partner.design));
  const arena = base.sport === 'arena';
  const st = Object.assign({}, base, { design: ds });
  const delta = designCostDelta(pr, ds); const m0 = designMults(pr.partner.design), m1 = designMults(ds);
  const inc0 = stakeValue(pr) * .055 * (1 + m0.rev) / 12, inc1 = (stakeValue(pr) + delta) * .055 * (1 + m1.rev) / 12;
  const locked = pr.done - G.t < 2;
  const real = defaultDesign(pr.vid, base.sport);
  return html`<div className="vdesign">
    <div className="vdl"><${StadiumPreview} st=${st} h=${260} />
      <div className="between" style=${{ marginTop: 8 }}><b style=${{ fontFamily: 'var(--display)', fontSize: 18 }}>${base.name}</b><button className="btn sm ghost" onClick=${() => setDs(Object.assign({}, real))}>↺ As actually built</button></div>
      <div className="kv" style=${{ marginTop: 8 }}><div><span>Your share of the change</span><b className=${delta > 0 ? 'neg' : 'pos'}>${delta >= 0 ? '+' : '−'}${fmt(Math.abs(delta))}</b></div>
        <div><span>Your income at open</span><b className="pos">${fmt(inc1)}/mo</b><small className=${inc1 >= inc0 ? 'pos' : 'neg'}> ${inc1 >= inc0 ? '▲' : '▼'} ${fmt(Math.abs(inc1 - inc0))}</small></div></div></div>
    <div className="vdr">
      <h2 style=${{ marginTop: 0 }}>🎨 Design the ${base.name}</h2>
      <p className="sub">Every choice changes the look, the build cost and what it earns. Locked 2 months before opening.</p>
      ${Object.keys(VOPTS).filter(k => !(arena && (k === 'roof' || k === 'field'))).map(k => html`<div key=${k} className="vgroup"><label>${VOPT_LABEL[k]}</label><div className="vopts">
        ${VOPTS[k].filter(o => !(arena && ['ivy', 'monster', 'pool', 'sculpture'].includes(o[0]))).map(([id, name, cost, rev]) => html`<button key=${id} className=${ds[k] === id ? 'on' : ''} onClick=${() => setDs(Object.assign({}, ds, { [k]: id }))}>
          ${name}${real[k] === id ? html`<em>real</em>` : ''}<small>${cost ? (cost > 0 ? '+' : '−') + Math.abs(Math.round(cost * 100)) + '% cost' : 'no cost'} · ${rev ? '+' + Math.round(rev * 100) + '% rev' : '—'}</small></button>`)}</div></div>`)}
      ${locked && html`<div className="warn">Design is locked — opening is too close.</div>`}
    </div>
    <div className="foot" style=${{ gridColumn: '1/-1' }}><button className="btn" onClick=${close}>Cancel</button><button className="btn pri" disabled=${locked || delta > G.cash[0]} onClick=${() => done(doVenueDesign(pr.id, ds))}>Lock in design${delta > 0 ? ' · ' + fmt(delta) : ''}</button></div>
  </div>`;
}

/* ---------- trophy art ---------- */
function TrophySVG({ t, size = 220, shine = true }) {
  const gid = 'tg' + String(t.id).replace(/\W/g, '') + (shine ? 's' : '');
  const title = t.name.length > 22 ? t.name.slice(0, 21) + '…' : t.name;
  return html`<svg viewBox="0 0 200 260" width=${size} height=${size * 1.3} className="trophy">
    <defs><linearGradient id=${gid} x1="0" x2="1"><stop offset="0" stop-color="#8a6417" /><stop offset=".35" stop-color="#f7dc7a" /><stop offset=".55" stop-color="#fff3c4" /><stop offset=".75" stop-color="#d9a92e" /><stop offset="1" stop-color="#7a5512" /></linearGradient>
      <linearGradient id=${gid + 'b'} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2a2a2e" /><stop offset="1" stop-color="#0d0d10" /></linearGradient>
      <clipPath id=${gid + 'c'}><path d="M40 22 H160 C160 92 138 124 100 132 C62 124 40 92 40 22 Z" /><rect x="90" y="130" width="20" height="34" /><path d="M70 164 H130 L138 178 H62 Z" /></clipPath></defs>
    <path d="M44 34 C10 34 8 84 52 96" fill="none" stroke=${`url(#${gid})`} stroke-width="9" stroke-linecap="round" />
    <path d="M156 34 C190 34 192 84 148 96" fill="none" stroke=${`url(#${gid})`} stroke-width="9" stroke-linecap="round" />
    <path d="M40 22 H160 C160 92 138 124 100 132 C62 124 40 92 40 22 Z" fill=${`url(#${gid})`} />
    <ellipse cx="100" cy="22" rx="60" ry="9" fill="#fff1b8" opacity=".9" /><ellipse cx="100" cy="23" rx="52" ry="6" fill="#b4862a" />
    <circle cx="100" cy="68" r="22" fill=${t.c1 || '#1f4e9c'} stroke="#fff3c4" stroke-width="3" />
    <text x="100" y="77" text-anchor="middle" font-size="24">${t.title ? LEAGUES[t.league].icon : t.monument ? '🗽' : (SPORT_ICON[t.sport] || '🏟')}</text>
    <rect x="90" y="130" width="20" height="34" fill=${`url(#${gid})`} /><path d="M70 164 H130 L138 178 H62 Z" fill=${`url(#${gid})`} />
    <rect x="46" y="178" width="108" height="64" rx="4" fill=${`url(#${gid + 'b'})`} stroke="#c9a227" stroke-width="2" />
    <rect x="56" y="186" width="88" height="48" rx="2" fill="#d6b45a" />
    <text x="100" y="199" text-anchor="middle" font-size="8.5" font-weight="800" fill="#2a1e05" font-family="Georgia,serif">${title}</text>
    <text x="100" y="210" text-anchor="middle" font-size="6.5" fill="#3b2a07" font-family="Georgia,serif">${t.title ? t.year + ' ' + t.final : CITY[t.city].name + ' · ' + dateStr(t.day)}</text>
    <text x="100" y="220" text-anchor="middle" font-size="6" fill="#3b2a07" font-family="Georgia,serif">${t.title ? 'Owner · ' + G.name : t.owner || t.monument ? 'Built by ' + G.name : 'Development Partner · ' + Math.round(t.stake * 100) + '%'}</text>
    <text x="100" y="229" text-anchor="middle" font-size="5.6" font-style="italic" fill="#3b2a07" font-family="Georgia,serif">${t.title ? 'Champions of the ' + LEAGUES[t.league].name : 'Ribbon cut with Mayor ' + t.mayor}</text>
    ${shine && html`<g clipPath=${`url(#${gid + 'c'})`}><rect className="shine" x="-60" y="0" width="40" height="260" fill="rgba(255,255,255,.45)" /></g>`}
  </svg>`;
}

/* ---------- ribbon-cutting ceremony ---------- */
function Ceremony({ tro, close }) {
  const [phase, setPhase] = useState(tro.title ? 'trophy' : 'ready');          // ready → cut → trophy (titles go straight to the trophy)
  const cut = () => { setPhase('cut'); window.haptic && haptic('heavy'); setTimeout(() => { setPhase('trophy'); window.haptic && haptic('success'); }, 1500); };
  const st = { name: tro.name, sport: tro.sport || 'football', c1: tro.c1, c2: tro.c2, seats: tro.seats || 40, design: tro.design };
  const scene = useMemo(() => tro.monument ? null : stadiumPreview(st, 420, 230), []);
  const rib = tro.c1 === '#111111' ? '#c8102e' : tro.c1;
  return html`<div className="cere">
    ${(phase !== 'ready') && html`<${Confetti} />`}
    <div className="cere-card">
      <div className="cere-top"><span>${tro.title ? '🏆 CHAMPIONS 🏆' : tro.monument ? 'DEDICATION DAY' : 'OPENING DAY'}</span><b>${tro.title ? tro.year + ' ' + tro.final : tro.name}</b><small>${tro.title ? tro.name + ' · parade with Mayor ' + tro.mayor : CITY[tro.city].name + ' · ' + dateStr(tro.day)}</small></div>
      ${phase !== 'trophy' ? html`<div className="stage">
        ${scene ? html`<img className="cere-bg" src=${scene} />` : html`<div className="cere-bg mon">🗽</div>`}
        <div className="bunting">${Array.from({ length: 14 }, (_, i) => html`<i key=${i} style=${{ background: i % 2 ? tro.c1 : tro.c2 }}></i>`)}</div>
        <div className="people">
          <div className="person mayor"><div className="head"></div><div className="body"><span className="sash">MAYOR</span></div><label>Mayor ${tro.mayor}</label></div>
          <div className="person you"><div className="head"></div><div className="body" style=${{ background: '#1d2a3a' }}><span className="tie" style=${{ background: tro.c1 }}></span></div><label>${G.name}</label></div>
        </div>
        <div className=${'ribbon ' + phase}><i className="l" style=${{ background: rib }}></i><i className="r" style=${{ background: rib }}></i><span className="bow">🎀</span></div>
        ${phase === 'cut' && html`<div className="snip">✂️</div>`}
      </div>
      <div className="cere-cta">${phase === 'ready' ? html`<p className="mute">Mayor ${tro.mayor} hands you the giant scissors. The crowd counts down…</p><button className="btn pri big" onClick=${cut}>✂️ Cut the ribbon</button>` : html`<p className="gold" style=${{ fontWeight: 700 }}>3… 2… 1… ✂️</p>`}</div>`
      : html`<div className="trophywrap"><${TrophySVG} t=${tro} size=${Math.min(300, window.innerWidth * .62)} />
        <div className="cere-cta"><p style=${{ margin: '4px 0 2px' }}><b className="gold">Trophy added to your Trophy Room.</b></p>
          <p className="mute" style=${{ fontSize: 12.5, margin: 0 }}>${tro.title ? 'Confetti on Main Street. The franchise just got more valuable.' : tro.owner ? 'Game-day revenue starts now and every block around it is rising.' : tro.monument ? 'The blocks around it just became landmark addresses.' : `Your ${Math.round(tro.stake * 100)}% partner income starts this month.`}</p>
          <div className="row" style=${{ gap: 8, justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>${tro.title && html`<button className="btn pri" onClick=${() => { close(); UI.h.go('map'); setTimeout(() => { if (UI.h.map) UI.h.map.goCity(tro.city); setTimeout(() => CityView.startParade(tro), 120); }, 60); }}>🎉 Watch the parade</button>`}<button className="btn" onClick=${() => { close(); UI.h.go('ach'); }}>🏆 Trophy Room</button><button className=${tro.title ? 'btn' : 'btn pri'} onClick=${close}>Keep building</button></div></div></div>`}
    </div></div>`;
}
function CeremonyHost() {
  const [q, setQ] = useState([]);
  useEffect(() => { BUS.on(e => {
    if (e.type === 'ribbon') { UI.speed = 0; setQ(x => x.concat([e.tro])); }
    if (e.type === 'bidwon') { UI.speed = 0; UI.h.toast && UI.h.toast('🏆 You won the partnership! Design it now.', 'gold', true); setTimeout(() => UI.h.dlg && UI.h.dlg({ kind: 'vdesign', prid: e.prid }), 300); }
  }); }, []);
  if (!q.length) return null;
  return html`<${Ceremony} key=${q[0].id} tro=${q[0]} close=${() => { setQ(x => x.slice(1)); typeof rerender === 'function' && rerender(true); }} />`;
}
(() => { const d = document.createElement('div'); d.id = 'ceremony-root'; document.body.appendChild(d); ReactDOM.createRoot(d).render(html`<${CeremonyHost} />`); })();

/* ---------- trophy room + stakes (Achievements page) ---------- */
function TrophyRoom() {
  const tr = G.trophies || []; const stakes = (G.projects || []).filter(pr => pr.partner);
  const coming = (G.projects || []).filter(pr => pr.real && !pr.opened && !pr.canceled && pr.announced && isUnlockedCity(pr.c)).sort((a, b) => a.done - b.done).slice(0, 6);
  return html`<div className="card troom"><div className="between"><h3 style=${{ margin: 0 }}>🏆 Trophy Room</h3><span className="mute">${tr.length} ribbon${tr.length === 1 ? '' : 's'} cut</span></div>
    ${tr.length ? html`<div className="shelf">${tr.slice().reverse().map(t => html`<div key=${t.id} className="tcell"><${TrophySVG} t=${t} size=${118} shine=${false} /></div>`)}</div>`
      : html`<p className="mute" style=${{ fontSize: 13 }}>Empty shelf. Win a development partnership on a new stadium, build your own, or commission a monument — then cut the ribbon with the mayor.</p>`}
    ${stakes.length > 0 && html`<h3 style=${{ marginTop: 14 }}>Venue stakes</h3><div className="list">${stakes.map(pr => html`<div key=${pr.id} className="li click" onClick=${() => UI.h.dlg({ kind: 'project', prid: pr.id })}>
      <span style=${{ fontSize: 20 }}>${pr.icon}</span><div style=${{ flex: 1, minWidth: 0 }}><b>${pr.name}</b><div className="mute" style=${{ fontSize: 12 }}>${pct(pr.partner.stake, 0)} · ${CITY[pr.c].name} · ${pr.opened ? 'open' : 'opens ' + ymStr(pr.done)}</div></div>
      <div style=${{ textAlign: 'right' }}><b className="mono gold">${fmt(stakeValue(pr))}</b><div className="mono pos" style=${{ fontSize: 12 }}>${pr.opened ? '+' + fmt(stakeIncome(pr)) + '/mo' : ''}</div></div></div>`)}</div>`}
    ${coming.length > 0 && html`<h3 style=${{ marginTop: 14 }}>Coming soon</h3><div className="list">${coming.map(pr => { const b = bidStatus(pr); return html`<div key=${pr.id} className="li click" onClick=${() => UI.h.dlg({ kind: 'project', prid: pr.id })}>
      <span style=${{ fontSize: 20 }}>${pr.icon}</span><div style=${{ flex: 1, minWidth: 0 }}><b>${pr.name}</b><div className="mute" style=${{ fontSize: 12 }}>${CITY[pr.c].name} · opens ${ymStr(pr.done)} · ${fmt(pr.cost)}</div></div>
      <span className=${'pill ' + (b === 'open' ? 'gold' : '')}>${{ open: 'Bids open', pending: 'Bid in', partner: 'Partner', lost: 'Lost', closed: 'Building', locked: 'Locked' }[b] || b}</span></div>`; })}</div>`}
  </div>`;
}
