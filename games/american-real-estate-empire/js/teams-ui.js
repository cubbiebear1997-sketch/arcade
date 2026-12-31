'use strict';
/* ============================================================
   TEAMS UI — the Teams page, team dialog (buy / run / relocate / sell),
   expansion bids (incl. open expansions where you pick the city)
   ============================================================ */
function Pennant({ tm, size = 54 }) {
  const lg = LEAGUES[tm.lg];
  return html`<svg viewBox="0 0 60 60" width=${size} height=${size} className="pennant">
    <rect x="4" y="4" width="52" height="52" rx="12" fill=${tm.c1} stroke=${tm.c2} stroke-width="3" />
    <path d="M4 40 L56 22 L56 34 L4 52 Z" fill=${tm.c2} opacity=".85" />
    <text x="30" y="31" text-anchor="middle" font-size="17" font-weight="900" fill="#fff" font-family="Sora,Inter,sans-serif" style=${{ paintOrder: 'stroke', stroke: 'rgba(0,0,0,.45)', strokeWidth: 3 }}>${tm.nick.replace(/[^A-Za-z0-9]/g, '').slice(0, 3).toUpperCase()}</text>
    <text x="49" y="52" text-anchor="middle" font-size="11">${lg.icon}</text></svg>`;
}
function TeamRow({ tm, sale, onClick }) {
  return html`<div className="li click teamrow" onClick=${onClick}>
    <${Pennant} tm=${tm} size=${40} />
    <div style=${{ flex: 1, minWidth: 0 }}><b>${tm.name}</b>${tm.owner === 0 && html` <span className="pill gold">YOURS</span>`}${sale && html` <span className="pill gold">FOR SALE</span>`}
      <div className="mute" style=${{ fontSize: 12 }}>${LEAGUES[tm.lg].name} · ${teamVenueName(tm)}${tm.titles.length ? ' · 🏆×' + tm.titles.length : ''}</div></div>
    <div style=${{ textAlign: 'right' }}><b className="mono gold">${fmt(sale ? sale.price : teamValue(tm))}</b><div className="mute mono" style=${{ fontSize: 11 }}>${sale ? 'asking' : 'value'}</div></div></div>`;
}
function TeamsPage() {
  const [lg, setLg] = useState('nfl');
  const teams = G.teams || []; const mine = teams.filter(t => t.owner === 0);
  const sales = (G.teamSale || []).filter(s => teamById(s.id) && teamById(s.id).owner !== 0);
  const bids = (G.expBids || []).filter(b => !b.resolved && b.open == null && isUnlockedCity(b.city));
  const opens = (G.openExp || []).map((x, i) => ({ x, i })).filter(({ x }) => !x.done && G.t >= x.ann);
  const inLg = teams.filter(t => t.lg === lg && t.city).sort((a, b) => teamValue(b) - teamValue(a));
  const size = lgSize(lg, G.t); const offmap = Math.max(0, size - teams.filter(t => t.lg === lg).length);
  const nextExp = TEAM_EVENTS.find(e => e[1] === 'expand' && e[2][1] === lg && ymT(e[0]) > G.t) || null;
  const nextOpen = (G.openExp || []).find(x => x.lg === lg && !x.done);
  return html`<div className="page">
    <div className="between"><div><h1 style=${{ margin: 0 }}>Teams & Leagues</h1><p className="sub" style=${{ margin: '2px 0 0' }}>Only so many franchises exist. Buy one when it hits the market, win an expansion slot, then move it wherever you've built the stadium for it.</p></div></div>
    ${mine.length > 0 && html`<div className="section-t" style=${{ marginTop: 16 }}>Your teams</div>
      <div className="grid" style=${{ gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 12 }}>${mine.map(tm => html`<div key=${tm.id} className="teamcard click" style=${{ background: `linear-gradient(135deg, ${tm.c1}, ${shade(tm.c1, -.5)})`, borderColor: tm.c2 }} onClick=${() => UI.h.dlg({ kind: 'team', id: tm.id })}>
        <div className="row" style=${{ gap: 10 }}><${Pennant} tm=${tm} size=${50} /><div style=${{ flex: 1, minWidth: 0 }}><b style=${{ fontFamily: 'var(--display)', fontSize: 18, color: '#fff' }}>${tm.name}</b><div style=${{ fontSize: 12, opacity: .85, color: '#fff' }}>${LEAGUES[tm.lg].name} · ${teamVenueName(tm)}</div></div></div>
        <div className="row" style=${{ gap: 14, marginTop: 10, fontSize: 12.5, color: '#fff', flexWrap: 'wrap' }}><span>Value <b className="mono">${fmt(teamValue(tm))}</b></span><span>Cash <b className="mono">${fmt(tm.cf || teamValue(tm) * PAYROLL[tm.pay].y / 12)}</b>/mo</span>
          ${tm.rec && html`<span>${tm.rec.year}: <b className="mono">${tm.rec.w}-${tm.rec.l}</b></span>`}${tm.titles.length > 0 && html`<span>🏆 ${tm.titles.join(', ')}</span>`}</div>
        ${tm.reloc && html`<div className="pill gold" style=${{ marginTop: 8 }}>🚚 Moving to ${CITY[tm.reloc.city].name} · ${ymStr(tm.reloc.t)}</div>`}</div>`)}</div>`}
    ${(sales.length + bids.length + opens.length) > 0 && html`<div className="section-t" style=${{ marginTop: 18 }}>On the market</div><div className="list card">
      ${sales.map(s => { const tm = teamById(s.id); return html`<${TeamRow} key=${s.id} tm=${tm} sale=${s} onClick=${() => UI.h.dlg({ kind: 'team', id: tm.id })} />`; })}
      ${bids.map(b => html`<div key=${b.id} className="li click" onClick=${() => UI.h.dlg({ kind: 'teamexp', bid: b.id })}><span style=${{ fontSize: 26 }}>🎉</span><div style=${{ flex: 1 }}><b>${b.spec[3]}</b> <span className="pill gold">EXPANSION</span><div className="mute" style=${{ fontSize: 12 }}>${LEAGUES[b.lg].name} · decision ${ymStr(b.decide)}${b.bid ? ' · your bid is in' : ''}</div></div><b className="mono gold">${fmt(b.fee)}</b></div>`)}
      ${opens.map(({ x, i }) => html`<div key=${'o' + i} className="li click" onClick=${() => UI.h.dlg({ kind: 'teamexp', open: i })}><span style=${{ fontSize: 26 }}>🗺</span><div style=${{ flex: 1 }}><b>${LEAGUES[x.lg].name} expansion — you pick the city</b><div className="mute" style=${{ fontSize: 12 }}>${x.n} new team${x.n > 1 ? 's' : ''} · awarded ${ymStr(x.t)}${(G.expBids || []).some(b => b.open === i) ? ' · your bid is in' : ''}</div></div><b className="mono gold">${fmt(x.fee)}</b></div>`)}
    </div>`}
    <div className="section-t" style=${{ marginTop: 18 }}>Leagues</div>
    <div className="seg" style=${{ marginBottom: 10 }}>${Object.entries(LEAGUES).map(([k, L]) => html`<button key=${k} className=${lg === k ? 'on' : ''} onClick=${() => setLg(k)}>${L.icon} ${L.name}</button>`)}</div>
    <div className="card"><div className="between" style=${{ flexWrap: 'wrap', gap: 8 }}><div><b>${LEAGUES[lg].name}: ${size} franchises</b> <span className="mute" style=${{ fontSize: 12.5 }}>· ${inLg.length} in your 18 cities, ${offmap} elsewhere</span></div>
      <span className="mute" style=${{ fontSize: 12 }}>${nextExp ? `Next expansion: ${nextExp[2][3]} (${nextExp[0][0]})` : nextOpen ? `Next expansion: ${nextOpen.n} team${nextOpen.n > 1 ? 's' : ''}, ${START_YEAR + Math.floor(nextOpen.t / 12)} — city TBD` : 'No expansion scheduled'}</span></div>
      <div className="list" style=${{ marginTop: 10 }}>${inLg.map(tm => html`<${TeamRow} key=${tm.id} tm=${tm} sale=${sales.find(s => s.id === tm.id)} onClick=${() => UI.h.dlg({ kind: 'team', id: tm.id })} />`)}</div></div>
  </div>`;
}

