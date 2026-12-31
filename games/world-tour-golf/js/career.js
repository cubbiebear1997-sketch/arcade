// career.js — the tour ladder, tournament fields and the pro shop catalogue.
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// course indices (see courses.js for 16-31, the added tour venues): 0 North Shore, 1 Royal Highland, 2 Great Lakes, 3 Pacific Crest, 4 Magnolia, 5 Sonoran, 6 Alpine, 7 Sakura, 8 Emerald, 9 Atlantic, 10 Mackinac, 11 International
const E = (name, course, o = {}) => Object.assign({ name, course }, o);
export const TIERS = [
  { name: 'College Golf', short: 'College', holes: 9, field: 20, mean: 11, sd: 3.2, purse: 2400, fee: 0, promote: 5, tee: 2, stimp: 10, prize: 'stipend',
    blurb: 'Nine-hole college events for a travel stipend. Finish the season in the top five and you are ready to turn pro.',
    events: [E('Lakeshore Collegiate Invitational', 0), E('Straits Intercollegiate', 10, { back: true }), E('Blossom Collegiate Classic', 7), E('Conference Championship', 2, { back: true })] },
  { name: 'Mini Tour', short: 'Mini Tour', holes: 18, field: 24, mean: 6.5, sd: 2.8, purse: 16000, fee: 350, promote: 6, tee: 1, stimp: 10,
    blurb: 'Pay your own entry fee, play for a small purse, sleep in the car. Top six on the money list get Development Tour status.',
    events: [E('Prairie State Open', 0), E('Straits Pro-Am', 10), E('Desert Swing Open', 5), E('Blossom Cup', 7), E('Northwoods Open', 2)] },
  { name: 'Development Tour', short: 'Development', holes: 18, field: 30, mean: 2.5, sd: 2.4, purse: 90000, fee: 0, promote: 6, tee: 0, stimp: 10,
    blurb: 'Playing for a living now. Top six on the money list graduate to the World Tour.',
    events: [E('Great Lakes Classic', 2), E('Island Challenge', 8), E('Summit Open', 6), E('Canyon Championship', 5), E('Crest Invitational', 3), E('Tour Finals', 7)] },
  { name: 'Professional World Tour', short: 'World Tour', holes: 18, field: 44, mean: -1.6, sd: 2.2, purse: 900000, fee: 0, promote: 1, tee: 0, stimp: 12.5,
    blurb: 'The full season: 36 events from January in Hawaii to the Tour Championship, with four majors, the flagship Stadium Championship, eight signature events and three playoff stages. Most points after the finale wins the Tour Cup.',
    events: [
      E('The Opening at West Maui', 16, { mo: 'Jan', sig: true }), E('Emerald Pacific Open', 8, { mo: 'Jan' }), E('Sonoran Desert Classic', 5, { mo: 'Jan' }), E('Torrey Bluffs Open', 17, { mo: 'Jan' }),
      E('Carmel Cliffs Pro-Am', 13, { mo: 'Feb', sig: true }), E('Desert Stadium Open', 18, { mo: 'Feb' }), E('Palisades Invitational', 19, { mo: 'Feb', sig: true }), E('Pacific Crest Classic', 3, { mo: 'Feb' }),
      E('Palm Coast Classic', 21, { mo: 'Mar' }), E('Orlando Bay Invitational', 20, { mo: 'Mar', sig: true }), E('The Stadium Championship', 12, { mo: 'Mar', flag: true }), E('International Championship', 11, { mo: 'Mar' }),
      E('Sakura Invitational', 7, { mo: 'Apr' }), E('The Georgia Pines Invitational', 14, { mo: 'Apr', major: true }), E('Lighthouse Heritage', 22, { mo: 'Apr', sig: true }), E('Magnolia Classic', 4, { mo: 'Apr' }),
      E('Quail Ridge Championship', 23, { mo: 'May', sig: true }), E('The Pine Barrens Championship', 15, { mo: 'May', major: true }), E('Fort Worth Oaks Invitational', 24, { mo: 'May' }),
      E('Buckeye Village Tournament', 25, { mo: 'Jun', sig: true }), E('North Shore Open', 0, { mo: 'Jun' }), E('The National Open', 30, { mo: 'Jun', major: true }), E('River Stadium Championship', 26, { mo: 'Jun', sig: true }),
      E('Great Lakes Classic', 2, { mo: 'Jul' }), E('Mackinac Island Open', 10, { mo: 'Jul' }), E('Highland Links Open', 1, { mo: 'Jul' }), E('The Open at Auld Grey', 28, { mo: 'Jul', major: true }),
      E('Royal County Invitational', 27, { mo: 'Jul' }), E('Alpine Masters', 6, { mo: 'Aug' }), E('Atlantic Dunes Championship', 9, { mo: 'Aug' }), E('Rocky Mountain Open', 31, { mo: 'Aug' }),
      E('The Peter Jans Championship', 33, { mo: 'Aug', sig: true }), E('Autumn Classic at Buckeye Village', 25, { mo: 'Aug' }),
      E('Playoffs I: The Barrier', 9, { mo: 'Aug', po: 1, cut: 30 }), E('Playoffs II: The Mountain', 31, { mo: 'Aug', po: 2, cut: 20 }), E('The Tour Championship', 29, { mo: 'Sep', po: 3, cut: 12 })] },
];
const CONDS = ['midday', 'morning', 'golden', 'midday', 'autumn', 'midday', 'rain', 'golden', 'midday', 'morning'];
const NAMES = ['Cole Brannigan', 'Mateo Rivas', 'Hiro Tanabe', 'Declan Moore', 'Jonas Lindqvist', 'Theo Marchetti', 'Wes Calloway', 'Pablo Ordóñez', 'Min-jun Seo', 'Callum Reid', 'Bastien Laurent', 'Tucker Hale', 'Emre Kaya', 'Rory Finnegan', 'Luca Bianchi',
  'Grant Oakley', 'Nico Varga', 'Sam Whitlock', 'Diego Paredes', 'Kenji Mori', 'Anders Holm', 'Beau Tillman', 'Finn Gallagher', 'Javier Soto', 'Owen Pryce', 'Marcus Dell', 'Ravi Menon', 'Thabo Nkosi', 'Erik Sandvik', 'Chase Harlan',
  'Louis Delacroix', 'Ty Mercer', 'Jin Park', 'Angus Braid', 'Rafael Dantas', 'Miles Kessler', 'Viktor Hrabal', 'Dane Coulter', 'Ezra Lowell', 'Shane Dufresne', 'Akira Sato', 'Brooks Renner', 'Otto Vogel', 'Cian Doyle', 'Hank Ridley'];

