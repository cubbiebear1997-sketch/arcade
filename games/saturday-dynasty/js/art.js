/* Saturday Dynasty: drawn trophy art, the aerial stadium view, donor profiles and the first-job interview.
   The trophy NAMES are real. The art is drawn here, not photographed. Donors are invented people
   built on recognizable kinds of booster. Stadium decks are approximate, from general knowledge. */
(function () {
  'use strict';
  const D = SD.data, E = SD.eng, U = SD.ui, V = SD.views, A = U.actions, G = () => E.get();
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), money = E.money;
  const hex = (c) => { c = c.replace('#', ''); if (c.length === 3) c = c.split('').map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(c.substr(i, 2), 16)); };
  const mix = (a, b, t) => { const x = hex(a), y = hex(b); return 'rgb(' + x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',') + ')'; };
  const lumOf = (c) => { const [r, g, b] = hex(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

  // ---------------------------------------------------------------- rivalry trophies
  const KIND = [
    [/axe/i, 'axe'], [/jug/i, 'jug'], [/bucket/i, 'bucket'], [/floyd/i, 'pig'], [/bell/i, 'bell'], [/boot/i, 'boot'], [/cannon/i, 'cannon'], [/skillet/i, 'skillet'], [/keg/i, 'keg'],
    [/spittoon/i, 'spittoon'], [/shillelagh/i, 'club'], [/wheel/i, 'wheel'], [/\bcan\b/i, 'can'], [/golden hat/i, 'hat'], [/lincoln/i, 'tophat'], [/egg/i, 'egg'], [/illibuck/i, 'turtle'],
    [/paul bunyan trophy|shula/i, 'statue'], [/rifle/i, 'rifle'], [/oar/i, 'oar'], [/megaphone/i, 'megaphone'], [/belt/i, 'belt'], [/spurs/i, 'spurs'], [/chair/i, 'chair'], [/heartland/i, 'bull'], [/cup/i, 'cup'],
  ];
  const MAT = { axe: 'iron', jug: 'clay', bucket: 'wood', pig: 'bronze', bell: 'brass', boot: 'bronze', cannon: 'iron', skillet: 'iron', keg: 'wood', spittoon: 'brass', club: 'wood', wheel: 'wood', can: 'silver', hat: 'gold', tophat: 'bronze', egg: 'gold', turtle: 'wood', statue: 'bronze', rifle: 'wood', oar: 'wood', megaphone: 'brass', belt: 'gold', spurs: 'silver', chair: 'wood', bull: 'bronze', cup: 'silver', plaque: 'gold' };
  const SHAPE = {
    cup: '<path d="M20 12h24c0 15-4 23-12 23S20 27 20 12z"/><path d="M20 15c-8-1-9 12 2 13M44 15c8-1 9 12-2 13" fill="none" stroke-width="3"/><path d="M29 34h6v9h5v4H24v-4h5z"/>',
    bell: '<path d="M32 9c-9 0-13 8-13 20l-5 11h36l-5-11c0-12-4-20-13-20z"/><circle cx="32" cy="43" r="4"/><path d="M27 9h10v-3H27z"/>',
    axe: '<path d="M43 8l5 4L22 48l-5-4z" class="alt"/><path d="M44 9c-10-6-21-3-27 6l14 9c2-6 7-10 13-15z"/>',
    jug: '<path d="M27 8h10v8l4 5c6 7 6 20 0 26H23c-6-6-6-19 0-26l4-5z"/><path d="M37 13c9 0 10 11 3 13" fill="none" stroke-width="3.5"/>',
    bucket: '<path d="M18 20h28l-4 28H22z"/><path d="M19 27h26M20.5 38h23" stroke="#3b2a18" stroke-width="2.2" fill="none"/><path d="M19 21c2-14 24-14 26 0" fill="none" stroke-width="2.5" class="alts"/>',
    pig: '<ellipse cx="30" cy="31" rx="17" ry="11"/><circle cx="48" cy="27" r="8"/><path d="M54 26h5v6h-5zM44 19l2-6 4 5M21 40v8h5v-7M36 41v7h5v-8"/><path d="M13 29c-5-2-5-8 0-6" fill="none" stroke-width="2"/>',
    boot: '<path d="M24 8h14v24l14 6c3 2 3 9 0 10H22c-2-9 2-14 2-22z"/><path d="M22 48h31v-3H22z" class="alt"/>',
    cannon: '<path d="M10 22l34-10 4 10-34 12z"/><circle cx="34" cy="38" r="11" class="alt"/><circle cx="34" cy="38" r="3"/><path d="M34 27v22M23 38h22M26 30l16 16M42 30L26 46" stroke="#1d1f22" stroke-width="1.6" fill="none"/>',
    skillet: '<circle cx="26" cy="32" r="15"/><circle cx="26" cy="32" r="11" class="alt"/><path d="M39 26l18-7 2 5-17 8z"/>',
    keg: '<path d="M20 12h24c5 8 5 28 0 36H20c-5-8-5-28 0-36z"/><path d="M18 20h28M17 30h30M18 40h28" stroke="#2b2b2b" stroke-width="2.4" fill="none"/>',
    spittoon: '<path d="M16 12h32l-8 12c9 4 10 20 2 24H22c-8-4-7-20 2-24z"/>',
    club: '<path d="M46 8c6 2 8 9 4 13L24 48l-7-6L42 14c-1-3 1-6 4-6z"/><circle cx="46" cy="14" r="2" class="alt"/><circle cx="39" cy="24" r="2" class="alt"/>',
    wheel: '<circle cx="32" cy="29" r="19"/><circle cx="32" cy="29" r="14" fill="#1a1c20" opacity=".55"/><path d="M32 10v38M13 29h38M19 16l26 26M45 16L19 42" stroke-width="3" fill="none"/><circle cx="32" cy="29" r="4"/>',
    can: '<path d="M26 8h12v7l6 7v26H20V22l6-7z"/><path d="M20 28h24M20 40h24" stroke="#444" stroke-width="1.6" fill="none"/><path d="M20 26c-6 0-6 9 0 9M44 26c6 0 6 9 0 9" fill="none" stroke-width="2.4"/>',
    hat: '<path d="M6 38c10-8 42-8 52 0-10 9-42 9-52 0z"/><path d="M19 35c0-18 4-24 8-24 3 0 3 3 5 3s2-3 5-3c4 0 8 6 8 24-8 4-18 4-26 0z"/><path d="M19 32c8 3 18 3 26 0" stroke="#5d4310" stroke-width="2.4" fill="none"/>',
    tophat: '<path d="M10 42h44v5H10z"/><path d="M19 10h26v32H19z"/><path d="M19 34h26v5H19z" class="alt"/>',
    egg: '<ellipse cx="32" cy="28" rx="13" ry="18"/><path d="M26 20c2-5 6-7 10-6" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>',
    turtle: '<path d="M12 40c0-16 9-24 20-24s20 8 20 24z"/><path d="M22 40c1-9 5-14 10-16 5 2 9 7 10 16M32 16v24M17 30l10 3M47 30l-10 3" stroke="#2f2112" stroke-width="1.8" fill="none"/><circle cx="55" cy="36" r="5"/><path d="M16 40v6h6v-6M42 40v6h6v-6"/>',
    statue: '<circle cx="32" cy="12" r="6"/><path d="M24 20h16l4 14h-5l-1 14h-5l-1-10-1 10h-5l-1-14h-5z"/>',
    rifle: '<path d="M8 44l8-10 34-22 3 3-33 23-2 8z"/><path d="M8 44l10-2-4-8z" class="alt"/>',
    oar: '<path d="M50 8l4 4-26 26-4-4z" class="alt"/><path d="M26 34l5 5-9 11c-3 3-9-3-6-6z"/>',
    megaphone: '<path d="M12 22l34-12v36L12 34z"/><path d="M46 8h5v40h-5z" class="alt"/><path d="M12 22h-4v12h4z"/>',
    belt: '<path d="M4 22h56v14H4z" class="alt"/><path d="M22 12h20l6 17-6 17H22l-6-17z"/><circle cx="32" cy="29" r="7" class="alt"/>',
    spurs: '<path d="M14 12c-6 22 30 22 24 0" fill="none" stroke-width="5"/><path d="M26 28v8"/><path d="M26 36l3 6 7-2-4 5 4 5-7-2-3 6-3-6-7 2 4-5-4-5 7 2z"/>',
    chair: '<path d="M20 6h5v24h16v-4h5v22h-5V35H25v13h-5z"/><path d="M20 12h20v4H20zM20 20h20v4H20z" class="alt"/>',
    bull: '<path d="M10 24c0-4 4-6 8-6h22c6 0 10 3 12 7l6 2v7l-7 1-3 3v10h-5v-9H26v9h-5V38c-6-2-11-6-11-14z"/><path d="M50 22c0-6 4-9 8-9M46 22c-1-6-5-9-9-9" fill="none" stroke-width="2.6" class="alts"/>',
    plaque: '<path d="M16 8h32v22c0 10-8 16-16 19-8-3-16-9-16-19z"/><path d="M32 16l3.5 7 7.5 1-5.5 5.3 1.4 7.7-6.9-3.7-6.9 3.7 1.4-7.700L21 24l7.5-1z" class="alt"/>',
  };
  const GRAD = { gold: ['#fff1a8', '#e2b23a', '#8a6410'], bronze: ['#f0c79a', '#b0703a', '#5c3414'], brass: ['#fbeaa0', '#c9a23c', '#6e5512'], silver: ['#ffffff', '#c3c9d1', '#6f7884'], iron: ['#aab0b8', '#555b64', '#1d2025'], wood: ['#e0b784', '#9a6a3a', '#4a2f14'], clay: ['#d9a878', '#8c5a34', '#44260f'] };
  U.trophyKind = (name) => { for (const k of KIND) if (k[0].test(name)) return k[1]; return 'plaque'; };
  U.trophyArt = (name, size, ghost) => { const k = U.trophyKind(name), m = MAT[k] || 'gold', g = GRAD[m], alt = GRAD[m === 'wood' || m === 'clay' ? 'iron' : m === 'iron' ? 'wood' : 'bronze'], id = 'tg' + m;
    return `<svg class="tart${ghost ? ' ghost' : ''}" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${esc(name)}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${g[0]}"/><stop offset=".45" stop-color="${g[1]}"/><stop offset="1" stop-color="${g[2]}"/></linearGradient><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${alt[0]}"/><stop offset=".5" stop-color="${alt[1]}"/><stop offset="1" stop-color="${alt[2]}"/></linearGradient><linearGradient id="tbase" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4526"/><stop offset="1" stop-color="#2c1a0c"/></linearGradient></defs>
<ellipse cx="32" cy="59" rx="24" ry="3.5" fill="rgba(0,0,0,.28)"/><path d="M12 50h40l3 8H9z" fill="url(#tbase)"/><path d="M22 53h20v3H22z" fill="#d9b24a"/><g fill="url(#${id})" stroke="${g[2]}" stroke-width=".9" stroke-linejoin="round" class="tsh" style="--alt:url(#${id}a)">${SHAPE[k]}</g><path d="M22 14c3-4 8-6 12-5" stroke="#fff" stroke-width="1.6" fill="none" opacity=".45" stroke-linecap="round"/></svg>`.replace(/(\d)\.(\d)00\b/g, '$1.$2'); };
  V.trophyShelf = () => { const g = G(), me = g.me, rs = D.rivOf(me).filter((r) => r.trophy), tri = ['ARMY', 'NAVY', 'AFA'].includes(me), cic = tri ? `<div class="tsl ${g.cic === me ? 'mine' : ''}">${U.trophyArt('Commander-in-Chief Cup', 84, g.cic !== me)}<b>Commander-in-Chief’s Trophy</b><span>${g.cic === me ? 'In your case' : 'In ' + esc(D.byId[g.cic || 'NAVY'].name) + '’s case'}</span><span class="mute">Army, Navy and Air Force</span></div>` : ''; if (!rs.length && !tri) return '';
    return `<div class="tshelf">${cic}${rs.map((r) => { const mine = g.troph[r.i] === me, opp = r.a === me ? r.b : r.a, rr = g.riv[r.i] || { mw: 0, ow: 0 }; return `<div class="tsl ${mine ? 'mine' : ''}">${U.trophyArt(r.trophy, 84, !mine && !!g.troph[r.i])}<b>${esc(r.trophy)}</b><span>${mine ? 'In your case' : g.troph[r.i] ? 'In ' + esc(D.byId[g.troph[r.i]].name) + '’s case' : 'On the line this fall'}</span><span class="mute">vs ${esc(D.byId[opp].name)} · ${rr.mw}-${rr.ow} under you</span></div>`; }).join('')}</div><p class="mute" style="margin:6px 0 0">The trophy names are real. The art is drawn for the game, not photographed.</p>`; };

  // ---------------------------------------------------------------- Army–Navy
  V.anBanner = (g) => `<div class="anban"><div class="anrow"><span class="ant" style="background:${D.byId.ARMY.c1};color:${lumOf(D.byId.ARMY.c1) > 0.6 ? '#111' : '#fff'}">ARMY</span><b>The Army–Navy Game</b><span class="ant" style="background:${D.byId.NAVY.c1};color:#fff">NAVY</span></div><p>${esc(g.site)} · the only game in the country today.</p><ul><li>The Corps of Cadets and the Brigade of Midshipmen march on before kickoff.</li><li>Both student bodies stand for the whole game.</li><li>Both alma maters are sung at the end. The winner sings second.</li><li>${esc(D.byId[E.get().cic || 'NAVY'].name)} holds the Commander-in-Chief’s Trophy.</li></ul></div>`;
  V.anShow = () => { const g = G(); return ['ARMY', 'NAVY', 'AFA'].includes(g.me) || ['ccg', 'an', 'post'].includes(g.phase) ? V.anCard() : ''; };
  const pre0 = V.pregame; V.pregame = () => { const h = pre0(), g = G(); if (!h || !g || g.phase !== 'an') return h; const ag = E.anGame(); return ag ? V.anBanner(ag) + h : h; };
  V.anCard = () => { const g = G(), ag = E.anGame(); if (!ag) return ''; const a = g.an && g.an.y === g.year ? g.an : null, tri = ['ARMY', 'NAVY', 'AFA'].includes(g.me);
    return `<div class="card ancard"><h3>Army–Navy <span>${E.fmtDate(E.weekDate(15))} · ${esc(ag.site)}</span></h3>${a ? `<div class="anres"><span>${U.badge(a.w, 34)}<b>${esc(D.byId[a.w].name)}</b><i>${a.ws}</i></span><span>${U.badge(a.l, 34)}<b>${esc(D.byId[a.l].name)}</b><i>${a.ls}</i></span></div><p class="mute" style="margin:6px 0 0">${esc(D.byId[a.w].name)} sang second. ${esc(D.byId[a.cic].name)} ${a.kept ? 'keeps' : 'holds'} the Commander-in-Chief’s Trophy.</p>` : `<div class="anres"><span>${U.badge('ARMY', 34)}<b>Army</b><i>${E.T('ARMY').w}-${E.T('ARMY').l}</i></span><span>${U.badge('NAVY', 34)}<b>Navy</b><i>${E.T('NAVY').w}-${E.T('NAVY').l}</i></span></div><p class="mute" style="margin:6px 0 0">Played alone on the second Saturday of December, after the title games. ${esc(D.byId[g.cic || 'NAVY'].name)} holds the Commander-in-Chief’s Trophy.</p>`}${(g.anHist || []).length > 1 ? `<p class="mute" style="margin:4px 0 0">Under your watch: ${['ARMY', 'NAVY'].map((k) => D.byId[k].name + ' ' + g.anHist.filter((x) => x.w === k).length).join(', ')}.</p>` : ''}${tri ? '' : ''}</div>`; };

  // ---------------------------------------------------------------- donors
  D.dtypes = {
    mogul: ['The shoe mogul', 'Founded a sportswear company. Builds facilities on a scale no one else can and wants the program to look like nothing else in the country.', 'fac', 2.2, 0.6, 'sportswear'],
    oil: ['The wildcatter', 'Oil and gas money. Gives enormous sums in a good year, wants the stadium to carry the family name, and goes quiet when the team loses.', 'tier', 1.8, 1.5, 'oil and gas'],
    dealer: ['The dealership king', 'Owns car lots across the state. First in line to put players in commercials and first to call you on Sunday morning.', 'nil', 0.9, 1.2, 'auto dealerships'],
    fund: ['The hedge fund alum', 'Made a fortune in New York and wants a say in who coaches. Generous after a win and gone after two losses.', 'nil', 1.5, 1.8, 'private equity'],
    family: ['The old family', 'Third generation of givers. Patient through a bad year, steady every year, and uneasy about debt.', 'tier', 1.0, 0.4, 'regional banking'],
    retail: ['The retail heir', 'A discount-store fortune. Quiet, loyal and happy to pay for the building players walk into every day.', 'fac', 1.6, 0.7, 'grocery chain'],
    poultry: ['The poultry baron', 'Built an agribusiness from one plant. Sits in the same seats as forty years ago and wants more of them filled.', 'tier', 1.1, 1.0, 'agribusiness'],
    tech: ['The software founder', 'Sold a company before forty. Thinks in data, pays for the roster and expects the department to run like a startup.', 'nil', 1.4, 1.3, 'software'],
  };
  E.donorType = (d, i) => { if (!d.type || !D.dtypes[d.type]) { const ks = Object.keys(D.dtypes).filter((k) => D.dtypes[k][2] === d.love); d.type = ks[(i + d.n.length) % ks.length] || 'family'; } return D.dtypes[d.type]; };
  E.dressDonors = () => { const g = G(), used = {}; g.donors.forEach((d, i) => { const ks = Object.keys(D.dtypes).filter((k) => D.dtypes[k][2] === d.love && !used[k]); const k = ks.length ? ks[Math.floor(Math.random() * ks.length)] : Object.keys(D.dtypes).find((x) => !used[x]) || 'family'; used[k] = 1; d.type = k; const t = D.dtypes[k]; d.biz = t[5]; d.love = t[2]; d.cap = +Math.max(1, d.cap * t[3] / 1.4).toFixed(0); d.temper = t[4]; }); };
  V.donorCards = () => { const g = G(), want = { tier: 'The stadium', fac: 'Football facilities', nil: 'The roster' };
    return `<div class="dcards">${g.donors.map((d, i) => { const t = E.donorType(d, i), tm = d.temper || t[4], hue = (d.n.charCodeAt(0) * 37 + d.n.length * 53) % 360; return `<div class="dcard"><div class="dtop"><span class="dav" style="background:hsl(${hue} 38% 34%)">${esc(d.n.split(' ').map((x) => x[0]).slice(0, 2).join(''))}</span><div><b>${esc(d.n)}</b><span class="dty">${t[0]}</span></div></div><p>${t[1]}</p><div class="dst"><span><i>Wants to fund</i>${want[d.love]}</span><span><i>Gift ceiling</i>${money(d.cap)}</span><span><i>Given</i>${money(d.given)}</span><span><i>Temper</i>${tm >= 1.4 ? 'Runs hot' : tm <= 0.7 ? 'Patient' : 'Even'}</span></div><div class="dcf"><span class="mute">Confidence</span>${U.meter(d.conf)}${d.cool > 0 ? `<span class="mute">Rests ${d.cool} yr</span>` : ''}</div></div>`; }).join('')}</div><p class="mute" style="margin:8px 0 0">These are invented people built on familiar kinds of booster. Ask for a lead gift when you price out a project. A donor who gives rests for three years. A donor who runs hot swings harder with every season.</p>`; };

  // ---------------------------------------------------------------- the first-job interview
  const IVW = { pres: ['The president', '#3c5a80'], boost: ['The biggest booster in the room', '#8a5a1c'], coach: ['The head coach', '#3f6b46'], chair: ['The board chair', '#6a3d6e'] };
  const ivScenes = (id) => { const s = D.byId[id], cf = D.confs[s.conf], rv = D.rivOf(id)[0], opp = rv ? D.byId[rv.a === id ? rv.b : rv.a] : null, big = s.cap >= 45000;
    return [
      { who: 'pres', set: `A conference room off the president’s office in ${esc(s.city)}. Four people, one pitcher of water.`, q: `“Tell us why ${esc(s.name)}. And please do not say the facilities.”`, a: [
        ['“Because ' + esc(cf.name) + ' football matters in this town, and I plan to stay.”', 'She writes one word on her pad and underlines it.', 2, { board: 6 }, 'The board trusts you: confidence +6'],
        ['“Because you can win here faster than anyone in this room thinks.”', 'The booster grins. The president does not.', s.pres >= 34 ? 2 : 1, { donor: 4, board: -2 }, 'Donors +4, board −2'],
        ['“Because ' + esc(s.stadium) + ' holds ' + s.cap.toLocaleString() + ' people and you are not getting paid for them.”', 'The board chair looks up from his phone for the first time.', big ? 2 : 1, { cash: 0.25 }, 'A bigger opening reserve: cash +25%']] },
      { who: 'boost', set: 'He has had the same seats for thirty years and has not touched his water.', q: opp ? `“We play ${esc(opp.name)} every year${rv.trophy ? ' for ' + esc(rv.trophy) : ''}. What do I tell the people at my table?”` : '“We have not played a game that mattered in November for years. What do I tell the people at my table?”', a: [
        [opp ? '“Tell them we win it. This year.”' : '“Tell them November matters again. This year.”', 'He slaps the table. It is on the record now.', 2, { donor: 10, board: -3, vow: 1 }, 'Donors +10. You promised it out loud: board −3'],
        ['“Tell them those games are won in February, on the recruiting trail.”', 'He nods slowly. He has heard it before, but he likes how you say it.', 1, { pipe: 1, rd: 8 }, 'Stronger home pipelines and a sharper recruiting director'],
        ['“Tell them one Saturday does not run this department.”', 'His jaw sets. The president hides a smile.', 0, { donor: -6, board: 5 }, 'Donors −6, board +5']] },
      { who: 'coach', set: 'A break. The head coach catches you alone by the elevator.', q: '“Straight answer. Am I your guy, or are you bringing one with you?”', a: [
        ['“You are my guy. Tell me what you need.”', 'He shakes your hand hard and walks off faster than he came.', 1, { hc: 3, board: 2 }, 'The coach works harder for you: ratings +3, board +2'],
        ['“I have someone in mind.”', 'He nods once. By dinner the committee has heard.', Math.random() < 0.5 ? 2 : 0, { hc: 8, board: -4 }, 'You bring a better head coach: ratings +8, board −4'],
        ['“Show me this fall.”', 'He respects it. He does not like it.', 1, { cash: 0.1 }, 'No buyout to fund: cash +10%']] },
      { who: 'chair', set: 'Back in the room. A one-page budget slides across the table.', q: '“We ran a deficit last year. What is your first move?”', a: [
        ['“Price the building for what it is worth.”', 'He taps the page twice. That was the answer he wanted.', 2, { price: 0.12, fan: -0.03 }, 'Ticket prices open 12% higher. A few fans stay home.'],
        ['“A donor campaign before the first kickoff.”', 'The booster reaches for his checkbook as a joke. Mostly a joke.', 1, { donor: 5, gift: 1 }, 'Donors +5 and an opening gift'],
        ['“The university covers the gap while I build.”', 'The president’s pen stops moving.', 0, { support: 0.3, board: -5 }, 'University support +30%, board −5']] },
      { who: 'pres', set: 'The president closes her folder. One more.', q: '“What do we tell people to expect by the end of year three?”', a: [
        ['“A conference title.”', 'Nobody speaks for a second. Then the booster says, “Hire him.”', 3, { goal: 'conf', board: -4 }, 'Your goal is a conference title. A bold promise is a high bar: board −4'],
        ['“A Top 25 finish.”', 'Ambitious and believable. Heads nod.', 2, { goal: 'ranked' }, 'Your goal is a Top 25 finish'],
        ['“A bowl win and a full building.”', 'Honest. Maybe too honest for this room.', 1, { goal: 'bowl', board: 4 }, 'Your goal is a bowl win. A modest promise buys patience: board +4']] },
    ]; };
  U.ivres = {};
  const ivNeed = (id) => { const o = U.offers || [], k = o.indexOf(id); return [6, 5, 3][k] === undefined ? 4 : [6, 5, 3][k]; };
  const ivLast = (id) => (U.offers || []).filter((x) => x !== id).every((x) => U.ivres[x] && U.ivres[x].pass);
  const who = (k) => `<div class="ivwho"><span class="dav" style="background:${IVW[k][1]}">${IVW[k][0].replace('The ', '')[0].toUpperCase()}</span><b>${IVW[k][0]}</b></div>`;
  V.ivScene = () => { const iv = U.iv, s = D.byId[iv.id], sc = iv.scenes[iv.step], n = iv.scenes.length;
    const head = `<div class="ivhead"><div class="row" style="gap:10px">${U.badge(iv.id, 40)}<div><b>${esc(s.name)}</b><div class="mute">Interview · question ${iv.step + 1} of ${n}</div></div></div><div class="ivdots">${iv.scenes.map((x, i) => `<i class="${i < iv.step ? 'd' : i === iv.step ? 'c' : ''}"></i>`).join('')}</div></div>`;
    if (iv.said === undefined) return `${head}<p class="ivset">${sc.set}</p>${who(sc.who)}<p class="ivq">${sc.q}</p><div class="opt ivopt" style="grid-template-columns:1fr">${sc.a.map((a, i) => `<button data-a="ivans" data-i="${i}"><b>${a[0]}</b></button>`).join('')}</div>`;
    const a = sc.a[iv.said];
    return `${head}<p class="ivset">${sc.set}</p>${who(sc.who)}<p class="ivq">${sc.q}</p><p class="ivme">${a[0]}</p><p class="ivre">${a[1]}</p><p class="ivfx">${a[4]}</p><div class="row sb"><span></span><button class="btn pri" data-a="ivnext">${iv.step + 1 < n ? 'Next question ›' : 'Wait for the call ›'}</button></div>`; };
  V.ivVerdict = () => { const iv = U.iv, s = D.byId[iv.id], r = U.ivres[iv.id];
    if (r.pass) { const left = (U.offers || []).filter((x) => !U.ivres[x]); return `<h2>The call never comes</h2><p class="ivset">Two days later the news breaks on the radio. ${esc(s.name)} hired a sitting athletic director from another league.</p><p>${left.length ? 'You still have ' + left.map((x) => '<b>' + esc(D.byId[x].name) + '</b>').join(' and ') + ' to sit down with.' : ''}</p><div class="row sb"><span></span><button class="btn pri" data-a="ivdone">${left.length ? 'On to the next one ›' : 'Close'}</button></div>`; }
    return `<h2>${r.last ? 'They need someone by Monday' : 'The phone rings at 9:40 that night'}</h2><p class="ivset">${r.last ? esc(s.name) + ' was not anyone’s first choice and you were not theirs. The president makes the offer herself.' : '“We would like you to be the next Director of Athletics at ' + esc(s.name) + '.”'}</p><div class="hd">What you said in that room is now the deal</div><ul class="ivterms">${r.terms.map((t) => `<li>${t}</li>`).join('')}</ul><div class="row sb"><button class="btn" data-a="ivdone">Think it over</button><button class="btn pri" data-a="ivtake">Take the job ›</button></div>`; };
  V.ivPanel = () => `<h3 class="hd">Three schools called you back <span>Nobody hands a first-time AD a blue blood</span></h3><div class="list" style="max-height:none">${(U.offers || []).map((id) => { const x = D.byId[id], r = U.ivres[id]; return `<button data-a="pickSchool" data-id="${id}" class="${U.pick === id ? 'on' : ''}"><span class="team">${U.badge(id, 28)}${esc(x.name)} <span class="mute">${D.confs[x.conf].name} · prestige ${x.pres}</span></span><span class="pill ${r ? (r.pass ? 'l' : 'w') : ''}">${r ? (r.pass ? 'Hired someone else' : 'Offer in hand') : 'Interview'}</span></button>`; }).join('')}</div>
<p class="mute" style="margin:6px 0 8px">Each school asks five questions. Your answers decide whether you get the job, what you start with, and what you have promised to deliver. The bigger job is harder to land.</p>${U.ivres[U.pick] && U.ivres[U.pick].offer ? `<div class="desk"><b>Offer in hand at ${esc(D.byId[U.pick].name)}.</b><ul class="ivterms">${U.ivres[U.pick].terms.map((t) => `<li>${t}</li>`).join('')}</ul></div>` : U.ivres[U.pick] ? '<p class="mute">This job is gone. Pick another school.</p>' : `<button class="btn pri" data-a="ivgo" style="width:100%">Sit down with ${esc(D.byId[U.pick] ? D.byId[U.pick].name : '')} ›</button>`}`;
  A.ivgo = () => { const id = U.pick; if (!(U.offers || []).includes(id) || U.ivres[id]) return; U.iv = { id, step: 0, pts: 0, fx: {}, terms: [], scenes: ivScenes(id) }; U.modal(V.ivScene()); };
  A.ivans = (d) => { const iv = U.iv; if (!iv || iv.said !== undefined) return; const a = iv.scenes[iv.step].a[+d.i]; iv.said = +d.i; iv.pts += a[2]; Object.keys(a[3]).forEach((k) => { iv.fx[k] = k === 'goal' ? a[3][k] : (iv.fx[k] || 0) + a[3][k]; }); iv.terms.push(a[4]); U.modal(V.ivScene()); };
  A.ivnext = () => { const iv = U.iv; if (!iv) return; iv.said = undefined; iv.step++; if (iv.step < iv.scenes.length) return U.modal(V.ivScene());
    const last = ivLast(iv.id), ok = last || iv.pts + (Math.random() < 0.5 ? 1 : 0) >= ivNeed(iv.id);
    if (ok) { const fx = Object.assign({}, iv.fx), terms = iv.terms.slice(); if (last && iv.pts < ivNeed(iv.id)) { fx.board = (fx.board || 0) - 6; terms.push('You were the last name on the list: board −6'); } U.ivres[iv.id] = { offer: 1, fx, terms, last: last && iv.pts < ivNeed(iv.id) }; } else U.ivres[iv.id] = { pass: 1 };
    U.modal(V.ivVerdict()); };
  A.ivdone = () => { const iv = U.iv; if (iv && U.ivres[iv.id] && U.ivres[iv.id].pass) { const nx = (U.offers || []).find((x) => !U.ivres[x]); if (nx) U.pick = nx; } U.close(); U.render(); };
  A.ivtake = () => { U.close(); A.start(); };
  V.ivApply = (g) => { const r = U.ivres[g.me]; if (!r || !r.offer) return; const f = r.fx, h = g.staff.HC;
    if (f.board) g.board = clamp(g.board + f.board, 5, 100); if (f.donor) { g.donor = clamp(g.donor + f.donor, 0, 100); g.donors.forEach((x) => (x.conf = clamp(x.conf + f.donor, 0, 100))); }
    if (f.cash) g.cash = +(g.cash * (1 + f.cash)).toFixed(1); if (f.gift) { const amt = +Math.max(0.2, g.donors[0].cap * 0.06).toFixed(1); g.cash += amt; g.donors[0].given += amt; }
    if (f.hc) { ['off', 'def', 'dev', 'rep', 'rec'].forEach((k) => (h[k] = Math.min(99, h[k] + f.hc))); h.ov = Math.min(99, h.ov + f.hc); }
    if (f.pipe) Object.keys(g.pipe).forEach((k) => { if (g.pipe[k] > 0) g.pipe[k] = Math.min(5, g.pipe[k] + 1); }); if (f.rd) { g.staff.RD.ov = Math.min(99, g.staff.RD.ov + f.rd); g.staff.RD.rec = Math.min(99, g.staff.RD.rec + f.rd); }
    if (f.price) g.bud.price = Math.round(g.bud.price * (1 + f.price)); if (f.fan) g.fan = g.fan * (1 + f.fan); if (f.support) g.support = +(g.support * (1 + f.support)).toFixed(1);
    if (f.vow) g.vow = 1; g.ivTerms = r.terms;
    E.news('You took the job on the strength of five answers. The committee wrote them down.', 'you'); U.ivres = {}; };
  const year0 = A.year, mode0 = A.mode; A.year = (d) => { U.ivres = {}; year0(d); }; A.mode = (d) => { if (d.v === 'career' && U.mode !== 'career') U.ivres = {}; mode0(d); };
  const start0 = A.start; A.start = () => { if (U.mode === 'career') { const r = U.ivres[U.pick]; if (!r) return A.ivgo(); if (!r.offer) return; if (r.fx.goal) U.goal = r.fx.goal; } start0(); };

  // ---------------------------------------------------------------- aerial stadium view (canvas)
  const FW = 104, FH = 216, TW = [30, 26, 22, 18], G0 = 12, GAP = 3, RISE = [13, 13, 12, 11], LIFT = [0, 3, 7, 11, 15];
  const off = (t) => { let d = G0; for (let i = 0; i < t; i++) d += TW[i] + GAP; return d; };
  const z0 = (t) => { let z = 0; for (let i = 0; i < t; i++) z += RISE[i]; return z + LIFT[t]; };
  let crowdPat = null, crowdKey = '';
  const crowd = (ctx, c1, c2) => { const k = c1 + c2; if (crowdPat && crowdKey === k) return crowdPat; const c = document.createElement('canvas'); c.width = c.height = 6; const x = c.getContext('2d'); x.fillStyle = c1; x.fillRect(0, 0, 3, 3); x.fillStyle = lumOf(c2) > 0.9 ? '#f4f4f4' : c2; x.fillRect(3, 3, 3, 3); x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(3, 0, 2, 2); x.fillStyle = 'rgba(30,30,30,.55)'; x.fillRect(0, 3, 2, 2); crowdKey = k; crowdPat = ctx.createPattern(c, 'repeat'); return crowdPat; };
  U.s3 = { ang: -0.62, spin: true, polys: [] };
  U.draw3D = (cv) => { const g = G(); if (!g || !cv.clientWidth) return; const st = g.st, s = D.byId[g.me], dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const ctx = cv.getContext('2d'), night = cv.dataset.night === '1', fill = cv.dataset.fill === '' || cv.dataset.fill === undefined ? null : +cv.dataset.fill, sel = cv.dataset.sel || '', inter = cv.dataset.pick === '1';
    const th = U.s3.ang, cs = Math.cos(th), sn = Math.sin(th), K = 0.56, ZK = 0.95, maxT = Math.max(1, ...E.SEG.map((x) => st.tiers[x])), R = Math.hypot(FW / 2 + off(maxT), FH / 2 + off(maxT)) + 8, sc = Math.min(W / (2 * R), H / (2 * R * K + z0(maxT) * ZK + 30)), cx = W / 2, cy = H / 2 + (z0(maxT) * ZK * sc) / 2 - 2;
    const P = (x, y, z) => { const xr = x * cs - y * sn, yr = x * sn + y * cs; return [cx + sc * xr, cy + sc * (yr * K - z * ZK), yr]; };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const sky = ctx.createLinearGradient(0, 0, 0, H); if (night) { sky.addColorStop(0, '#0b1020'); sky.addColorStop(1, '#1a2233'); } else { sky.addColorStop(0, '#dfe7ee'); sky.addColorStop(1, '#c3ccd4'); } ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    const ground = (fn) => { ctx.save(); ctx.setTransform(dpr * sc * cs, dpr * sc * K * sn, -dpr * sc * sn, dpr * sc * K * cs, dpr * cx, dpr * cy); fn(); ctx.restore(); };
    const cxn = st.cx || {}, turf = cxn.turf === 'team' ? s.c1 : ((E.LOOK.turf[1][cxn.turf] || E.LOOK.turf[1].green)[1]), x = FW / 2, y = FH / 2, c2 = lumOf(s.c2) > 0.9 ? '#ffffff' : s.c2;
    ground(() => { const rr = R + 4; ctx.fillStyle = night ? '#1d2a22' : '#9fb48c'; ctx.beginPath(); ctx.ellipse(0, 0, rr * 1.25, rr * 1.25, 0, 0, 7); ctx.fill();
      ctx.fillStyle = night ? '#2b313b' : '#b9bfc7'; const o = off(maxT) + 12; ctx.beginPath(); ctx.roundRect(-x - o, -y - o, FW + 2 * o, FH + 2 * o, o * 0.8); ctx.fill();
      for (let i = 0; i < st.lv.park; i++) { const px = i % 2 ? x + o + 8 : -x - o - 50, py = -y - 20 + Math.floor(i / 2) * 110; ctx.fillStyle = night ? '#30353d' : '#8b929c'; ctx.fillRect(px, py, 42, 90); ctx.fillStyle = night ? '#596270' : '#d9dde2'; for (let k = 0; k < 6; k++) for (let j = 0; j < 5; j++) if ((k * 7 + j * 3 + i) % 4) ctx.fillRect(px + 4 + j * 7.4, py + 6 + k * 14, 4.6, 8); }
      ctx.fillStyle = mix(turf, '#000000', night ? 0.25 : 0.12); ctx.fillRect(-x - 8, -y - 8, FW + 16, FH + 16); ctx.fillStyle = night ? mix(turf, '#ffffff', 0.08) : turf; ctx.fillRect(-x, -y, FW, FH);
      for (let i = 0; i < 10; i++) { if (i % 2) { ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(-x, -y + 18 + i * 18, FW, 18); } }
      const ez = cxn.ez === 'plain' ? turf : s.c1; ctx.fillStyle = ez; ctx.fillRect(-x, -y, FW, 18); ctx.fillRect(-x, y - 18, FW, 18);
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1; ctx.strokeRect(-x, -y, FW, FH); for (let i = 0; i <= 10; i++) { ctx.lineWidth = i === 5 ? 1.5 : 0.7; ctx.beginPath(); ctx.moveTo(-x, -y + 18 + i * 18); ctx.lineTo(x, -y + 18 + i * 18); ctx.stroke(); }
      ctx.fillStyle = lumOf(ez) > 0.6 ? '#1a1d22' : '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const nm = (s.name || '').toUpperCase(); ctx.font = '800 ' + Math.min(13, (FW - 10) / Math.max(4, nm.length) * 1.7) + 'px "Sofia Sans Condensed", Arial Narrow, sans-serif'; ctx.fillText(nm, 0, -y + 9.5); ctx.save(); ctx.translate(0, y - 9.5); ctx.rotate(Math.PI); ctx.fillText((s.nick || nm).toUpperCase().slice(0, 16), 0, 0); ctx.restore();
      if (cxn.mid !== 'none') { const mc = cxn.turf && cxn.turf !== 'green' ? c2 : s.c1; ctx.fillStyle = mc; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = lumOf(mc) > 0.6 ? '#1a1d22' : '#fff'; ctx.font = '800 ' + (s.id.length > 3 ? 8 : 10) + 'px "Sofia Sans Condensed", Arial Narrow, sans-serif'; ctx.save(); ctx.rotate(Math.PI / 2); ctx.fillText(s.id, 0, 0.5); ctx.restore(); } });
    // build the stands as shaded polygons, then paint far to near
    const polys = [], seatBase = (seg, t) => { const k = cxn.seat || 'gray', si = E.SEG.indexOf(seg); return k === 'gray' ? ['#b4bbc5', '#a6aeb9', '#99a2ae', '#8c96a3'][t] : k === 'alt' && (si + t) % 2 ? c2 : k === 'stripe' && t % 2 ? c2 : s.c1; };
    const light = [Math.cos(th + 2.2), Math.sin(th + 2.2)];
    const add = (pts, col, o) => { const q = pts.map((p) => P(p[0], p[1], p[2])); polys.push(Object.assign({ q, d: q.reduce((a, p) => a + p[2], 0) / q.length + (o && o.bias || 0), col }, o || {})); };
    const shade = (col, nx, ny, k) => { const dot = nx * light[0] + ny * light[1]; return mix(col, dot > 0 ? '#ffffff' : '#000000', Math.abs(dot) * (k || 0.16) + (night ? 0.12 : 0)); };
    E.SEG.forEach((seg) => { const n = st.tiers[seg]; if (!n) return; const stu = st.student === seg;
      for (let t = 0; t < n; t++) { const a = off(t), b = a + TW[t], za = z0(t), zb = za + RISE[t], top = t === n - 1, meta = { seg, t, seat: 1, crowd: fill === null ? (stu && t === 0 ? 0.9 : 0) : clamp(fill * (t === 0 ? 1.15 : t === 1 ? 1 : 0.85) + (stu && t === 0 ? 0.3 : 0), 0, 1) };
        if (seg.length === 1) { const sx = seg === 'E' ? 1 : seg === 'W' ? -1 : 0, sy = seg === 'S' ? 1 : seg === 'N' ? -1 : 0, e1 = sx ? [sx * (x + a), -y] : [-x, sy * (y + a)], e2 = sx ? [sx * (x + a), y] : [x, sy * (y + a)], o1 = sx ? [sx * (x + b), -y] : [-x, sy * (y + b)], o2 = sx ? [sx * (x + b), y] : [x, sy * (y + b)];
          add([[e1[0], e1[1], za], [e2[0], e2[1], za], [o2[0], o2[1], zb], [o1[0], o1[1], zb]], shade(seatBase(seg, t), -sx, -sy, 0.1), meta);
          if (t > 0) add([[e1[0], e1[1], za], [e2[0], e2[1], za], [e2[0], e2[1], za - LIFT[t] + LIFT[t - 1] - 1], [e1[0], e1[1], za - LIFT[t] + LIFT[t - 1] - 1]], shade('#737b86', -sx, -sy), { bias: 0.5 });
          if (top) add([[o1[0], o1[1], zb], [o2[0], o2[1], zb], [o2[0], o2[1], 0], [o1[0], o1[1], 0]], shade('#cfd3d8', sx, sy, 0.22), { wall: 1, bias: 2 });
          [[e1, o1, sx ? [0, -1] : [-1, 0]], [e2, o2, sx ? [0, 1] : [1, 0]]].forEach((w) => add([[w[0][0], w[0][1], za], [w[1][0], w[1][1], zb], [w[1][0], w[1][1], 0], [w[0][0], w[0][1], 0]], shade('#c3c8ce', w[2][0], w[2][1], 0.22), { bias: 0.2 }));
        } else { const sx = seg[1] === 'E' ? 1 : -1, sy = seg[0] === 'S' ? 1 : -1, N = 5; for (let i = 0; i < N; i++) { const a1 = (i / N) * Math.PI / 2, a2 = ((i + 1) / N) * Math.PI / 2, pt = (r, an) => [sx * (x + r * Math.cos(an)), sy * (y + r * Math.sin(an))], am = (a1 + a2) / 2, nx = sx * Math.cos(am), ny = sy * Math.sin(am), i1 = pt(a, a1), i2 = pt(a, a2), o1 = pt(b, a1), o2 = pt(b, a2);
            add([[i1[0], i1[1], za], [i2[0], i2[1], za], [o2[0], o2[1], zb], [o1[0], o1[1], zb]], shade(seatBase(seg, t), -nx, -ny, 0.1), meta);
            if (top) add([[o1[0], o1[1], zb], [o2[0], o2[1], zb], [o2[0], o2[1], 0], [o1[0], o1[1], 0]], shade('#cfd3d8', nx, ny, 0.22), { wall: 1, bias: 2 }); } }
        if (top && st.roof && st.roof[seg] && seg.length === 1) { const sx = seg === 'E' ? 1 : seg === 'W' ? -1 : 0, sy = seg === 'S' ? 1 : seg === 'N' ? -1 : 0, m = a + TW[t] * 0.25, zr = zb + 9; add(sx ? [[sx * (x + m), -y, zr + 3], [sx * (x + m), y, zr + 3], [sx * (x + b + 3), y, zr], [sx * (x + b + 3), -y, zr]] : [[-x, sy * (y + m), zr + 3], [x, sy * (y + m), zr + 3], [x, sy * (y + b + 3), zr], [-x, sy * (y + b + 3), zr]], night ? 'rgba(210,220,235,.55)' : 'rgba(250,250,250,.78)', { roof: 1, bias: 4 }); } } });
    // press box on the west stand, scoreboard at the north end, light towers
    const box = (x0, y0, x1, y1, za, zb, col, bias) => { add([[x0, y0, zb], [x1, y0, zb], [x1, y1, zb], [x0, y1, zb]], mix(col, '#ffffff', 0.18), { bias }); [[x0, y0, x1, y0, 0, -1], [x1, y0, x1, y1, 1, 0], [x1, y1, x0, y1, 0, 1], [x0, y1, x0, y0, -1, 0]].forEach((w) => add([[w[0], w[1], zb], [w[2], w[3], zb], [w[2], w[3], za], [w[0], w[1], za]], shade(col, w[4], w[5], 0.25), { bias: bias - 0.3 })); };
    if (st.tiers.W) { const b = off(st.tiers.W - 1) + TW[st.tiers.W - 1], zt = z0(st.tiers.W - 1) + RISE[st.tiers.W - 1]; box(-x - b - 9, -40, -x - b + 1, 40, zt - 2, zt + 9, '#3d4450', 3); }
    const bw = 24 + st.lv.board * 10, bh = 9 + st.lv.board * 4, by = -y - off(st.tiers.N) - 12, bz = z0(Math.max(0, st.tiers.N - 1)) + (st.tiers.N ? RISE[st.tiers.N - 1] : 0) + 5;
    add([[-bw / 2, by, bz + bh], [bw / 2, by, bz + bh], [bw / 2, by, bz], [-bw / 2, by, bz]], '#11141a', { board: 1, bias: 6 }); [-1, 1].forEach((k) => add([[k * bw / 2.6, by, bz], [k * bw / 2.6 + 2, by, bz], [k * bw / 2.6 + 2, by, 0], [k * bw / 2.6, by, 0]], '#4a515c', { bias: 5.5 }));
    const tower = []; if (st.lv.lights >= 2) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const lx = a * (x + off(maxT) + 1), ly = b * (y + off(maxT) + 1), zt = z0(maxT) + 20; tower.push({ b: P(lx, ly, 0), t: P(lx, ly, zt) }); });
    polys.sort((p, q) => p.d - q.d);
    const cp = fill !== null || st.student ? crowd(ctx, s.c1, s.c2) : null, drawPoly = (p) => { ctx.beginPath(); p.q.forEach((v, i) => (i ? ctx.lineTo(v[0], v[1]) : ctx.moveTo(v[0], v[1]))); ctx.closePath(); };
    tower.filter((t) => t.b[2] < 0).forEach((t) => drawTower(t));
    polys.forEach((p) => { drawPoly(p); ctx.fillStyle = p.col; ctx.fill();
      if (p.seat) { if (p.crowd > 0 && cp) { ctx.save(); ctx.globalAlpha = p.crowd * 0.92; ctx.fillStyle = cp; ctx.fill(); ctx.restore(); }
        ctx.strokeStyle = 'rgba(15,18,24,.16)'; ctx.lineWidth = 0.6; for (let k = 1; k < 4; k++) { const f = k / 4, q = p.q; ctx.beginPath(); ctx.moveTo(q[0][0] + (q[3][0] - q[0][0]) * f, q[0][1] + (q[3][1] - q[0][1]) * f); ctx.lineTo(q[1][0] + (q[2][0] - q[1][0]) * f, q[1][1] + (q[2][1] - q[1][1]) * f); ctx.stroke(); }
        if (sel && p.seg === sel) { drawPoly(p); ctx.strokeStyle = '#f3b33d'; ctx.lineWidth = 2; ctx.stroke(); } }
      else if (p.board) { ctx.strokeStyle = night ? '#ffe680' : '#6d7580'; ctx.lineWidth = 1; ctx.stroke(); const q = p.q, mx = (q[0][0] + q[2][0]) / 2, my = (q[0][1] + q[2][1]) / 2; if (q[0][0] < q[1][0]) { ctx.fillStyle = night ? '#ffe680' : '#e9edf2'; ctx.font = '800 ' + Math.max(7, Math.abs(q[0][1] - q[3][1]) * 0.5) + 'px "Sofia Sans Condensed", Arial Narrow, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.id, mx, my); } }
      else if (p.roof) { ctx.strokeStyle = 'rgba(40,46,56,.5)'; ctx.lineWidth = 0.8; ctx.stroke(); }
      else if (p.wall) { ctx.strokeStyle = 'rgba(40,46,56,.18)'; ctx.lineWidth = 0.5; ctx.stroke(); } });
    tower.filter((t) => t.b[2] >= 0).forEach((t) => drawTower(t));
    function drawTower(t) { ctx.strokeStyle = night ? '#8d97a6' : '#5d6570'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(t.b[0], t.b[1]); ctx.lineTo(t.t[0], t.t[1]); ctx.stroke(); ctx.fillStyle = night ? '#fff7c2' : '#e9edf2'; ctx.fillRect(t.t[0] - 5, t.t[1] - 3, 10, 5); if (night) { const gl = ctx.createRadialGradient(t.t[0], t.t[1], 0, t.t[0], t.t[1], 70); gl.addColorStop(0, 'rgba(255,247,194,.5)'); gl.addColorStop(1, 'rgba(255,247,194,0)'); ctx.fillStyle = gl; ctx.fillRect(t.t[0] - 70, t.t[1] - 70, 140, 140); } }
    if (inter) U.s3.polys = polys.filter((p) => p.seat);
  };
  U.paint3D = () => { document.querySelectorAll('canvas.s3d').forEach((cv) => { try { U.draw3D(cv); } catch (e) { console.error(e); } }); };
  const pip = (q, px, py) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > py) !== (q[j][1] > py) && px < ((q[j][0] - q[i][0]) * (py - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
  let drag = null;
  document.addEventListener('pointerdown', (e) => { const cv = e.target.closest && e.target.closest('canvas.s3d'); if (!cv) return; drag = { cv, x: e.clientX, a: U.s3.ang, moved: 0 }; U.s3.spin = false; const sb = document.querySelector('button[data-a="spin"]'); if (sb) sb.textContent = 'Spin'; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
  document.addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(dx) > 3) drag.moved = 1; U.s3.ang = drag.a + dx * 0.012; U.paint3D(); });
  document.addEventListener('pointerup', (e) => { if (!drag) return; const d = drag; drag = null; if (d.moved || d.cv.dataset.pick !== '1') return; const r = d.cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; for (let i = U.s3.polys.length - 1; i >= 0; i--) if (pip(U.s3.polys[i].q, px, py)) { A.seg({ seg: U.s3.polys[i].seg }); return; } });
  document.addEventListener('pointercancel', () => { drag = null; });
  let last = 0, run = false; const tick = (t) => { if (!U.s3.spin || !document.querySelector('canvas.s3d')) { run = false; return; } if (!drag && t - last > 40) { last = t; U.s3.ang += 0.006; U.paint3D(); } requestAnimationFrame(tick); };
  const kick = () => { if (!run && U.s3.spin && document.querySelector('canvas.s3d')) { run = true; requestAnimationFrame(tick); } };
  window.addEventListener('resize', () => U.paint3D());
  const render0 = U.render; U.render = function () { render0.apply(U, arguments); U.paint3D(); kick(); };
  const modal0 = U.modal; U.modal = function () { modal0.apply(U, arguments); U.paint3D(); kick(); };
  A.sview = (d) => { U.sview = d.v; U.render(); };
  A.spin = () => { U.s3.spin = !U.s3.spin; U.render(); };
  V.stadView = (st, o) => { const v = U.sview || '3d';
    return `<div class="svt"><div class="segs2"><button class="${v === '3d' ? 'on' : ''}" data-a="sview" data-v="3d">Aerial view</button><button class="${v === 'plan' ? 'on' : ''}" data-a="sview" data-v="plan">Build plan</button></div>${v === '3d' ? `<button class="btn xs" data-a="spin">${U.s3.spin ? 'Stop the spin' : 'Spin'}</button>` : ''}</div>${v === '3d' ? `<canvas class="s3d" data-pick="1" data-sel="${o.sel || ''}" data-fill="${o.fill === undefined ? '' : o.fill}" aria-label="Aerial view of ${esc(st.name)}"></canvas><p class="mute" style="margin:6px 0 0">Drag to turn the building. Click a stand to work on it. Drawn from the deck layout, not a photograph.</p>` : U.stadiumSVG(st, o)}`; };
  V.gameStad = (fill, night) => `<canvas class="s3d sm" data-fill="${fill === undefined ? '' : fill}" data-night="${night ? 1 : 0}"></canvas>`;
})();