function TeamDlg({ d, close, done }) {
  const tm = teamById(d.id); if (!tm) return html`<p>That team left your markets.</p>`;
  const [tab, setTab] = useState(d.tab || 'main');
  const [nick, setNick] = useState(tm.nick); const [c1, setC1] = useState(tm.c1); const [c2, setC2] = useState(tm.c2);
  const sale = (G.teamSale || []).find(s => s.id === tm.id); const v = teamValue(tm); const L = LEAGUES[tm.lg];
  const mine = tm.owner === 0;
  const Sw = ({ v: val, set }) => html`<div className="swatches">${TEAM_COLORS.map(col => html`<button key=${col} className=${'sw ' + (val === col ? 'on' : '')} style=${{ background: col }} onClick=${() => set(col)}></button>`)}</div>`;
  const head = html`<div className="teamhead" style=${{ background: `linear-gradient(135deg, ${tm.c1}, ${shade(tm.c1, -.55)})`, borderColor: tm.c2 }}>
    <${Pennant} tm=${Object.assign({}, tm, { nick, c1, c2 })} size=${72} />
    <div style=${{ flex: 1, minWidth: 0 }}><div style=${{ fontSize: 10.5, letterSpacing: '.16em', opacity: .85 }}>${L.icon} ${L.name} · ${tm.city ? CITY[tm.city].name.toUpperCase() : ''}</div>
      <h2 style=${{ margin: '2px 0', color: '#fff' }}>${tm.name}</h2><div style=${{ fontSize: 12.5, opacity: .9 }}>Home: ${teamVenueName(tm)}${tm.titles.length ? ' · 🏆 ' + tm.titles.join(', ') : ''}</div></div></div>`;
  if (tab === 'reloc' && mine) {
    const tg = relocTargets(tm); const fee = relocFee(tm);   // base fee; per-stadium fee below
    return html`${head}<h3 style=${{ marginTop: 14 }}>🚚 Move the ${tm.nick}</h3>
      <p className="sub">Pick a stadium in any unlocked city. Your own stadiums (⭐) take any of your teams — if it's built for another sport we convert it as part of the move. Same-city moves are cheap and near-automatic; moving cities costs a league fee and an owners' vote, and the city you leave takes a hit.</p>
      ${tg.length ? html`<div className="list">${tg.map(({ p, own }) => { const odds = relocOdds(tm, p); const dv = v * ((MKT[p.c] || 1) / ((tm.city && MKT[tm.city]) || 1) - 1); const f2 = relocFee(tm, p); const conv = needsConvert(tm, p); const same = p.c === tm.city;
        return html`<div key=${p.id} className="li"><span style=${{ fontSize: 22 }}>${own ? '⭐' : '🏟'}</span><div style=${{ flex: 1, minWidth: 0 }}><b>${p.st.name}</b>${own ? html` <span className="pill gold">YOUR STADIUM</span>` : ''}
          <div className="mute" style=${{ fontSize: 12 }}>${CITY[p.c].name}${same ? ' · same city, quick move' : ''} · ${p.st.seats}K seats · approval ${pct(odds, 0)}${same ? '' : ' · value ' + (dv >= 0 ? '+' : '−') + fmt(Math.abs(dv))}${conv ? ' · converts to ' + (LEAGUES[tm.lg].sport === 'arena' ? 'an arena' : 'a ' + LEAGUES[tm.lg].sport + ' stadium') : ''}</div></div>
          <button className="btn sm pri" disabled=${f2 > G.cash[0] || !!tm.reloc} onClick=${() => done(doRelocate(tm.id, p.id))}>Move · ${fmt(f2)}</button></div>`; })}</div>`
        : html`<div className="warn">No open ${L.sport === 'arena' ? 'arena' : L.sport + ' stadium'} in your unlocked cities. Build your own: pick a lot on the map → Pitch a city project → Stadium.</div>`}
      <div className="foot"><button className="btn" onClick=${() => setTab('main')}>Back</button></div>`;
  }
  if (tab === 'brand' && mine) {
    return html`${head}<h3 style=${{ marginTop: 14 }}>🎨 Rebrand</h3>
      <input className="txt" value=${nick} maxLength=${18} onInput=${e => setNick(e.target.value)} placeholder="Nickname" />
      <div className="row" style=${{ gap: 8, fontSize: 11.5, marginTop: 10 }}><span className="mute" style=${{ width: 70 }}>Primary</span><${Sw} v=${c1} set=${setC1} /></div>
      <div className="row" style=${{ gap: 8, fontSize: 11.5, marginTop: 6 }}><span className="mute" style=${{ width: 70 }}>Accent</span><${Sw} v=${c2} set=${setC2} /></div>
      <div className="foot"><button className="btn" onClick=${() => setTab('main')}>Back</button><button className="btn pri" onClick=${() => done(doRenameTeam(tm.id, nick, c1, c2))}>Save brand</button></div>`;
  }
  return html`${head}
    <div className="kv" style=${{ marginTop: 12 }}>
      <div><span>Franchise value</span><b className="gold">${fmt(v)}</b></div>
      <div><span>League</span><b>${L.name} · ${lgSize(tm.lg, G.t)} teams</b></div>
      ${mine && html`<div><span>Cash to you</span><b className=${(tm.cf || 0) >= 0 ? 'pos' : 'neg'}>${fmt(tm.cf != null ? tm.cf : v * PAYROLL[tm.pay].y / 12)}/mo</b></div>`}
      ${mine && html`<div><span>Roster strength</span><b>${Math.round(tm.str * 100)}/100</b></div>`}
      ${tm.rec && html`<div><span>${tm.rec.year} season</span><b>${tm.rec.w}-${tm.rec.l}${tm.rec.po ? ' · playoffs' : ''}</b></div>`}
      ${mine && tm.paid && html`<div><span>You paid</span><b>${fmt(tm.paid)}</b></div>`}
    </div>
    ${mine && (() => { const hp = tm.vp != null ? G.props[tm.vp] : null; const vo = hp ? venueOwner(hp) : null; const yr = Math.floor(G.t / 12); const n = districtCount(tm);
      return html`<div className="ownbox">
        <div className="row" style=${{ gap: 10, alignItems: 'flex-start' }}><span style=${{ fontSize: 22 }}>${!hp ? '🏟' : hp.owner === 0 ? '🔑' : vo[0] === 'team' ? '🔑' : '🏛'}</span><div style=${{ flex: 1 }}>
          <b>${!hp ? 'No home stadium on the map' : hp.owner === 0 ? `You own ${hp.st.name}` : vo[0] === 'team' ? `${hp.st.name} — team-owned` : `Renting ${hp.st.name}`}</b>
          <div className="mute" style=${{ fontSize: 12 }}>${!hp ? 'Build one and move in — same-city moves are cheap.' : hp.owner === 0 ? 'Every game-day dollar and the naming rights are yours.' : `Owned by ${vo[1]} · lease ${fmt((tm.rent || leaseRent(tm)) * 12)}/yr${vo[0] === 'public' ? ' · you can ask the city to fund renovations' : ''}`}</div></div></div>
        ${hp && html`<div className="row" style=${{ gap: 10, alignItems: 'flex-start', marginTop: 8 }}><span style=${{ fontSize: 22 }}>🏘</span><div style=${{ flex: 1 }}><b>Ballpark district: ${n} of your properties</b><div className="mute" style=${{ fontSize: 12 }}>Anything you own within 3 blocks earns +15%, right next door +25% — game-day crowds.</div></div></div>`}
        <div className="row" style=${{ gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
          ${hp && html`<button className="btn sm" onClick=${() => { close(); UI.h.go('map'); setTimeout(() => { if (UI.h.map) { UI.h.map.goCity(hp.c); UI.h.map.setOverlay('sale'); CityView.centerOn(hp.x - .5, hp.y - .5); CityView.tgt.z = 1.5; UI.h.toast('🏘 Gold = for sale near your stadium. Buy the district.', 'gold'); } }, 60); }}>🏘 Develop the district</button>`}
          ${hp && hp.owner !== 0 && html`<button className="btn sm" onClick=${() => UI.h.dlg({ kind: 'propose', pid: hp.id, customize: true })}>🎨 Renovate${vo && vo[0] === 'public' ? ' (ask the city)' : ''}</button>`}
          ${hp && hp.owner !== 0 && html`<button className="btn sm" disabled=${stadiumBuyPrice(hp) > G.cash[0]} onClick=${() => done(doBuyStadium(hp.id), true)}>🔑 Buy the building · ${fmt(stadiumBuyPrice(hp))}</button>`}
          <button className="btn sm" onClick=${() => { close(); UI.h.go('map'); setTimeout(() => { if (UI.h.map && tm.city) { UI.h.map.goCity(tm.city); UI.h.toast('🏗 Tap a lot in the middle of a block → Pitch a city project → Stadium. Then move the team in across town.', 'gold'); } }, 60); }}>🏗 Build a new stadium</button>
        </div></div>
      <div className="section-t" style=${{ margin: '14px 0 6px' }}>Owner moves <span className="mute" style=${{ textTransform: 'none', letterSpacing: 0 }}>· once a year each</span></div>
      <div className="vopts">${Object.entries(TEAM_MOVES).map(([k, M]) => html`<button key=${k} disabled=${(tm.moves || {})[k] === yr || teamMoveCost(tm, k) > G.cash[0]} onClick=${() => done(doTeamMove(tm.id, k), true)}>${M.n}<small>${(tm.moves || {})[k] === yr ? 'done this year' : fmt(teamMoveCost(tm, k)) + ' · roster +' + Math.round(M.str * 100)}</small></button>`)}</div>`; })()}
    ${mine && html`<div style=${{ marginTop: 12 }}><div className="section-t" style=${{ marginBottom: 6 }}>Payroll</div><div className="seg">${Object.entries(PAYROLL).map(([k, P]) => html`<button key=${k} className=${tm.pay === k ? 'on' : ''} onClick=${() => done(doSetPayroll(tm.id, k), true)}>${P.n}</button>`)}</div>
      <div className="mute" style=${{ fontSize: 11.5, marginTop: 6 }}>Penny-pinch = more cash now, roster slides. All-in = you lose money but the roster climbs toward a title. Titles raise the franchise value.</div></div>`}
    ${tm.reloc && html`<div className="note" style=${{ marginTop: 12 }}>🚚 Moving to ${G.props[tm.reloc.pid].st.name}, ${CITY[tm.reloc.city].name} — ${ymStr(tm.reloc.t)}.</div>`}
    ${sale && !mine && html`<div className="bidbox"><b>💼 For sale — asking ${fmt(sale.price)}</b><div className="mute" style=${{ fontSize: 12.5, marginTop: 4 }}>Window closes ${ymStr(sale.until)}. Leagues cap team debt, so it's an all-cash deal.</div></div>`}
    <div className="foot"><button className="btn" onClick=${close}>Close</button>
      ${sale && !mine && html`<button className="btn pri" disabled=${sale.price > G.cash[0]} onClick=${() => done(doBuyTeam(tm.id))}>Buy the ${tm.nick} · ${fmt(sale.price)}</button>`}
      ${mine && html`<button className="btn ghost" onClick=${() => setTab('brand')}>🎨 Rebrand</button><button className="btn ghost" disabled=${!!tm.reloc} onClick=${() => setTab('reloc')}>🚚 Relocate</button><button className="btn ghost" onClick=${() => done(doSellTeam(tm.id))}>Sell · ${fmt(v * .97)}</button>`}
      ${tm.vp != null && html`<button className="btn ghost" onClick=${() => { const p = G.props[tm.vp]; close(); UI.h.go('map'); setTimeout(() => { if (UI.h.map) { UI.h.map.goCity(p.c); CityView.centerOn(p.x - .5, p.y - .5); BUS.emit({ type: 'select', id: p.id }); } }, 40); }}>📍 Stadium</button>`}</div>`;
}

function ExpDlg({ d, close, done }) {
  const [prem, setPrem] = useState(.1);
  const ownIn = c => G.props.filter(q => q.type === 'stadium' && q.owner === 0 && q.c === c);
  const [epid, setEpid] = useState(null);
  if (d.bid) {
    const b = (G.expBids || []).find(x => x.id === d.bid); if (!b) return html`<p>Closed.</p>`; const mineSt = ownIn(b.city);
    const pay = Math.round(b.fee * (1 + prem)); const odds = expOdds(b, prem); const tm = teamFromSpec(b.spec);
    return html`<div className="teamhead" style=${{ background: `linear-gradient(135deg, ${tm.c1}, ${shade(tm.c1, -.55)})`, borderColor: tm.c2 }}><${Pennant} tm=${tm} size=${72} />
      <div><div style=${{ fontSize: 10.5, letterSpacing: '.16em', opacity: .85 }}>${LEAGUES[b.lg].name} EXPANSION</div><h2 style=${{ margin: '2px 0', color: '#fff' }}>${b.spec[3]}</h2><div style=${{ fontSize: 12.5, opacity: .9 }}>Franchise fee ${fmt(b.fee)} · decision ${ymStr(b.decide)}</div></div></div>
      ${b.bid ? html`<div className="bidbox"><b>📨 Your bid: ${fmt(b.bid.pay)}</b><div className="mute" style=${{ fontSize: 12.5 }}>Odds ${pct(b.bid.odds, 0)} · refunded if you lose</div></div>`
        : html`<div className="bidbox"><b>Be the founding owner</b><p className="mute" style=${{ fontSize: 12.5, margin: '6px 0 10px' }}>Rival ownership groups are bidding too. A bigger offer and a bigger footprint in ${CITY[b.city].name} help. Lose and your escrow comes back.</p>
          <label className="slab">Offer above the fee <b className="mono">+${pct(prem, 0)}</b></label><input type="range" min="0" max="40" value=${Math.round(prem * 100)} onInput=${e => setPrem(+e.target.value / 100)} />
          ${mineSt.length > 0 && html`<div className="section-t" style=${{ margin: '10px 0 6px' }}>Where they'll play</div><div className="list">
            <div className=${'li click ' + (epid == null ? 'sel' : '')} onClick=${() => setEpid(null)}><span style=${{ fontSize: 20 }}>🏟</span><div style=${{ flex: 1 }}><b>The league's pick (real history)</b></div>${epid == null ? '✓' : ''}</div>
            ${mineSt.map(q => html`<div key=${q.id} className=${'li click ' + (epid === q.id ? 'sel' : '')} onClick=${() => setEpid(q.id)}><span style=${{ fontSize: 20 }}>⭐</span><div style=${{ flex: 1 }}><b>${q.st.name}</b><div className="mute" style=${{ fontSize: 12 }}>Your stadium · ${q.st.seats}K seats${!sportMatch(b.lg, q) ? ' · converted for ' + LEAGUES[b.lg].name + ' play' : ''} · +8% odds</div></div>${epid === q.id ? '✓' : ''}</div>`)}</div>`}
          <div className="kv"><div><span>Escrow</span><b className=${pay > G.cash[0] ? 'neg' : 'gold'}>${fmt(pay)}</b></div><div><span>Win odds</span><b>${pct(clamp(odds + (epid != null ? .08 : 0), .05, .9), 0)}</b></div></div></div>`}
      <div className="foot"><button className="btn" onClick=${close}>Close</button>${!b.bid && html`<button className="btn pri" disabled=${pay > G.cash[0]} onClick=${() => done(doExpBid(b.id, prem, epid))}>Bid · ${fmt(pay)}</button>`}</div>`;
  }
  const x = G.openExp[d.open]; const L = LEAGUES[x.lg];
  const tg = openExpTargets(x.lg); const [pid, setPid] = useState(tg[0] ? tg[0].id : null);
  const [nick, setNick] = useState(['Founders', 'Monarchs', 'Pioneers', 'Lightning', 'Outlaws', 'Comets'][d.open % 6]); const [c1, setC1] = useState('#1f4e9c'); const [c2, setC2] = useState('#e8b923');
  const p = pid != null ? G.props[pid] : null; const pay = Math.round(x.fee * (1 + prem));
  const odds = p ? clamp(expOdds({ city: p.c }, prem) + (p.owner === 0 ? .12 : 0) + (MKT[p.c] || 1) * .05, .05, .9) : 0;
  const already = (G.expBids || []).some(b => b.open === d.open);
  const Sw = ({ v: val, set }) => html`<div className="swatches">${TEAM_COLORS.map(col => html`<button key=${col} className=${'sw ' + (val === col ? 'on' : '')} style=${{ background: col }} onClick=${() => set(col)}></button>`)}</div>`;
  const tm = { nick, c1, c2, lg: x.lg };
  return html`<h2>${L.icon} ${L.name} expansion — your city, your team</h2><p className="sub">${x.n} new franchise${x.n > 1 ? 's' : ''}, awarded ${ymStr(x.t)}. Pick the stadium, name the team, pick the colors. Owning the stadium is the strongest pitch.</p>
    ${already ? html`<div className="bidbox"><b>📨 Your bid is in.</b></div>` : tg.length === 0 ? html`<div className="warn">No open ${L.sport === 'arena' ? 'arena' : L.sport + ' stadium'} in your unlocked cities. Build one first (Pitch a city project → Stadium).</div>` : html`
    <div className="section-t" style=${{ margin: '10px 0 6px' }}>Stadium</div>
    <div className="list">${tg.map(v => html`<div key=${v.id} className=${'li click ' + (pid === v.id ? 'sel' : '')} onClick=${() => setPid(v.id)}><span style=${{ fontSize: 20 }}>${v.owner === 0 ? '⭐' : '🏟'}</span><div style=${{ flex: 1 }}><b>${v.st.name}</b><div className="mute" style=${{ fontSize: 12 }}>${CITY[v.c].name} · ${v.st.seats}K seats${v.owner === 0 ? ' · yours' : ''}</div></div>${pid === v.id ? '✓' : ''}</div>`)}</div>
    <div className="row" style=${{ gap: 12, marginTop: 12, alignItems: 'center' }}><${Pennant} tm=${tm} size=${64} /><div style=${{ flex: 1 }}>
      <input className="txt" value=${nick} maxLength=${18} onInput=${e => setNick(e.target.value)} placeholder="Team nickname" />
      <div className="mute" style=${{ fontSize: 12, marginTop: 4 }}>${p ? CITY[p.c].name + ' ' + nick : ''}</div></div></div>
    <div className="row" style=${{ gap: 8, fontSize: 11.5, marginTop: 10 }}><span className="mute" style=${{ width: 70 }}>Primary</span><${Sw} v=${c1} set=${setC1} /></div>
    <div className="row" style=${{ gap: 8, fontSize: 11.5, marginTop: 6 }}><span className="mute" style=${{ width: 70 }}>Accent</span><${Sw} v=${c2} set=${setC2} /></div>
    <label className="slab" style=${{ marginTop: 10 }}>Offer above the fee <b className="mono">+${pct(prem, 0)}</b></label><input type="range" min="0" max="40" value=${Math.round(prem * 100)} onInput=${e => setPrem(+e.target.value / 100)} style=${{ width: '100%', accentColor: 'var(--gold)' }} />
    <div className="kv"><div><span>Escrow</span><b className=${pay > G.cash[0] ? 'neg' : 'gold'}>${fmt(pay)}</b></div><div><span>Win odds</span><b>${pct(odds, 0)}</b></div></div>`}
    <div className="foot"><button className="btn" onClick=${close}>Close</button>${!already && tg.length > 0 && html`<button className="btn pri" disabled=${!p || !nick.trim() || pay > G.cash[0]} onClick=${() => done(doOpenExpBid(d.open, pid, nick.trim(), c1, c2, prem))}>Bid · ${fmt(pay)}</button>`}</div>`;
}