export function newPro(tier = 0) {
  return { tier, season: 1, ev: 0, money: tier ? 2500 : 750, me: 0, table: {}, hist: [], wins: 0, majors: 0, top10: 0, earned: 0, events: 0, titles: [], short: false,
    xp: 0, attr: { power: 0, accuracy: 0, control: 0, recovery: 0, touch: 0 },
    owned: ['dr0', 'ir0', 'wg0', 'pt0', 'bl0', 'sh0', 'pa0', 'cp0', 'so0', 'gl0'], eq: { driver: 'dr0', irons: 'ir0', wedges: 'wg0', putter: 'pt0', ball: 'bl0', shirt: 'sh0', pants: 'pa0', cap: 'cp0', shoes: 'so0', glove: 'gl0' } };
}
// the field for a season: fixed rivals with fixed ability, so the same names chase you all year
export function seasonField(tier, season) {
  const T = TIERS[tier], r = rng(tier * 977 + season * 131 + 5), pool = NAMES.slice();
  for (let i = pool.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return pool.slice(0, T.field - 1).map(name => ({ name, z: (r() + r() + r() - 1.5) * 1.35 }));
}
// what the event looks like, and every rival's score hole by hole
export function makeEvent(pro, courses) {
  const T = TIERS[pro.tier], ev = T.events[pro.ev], c = courses[ev.course], n = pro.short ? 9 : T.holes;
  const list = Array.from({ length: n }, (_, i) => i + (ev.back && n === 9 ? 9 : 0));
  const seed = pro.tier * 7919 + pro.season * 613 + pro.ev * 97 + 3, r = rng(seed);
  let entrants = seasonField(pro.tier, pro.season);
  if (ev.cut) entrants = entrants.slice().sort((x, y) => (pro.table[y.name] || 0) - (pro.table[x.name] || 0)).slice(0, ev.cut - 1);   // playoffs: only the top of the points list tee it up
  const K = evKind(ev), field = entrants.map(p => {
    const per18 = T.mean + p.z * T.sd * 0.75 + (c.diff - 3) * 0.9 + (r() - 0.5) * 2 * T.sd * 0.9 + courseFit(profile(p.name, p.z), c), e = per18 / 18, holes = [];
    for (const h of list) {
      const par = c.pars[h], u = r(), pb = Math.min(0.42, Math.max(0.02, 0.17 - e * 0.5 + (par === 5 ? 0.1 : 0))), pg = Math.min(0.6, Math.max(0.03, 0.17 + e * 0.85)), pd = Math.min(0.22, Math.max(0, 0.02 + e * 0.22));
      holes.push(u < (par === 5 ? 0.012 : 0.002) ? -2 : u < pb ? -1 : u > 1 - pd ? 2 : u > 1 - pd - pg ? 1 : 0);
    }
    return { name: p.name, holes, p18: per18 };
  });
  return { tier: pro.tier, idx: pro.ev, fee: T.fee || 0, name: ev.name, major: !!ev.major, tag: K.tag, ptk: K.pts, po: ev.po || 0, course: ev.course, list, purse: Math.round(T.purse * K.purse * (n < T.holes ? 0.6 : 1)), field, cond: CONDS[(pro.ev + pro.season * 3 + pro.tier) % CONDS.length], tee: T.tee, stimp: T.stimp, seed, rounds: T.holes === 18 ? (pro.rounds || 1) : 1, rd: 1, base: {}, myBase: 0, cutDone: false, ...draw({ field, seed, rd: 1, rounds: 1, base: {} }, 0) };
}
// one simulated opponent for match play: score to par on each hole in `list`
export function simRival(course, list, per18, seed) {
  const r = rng(seed), e = (per18 + (course.diff - 3) * 0.9) / 18, holes = [];
  for (const h of list) { const par = course.pars[h], u = r(), pb = Math.min(0.42, Math.max(0.02, 0.17 - e * 0.5 + (par === 5 ? 0.1 : 0))), pg = Math.min(0.6, Math.max(0.03, 0.17 + e * 0.85)), pd = Math.min(0.22, Math.max(0, 0.02 + e * 0.22)); holes.push(u < 0.004 ? -2 : u < pb ? -1 : u > 1 - pd ? 2 : u > 1 - pd - pg ? 1 : 0); }
  return { name: NAMES[(r() * NAMES.length) | 0], holes };
}
export const ATTRS = [
  ['power', 'Power', '+0.4% ball speed per level, about 2 yards with the driver'], ['accuracy', 'Timing', 'Strike zone 3% wider per level'], ['control', 'Control', 'Mishits curve 4% less per level'],
  ['recovery', 'Recovery', 'Rough, sand and desert cost 7% less per level'], ['touch', 'Touch', 'Putting pace and line 6% steadier per level']];
export const attrCost = lvl => 120 * (lvl + 1);
// leaderboard after `k` holes: everyone's score to par through the same number of holes
export function leaderboard(event, myToPar, k) {
  const base = event.base || {}, rows = event.field.map(p => ({ name: p.name, tp: (base[p.name] || 0) + p.holes.slice(0, k).reduce((a, b) => a + b, 0) }));
  rows.push({ name: 'You', tp: myToPar + (event.myBase || 0), me: true }); rows.sort((a, b) => a.tp - b.tp || (a.me ? -1 : b.me ? 1 : 0));
  rows.forEach(r => { r.pos = 1 + rows.filter(o => o.tp < r.tp).length; r.tie = rows.filter(o => o.tp === r.tp).length > 1; });
  return rows;
}
export const payout = (purse, pos) => Math.max(Math.round(purse * 0.004 / 10) * 10, Math.round(purse * 0.18 / Math.pow(pos, 0.95) / 10) * 10);
// what an event is worth: purse and points multipliers, and the tag shown beside its name
export const evKind = ev => ev.major ? { purse: 2.4, pts: 1.5, tag: 'MAJOR' } : ev.flag ? { purse: 2.8, pts: 1.5, tag: 'FLAGSHIP' } : ev.po ? { purse: ev.po === 3 ? 4 : 2.2, pts: ev.po === 3 ? 5 : 4, tag: ev.po === 3 ? 'TOUR CHAMPIONSHIP' : 'PLAYOFFS' } : ev.sig ? { purse: 2.2, pts: 1.4, tag: 'SIGNATURE' } : { purse: 1, pts: 1, tag: '' };
export const points = (pos, k) => Math.round(500 / Math.pow(pos, 0.8) * (k === true ? 2 : k || 1));

// ------------------------------------------------------------ pro shop
// Equipment changes the numbers the shot model uses. Every upgrade gives something up.
export const SHOP = {
  driver: { title: 'Driver & woods', items: [
    { id: 'dr0', name: 'Stock 460', price: 0, d: 'Balanced. Nothing special, nothing wrong.', m: {} },
    { id: 'dr1', name: 'Titan Long', price: 1800, d: '+8 yards. Mishits curve 25% more.', m: { drSpeed: 1.021, drCurve: 1.25 } },
    { id: 'dr2', name: 'Fairway Finder', price: 1400, d: 'Strike zone 20% wider, 25% less curve. Costs 5 yards.', m: { drSpeed: 0.987, drCurve: 0.75, drZone: 1.2 } },
    { id: 'dr3', name: 'Tour LS', price: 4200, d: '+5 yards and low spin for more run. Strike zone 12% narrower.', m: { drSpeed: 1.013, drSpin: 0.86, drZone: 0.88 } } ] },
  irons: { title: 'Irons', items: [
    { id: 'ir0', name: 'Cavity Back', price: 0, d: 'Standard set, 5 iron to pitching wedge.', m: {} },
    { id: 'ir1', name: 'Max Forgiveness', price: 1600, d: 'Strike zone 18% wider. Less spin, and draws and fades barely move.', m: { irZone: 1.18, irSpin: 0.92, shape: 0.65 } },
    { id: 'ir2', name: 'Forged Blades', price: 3200, d: '+8% spin and 35% more shot shape. Strike zone 14% narrower.', m: { irZone: 0.86, irSpin: 1.08, shape: 1.35 } } ] },
  wedges: { title: 'Wedges', items: [
    { id: 'wg0', name: 'Standard Grind', price: 0, d: 'Gap, sand and lob.', m: {} },
    { id: 'wg1', name: 'Wide Sole', price: 900, d: 'Much easier out of sand. 6% less spin on the green.', m: { sand: 1.5, wgSpin: 0.94 } },
    { id: 'wg2', name: 'Raw Spin', price: 1500, d: '+14% spin: it stops dead. Unforgiving from bunkers.', m: { sand: 0.75, wgSpin: 1.14 } } ] },
  putter: { title: 'Putter', items: [
    { id: 'pt0', name: 'Classic Blade', price: 0, d: 'Honest feedback, no help.', m: {} },
    { id: 'pt1', name: 'Mallet', price: 1200, d: 'Starts on line: 45% less direction error. Pace is harder to judge.', m: { puttDir: 0.55, puttPace: 1.5 } },
    { id: 'pt2', name: 'Tour Insert', price: 2600, d: 'Half the pace error. Slightly less stable on line.', m: { puttDir: 1.15, puttPace: 0.5 } } ] },
  ball: { title: 'Golf ball', items: [
    { id: 'bl0', name: 'Two-Piece', price: 0, d: 'Middle of the road.', m: {} },
    { id: 'bl1', name: 'Distance+', price: 700, d: '+5 yards through the bag. 12% less spin: it will not hold firm greens.', m: { ballSpeed: 1.012, ballSpin: 0.88 } },
    { id: 'bl2', name: 'Tour Soft', price: 900, d: '+10% spin for control and bite. Gives up 3 yards.', m: { ballSpeed: 0.992, ballSpin: 1.1 } },
    { id: 'bl3', name: 'Wind Piercer', price: 1100, d: 'Lower, flatter flight that holds its line in wind. Lands hotter.', m: { ballLaunch: 0.93, ballSpin: 0.94 } } ] },
  shirt: { title: 'Shirts', cosmetic: true, items: [
    { id: 'sh0', name: 'Club White', price: 0, c: 0xf2f1ec }, { id: 'sh1', name: 'Navy', price: 90, c: 0x1f2c4a }, { id: 'sh2', name: 'Sunday Red', price: 160, c: 0xb8232a }, { id: 'sh3', name: 'Fairway Green', price: 120, c: 0x2f6b3c },
    { id: 'sh4', name: 'Sky', price: 120, c: 0x7fb4de }, { id: 'sh5', name: 'Tour Black', price: 220, c: 0x1a1b1e }, { id: 'sh6', name: 'Sakura Pink', price: 180, c: 0xf0a8c0 }, { id: 'sh7', name: 'Volt', price: 260, c: 0xd8ff3d } ] },
  pants: { title: 'Trousers', cosmetic: true, items: [
    { id: 'pa0', name: 'Navy', price: 0, c: 0x1c2740 }, { id: 'pa1', name: 'Khaki', price: 110, c: 0xb9a77c }, { id: 'pa2', name: 'Stone Grey', price: 110, c: 0x8b8f96 }, { id: 'pa3', name: 'Black', price: 140, c: 0x17181b }, { id: 'pa4', name: 'White', price: 200, c: 0xf2f2ee } ] },
  cap: { title: 'Caps', cosmetic: true, items: [
    { id: 'cp0', name: 'Navy', price: 0, c: 0x1c2740 }, { id: 'cp1', name: 'White', price: 60, c: 0xf4f4f0 }, { id: 'cp2', name: 'Black', price: 60, c: 0x17181b }, { id: 'cp3', name: 'Red', price: 80, c: 0xb8232a }, { id: 'cp4', name: 'Green', price: 80, c: 0x2f6b3c }, { id: 'cp5', name: 'Volt', price: 140, c: 0xd8ff3d } ] },
  shoes: { title: 'Shoes', cosmetic: true, items: [
    { id: 'so0', name: 'White Leather', price: 0, c: 0xf2f2ee }, { id: 'so1', name: 'Black', price: 150, c: 0x1b1c1f }, { id: 'so2', name: 'Tan Saddle', price: 190, c: 0x9a6a3c }, { id: 'so3', name: 'Grey Knit', price: 170, c: 0x7c8088 } ] },
  glove: { title: 'Gloves', cosmetic: true, items: [
    { id: 'gl0', name: 'White', price: 0, c: 0xffffff }, { id: 'gl1', name: 'Black', price: 50, c: 0x1b1c1f }, { id: 'gl2', name: 'Volt', price: 70, c: 0xd8ff3d }, { id: 'gl3', name: 'Red', price: 70, c: 0xb8232a } ] },
};
export const itemOf = (slot, id) => SHOP[slot].items.find(i => i.id === id) || SHOP[slot].items[0];
const NEUTRAL = { drSpeed: 1, drCurve: 1, drZone: 1, drSpin: 1, irZone: 1, irSpin: 1, shape: 1, sand: 1, wgSpin: 1, puttDir: 1, puttPace: 1, ballSpeed: 1, ballSpin: 1, ballLaunch: 1 };
export function gearMods(eq, at) {
  const m = Object.assign({ zone: 1, curve: 1, recov: 1 }, NEUTRAL);
  if (at) { m.ballSpeed *= 1 + 0.004 * at.power; m.zone *= 1 + 0.03 * at.accuracy; m.curve *= 1 - 0.04 * at.control; m.recov *= 1 - 0.07 * at.recovery; m.puttPace *= 1 - 0.06 * at.touch; m.puttDir *= 1 - 0.06 * at.touch; }
  for (const slot of ['driver', 'irons', 'wedges', 'putter', 'ball']) { const it = itemOf(slot, eq[slot]); for (const k in it.m) m[k] *= it.m[k]; }
  return m;
}
export function outfit(eq) { const o = {}; for (const slot of ['shirt', 'pants', 'cap', 'shoes', 'glove']) o[slot] = itemOf(slot, eq[slot]).c; return o; }

// ---- multi-round tournaments: bank everyone's total, apply the cut after round two of four, and deal the field a fresh round
export function nextRound(ev, myRound, courses) {
  const c = courses[ev.course], lb = leaderboard(ev, myRound, ev.list.length), me = lb.find(r => r.me), out = { cut: false, line: null, missed: false, pos: me.pos, tie: me.tie };
  for (const p of ev.field) ev.base[p.name] = (ev.base[p.name] || 0) + p.holes.reduce((a, b) => a + b, 0);
  ev.myBase = (ev.myBase || 0) + myRound;
  if (ev.rounds === 4 && ev.rd === 2 && ev.field.length > 14) {                 // the cut: top half and ties play the weekend
    const keep = Math.ceil((ev.field.length + 1) * 0.5), line = lb[keep - 1].tp; out.cut = true; out.line = line; out.missed = ev.myBase > line;
    ev.field = ev.field.filter(p => ev.base[p.name] <= line); ev.cutDone = true; ev.cutLine = line;
  }
  if (out.missed) return out;
  ev.rd++; ev.cond = CONDS[(ev.idx + ev.rd * 3 + ev.tier) % CONDS.length]; Object.assign(ev, draw(ev, ev.myBase));
  ev.field.forEach((p, i) => {
    const r = rng(ev.seed + ev.rd * 1319 + i * 31), lead = ev.rd === ev.rounds && (ev.base[p.name] || 0) <= lb[0].tp + 2 ? 0.6 : 0;     // final-round nerves for the leaders
    const per18 = (p.p18 != null ? p.p18 : 0) + (r() - 0.5) * 3 + lead, e = per18 / 18; p.holes = [];
    for (const h of ev.list) { const par = c.pars[h], u = r(), pb = Math.min(0.42, Math.max(0.02, 0.17 - e * 0.5 + (par === 5 ? 0.1 : 0))), pg = Math.min(0.6, Math.max(0.03, 0.17 + e * 0.85)), pd = Math.min(0.22, Math.max(0, 0.02 + e * 0.22)); p.holes.push(u < (par === 5 ? 0.012 : 0.002) ? -2 : u < pb ? -1 : u > 1 - pd ? 2 : u > 1 - pd - pg ? 1 : 0); }
  });
  return out;
}
// ---- the team around the player
export const CADDIES = [
  { name: 'Carry your own bag', cut: 0, tier: 0, d: 'No help, no fee.', m: {} },
  { name: 'Local looper', cut: 0.05, tier: 0, d: 'Knows the course. Strike zone 4% wider, putts 5% steadier. Takes 5% of winnings.', m: { zone: 1.04, puttDir: 0.95 } },
  { name: 'Tour caddie', cut: 0.08, tier: 2, d: 'Numbers, wind and nerve. Zone 7% wider, 8% better from trouble, putts 9% steadier. Takes 8%.', m: { zone: 1.07, recov: 0.92, puttDir: 0.91, puttPace: 0.95 } },
  { name: 'Legendary bagman', cut: 0.1, tier: 3, d: 'Has won majors on three bags. Zone 10% wider, 14% better from trouble, putts 13% steadier. Takes 10%.', m: { zone: 1.1, recov: 0.86, puttDir: 0.87, puttPace: 0.9 } }];
export const SPONSORS = [
  { id: 'local', tier: 0, name: 'Lakeview Auto Group', per: 60, goal: ['top10', 2], bonus: 600, d: 'A hometown dealership on your bag.' },
  { id: 'range', tier: 0, name: 'Northside Driving Range', per: 30, goal: ['wins', 1], bonus: 1500, d: 'Free balls and a bonus if you win.' },
  { id: 'apparel', tier: 1, name: 'Fairway & Co. Apparel', per: 400, goal: ['top10', 3], bonus: 6000, d: 'Clothing deal with a top-ten clause.' },
  { id: 'bank', tier: 1, name: 'Prairie State Bank', per: 250, goal: ['wins', 1], bonus: 12000, d: 'Smaller retainer, big win bonus.' },
  { id: 'energy', tier: 2, name: 'Volt Energy Drink', per: 4000, goal: ['top10', 3], bonus: 60000, d: 'Loud logo, steady money.' },
  { id: 'equip', tier: 2, name: 'Apex Golf Equipment', per: 2500, goal: ['wins', 1], bonus: 120000, d: 'Equipment contract that pays for trophies.' },
  { id: 'watch', tier: 3, name: 'Meridian Timepieces', per: 30000, goal: ['top10', 8], bonus: 500000, d: 'Luxury brand that wants you on the leaderboard every week.' },
  { id: 'auto', tier: 3, name: 'Continental Motors', per: 18000, goal: ['wins', 2], bonus: 1200000, d: 'Pays modestly, pays enormously for winners.' },
  { id: 'majors', tier: 3, name: 'Sterling Private Wealth', per: 10000, goal: ['majors', 1], bonus: 2500000, d: 'Only cares about majors.' }];
export const sponsorOf = id => SPONSORS.find(s => s.id === id) || null;
export const TIER_W = [0.04, 0.12, 0.4, 1];
export const worldRank = pts => Math.max(1, Math.round(1500 * Math.exp(-pts / 700)));
export const teamMods = (pro, m) => { if (!pro) return m; const cd = CADDIES[pro.caddie || 0] || CADDIES[0]; for (const k in cd.m) m[k] *= cd.m[k]; const e = pro.energy == null ? 100 : pro.energy; if (e < 60) m.zone *= e < 35 ? 0.84 : 0.93; return m; };

// ---- the players: every name on tour has a game. Ratings are 60-99; the strongest part of the bag decides how they are described and which courses suit them.
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const STYLES = { drive: ['Bomber', 'Overpowers long courses'], approach: ['Iron specialist', 'Deadly from the fairway'], short: ['Short-game wizard', 'Gets up and down from anywhere'], putt: ['Putter', 'Holes everything inside ten feet'] };
const HOME = ['USA', 'USA', 'USA', 'England', 'Spain', 'Japan', 'Ireland', 'Sweden', 'Italy', 'Australia', 'South Africa', 'Korea', 'Scotland', 'France', 'Canada', 'Argentina', 'Norway', 'Germany'];
export function profile(name, z = 0) {
  const r = rng(hash(name)), base = 80 - z * 6, sk = { drive: 0, approach: 0, short: 0, putt: 0 };
  for (const k in sk) sk[k] = Math.max(60, Math.min(99, Math.round(base + (r() - 0.5) * 18)));
  const best = Object.keys(sk).sort((a, b) => sk[b] - sk[a])[0], ovr = Math.round((sk.drive + sk.approach + sk.short + sk.putt) / 4);
  return { name, ...sk, ovr, best, style: STYLES[best][0], note: STYLES[best][1], home: HOME[(r() * HOME.length) | 0], age: 21 + ((r() * 19) | 0) };
}
// strokes per round a course gives or takes from a player's game
export const courseFit = (p, c) => (c.yards > 7400 ? (80 - p.drive) * 0.035 : 0) + ((c.fw || 18) < 15 ? (80 - p.approach) * 0.035 : 0) + ((c.stimpAdj || 0) > 1.7 ? (80 - p.putt) * 0.03 : 0) + ((c.green ? c.green[0] : 12) < 10.5 ? (80 - p.short) * 0.03 : 0);
// ---- pairings and tee times: threes off the first tee every eleven minutes. Rounds one and two are a random draw across a morning and an afternoon wave;
//      after that the field goes out in reverse order of the leaderboard, leaders last.
const clock = min => { const h = Math.floor(min / 60), m = min % 60; return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`; };
export function draw(ev, myTotal) {
  const n = ev.field.length + 1, groups = Math.ceil(n / 3), r = rng(ev.seed + ev.rd * 7 + 1);
  if (ev.rd <= 2 || !ev.base || !Object.keys(ev.base).length) {
    const g = (r() * groups) | 0, late = ev.rd === 2 ? g < groups / 2 : g >= groups / 2, slot = late ? 12 * 60 + 10 + (g % Math.ceil(groups / 2)) * 11 : 7 * 60 + (g % Math.ceil(groups / 2)) * 11;
    const pool = ev.field.map(p => p.name), a = pool[(r() * pool.length) | 0]; let b = pool[(r() * pool.length) | 0]; if (b === a) b = pool[(pool.indexOf(a) + 1) % pool.length];
    return { group: [a, b], teeTime: clock(slot), wave: late ? 'afternoon wave' : 'morning wave', final: false };
  }
  const rows = ev.field.map(p => ({ name: p.name, tp: ev.base[p.name] || 0 })); rows.push({ name: 'You', tp: myTotal, me: true }); rows.sort((x, y) => x.tp - y.tp || (x.me ? -1 : 1));
  const i = rows.findIndex(x => x.me), g = Math.floor(i / 3), mates = rows.slice(g * 3, g * 3 + 3).filter(x => !x.me).map(x => x.name), last = 14 * 60 + 5;
  return { group: mates, teeTime: clock(last - g * 11), wave: g === 0 ? 'final group' : g === 1 ? 'penultimate group' : `${groups - g} groups from the first tee time`, final: g === 0 };
}
// ---- team cups: singles match play for a point, with the rest of the matches going on around you
export const CUPS = {
  amateur: { name: 'The Amateur Cup', us: 'Home Amateurs', them: 'Visiting Amateurs', course: 10, d: 'The best college players against the best from overseas. Two days, one singles match for you.', total: 26, tee: 2, stimp: 10.5, per18: 5 },
  atlantic: { name: 'The Atlantic Cup', us: 'Americas', them: 'Europe', course: 27, d: 'Twelve a side, three days, the loudest first tee in golf. You play Sunday singles.', total: 28, tee: 0, stimp: 12.5, per18: -3.5 },
  global: { name: 'The Global Cup', us: 'Americas', them: 'Internationals', course: 3, d: 'The Americas against the rest of the world outside Europe. You play Sunday singles.', total: 30, tee: 0, stimp: 12.5, per18: -3 },
};
export function cupResult(type, myPoint, seed) {
  const C2 = CUPS[type], r = rng(seed), before = C2.total - 12; let us = 0;
  for (let i = 0; i < before; i++) { const u = r(); us += u < 0.42 ? 1 : u < 0.58 ? 0.5 : 0; }
  const going = us; for (let i = 0; i < 11; i++) { const u = r(); us += u < 0.43 ? 1 : u < 0.57 ? 0.5 : 0; }
  return { before: going, us: us + myPoint, them: C2.total - us - myPoint, need: C2.total / 2 + 0.5 };
}
