/* Chicago Parking Empire — simulation engine (no DOM). */
(function (root) {
'use strict';
const DAYMS = 86400000;
const D = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / DAYMS);
const ymd = n => { const t = new Date(n * DAYMS); return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), w: t.getUTCDay() }; };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtDate = n => { const t = ymd(n); return MON[t.m - 1] + ' ' + t.d + ', ' + t.y; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const nthDow = (y, m, dow, n) => { let d = D(y, m, 1); const w = ymd(d).w; d += (dow - w + 7) % 7 + (n - 1) * 7; return d; };
const lastDow = (y, m, dow) => { let d = D(y, m + 1, 1) - 1; while (ymd(d).w !== dow) d--; return d; };

/* ---------- reference tables ---------- */
const ZONES = ['Neighborhood', 'Central Business District', 'Loop', 'West Loop'];
// City-set hourly rates by effective date: [neighborhood, CBD, Loop, West Loop]
const RATES = [
  [D(2009, 2, 13), [1.00, 2.00, 3.50, 1.00]], [D(2010, 1, 1), [1.25, 2.50, 4.25, 1.25]], [D(2011, 1, 1), [1.50, 3.00, 5.00, 1.50]],
  [D(2012, 1, 1), [1.75, 3.50, 5.75, 1.75]], [D(2013, 1, 1), [2.00, 4.00, 6.50, 2.00]], [D(2020, 1, 1), [2.00, 4.50, 7.00, 4.50]],
  [D(2021, 1, 2), [2.25, 4.50, 7.00, 4.50]], [D(2023, 1, 1), [2.50, 4.75, 7.00, 4.75]]];
// Model calibration targets, $M of paid meter revenue per year (excludes true-up). Anchored to reported figures where available.
const METER_REF = { 2009: 44, 2010: 68, 2011: 80, 2012: 91.3, 2013: 99.5, 2014: 109, 2015: 112, 2016: 115, 2017: 117, 2018: 116, 2019: 120, 2020: 118, 2021: 119, 2022: 123, 2023: 132, 2024: 141, 2025: 146, 2026: 150 };
// Real CPM total revenue per year, $M (audited statements / press). src: 1 = reported figure, 0 = approximate.
const PAR = { 2009: [46, 0], 2010: [71, 0], 2011: [108, 0], 2012: [139.5, 0], 2013: [135.6, 0], 2014: [122, 0], 2015: [122, 0], 2016: [128, 0], 2017: [134.2, 1], 2018: [132.7, 1], 2019: [138.7, 0], 2020: [91.6, 0], 2021: [136.2, 1], 2022: [140.4, 1], 2023: [150, 0], 2024: [160.9, 1], 2025: [170, 0] };
const EREF = y => y <= 2009 ? 0.74 : y === 2010 ? 0.85 : y < 2014 ? 0.86 : 0.875;
const BASE = [0.24, 0.44, 0.31, 0.38];
const DOWF = [[0.80, 0.90, 0.95, 0.97, 1.02, 1.15, 1.21], [0.72, 1.06, 1.08, 1.08, 1.08, 1.10, 0.92]];
const SEASON = [0.82, 0.84, 0.93, 1.0, 1.06, 1.10, 1.10, 1.10, 1.06, 1.03, 0.96, 1.0];
const NORMALS = [[31, 18], [35, 21], [47, 31], [59, 41], [70, 51], [80, 61], [84, 67], [82, 66], [75, 58], [62, 46], [48, 34], [36, 23]];
const TECH = ['Legacy coin meters', 'Pay box', 'Pay box + ParkChicago app'];
const COMP = [0.74, 0.86, 0.905], FAIL = [0.030, 0.011, 0.0095], COINSH = [1, 0.38, 0.2], COINCAP = [42, 150, 150];
const BOXCOST = 9400;
const HF = { 'Loop': 1.0, 'River North': 1.12, 'Streeterville': 1.05, 'Magnificent Mile': 1.15, 'Gold Coast': 1.15, 'Rush & Division': 1.25, 'Old Town': 1.25, 'Lincoln Park': 1.3, 'Sheffield & DePaul': 1.25, 'Lakeview': 1.22, 'Boystown': 1.28, 'Wrigleyville': 1.3, 'Wicker Park': 1.3, 'Bucktown': 1.18, 'Ukrainian Village': 1.05, 'East Village': 1.05, 'West Town': 1.0, 'West Loop': 1.1, 'Greektown': 1.2, 'Printers Row': 1.05, 'Near South Side': 0.95, 'Chinatown': 1.25, 'Little Italy / UIC': 1.05, 'Lower West Side': 0.95, 'Logan Square': 1.12, 'Andersonville': 1.2, 'Lincoln Square': 1.12, 'North Center': 1.08, 'Uptown': 0.98, 'Edgewater': 0.95, 'Rogers Park': 0.85, 'Hyde Park': 1.05, 'Kenwood': 0.8, 'Bridgeport': 0.8, 'Avondale': 0.85, 'Irving Park': 0.8, 'Albany Park': 0.85, 'Portage Park': 0.75, 'Jefferson Park': 0.75, 'West Ridge': 0.85, 'Little Village': 0.9, 'Humboldt Park': 0.7, 'Beverly': 0.7, 'Edison Park': 0.8, 'Norwood Park': 0.7, 'Mount Greenwood': 0.65, 'Armour Square': 0.85, 'Douglas': 0.7, 'Grand Boulevard': 0.6, 'Woodlawn': 0.55, 'South Shore': 0.55, 'Chatham': 0.58, 'Englewood': 0.4, 'Austin': 0.5, 'Roseland': 0.45, 'Garfield Park': 0.42, 'North Lawndale': 0.42, 'Auburn Gresham': 0.5, 'South Chicago': 0.5, 'Grand Crossing': 0.5, 'Washington Park': 0.45, 'West Pullman': 0.42, 'New City': 0.55, 'Brighton Park': 0.7, 'Belmont Cragin': 0.72, 'United Center': 0.85, 'Grant Park': 1.0, 'Millennium Park': 1.1, 'Museum Campus': 0.9 };
const DEPTS = [
  { k: 'ops', n: 'Operations', role: 'Collections crews & field operations', unit: 'collectors', pay: 62e3, rec: [70, 34, 26] },
  { k: 'mnt', n: 'Maintenance', role: 'Meter technicians', unit: 'technicians', pay: 78e3, rec: [36, 15, 13] },
  { k: 'tec', n: 'Technology', role: 'Systems, payments, R&D', unit: 'engineers', pay: 125e3, rec: [5, 8, 10] },
  { k: 'fin', n: 'Finance', role: 'Treasury, reporting, true-up claims', unit: 'analysts', pay: 115e3, rec: [6, 8, 8] },
  { k: 'leg', n: 'Legal', role: 'Concession compliance, arbitration', unit: 'counsel', pay: 170e3, rec: [3, 4, 4] },
  { k: 'gov', n: 'Government Relations', role: 'City Hall, aldermen, community', unit: 'liaisons', pay: 150e3, rec: [3, 4, 4] },
  { k: 'cs', n: 'Customer Service', role: 'Call center, refunds, complaints', unit: 'agents', pay: 55e3, rec: [18, 14, 12] },
  { k: 'ana', n: 'Analytics', role: 'Demand, routing, asset data', unit: 'analysts', pay: 120e3, rec: [2, 4, 6] }];
const EXEC_TITLES = { ops: 'Chief Operating Officer', mnt: 'VP Maintenance', tec: 'Chief Technology Officer', fin: 'Chief Financial Officer', leg: 'General Counsel', gov: 'VP Government Affairs', cs: 'VP Customer Experience', ana: 'Head of Analytics' };
const FIRST = ['Dana', 'Marcus', 'Elena', 'Priya', 'Tom', 'Renee', 'Luis', 'Karen', 'DeShawn', 'Megan', 'Anil', 'Colleen', 'Victor', 'Tanya', 'Greg', 'Yolanda', 'Sean', 'Mei', 'Rafael', 'Joyce'];
const LAST = ['Kowalski', 'Jefferson', 'Ruiz', 'Shah', "O'Malley", 'Banks', 'Herrera', 'Lindqvist', 'Washington', 'Novak', 'Patel', 'Doyle', 'Moreno', 'Brooks', 'Schultz', 'Reyes', 'Flanagan', 'Chen', 'Ortiz', 'Mitchell'];
const PROJECTS = [
  { k: 'wireless', n: 'Solar power + wireless fault alerts', cost: 3.5e6, days: 150, yr: 2009, need: 'paybox', d: 'Pay boxes report faults the moment they happen. Crews stop finding broken boxes by complaint. Repair throughput +30%.' },
  { k: 'cold', n: 'Cold-weather hardening kits', cost: 2.2e6, days: 120, yr: 2009, need: 'paybox', d: 'Heated card readers and sealed coin paths. Halves the winter failure spike.' },
  { k: 'mobile', n: 'Pay-by-cell (ParkChicago)', cost: 4.5e6, days: 240, yr: 2013, need: 'amend', d: 'Required by the 2013 amendment. Lifts payment compliance, keeps revenue flowing at a broken box, and moves cash off the street.' },
  { k: 'predict', n: 'Predictive maintenance', cost: 3e6, days: 200, yr: 2016, need: 'wireless', d: 'Failure models schedule parts swaps before breakdowns. Failure rate −30%.' },
  { k: 'sensors', n: 'Occupancy analytics shared with the City', cost: 5e6, days: 270, yr: 2015, need: 'mobile', d: 'Block-level occupancy data. The City owns enforcement; better data points its officers at unpaid blocks. Compliance +2.5 pts.' },
  { k: 'coinless', n: 'Contactless-first retrofit', cost: 6e6, days: 300, yr: 2018, need: 'mobile', d: 'Tap-to-pay readers. Coin share falls to a trickle; collection workload drops by two thirds.' },
  { k: 'lpr', n: 'Pay-by-plate integration', cost: 4e6, days: 240, yr: 2022, need: 'sensors', d: 'Sessions tied to licence plates remove the receipt-on-dash step. Compliance +2 pts, customer complaints down.' },
  { k: 'curb', n: 'Curb management platform', cost: 8e6, days: 365, yr: 2026, need: 'lpr', d: 'Loading zones, delivery fleets and EV charging run through your system for an operating fee. New fee income.' }];
const CITIES = [
  { k: 'indy', n: 'Indianapolis, IN', yr: 2010, m: 8, up: 20e6, noi: 3.2e6, term: 50, rival: 24e6, real: 'A Xerox/ACS-led team won a 50-year deal: $20M upfront plus a revenue share. Indianapolis kept a share of revenue and the right to cancel — a deliberate reaction to Chicago.' },
  { k: 'pitt', n: 'Pittsburgh, PA', yr: 2010, m: 10, up: 452e6, noi: 31e6, term: 50, rival: 440e6, veto: 1, real: 'A JPMorgan/LAZ group bid $452M for a 50-year lease. City Council voted it down, citing Chicago.' },
  { k: 'osu', n: 'Ohio State University campus', yr: 2012, m: 6, up: 483e6, noi: 30e6, term: 50, rival: 483e6, real: 'QIC, the Australian fund manager, paid $483M for 50 years of campus parking.' },
  { k: 'cincy', n: 'Cincinnati, OH', yr: 2013, m: 3, up: 92e6, noi: 7e6, term: 30, rival: 85e6, veto: 1, real: 'A Xerox-led plan worth $92M upfront was approved, then gutted after an election; the city kept control of its meters.' }];
const FUTURE_CITIES = ['Milwaukee, WI', 'St. Louis, MO', 'Cleveland, OH', 'Detroit, MI', 'Kansas City, MO', 'Baltimore, MD', 'Newark, NJ', 'Memphis, TN', 'Hartford, CT', 'Sacramento, CA', 'New Orleans, LA', 'Buffalo, NY'];
const MAYORS = [[D(1989, 4, 24), 'Richard M. Daley'], [D(2011, 5, 16), 'Rahm Emanuel'], [D(2019, 5, 20), 'Lori Lightfoot'], [D(2023, 5, 15), 'Brandon Johnson']];
const VENUES = { wrig: [41.9484, -87.6553, 'Wrigley Field'], sox: [41.8299, -87.6338, 'Rate Field'], sold: [41.8623, -87.6167, 'Soldier Field'], uc: [41.8807, -87.6742, 'United Center'], grant: [41.8759, -87.6205, 'Grant Park'] };
const FESTS = [ // real festivals, real locations; dates follow each event's usual weekend
  ['St. Patrick\'s Day Parade', y => { let d = D(y, 3, 17); while (ymd(d).w !== 6) d--; return [d, d]; }, 41.8760, -87.6208, 900, 1.35, 260],
  ['South Side Irish Parade', y => { if (y === 2010 || y === 2011) return null; let d = D(y, 3, 17); while (ymd(d).w !== 0) d--; return [d, d]; }, 41.7057, -87.6817, 700, 1.5, 330],
  ['Do Division Street Fest', y => { const d = nthDow(y, 6, 5, 1); return [d, d + 2]; }, 41.9033, -87.6772, 600, 1.3, 300],
  ['Printers Row Lit Fest', y => { const d = nthDow(y, 6, 6, 1); return [d, d + 1]; }, 41.8737, -87.6289, 500, 1.25, 220],
  ['57th Street Art Fair', y => { const d = nthDow(y, 6, 6, 1); return [d, d + 1]; }, 41.7914, -87.5936, 600, 1.35, 220],
  ['Old Town Art Fair', y => { const d = nthDow(y, 6, 6, 2); return [d, d + 1]; }, 41.9136, -87.6377, 600, 1.3, 260],
  ['Andersonville Midsommarfest', y => { const d = nthDow(y, 6, 5, 2); return [d, d + 2]; }, 41.9781, -87.6686, 600, 1.35, 300],
  ['Ribfest Chicago', y => { const d = nthDow(y, 6, 5, 2); return [d, d + 2]; }, 41.9539, -87.6788, 500, 1.3, 240],
  ['Taste of Randolph', y => { const d = nthDow(y, 6, 5, 3); return [d, d + 2]; }, 41.8843, -87.6497, 600, 1.3, 300],
  ['Chicago Pride Parade', y => { const d = lastDow(y, 6, 0); return [d, d]; }, 41.9434, -87.6494, 1200, 1.5, 520],
  ['Chinatown Summer Fair', y => { const d = nthDow(y, 7, 0, 3); return [d, d]; }, 41.8523, -87.6322, 500, 1.4, 240],
  ['Wicker Park Fest', y => { const d = lastDow(y, 7, 5) ; return [d, d + 2]; }, 41.9097, -87.6774, 700, 1.35, 320],
  ['Taste of Lincoln Avenue', y => { const d = lastDow(y, 7, 6); return [d, d + 1]; }, 41.9280, -87.6535, 600, 1.3, 300],
  ['Fiesta del Sol', y => { const d = lastDow(y, 7, 4); return [d, d + 3]; }, 41.8527, -87.6642, 700, 1.35, 320],
  ['Northalsted Market Days', y => { const d = nthDow(y, 8, 6, 2); return [d, d + 1]; }, 41.9434, -87.6494, 900, 1.45, 420],
  ['Bud Billiken Parade', y => { const d = nthDow(y, 8, 6, 2); return [d, d]; }, 41.8094, -87.6166, 900, 1.4, 380],
  ['Chicago Air & Water Show', y => { const d = nthDow(y, 8, 6, 3); return [d, d + 1]; }, 41.9148, -87.6266, 1800, 1.4, 0],
  ['Magnificent Mile Lights Festival', y => { let d = nthDow(y, 11, 4, 4) - 5; return [d, d]; }, 41.8948, -87.6243, 900, 1.35, 260]];
const MARATHON = [[41.8810, -87.6208], [41.8880, -87.6325], [41.9110, -87.6331], [41.9260, -87.6360], [41.9400, -87.6400], [41.9472, -87.6440], [41.9330, -87.6445], [41.9180, -87.6370], [41.9040, -87.6347], [41.8890, -87.6340], [41.8795, -87.6340], [41.8795, -87.6470], [41.8800, -87.6770], [41.8777, -87.6770], [41.8777, -87.6470], [41.8694, -87.6470], [41.8694, -87.6660], [41.8578, -87.6660], [41.8578, -87.6465], [41.8529, -87.6400], [41.8529, -87.6320], [41.8345, -87.6315], [41.8345, -87.6235], [41.8675, -87.6240], [41.8720, -87.6205]];
const SNOW = [[D(2011, 2, 1), 3, 'The Groundhog Day Blizzard buries Chicago under 21 inches. Lake Shore Drive is abandoned.'], [D(2014, 1, 5), 4, 'Polar vortex: wind chills near −40°F. Card readers freeze across the system.'], [D(2015, 2, 1), 2, 'Super Bowl Sunday blizzard drops 19 inches.'], [D(2019, 1, 29), 3, 'Polar vortex: −23°F at O\'Hare. The city shuts down.']];
const DEVS = [[2014, 'West Loop', 1.05, 'Fulton Market rezoning takes hold; restaurants and offices pour into the West Loop.'], [2016, 'West Loop', 1.06, 'Corporate headquarters keep landing in Fulton Market.'], [2018, 'Wrigleyville', 1.06, 'Hotel Zachary and Gallagher Way open across from Wrigley Field.'], [2019, 'West Loop', 1.05, 'West Loop office and hotel towers deliver.'], [2022, 'River North', 1.03, 'Downtown weekends recover faster than weekdays.'], [2026, 'Woodlawn', 1.25, 'The Obama Presidential Center opens in Jackson Park, lifting Woodlawn and Hyde Park.'], [2026, 'Hyde Park', 1.06, 'Visitors to the Obama Presidential Center spill into Hyde Park.']];

/* ---------- rng ---------- */
function rnd(G) { let t = G.seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
function hash(n) { let t = (n * 2654435761) >>> 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const pick = (G, a) => a[Math.floor(rnd(G) * a.length)];
const KX = 111320 * Math.cos(41.88 * Math.PI / 180), KY = 110574;
const distM = (la1, ln1, la2, ln2) => Math.hypot((ln1 - ln2) * KX, (la1 - la2) * KY);

/* ---------- static asset table ---------- */
let S = null; // static: built once from window data
function buildStatic(meters, hoods) {
  const n = meters.length;
  S = { n, id: new Int32Array(n), lat: new Float64Array(n), lng: new Float64Array(n), sp: new Int16Array(n), addr: [], hood: new Uint8Array(n), zone: new Uint8Array(n), late: new Uint8Array(n), ver: new Uint8Array(n), cls: new Uint8Array(n), clz: new Uint8Array(n), act: new Uint8Array(n), base: new Float32Array(n), rsvC: new Uint8Array(n), hoods: hoods.map(h => h.n), hoodC: hoods.map(h => h.c), cache: {} };
  const grid = {};
  meters.forEach((m, i) => {
    S.id[i] = m[0]; S.lat[i] = m[1]; S.lng[i] = m[2]; S.sp[i] = m[3]; S.addr.push(m[4]); S.hood[i] = m[5]; S.zone[i] = m[6]; S.late[i] = m[7]; S.ver[i] = m[8]; S.cls[i] = m[9]; S.clz[i] = m[10]; S.act[i] = m[11] && m[3] > 0 ? 1 : 0;
    const k = Math.floor(m[1] / 0.003) + ':' + Math.floor(m[2] / 0.004); (grid[k] = grid[k] || []).push(i);
  });
  S.grid = grid;
  for (let i = 0; i < n; i++) {
    let near = 0; const gy = Math.floor(S.lat[i] / 0.003), gx = Math.floor(S.lng[i] / 0.004);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const c = grid[(gy + a) + ':' + (gx + b)]; if (c) for (const j of c) if (distM(S.lat[i], S.lng[i], S.lat[j], S.lng[j]) < 260) near++; }
    const cf = S.cls[i] === 2 ? 1.1 : S.cls[i] === 4 ? 0.86 : 1.0;
    const h = hash(S.id[i]);
    S.base[i] = cf * (0.84 + Math.min(0.42, near / 45)) * (0.7 + 0.62 * h);
    // Reserve classification is NOT published per meter: simulated, deterministic subset of neighbourhood boxes
    S.rsvC[i] = (S.zone[i] === 0 && hash(S.id[i] + 7919) < 0.085) ? 1 : 0;
  }
  S.hoodF0 = S.hoods.map(nm => HF[nm] || 0.62);
  return S;
}
function idxNear(lat, lng, rb, rc) {
  const k = lat + ',' + lng + ',' + rb + ',' + rc; if (S.cache[k]) return S.cache[k];
  const bi = [], bf = [], ci = [];
  for (let i = 0; i < S.n; i++) { const d = distM(lat, lng, S.lat[i], S.lng[i]); if (rc && d <= rc) ci.push(i); else if (d <= rb) { bi.push(i); bf.push(1 - 0.75 * d / rb); } }
  return S.cache[k] = { bi, bf, ci };
}
function idxRoute(pts, rc) {
  if (S.cache.route) return S.cache.route; const ci = [];
  for (let i = 0; i < S.n; i++) { const px = S.lng[i] * KX, py = S.lat[i] * KY; let best = 1e9;
    for (let j = 0; j < pts.length - 1; j++) { const ax = pts[j][1] * KX, ay = pts[j][0] * KY, bx = pts[j + 1][1] * KX, by = pts[j + 1][0] * KY, dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; const t = L ? clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0; const d = Math.hypot(px - ax - t * dx, py - ay - t * dy); if (d < best) best = d; }
    if (best <= rc) ci.push(i); }
  return S.cache.route = ci;
}

/* ---------- policy (City-controlled) ---------- */
function ratesAt(G, day) { let r = RATES[0][1]; for (const e of RATES) if (day >= e[0]) r = e[1]; if (G.rateOv && day >= G.rateOv.d) r = G.rateOv.r; return r; }
function hoursFor(G, z, late, w) { // paid hours for zone on weekday w
  if (z === 2) return 24;
  if (!G.con.amended) return 13;                 // 8am-9pm, seven days (original concession)
  if (z === 0 || (z === 3 && G.day < D(2020, 1, 1))) return (w === 0 && G.con.freeSun) ? 0 : 14;   // 8am-10pm Mon-Sat, free Sundays
  return late ? 16 : 14;                         // CBD 8am-10pm; River North / Streeterville to midnight
}
function scheduleText(G, i) { const z = S.zone[i], l = S.late[i];
  if (z === 2) return '24 hours, 7 days';
  if (!G.con.amended) return '8am–9pm, 7 days';
  if (z === 0 || (z === 3 && G.day < D(2020, 1, 1))) return G.con.freeSun ? '8am–10pm Mon–Sat · Sundays free' : '8am–10pm, 7 days';
  return l ? '8am–midnight, 7 days' : '8am–10pm, 7 days'; }
function mayorAt(G, day) { let m = MAYORS[0][1]; for (const e of MAYORS) if (day >= e[0]) m = e[1]; if (G.mayors) for (const e of G.mayors) if (day >= e[0]) m = e[1]; return m; }

/* ---------- calendar ---------- */
function genCal(G, y) {
  const ev = []; const add = (n, t, s, e, lat, lng, rb, b, rc, extra) => { const o = { n, t, s, e, lat, lng, rb, b, rc }; if (extra) Object.assign(o, extra); ev.push(o); };
  const V = VENUES;
  let d = D(y, 4, 3) + (y % 5), home = y % 2 === 0;
  while (d < D(y, 9, 29)) { const len = 6 + ((d * 7 + y) % 3); for (let k = 0; k < len; k++) if (((d + k) * 13 + y) % 9 !== 0) { if (home) add('Cubs home game', 'cubs', d + k, d + k, V.wrig[0], V.wrig[1], 1100, 1.6, 0); else add('White Sox home game', 'sox', d + k, d + k, V.sox[0], V.sox[1], 1100, 1.4, 0); } d += len; home = !home; }
  let b = nthDow(y, 9, 0, 2); for (let k = 0; k < 8; k++) add('Bears home game', 'bears', b + k * 14, b + k * 14, V.sold[0], V.sold[1], 1700, 1.45, 0);
  for (let q = D(y, 1, 2); q < D(y, 4, 12); q++) if ((q * 5 + y) % 9 < 4) add('United Center game night', 'uc', q, q, V.uc[0], V.uc[1], 1100, 1.4, 0);
  for (let q = D(y, 10, 20); q <= D(y, 12, 30); q++) if ((q * 5 + y) % 9 < 4) add('United Center game night', 'uc', q, q, V.uc[0], V.uc[1], 1100, 1.4, 0);
  const lol = nthDow(y, 8, 6, 1); add('Lollapalooza', 'fest', lol - (y >= 2016 ? 2 : 1) - 3, lol + 2, V.grant[0], V.grant[1], 1800, 1.35, 480);
  if (y <= 2011) { const t = D(y, 7, 4); add('Taste of Chicago', 'fest', t - 9, t, V.grant[0], V.grant[1], 1500, 1.3, 420); } else { const t = nthDow(y, 7, 3, 2); add('Taste of Chicago', 'fest', t, t + 4, V.grant[0], V.grant[1], 1500, 1.3, 420); }
  const mar = nthDow(y, 10, 0, 2); add('Chicago Marathon', 'marathon', mar, mar, V.grant[0], V.grant[1], 1500, 1.2, 0, { route: 1 });
  for (const f of FESTS) { const r = f[1](y); if (r) add(f[0], 'fest', r[0], r[1], f[2], f[3], f[4], f[5], f[6]); }
  if (y === 2012 && !G.alt) add('NATO Summit security perimeter', 'closure', D(2012, 5, 19), D(2012, 5, 21), 41.8530, -87.6160, 2400, 0.6, 1100);
  if (y === 2016 && !G.alt) add('Cubs World Series parade', 'fest', D(2016, 11, 4), D(2016, 11, 4), 41.8759, -87.6205, 2600, 1.6, 520);
  G.cal = { y, ev };
}
function evIdx(ev) { return ev.route ? { bi: idxNear(ev.lat, ev.lng, ev.rb, 0).bi, bf: idxNear(ev.lat, ev.lng, ev.rb, 0).bf, ci: idxRoute(MARATHON, 110) } : idxNear(ev.lat, ev.lng, ev.rb, ev.rc); }

/* ---------- new game ---------- */
function newGame(mode, seed) {
  const n = S.n, modern = mode === 'modern';
  const G = { v: 3, mode, alt: mode === 'alt', seed: seed || (Date.now() & 0x7fffffff), day: modern ? D(2026, 9, 30) : D(2008, 12, 3), start: 0, revStart: D(2009, 2, 13), endDay: D(2084, 2, 29),
    A: { tech: new Uint8Array(n), cond: new Float32Array(n), brk: new Uint8Array(n), bsince: new Int32Array(n), inst: new Uint8Array(n), rem: new Uint8Array(n), resv: new Uint8Array(n), prio: new Uint8Array(n), coin: new Float32Array(n), revT: new Float32Array(n), occ: new Float32Array(n), revM: new Float32Array(n), revP: new Float32Array(n), revY: new Float32Array(n), rev7: new Float32Array(n), hist: new Float32Array(n * 12), reps: new Uint16Array(n), rlog: new Int32Array(n * 5), st: new Uint8Array(n) },
    hoodF: S.hoodF0.slice(), idx: 1, shocks: [], closures: [], wx: { t: 30, f: 1, fail: 1, txt: 'Clear' },
    cash: modern ? 55e6 : 42e6, debt: modern ? 1.38e9 : 0, debtRate: modern ? 0.061 : 0, equity: modern ? 1.205e9 : 1.1985e9, purchase: modern ? 2.53e9 : 1.1565e9, dist: 0, distLog: [], payout: 0.8, cashFloor: modern ? 30e6 : 20e6,
    equip: modern ? 30e6 : 4e6, capexLife: 0,
    staff: {}, execs: {}, cands: {}, wage: 1,
    rel: { mayor: modern ? 52 : 62, council: modern ? 50 : 55, fin: modern ? 55 : 60, ig: modern ? 50 : 55, hoods: modern ? 38 : 50, biz: modern ? 52 : 55, inv: 62, press: modern ? 35 : 50 },
    con: { amended: modern, freeSun: modern, disputes: false, disputed: 0, share: modern ? 0.05 : 0, notices: 0, sisAdj: 0, lastRateYear: modern ? 2023 : 2009, claimMult: modern ? 0.9 : 1.6, covid: 0, method: modern ? 'Amended 2013 method' : 'Original method' },
    placD: modern ? 0.03 : 0.25, placN: modern ? 0.02 : 0.08, enforce: 1, surgeWrig: modern,
    proj: {}, projActive: null, rollout: { pace: modern ? 0 : 70, prio: 'rev' }, repPrio: 'rev',
    q: mkQ(), mo: mkMo(), months: [], days: [], qlog: [], news: [], pending: [], flags: {}, cool: {}, ach: {}, portfolio: [], bids: [],
    stats: { up: 1, broken: 0, full: 0, closed: 0, legacy: 0, queue: 0 }, upQ: [0, 0], todayEvents: [], assigned: [], over: null, yearRev: {}, parCum: 0, lobby: 0 };
  G.start = G.day; G.amortYrs = modern ? 57.4 : 75;
  const A = G.A;
  for (let i = 0; i < n; i++) {
    A.cond[i] = modern ? 70 + hash(S.id[i] + 3) * 28 : 45 + hash(S.id[i] + 3) * 35;
    A.tech[i] = modern ? 2 : 0;
    A.resv[i] = S.rsvC[i];
    A.inst[i] = S.act[i] && (modern || !S.rsvC[i]) && !(S.clz[i] && !modern) ? 1 : 0;
  }
  DEPTS.forEach(dp => { G.staff[dp.k] = modern ? dp.rec[2] : Math.round(dp.rec[0] * 0.55); G.execs[dp.k] = null; G.cands[dp.k] = mkCands(G, dp.k); });
  if (modern) { ['wireless', 'cold', 'mobile', 'predict', 'sensors', 'coinless', 'lpr'].forEach(k => G.proj[k] = 1); DEPTS.forEach(dp => { G.execs[dp.k] = G.cands[dp.k][0]; G.cands[dp.k] = mkCands(G, dp.k); }); }
  G._mult = new Float32Array(n); G._cl = new Uint8Array(n); G._sg = new Float32Array(n);
  const t = ymd(G.day); genCal(G, t.y); G.wage = Math.pow(1.025, t.y - 2009);
  calibrate(G, Math.max(2009, t.y));
  if (modern) { G.pending.push({ id: 'intro_modern' }); G.con.sisAdj = 6e6; } else G.pending.push({ id: 'intro_hist' });
  note(G, 'co', modern ? 'Stonepeak completes its $2.53B acquisition of Chicago Parking Meters LLC. You are the incoming CEO.' : 'City Council approves the 75-year metered parking concession, 40–5. Closing is set for February 13, 2009.');
  return G;
}
function mkQ() { return { closeLoss: 0, placClaim: 0, rev: 0, opex: 0, upSum: 0, n: 0, trueup: 0 }; }
function mkMo() { return { conc: 0, trueup: 0, resv: 0, other: 0, opex: { ops: 0, mnt: 0, tec: 0, fin: 0, leg: 0, gov: 0, cs: 0, ana: 0, fees: 0, parts: 0, ga: 0, share: 0 }, capex: 0, interest: 0, da: 0, dist: 0, upSum: 0, n: 0, cityResv: 0 }; }
function mkCands(G, k) { const out = []; for (let j = 0; j < 3; j++) { const sk = 1 + Math.floor(rnd(G) * 5); out.push({ name: pick(G, FIRST) + ' ' + pick(G, LAST), skill: sk, pay: Math.round((170 + sk * 45 + rnd(G) * 40) * 1e3 / 5e3) * 5e3, note: ['Steady hand, limited upside', 'Solid municipal background', 'Strong operator from a regional utility', 'Infrastructure-fund pedigree', 'Top of the market'][sk - 1] }); } return out; }
function note(G, cat, txt) { G.news.push({ d: G.day, cat, txt }); if (G.news.length > 400) G.news.splice(0, 100); }
function execSkill(G, k) { return G.execs[k] ? G.execs[k].skill : 0; }

/* ---------- calibration ---------- */
function refRevenue(G, day) { // expected annual paid revenue at idx=1, perfect ops
  const A = G.A, r = ratesAt(G, day); let tot = 0; const sv = G.day; G.day = day;
  for (let i = 0; i < S.n; i++) { if (!A.inst[i] || A.rem[i] || A.resv[i]) continue; const z = S.zone[i]; let s = 0;
    for (let w = 0; w < 7; w++) s += hoursFor(G, z, S.late[i], w) * DOWF[z ? 1 : 0][w];
    tot += S.sp[i] * BASE[z] * S.base[i] * G.hoodF[S.hood[i]] * (s / 7) * r[z] * 365 * 0.95; }
  G.day = sv; return tot;
}
function calibrate(G, y) {
  if (METER_REF[y] && !(G.alt && y > 2013)) { const frac = y === 2009 ? 322 / 365 : 1; const ref = refRevenue(G, D(y, 7, 1)); G.idx = METER_REF[y] * 1e6 / frac / (ref * EREF(y)); G.idxAuto = 1; }
  else { const g = 0.006 + (rnd(G) - 0.5) * 0.03 - (y > 2038 ? 0.006 : 0); G.idx *= 1 + g; }
}

/* ---------- daily tick ---------- */
function weather(G, t) {
  const nm = NORMALS[t.m - 1], w = G.wx; const anom = (rnd(G) + rnd(G) + rnd(G) - 1.5) * 14; w.t = Math.round((nm[0] + nm[1]) / 2 + 8 + anom); w.f = 1; w.fail = 1; w.txt = 'Fair';
  const cold = t.m <= 3 || t.m >= 11; const p = rnd(G);
  if (G.snowUntil && G.day <= G.snowUntil) { w.f = 0.42; w.fail = G.proj.cold ? 1.5 : 2.6; w.txt = 'Blizzard conditions'; w.t = Math.min(w.t, 14); return; }
  if (cold && w.t <= 30 && p < 0.07) { w.f = 0.6; w.fail = G.proj.cold ? 1.3 : 2.0; w.txt = 'Heavy snow'; }
  else if (cold && w.t <= 34 && p < 0.22) { w.f = 0.86; w.fail = G.proj.cold ? 1.1 : 1.4; w.txt = 'Snow'; }
  else if (w.t <= 6) { w.f = 0.78; w.fail = G.proj.cold ? 1.2 : 1.8; w.txt = 'Bitter cold'; }
  else if (!cold && p < 0.1) { w.f = 0.88; w.txt = 'Thunderstorms'; }
  else if (p < 0.3) { w.f = 0.95; w.txt = cold ? 'Overcast' : 'Rain'; }
  else if (t.m >= 5 && t.m <= 9 && w.t >= 72 && w.t <= 88) { w.f = 1.04; w.txt = 'Sunny'; }
}
function tick(G) {
  if (G.over) return;
  const A = G.A, n = S.n; G.day++; const t = ymd(G.day); G.dt = t;
  if (!G.cal || G.cal.y !== t.y) newYear(G, t.y);
  script(G, t);
  for (const s of SNOW) if (!G.alt || s[0] < D(2013, 6, 1)) if (G.day === s[0]) { G.snowUntil = G.day + s[1]; note(G, 'wx', s[2]); }
  weather(G, t);
  const rate = ratesAt(G, G.day), mult = G._mult, cl = G._cl, sg = G._sg; mult.fill(1); cl.fill(0); sg.fill(1);
  const te = G.todayEvents = [];
  for (const ev of G.cal.ev) if (G.day >= ev.s && G.day <= ev.e) { te.push(ev); const ix = evIdx(ev); const setup = ev.t === 'fest' && ev.rc >= 420 && G.day < ev.s + 3 && ev.n === 'Lollapalooza';
    if (!setup) for (let j = 0; j < ix.bi.length; j++) { const i = ix.bi[j]; const m = 1 + (ev.b - 1) * ix.bf[j]; if (m > mult[i] || ev.b < 1) mult[i] = ev.b < 1 ? ev.b : m; }
    for (const i of ix.ci) cl[i] = 1;
    if (ev.t === 'cubs' && G.surgeWrig) for (let j = 0; j < ix.bi.length; j++) if (ix.bf[j] > 0.45) sg[ix.bi[j]] = 2; }
  for (let c = G.closures.length - 1; c >= 0; c--) { const k = G.closures[c]; if (G.day > k.e) { G.closures.splice(c, 1); continue; } for (const i of k.ix) cl[i] = 2; }
  let shock = 1; for (let c = G.shocks.length - 1; c >= 0; c--) { const k = G.shocks[c]; if (G.day > k.e) G.shocks.splice(c, 1); else if (G.day >= k.s) shock *= k.f; }
  const live = G.day >= G.revStart, mo = G.mo, q = G.q;
  let conc = 0, resv = 0, cityResv = 0, cardFees = 0, spUp = 0, spAll = 0, nb = 0, nf = 0, nc = 0, nl = 0, mobileRev = 0;
  const comp = [COMP[0], COMP[1], COMP[2] + (G.proj.sensors ? 0.025 : 0) + (G.proj.lpr ? 0.02 : 0)];
  const failM = (G.proj.predict ? 0.7 : 1) * G.wx.fail * (G.flags.cheapParts ? 1.25 : 1), coinless = G.proj.coinless ? 0.25 : 1;
  const g0 = G.idx * shock * G.wx.f * SEASON[t.m - 1], dw0 = DOWF[0][t.w], dw1 = DOWF[1][t.w], enf = G.enforce;
  for (let i = 0; i < n; i++) {
    if (!A.inst[i] || A.rem[i]) { A.revT[i] = 0; A.occ[i] = 0; A.st[i] = 9; continue; }
    const z = S.zone[i], tc = A.tech[i], sp = S.sp[i]; spAll += sp; if (tc === 0) nl++;
    const hrs = hoursFor(G, z, S.late[i], t.w);
    let occ = BASE[z] * S.base[i] * G.hoodF[S.hood[i]] * (z ? dw1 : dw0) * g0 * mult[i]; if (occ > 0.96) occ = 0.96;
    const pot = sp * hrs * occ * rate[z] * sg[i] * comp[tc] * enf;
    let r = 0, st = 0;
    if (!live) { st = 0; }
    else if (cl[i]) { q.closeLoss += pot; st = 3; nc++; A.occ[i] = 0; }
    else if (A.brk[i]) { st = A.brk[i]; if (st === 1) nb++; else nf++; if (tc >= 2) { r = pot * 0.55; spUp += sp * 0.55; } A.occ[i] = occ; }
    else { r = pot; spUp += sp; A.occ[i] = hrs ? occ : 0; }
    A.st[i] = st;
    if (r > 0) {
      const pl = z ? G.placD : G.placN; if (pl > 0.06) q.placClaim += r * (pl - 0.06) / (1 - pl);
      if (A.resv[i]) { resv += r * 0.15; cityResv += r * 0.85; } else conc += r;
      const cs = COINSH[tc] * (tc ? coinless : 1); cardFees += r * (1 - cs) * 0.027; if (tc >= 2) mobileRev += r * 0.4;
      A.coin[i] += r * cs / (sp * COINCAP[tc]); if (A.coin[i] >= 1 && !A.brk[i]) A.brk[i] = 2;
    }
    A.revT[i] = r; A.revM[i] += r; A.revY[i] += r; A.rev7[i] += (r - A.rev7[i]) / 7;
    if (live && !A.brk[i] && !cl[i] && rnd(G) < FAIL[tc] * failM * (1 + (100 - A.cond[i]) / 70)) { A.brk[i] = 1; A.bsince[i] = G.day; }
    if (A.cond[i] > 5) A.cond[i] -= 0.011;
  }
  // --- maintenance & collections ---
  const anaEff = 1 + Math.min(0.2, G.staff.ana * 0.03) + execSkill(G, 'ana') * 0.01;
  let repCap = G.staff.mnt * 4.6 * (1 + execSkill(G, 'mnt') * 0.04) * anaEff * (G.proj.wireless ? 1.3 : 1) * (G.wx.f < 0.65 ? 0.6 : 1) * (G.flags.strike > G.day ? 0.25 : 1);
  let colCap = G.staff.ops * 34 * (1 + execSkill(G, 'ops') * 0.04) * anaEff * (G.flags.strike > G.day ? 0.25 : 1);
  let parts = 0; G.assigned = [];
  if (live) {
    const bq = []; for (let i = 0; i < n; i++) if (A.brk[i] === 1 && A.inst[i] && !A.rem[i] && A.bsince[i] < G.day) bq.push(i);
    const pr = G.repPrio; bq.sort((a, b) => (A.prio[b] - A.prio[a]) || (pr === 'age' ? A.bsince[a] - A.bsince[b] : A.rev7[b] * S.sp[b] - A.rev7[a] * S.sp[a] || A.revP[b] - A.revP[a]));
    const k = Math.min(bq.length, Math.floor(repCap + rnd(G)));
    for (let j = 0; j < k; j++) { const i = bq[j]; A.brk[i] = 0; A.prio[i] = 0; A.cond[i] = Math.min(100, A.cond[i] + 22); A.reps[i]++; const o = i * 5; A.rlog.copyWithin(o + 1, o, o + 4); A.rlog[o] = G.day; parts += A.tech[i] ? 210 : 95; G.assigned.push(i); }
    G.stats.queue = bq.length - k;
    const cq = []; for (let i = 0; i < n; i++) if (A.inst[i] && (A.coin[i] > 0.55 || A.brk[i] === 2)) cq.push(i);
    cq.sort((a, b) => A.coin[b] - A.coin[a]); const kc = Math.min(cq.length, Math.floor(colCap));
    for (let j = 0; j < kc; j++) { const i = cq[j]; A.coin[i] = 0; if (A.brk[i] === 2) A.brk[i] = 0; }
    G.stats.colQ = cq.length - kc;
  }
  // --- pay-box rollout ---
  if (G.rollout.pace > 0 && G.stats.legacy !== 0 && G.cash > 5e6) {
    G._ro = (G._ro || 0) + G.rollout.pace / 7; let k = Math.floor(G._ro); G._ro -= k;
    if (!G._order || G._order.p !== G.rollout.prio) { const o = []; for (let i = 0; i < n; i++) o.push(i); const val = i => S.sp[i] * BASE[S.zone[i]] * S.base[i] * G.hoodF[S.hood[i]] * [1, 2, 3.5, 1][S.zone[i]]; if (G.rollout.prio === 'rev') o.sort((a, b) => val(b) - val(a)); else if (G.rollout.prio === 'hood') o.sort((a, b) => S.hood[a] - S.hood[b] || val(b) - val(a)); else o.sort((a, b) => A.cond[a] - A.cond[b]); G._order = { p: G.rollout.prio, o, at: 0 }; }
    const od = G._order; const prem = G.rollout.pace > 100 ? 1.18 : G.rollout.pace > 60 ? 1.06 : 1;
    while (k > 0 && od.at < n) { const i = od.o[od.at++]; if (!A.inst[i] || A.tech[i] > 0) continue; A.tech[i] = G.proj.mobile ? 2 : 1; A.cond[i] = 100; A.brk[i] = 0; A.coin[i] = 0; capex(G, BOXCOST * prem); k--; }
    if (od.at >= n) { G.rollout.pace = 0; if (!G.flags.rolled) { G.flags.rolled = G.day; G.proj.paybox = 1; note(G, 'co', 'Pay-box deployment complete: every legacy coin meter in the system has been replaced.'); } }
  }
  if (nl < 400 && !G.proj.paybox) G.proj.paybox = 1;
  // --- project progress ---
  if (G.projActive) { const pa = G.projActive; pa.left -= 1 * (0.6 + Math.min(0.9, G.staff.tec * 0.08) + execSkill(G, 'tec') * 0.06); if (pa.left <= 0) { G.proj[pa.k] = 1; G.projActive = null; const p = PROJECTS.find(x => x.k === pa.k); note(G, 'co', 'Project complete: ' + p.n + '.'); if (pa.k === 'mobile') { for (let i = 0; i < n; i++) if (A.tech[i] === 1) A.tech[i] = 2; } } }
  // --- money ---
  const own = conc + resv; let other = 0;
  if (G.proj.mobile) other += mobileRev * 0.011; if (G.proj.curb) other += 9000 * G.wage; for (const p of G.portfolio) other += p.noi / 365 * G.wage;
  const ox = mo.opex, w = G.wage / 365; let opx = 0;
  for (const dp of DEPTS) { const c = G.staff[dp.k] * dp.pay * 1.28 * w + (G.execs[dp.k] ? G.execs[dp.k].pay * 1.25 * w : 0); ox[dp.k] += c; opx += c; }
  const boxes = n - nl; const fees = own * 0.035 + cardFees + boxes * 1.05 * G.wage + (G.proj.mobile ? own * 0.012 : 0); ox.fees += fees; opx += fees;
  parts *= G.wage * (G.flags.cheapParts ? 0.7 : 1); ox.parts += parts; opx += parts;
  const ga = (3.4e6 + (G.portfolio.length ? 0.6e6 : 0)) * w; ox.ga += ga; opx += ga;
  mo.conc += conc; mo.resv += resv; mo.other += other; mo.cityResv += cityResv; G.cash += own + other - opx;
  const up = spAll ? spUp / spAll : 1; mo.upSum += up; mo.n++; q.upSum += up; q.n++; q.rev += own + other; q.opex += opx;
  G.stats.up = live ? up : 1; G.stats.broken = nb; G.stats.full = nf; G.stats.closed = nc; G.stats.legacy = nl; G.stats.rev = own + other; G.stats.gross = conc + resv + cityResv;
  G.days.push([G.day, own + other, opx, up]); if (G.days.length > 800) G.days.splice(0, 200);
  // --- construction / street work spawns ---
  if (live && rnd(G) < (t.m >= 4 && t.m <= 10 ? 0.5 : 0.15)) spawnClosure(G);
  // --- period ends ---
  const tm = ymd(G.day + 1);
  if (tm.d === 1) monthEnd(G, t);
  if (G.day >= G.endDay && !G.over) endGame(G, 'term');
}
const WORKS = ['Water main replacement', 'Street resurfacing', 'Gas line work', 'Streetscape project', 'CTA station work', 'Protected bike lane construction', 'Film shoot', 'Sewer lining', 'Building crane permit'];
function spawnClosure(G) {
  const A = G.A; let c = Math.floor(rnd(G) * S.n), tries = 0; while ((!A.inst[c] || A.rem[c]) && tries++ < 20) c = Math.floor(rnd(G) * S.n);
  const kind = pick(G, WORKS), rad = 90 + rnd(G) * 260, dur = kind === 'Film shoot' ? 2 + Math.floor(rnd(G) * 5) : 10 + Math.floor(rnd(G) * 80);
  const ix = idxNear(S.lat[c], S.lng[c], 0.0001, Math.round(rad)).ci.slice(); const st = S.addr[c].replace(/^\d+\s+/, '');
  G.closures.push({ n: kind + ' — ' + st, s: G.day, e: G.day + dur, lat: S.lat[c], lng: S.lng[c], rc: Math.round(rad), ix, hood: S.hood[c] });
}
function capex(G, amt) { G.cash -= amt; G.equip += amt; G.mo.capex += amt; G.capexLife += amt; }

/* ---------- period closes ---------- */
function monthEnd(G, t) {
  const A = G.A, mo = G.mo, n = S.n, mi = (t.m - 1);
  for (let i = 0; i < n; i++) { A.hist[i * 12 + mi] = A.revM[i]; A.revP[i] = A.revM[i]; A.revM[i] = 0; }
  mo.interest = G.debt * G.debtRate / 12; G.cash -= mo.interest;
  const amort = G.purchase / (G.amortYrs || 75) / 12, dep = G.equip / 96; G.equip -= dep; mo.da = amort + dep;
  const rev = mo.conc + mo.trueup + mo.resv + mo.other; let opx = 0; for (const k in mo.opex) opx += mo.opex[k];
  if (G.con.share) { const sh = Math.max(0, (rev - opx - mo.interest - mo.da) * G.con.share); mo.opex.share += sh; opx += sh; G.cash -= sh; }
  const rec = { y: t.y, m: t.m, conc: mo.conc, trueup: mo.trueup, resv: mo.resv, other: mo.other, rev, opex: Object.assign({}, mo.opex), opx, ebitda: rev - opx, interest: mo.interest, da: mo.da, ni: rev - opx - mo.interest - mo.da, capex: mo.capex, dist: mo.dist, up: mo.n ? mo.upSum / mo.n : 1, cash: G.cash, debt: G.debt, cityResv: mo.cityResv, val: 0 };
  G.months.push(rec); rec.val = valuation(G); G.yearRev[t.y] = (G.yearRev[t.y] || 0) + rev;
  G.mo = mkMo();
  politicsMonth(G, rec);
  if (t.m % 3 === 0) quarterEnd(G, t);
  if (t.m === 12) yearEnd(G, t);
  // bids
  for (const c of CITIES) if (!G.alt || true) if (t.y === c.yr && t.m === c.m && !G.flags['bid_' + c.k] && G.mode !== 'modern') { G.flags['bid_' + c.k] = 1; G.pending.push({ id: 'bid', city: c }); }
  if (t.y > 2027 && t.m === 5 && (t.y % 6 === 0) && G.bids.length < FUTURE_CITIES.length) { const nm = FUTURE_CITIES[G.bids.length]; const noi = (4 + rnd(G) * 22) * 1e6; G.pending.push({ id: 'bid', city: { k: 'f' + t.y, n: nm, yr: t.y, up: Math.round(noi * (11 + rnd(G) * 4) / 1e6) * 1e6, noi, term: 40, rival: 0, sim: 1 } }); }
  if (G.day > G.revStart + 40 && rnd(G) < 0.3 && G.pending.length === 0) drawDecision(G);
  achievements(G);
  if (G.cash < -40e6 && !G.over) endGame(G, 'cash');
  if (G.rel.inv <= 6 && !G.over) endGame(G, 'fired');
  G.saveFlag = 1;
}
function politicsMonth(G, rec) {
  const r = G.rel, up = rec.up, live = G.day >= G.revStart; if (!live) return;
  const need = 6 + (G.stats.broken + G.stats.full) / 14 + (G.proj.lpr ? -2 : 0), csr = clamp((G.staff.cs * (1 + execSkill(G, 'cs') * 0.08)) / need, 0.2, 1.6);
  if (up < 0.93) { const d = (0.93 - up) * 55; r.hoods -= d; r.press -= d * 0.9; r.biz -= d * 0.6; r.council -= d * 0.5; r.mayor -= d * 0.35; r.ig -= d * 0.2; }
  else if (up > 0.965) { r.hoods += 0.35; r.biz += 0.3; r.press += 0.25; }
  r.hoods += clamp((csr - 1) * 1.6, -3, 0.5); r.press += clamp((csr - 1) * 0.6, -1.5, 0.25);
  const gv = Math.min(1.6, G.staff.gov * 0.22 + execSkill(G, 'gov') * 0.12); for (const k of ['mayor', 'council', 'fin']) if (r[k] < 78) r[k] += gv * 0.6;
  const T0 = { hoods: 40, press: 42, inv: 55 }; for (const k in r) { r[k] += ((T0[k] || 50) - r[k]) * (k === 'inv' ? 0.004 : 0.02); r[k] = clamp(r[k], 0, 100); }
}
function trailing(G, k, nmo) { let s = 0; const m = G.months; for (let i = Math.max(0, m.length - nmo); i < m.length; i++) s += m[i][k]; return s; }
function valuation(G) {
  const m = G.months; if (m.length < 3) return G.purchase;
  const nmo = Math.min(12, m.length); let noi = trailing(G, 'ebitda', nmo) * 12 / nmo; if (G.day < G.revStart + 400) noi = Math.max(noi, 62e6);
  const y = ymd(G.day).y, T = Math.max(0.5, (G.endDay - G.day) / 365), r = y < 2012 ? 0.09 : y < 2020 ? 0.08 : 0.0725, g = 0.025;
  const f = (1 - Math.pow((1 + g) / (1 + r), T)) / (r - g) * (1 + g);
  const pol = 0.9 + (G.rel.mayor + G.rel.council) / 1000;
  return Math.max(0, noi * f * pol);
}
function quarterEnd(G, t) {
  const q = G.q, c = G.con, r = G.rel, qn = t.m / 3;
  // true-up claim: required closures + exempt-vehicle (placard) reimbursements + system-in-service adjustment
  const finQ = 0.78 + Math.min(0.16, G.staff.fin * 0.02) + execSkill(G, 'fin') * 0.012;
  const closeClaim = q.closeLoss * c.claimMult * finQ, plac = q.placClaim * finQ, sis = c.sisAdj / 4;
  const claim = closeClaim + plac + sis; let paid = claim, disputed = 0;
  if (claim > 0) {
    if (c.disputes) { paid = claim * 0.3; disputed = claim - paid; }
    else { const tol = (r.fin + r.mayor) / 2; if (tol < 30 && claim > 3e6) { paid = claim * 0.6; disputed = claim - paid; } }
    c.disputed += disputed; G.cash += paid; const last = G.months[G.months.length - 1]; last.trueup += paid; last.rev += paid; last.ebitda += paid; last.ni += paid; last.cash = G.cash; G.yearRev[t.y] += paid;
    const heat = claim / 2.2e6; r.fin -= heat * 0.9; r.council -= heat * 0.5; r.press -= heat * 0.45; r.mayor -= heat * 0.5;
  }
  const upq = q.n ? q.upSum / q.n : 1;
  // operating standards
  if (upq < 0.86 && G.day > G.revStart + 60) { c.notices++; r.mayor -= 5; r.council -= 6; r.ig -= 6; note(G, 'city', 'The Department of Finance issues a notice of failure to meet the concession\'s operating standards (' + c.notices + ' of 3).'); if (c.notices >= 3) { endGame(G, 'default'); return; } }
  else if (upq > 0.95 && c.notices > 0 && qn === 4) c.notices--;
  // auto distribution
  let dist = 0; const free = G.cash - G.cashFloor; if (free > 0 && G.payout > 0) { dist = free * G.payout; distribute(G, dist, true); }
  // investor confidence
  const t12 = trailing(G, 'dist', 12) + dist, fcf = trailing(G, 'ebitda', 12) - trailing(G, 'interest', 12) - trailing(G, 'capex', 12);
  const v1 = G.months.length > 15 ? G.months[G.months.length - 13].val : 0, vg = v1 ? valuation(G) / v1 - 1 : 0;
  const adequacy = fcf > 5e6 ? t12 / (fcf * 0.6) : (G.cash > G.cashFloor ? 1 : 0.6);
  r.inv += clamp((adequacy - 1) * 3, -3, 1.5) + clamp(vg * 25, -3, 2.5) + (G.day < G.revStart + 700 ? 1.2 : 0); r.inv = clamp(r.inv, 0, 100);
  const m3 = G.months.slice(-3); const sum = k => m3.reduce((a, x) => a + x[k], 0);
  const rep = { y: t.y, q: qn, rev: sum('rev'), conc: sum('conc'), trueup: sum('trueup'), resv: sum('resv'), other: sum('other'), opx: sum('opx'), ebitda: sum('ebitda'), ni: sum('ni'), capex: sum('capex'), up: upq, claim, paid, disputed, closeClaim, plac, sis, dist, cash: G.cash, debt: G.debt, val: valuation(G), inv: r.inv, cityResv: sum('cityResv') };
  G.qlog.push(rep); G.q = mkQ();
  G.pending.push({ id: 'qreport', rep });
}
function yearEnd(G, t) {
  const y = t.y, par = PAR[y]; const mine = G.yearRev[y] || 0;
  if (par && G.day > G.revStart + 300 && mine / 1e6 > par[0]) G.flags.beatPar = (G.flags.beatPar || 0) + 1;
  G.pending.push({ id: 'annual', y });
}
function newYear(G, y) {
  genCal(G, y); G.wage = Math.pow(1.025, y - 2009);
  const prev = ratesAt(G, D(y, 1, 1) - 1); let cur = ratesAt(G, D(y, 1, 3));
  // after the scripted schedule runs out (or in alternate history after 2013), the City decides each year whether to apply the inflation escalator
  const lastScript = RATES[RATES.length - 1][0];
  if (D(y, 1, 1) > Math.max(lastScript, D(2026, 12, 31)) || (G.alt && y > 2013)) {
    const gapYears = y - G.con.lastRateYear, will = (G.rel.mayor + G.rel.council) / 2 + rnd(G) * 45 + gapYears * 6 + G.lobby * 12; G.lobby = 0;
    if (gapYears >= 2 && will > 82) { const base = G.rateOv ? G.rateOv.r : cur; const f = Math.pow(1.025, gapYears); const nr = base.map(v => Math.round(v * f * 4) / 4); G.rateOv = { d: D(y, 1, 1), r: nr }; cur = nr; G.con.lastRateYear = y; G.con.sisAdj = 0; G.idx *= Math.pow(f, -0.3);
      G.rel.hoods -= 5; G.rel.press -= 4; note(G, 'city', 'City Council applies the inflation escalator: meter rates rise to $' + nr[0].toFixed(2) + ' in neighborhoods, $' + nr[1].toFixed(2) + ' in the CBD and $' + nr[2].toFixed(2) + ' in the Loop. The headlines blame you anyway.'); }
    else if (gapYears >= 1) { G.con.sisAdj += 2.1e6 * G.wage / 1.5; if (gapYears >= 2) note(G, 'city', 'Aldermen decline to raise meter rates again. Under the concession the City makes up the difference in the annual true-up.'); }
  } else if (cur !== prev && y > 2009) { G.con.lastRateYear = y; G.con.sisAdj = 0; G.rel.hoods -= y <= 2013 ? 6 : 3; G.rel.press -= y <= 2013 ? 5 : 3; note(G, 'city', 'Scheduled rate change takes effect: $' + cur[0].toFixed(2) + ' neighborhoods · $' + cur[1].toFixed(2) + ' CBD · $' + cur[2].toFixed(2) + ' Loop. Rates are set by the City, but the anger lands on the meter company.'); }
  else if (y > 2014) G.con.sisAdj += 2.0e6;
  for (const dv of DEVS) if (dv[0] === y && !(G.alt && y > 2013)) { const h = S.hoods.indexOf(dv[1]); if (h >= 0) { G.hoodF[h] *= dv[2]; note(G, 'biz', dv[3]); } }
  if ((G.alt && y > 2013) || y > 2026) { if (rnd(G) < 0.3) { const h = Math.floor(rnd(G) * S.hoods.length); G.hoodF[h] *= 1.06; note(G, 'biz', 'New mixed-use development delivers in ' + S.hoods[h] + '; curb demand follows.'); }
    if (rnd(G) < 0.11) { G.shocks.push({ s: D(y, 3, 1), e: D(y, 3, 1) + 420, f: 0.87 }); note(G, 'biz', 'Economists call a recession. Downtown visits and discretionary trips fall.'); }
    if (y > 2026 && (y - 2027) % 4 === 0 && y > 2027) { const nm = pick(G, FIRST) + ' ' + pick(G, LAST); (G.mayors = G.mayors || []).push([D(y, 5, 15), nm]); } }
  calibrate(G, y);
  for (const k in G.A.revY) break; G.A.revY.fill(0);
  DEPTS.forEach(dp => { if (rnd(G) < 0.5) G.cands[dp.k] = mkCands(G, dp.k); });
}

/* ---------- finance actions ---------- */
function distribute(G, amt, auto) { amt = Math.min(amt, Math.max(0, G.cash)); if (amt <= 0) return 0; G.cash -= amt; G.dist += amt; G.mo.dist += amt; G.distLog.push([G.day, amt]); if (!auto) { G.rel.inv = clamp(G.rel.inv + amt / G.equity * 60, 0, 100); if (amt > 50e6) G.rel.press -= 2; } return amt; }
function baseRate(G) { const y = ymd(G.day).y; return y < 2010 ? 0.068 : y < 2016 ? 0.052 : y < 2022 ? 0.045 : y < 2030 ? 0.06 : 0.055; }
function debtCapacity(G) { const nmo = Math.min(12, G.months.length); if (nmo < 6) return 0; const e = trailing(G, 'ebitda', nmo) * 12 / nmo; return Math.max(0, e * 7.5 - G.debt); }
function debtQuote(G) { const e = Math.max(1, trailing(G, 'ebitda', Math.min(12, G.months.length)) * 12 / Math.max(1, Math.min(12, G.months.length))); const lev = G.debt / e; return baseRate(G) + 0.012 + Math.max(0, lev - 3) * 0.0035 - execSkill(G, 'fin') * 0.0012 - Math.min(0.003, G.staff.fin * 0.0003); }
function borrow(G, amt) { const cap = debtCapacity(G); amt = Math.min(amt, cap); if (amt <= 0) return 0; const rt = debtQuote(G); G.debtRate = (G.debt * G.debtRate + amt * rt) / (G.debt + amt); G.debt += amt; G.cash += amt * 0.985; note(G, 'fin', 'Closed $' + (amt / 1e6).toFixed(0) + 'M of senior notes at ' + (rt * 100).toFixed(2) + '%.'); return amt; }
function repay(G, amt) { amt = Math.min(amt, G.debt, Math.max(0, G.cash)); G.debt -= amt; G.cash -= amt; return amt; }
function refi(G) { const rt = debtQuote(G); if (rt < G.debtRate - 0.002 && G.debt > 0) { G.cash -= G.debt * 0.01; G.debtRate = rt; note(G, 'fin', 'Refinanced outstanding notes at ' + (rt * 100).toFixed(2) + '%.'); return true; } return false; }
function setStaff(G, k, v) { v = Math.max(0, Math.round(v)); const d = v - G.staff[k]; if (d < 0) { G.cash -= -d * 9000 * G.wage; G.rel.press -= Math.min(3, -d * 0.05); } else G.cash -= d * 3500 * G.wage; G.staff[k] = v; }
function hire(G, k, j) { const c = G.cands[k][j]; if (!c) return; if (G.execs[k]) G.cash -= G.execs[k].pay * 0.5 * G.wage; G.execs[k] = c; G.cands[k].splice(j, 1); note(G, 'co', c.name + ' joins as ' + EXEC_TITLES[k] + '.'); }
function startProject(G, k) { const p = PROJECTS.find(x => x.k === k); if (!p || G.proj[k] || G.projActive || !projReady(G, p) || G.cash < p.cost) return false; capex(G, p.cost * G.wage); G.projActive = { k, left: p.days, total: p.days }; return true; }
function projReady(G, p) { const y = ymd(G.day).y; if (y < p.yr) return false; if (p.need === 'amend') return G.con.amended; if (p.need === 'paybox') return !!G.proj.paybox; return !!G.proj[p.need]; }
function refurb(G, i) { const c = 1400 * G.wage; if (G.cash < c) return; capex(G, c); G.A.cond[i] = 100; if (G.A.brk[i] === 1) G.A.brk[i] = 0; }
function refurbHood(G, h) { let c = 0; for (let i = 0; i < S.n; i++) if (S.hood[i] === h && G.A.inst[i] && !G.A.rem[i] && G.A.cond[i] < 75) { refurb(G, i); c++; } return c; }
function lobby(G) { const c = 350e3 * G.wage; if (G.cash < c) return; G.cash -= c; G.mo.opex.gov += c; G.lobby = Math.min(2, G.lobby + 1); G.rel.council += 1.5; G.rel.ig -= 1; }
function community(G) { const c = 500e3 * G.wage; if (G.cash < c) return; G.cash -= c; G.mo.opex.gov += c; G.rel.hoods += 4; G.rel.biz += 2; G.rel.press += 1.5; for (const k of ['hoods', 'biz', 'press']) G.rel[k] = clamp(G.rel[k], 0, 100); }

/* ---------- decisions ---------- */
function fx(G, o) { for (const k in o) { if (k === 'cash') G.cash += o[k]; else if (k in G.rel) G.rel[k] = clamp(G.rel[k] + o[k], 0, 100); } }
const M = v => '$' + (Math.abs(v) >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : Math.round(v / 1e3) + 'K');
const DEC = {
  intro_hist: { from: 'Board of Managers', title: 'Welcome to Chicago Parking Meters LLC', body: G => 'December 4, 2008. Two days after Mayor Daley unveiled the deal, the City Council has approved it 40–5. Your investors — a Morgan Stanley-led consortium — will wire <b>$1.1565 billion</b> at closing on February 13, 2009 for the right to operate roughly 36,000 metered spaces until 2084. LAZ Parking runs the street operation under contract.<br><br><b>What you control:</b> crews, technology, capital, financing, and how you deal with City Hall.<br><b>What you do not:</b> rates, hours, regulations and enforcement all stay with the City. On day one the City\'s schedule quadruples the neighborhood rate, and 36,000 aging coin meters have to swallow four times the quarters.<br><br><b>Your goal:</b> return the investors\' money and more — the real consortium is the par line you are racing — without losing the political licence to operate. Three operating-standard notices ends the concession.',
    opts: [{ l: 'Staff up before closing', d: 'Hire collectors and technicians now. Costs about $2.5M before a dollar of revenue arrives.', alt: 0, fn: G => { G.staff.ops = 78; G.staff.mnt = 38; G.staff.cs = 18; G.cash -= 2.5e6; } },
      { l: 'Lean transition', d: 'Take over with the inherited crew sizes and adjust once revenue shows up.', hist: 1, fn: G => { } }],
    real: 'CPM took over with a thin operation. Within weeks, coin canisters were jamming across the city and the "meter revolt" was front-page news.' },
  intro_modern: { from: 'Stonepeak', title: 'You inherit an established system', body: G => 'October 2026. Stonepeak has closed its <b>$2.53 billion</b> purchase of Chicago Parking Meters from the Morgan Stanley-led group, after a 46–3 City Council vote. Fifty-seven years remain. The system is fully on pay boxes and the ParkChicago app.<br><br>The approval came with strings: <b>5% of net income</b> goes to the City each year, the City collects 2% of any future sale, and half your workforce must live in Chicago. The acquisition was financed with about $1.38B of debt.<br><br><b>Your goal:</b> service the debt, pay your investors a steady yield, and keep the system-in-service and operating standards clean. Rates and hours remain the City\'s call.',
    opts: [{ l: 'Take the chair', d: 'Begin operations.', fn: G => { } }] },
  revolt: { from: 'Press · Aldermen', title: 'The meter revolt', body: G => 'Five weeks in, ' + (G.stats.broken + G.stats.full) + ' meter groups are out of service — jammed with quarters or simply broken. Drivers are getting ticketed at dead meters. Aldermen who voted for the deal are holding hearings; vandals are gluing coin slots shut.',
    opts: [{ l: 'Apologise publicly and surge crews', d: 'Emergency contractors for 90 days ($3.0M). Collection and repair capacity jump immediately.', hist: 1, fn: G => { fx(G, { cash: -3.0e6, press: 6, hoods: 5, council: 4 }); G.staff.ops += 30; G.staff.mnt += 16; G.flags.surge = G.day + 90; } },
      { l: 'Accelerate the pay-box rollout instead', d: 'Double installation pace now (18% cost premium). Slower relief, permanent fix.', fn: G => { G.rollout.pace = 140; fx(G, { press: 1, inv: 2 }); } },
      { l: 'Blame the inherited equipment', d: 'Free. City Hall will not enjoy it.', fn: G => { fx(G, { mayor: -8, council: -8, press: -8, hoods: -6 }); } }],
    real: 'CPM and LAZ publicly apologised in March 2009, brought in extra crews, and the City briefly stopped ticketing at broken meters. Pay boxes replaced nearly all single-space meters over the following year.' },
  ig: { from: 'Inspector General', title: 'The Hoffman report', body: G => 'Inspector General David Hoffman has released his analysis of the concession. His conclusion: the City was paid, conservatively, <b>$974 million less</b> than the system was worth, after a Council review that lasted days. The report is about the City\'s process, but your company is the face of it.',
    opts: [{ l: 'No comment', d: 'The deal was a public, competitive bid. Let it speak for itself.', hist: 1, fn: G => fx(G, { press: -4, hoods: -3 }) },
      { l: 'Publish a rebuttal', d: 'Commission a valuation study ($400K) defending the price.', fn: G => fx(G, { cash: -4e5, press: -1, inv: 3, ig: -6, council: 2 }) },
      { l: 'Fund a neighborhood parking-improvement program', d: '$2M a year in visible goodwill for three years.', alt: 1, fn: G => { fx(G, { cash: -2e6, hoods: 9, council: 6, press: 5, inv: -3 }); } }],
    real: 'CPM pointed to the competitive bid. The $974M figure has followed the deal ever since.' },
  emanuel: { from: 'Office of the Mayor', title: 'A new mayor refuses your invoices', body: G => 'Rahm Emanuel is sworn in and immediately contests what the City owes you: bills for street closures, and a much larger claim for disabled-placard parking that the City calls wildly inflated. Until this is settled the Department of Finance will pay only a fraction of each quarterly true-up.',
    opts: [{ l: 'Stand on the contract and go to arbitration', d: 'Keep billing in full. Unpaid amounts accumulate as disputed claims.', hist: 1, fn: G => { G.con.disputes = true; fx(G, { mayor: -8, fin: -6, inv: 3 }); } },
      { l: 'Open quiet negotiations', d: 'Bill at a reduced rate while talks proceed; relationships improve.', fn: G => { G.con.disputes = true; G.con.claimMult *= 0.8; fx(G, { mayor: 6, fin: 5, inv: -3 }); } }],
    real: 'Emanuel refused a $13.5M street-closure bill and disputed roughly $49M in placard claims. The fight ran two years and ended in the 2013 settlement.' },
  amend: { from: 'Office of the Mayor', title: 'The 2013 settlement offer', body: G => 'The Mayor\'s team proposes to end the disputes and amend the concession:<br>• <b>Free Sundays</b> in the neighborhoods (outside the CBD).<br>• In exchange, paid hours extend to <b>10pm</b> Monday–Saturday, and to <b>midnight</b> in River North.<br>• A new, less generous method for closure true-ups — the City says it saves $20M a year, $1B over the term.<br>• You must offer <b>pay-by-cell</b>.<br>• Disputed claims of ' + M(G.con.disputed) + ' settle for about 15 cents on the dollar.<br>• The City may add <b>reserve meters</b>: it keeps 85% of their revenue, you earn a 15% operating fee.',
    opts: [{ l: 'Accept the amendment', d: 'Peace with City Hall, a predictable true-up, and the app.', hist: 1, fn: G => amend(G, 0.15, true) },
      { l: 'Counter: keep seven-day operation, concede the true-up method', d: 'No free Sundays, no extended hours. Smaller political win for the Mayor.', alt: 1, fn: G => { amend(G, 0.15, false); fx(G, { mayor: -6, hoods: -8, council: -5 }); } },
      { l: 'Reject and arbitrate everything', d: 'Coin-flip on the disputed claims; the relationship with City Hall will be scorched.', fn: G => { const legal = 0.35 + G.staff.leg * 0.03 + execSkill(G, 'leg') * 0.05; const win = rnd(G) < legal; const amt = G.con.disputed * (win ? 0.7 : 0.1); G.cash += amt; G.mo.trueup += amt; G.con.disputed = 0; G.con.disputes = false; G.con.claimMult = win ? 1.4 : 1.0; fx(G, { mayor: -20, council: -14, fin: -15, press: -10, inv: win ? 8 : -8, cash: -3e6 }); note(G, 'city', win ? 'The arbitration panel sides largely with the company: ' + M(amt) + ' awarded.' : 'The arbitration panel rejects most of the company\'s claims.'); } }],
    real: 'CPM accepted. The Council approved the amendment 39–11 on June 5, 2013; free Sundays were in place by the end of that month and ParkChicago launched in 2014.' },
  covid: { from: 'Office of the Mayor', title: 'Pandemic: the City suspends enforcement', body: G => 'March 2020. Stay-at-home orders empty the streets. The City relaxes meter enforcement and takes thousands of metered spaces out of service for outdoor dining and curbside pickup. Revenue is collapsing. Under the concession these are compensable actions — on paper.',
    opts: [{ l: 'File the claim and arbitrate', d: 'Reserve your rights. The claim will take years to resolve.', hist: 1, fn: G => { G.con.covid = 1; fx(G, { mayor: -6, press: -6, inv: 4 }); } },
      { l: 'Waive the claim', d: 'Stand with the city in a crisis. Investors will be unhappy.', fn: G => { fx(G, { mayor: 12, council: 10, hoods: 8, press: 10, inv: -10 }); } }],
    real: 'CPM pursued the claim. Exposure was reported as high as $120.7M; the City settled in 2025 for $15.5M.' },
  sale: { from: 'Board of Managers', title: 'An offer for the company', body: G => { const v = G.flags.offer; return 'The owners have run a sale process. An infrastructure fund has bid <b>' + M(v) + '</b> for Chicago Parking Meters LLC. The City considered buying the system back and walked away. A sale needs City Council consent, which will come with conditions: a one-time community-benefits payment, <b>5% of net income</b> to the City going forward, and a 2% fee on any future sale.<br><br>If the sale closes, your current investors are cashed out (it counts toward your distributions) and you carry on as CEO for the new owner, with acquisition debt on the balance sheet.'; },
    opts: [{ l: 'Recommend the sale', d: 'Crystallise the value. New owner, new capital structure.', hist: 1, fn: G => { const v = G.flags.offer; const eqv = Math.max(0, v - G.debt); G.dist += eqv; G.distLog.push([G.day, eqv]); G.flags.sold = G.day; G.flags.saleValue = v; G.purchase = v; G.amortYrs = Math.max(1, (G.endDay - G.day) / 365); G.debt = Math.round(v * 0.545); G.debtRate = baseRate(G) + 0.002; G.equity = v - G.debt; G.con.share = 0.05; G.cash = Math.max(G.cash, 50e6) - 0; fx(G, { council: 6, mayor: 4, inv: 20 }); note(G, 'fin', 'Sale closes at ' + M(v) + '. The outgoing investors receive ' + M(eqv) + ' for their equity.'); } },
      { l: 'Advise the board to hold', d: 'Keep compounding under current ownership.', fn: G => { fx(G, { inv: -6 }); } }],
    real: 'Stonepeak agreed in June 2026 to pay $2.53B. The Council approved the transfer 46–3 on September 29, 2026, with a $75M community-benefits payment, a 5% net-income share and a 2% transfer fee. The City had bid about $3.2B before reversing course.' },
  qreport: { report: 1 }, annual: { report: 1 }, bid: { report: 1 },
  /* ---- recurring deck ---- */
  bikelane: { deck: 1, from: 'Alderman', title: G => 'Protected bike lane on a metered corridor', body: (G, p) => 'CDOT and the local alderman want to remove <b>' + p.sp + ' metered spaces</b> near ' + S.addr[p.i].replace(/^\d+\s+/, '') + ' in ' + S.hoods[S.hood[p.i]] + ' for a protected bike lane. Removal is the City\'s right; the concession entitles you to be made whole through the system-in-service true-up.',
    pre: G => { const A = G.A; let i = Math.floor(rnd(G) * S.n), tries = 0; while ((!A.inst[i] || A.rem[i] || S.zone[i] === 2) && tries++ < 30) i = Math.floor(rnd(G) * S.n); const ix = idxNear(S.lat[i], S.lng[i], 0.0001, 190).ci.filter(j => A.inst[j] && !A.rem[j]); return { i, ix, sp: ix.reduce((a, j) => a + S.sp[j], 0) }; },
    opts: [{ l: 'Cooperate and bill the true-up', d: 'Spaces come out; their value is added to the annual system-in-service claim.', fn: (G, p) => { let v = 0; for (const j of p.ix) { G.A.rem[j] = 1; v += G.A.rev7[j] * 365; } G.con.sisAdj += v * 0.9; fx(G, { council: 2, fin: -2 }); } },
      { l: 'Help the City relocate the spaces nearby', d: 'Your analytics team finds replacement curb (needs Analytics ≥ 4). No true-up, real goodwill.', ok: G => G.staff.ana >= 4, fn: (G, p) => { fx(G, { council: 6, hoods: 4, fin: 5, mayor: 3, cash: -1.5e5 }); } },
      { l: 'Object formally', d: 'Slows the project. Cycling advocates and the alderman will remember.', fn: (G, p) => { fx(G, { council: -6, hoods: -5, press: -5 }); } }] },
  press: { deck: 1, from: 'Press', title: G => 'Investigative series on broken pay boxes', body: G => 'A reporter has spent a month photographing out-of-service meters and matching them to tickets written at those spots. System uptime this month: <b>' + (G.stats.up * 100).toFixed(1) + '%</b>. The story runs Sunday.',
    opts: [{ l: 'Open the maintenance logs', d: 'Transparency plays well if your numbers are good.', fn: G => { const good = G.stats.up > 0.95; fx(G, good ? { press: 7, hoods: 3, council: 3 } : { press: -7, hoods: -4, council: -4 }); } },
      { l: 'Fund a refund-and-ticket-dismissal hotline', d: '$600K. Customer service absorbs the anger.', fn: G => fx(G, { cash: -6e5, press: 3, hoods: 5 }) },
      { l: 'Decline to participate', d: '', fn: G => fx(G, { press: -5 }) }] },
  union: { deck: 1, from: 'LAZ Parking · Field staff', title: G => 'Field technicians vote to organise', body: G => 'Collectors and technicians at your operator are seeking a contract. They want an 8% raise and winter gear allowances.',
    opts: [{ l: 'Agree to terms', d: 'Field wages +8% permanently. Morale and productivity hold.', fn: G => { DEPTS[0].pay *= 1.08; DEPTS[1].pay *= 1.08; fx(G, { council: 3, press: 2 }); } },
      { l: 'Hold the line', d: '35% chance of a three-week work stoppage.', fn: G => { if (rnd(G) < 0.35) { G.flags.strike = G.day + 21; note(G, 'co', 'Field crews walk out. Repairs and collections slow to a crawl.'); fx(G, { press: -6, council: -5 }); } else fx(G, { inv: 2 }); } }] },
  parts: { deck: 1, from: 'Procurement', title: G => 'A cheaper parts supplier', body: G => 'A new vendor offers card readers and printers at 30% below your current supplier. Your VP of Maintenance thinks failure rates will be noticeably higher.',
    ok: G => !G.flags.cheapParts && G.stats.legacy < 1000,
    opts: [{ l: 'Stay with the current supplier', d: '', fn: G => { } }, { l: 'Switch', d: 'Parts cost −30%, failure rate +25%.', fn: G => { G.flags.cheapParts = 1; } }] },
  audit: { deck: 1, from: 'Inspector General', title: G => 'Audit of true-up documentation', body: G => 'The Inspector General requests full documentation for the last four quarters of closure and reimbursement claims.',
    opts: [{ l: 'Full cooperation', d: 'Finance and Legal produce everything. Stronger teams come through cleaner.', fn: G => { const q = G.staff.fin + G.staff.leg * 1.5 + execSkill(G, 'fin') * 2; if (q >= 14) fx(G, { ig: 10, fin: 5, press: 3 }); else { fx(G, { ig: -6, press: -4, cash: -1.8e6 }); note(G, 'city', 'The IG finds documentation gaps; the company refunds $1.8M of claimed true-up.'); } } },
      { l: 'Produce the contractual minimum', d: '', fn: G => fx(G, { ig: -8, council: -3, press: -3 }) }] },
  special: { deck: 1, from: 'Investors', title: G => 'Investors ask for a special distribution', body: G => 'A limited partner facing redemptions wants cash. They ask for a one-time distribution of <b>' + M(Math.max(5e6, G.cash * 0.5)) + '</b>.',
    ok: G => G.cash > 25e6,
    opts: [{ l: 'Pay it', d: '', fn: G => { distribute(G, Math.max(5e6, G.cash * 0.5), false); } }, { l: 'Decline — the cash is earmarked', d: '', fn: G => fx(G, { inv: -5 }) }] },
  chamber: { deck: 1, from: 'Chamber of Commerce', title: G => 'Holiday shopping promotion', body: G => 'A neighborhood chamber asks you to underwrite free two-hour parking validation on its retail corridor for December. You cannot change rates — but you can pay the meters on shoppers\' behalf.',
    opts: [{ l: 'Sponsor it', d: '$350K. Merchants and neighbors notice.', fn: G => fx(G, { cash: -3.5e5, biz: 8, hoods: 4, council: 2 }) }, { l: 'Pass', d: '', fn: G => fx(G, { biz: -3 }) }] },
  vandal: { deck: 1, from: 'Operations', title: G => 'Vandalism wave', body: G => 'Someone is working through a corridor with expanding foam and a pry bar. Forty pay boxes are down.',
    opts: [{ l: 'Rush repairs and add tamper-proof housings', d: '$450K capital.', fn: G => { capex(G, 4.5e5); fx(G, { hoods: 1 }); } }, { l: 'Fix them in the normal queue', d: '', fn: G => { let c = 0; for (let i = 0; i < S.n && c < 40; i++) { const j = Math.floor(rnd(G) * S.n); if (G.A.inst[j] && !G.A.rem[j] && !G.A.brk[j]) { G.A.brk[j] = 1; G.A.bsince[j] = G.day; c++; } } } }] },
  cyber: { deck: 1, from: 'Technology', title: G => 'Payment-app outage', body: G => 'The pay-by-cell platform is down after a vendor incident. Drivers cannot start sessions and the City is still writing tickets.',
    ok: G => !!G.proj.mobile,
    opts: [{ l: 'Fail over and cover every ticket issued during the outage', d: '$900K. Tech team size shortens the outage.', fn: G => { fx(G, { cash: -9e5, hoods: 3, press: 2 }); G.shocks.push({ s: G.day, e: G.day + Math.max(1, 6 - Math.floor(G.staff.tec / 3)), f: 0.8 }); } },
      { l: 'Point drivers to the pay boxes', d: '', fn: G => { fx(G, { hoods: -5, press: -5, council: -3 }); G.shocks.push({ s: G.day, e: G.day + 6, f: 0.8 }); } }] },
  reserve: { deck: 1, from: 'Department of Finance', title: G => 'The City wants new reserve meters', body: (G, p) => 'Finance proposes metering ' + p.n + ' additional blocks. As reserve meters, the City keeps 85% of their revenue and you earn a 15% operating fee — and their value counts toward restoring system-in-service, shrinking the true-up the City owes you.',
    ok: G => G.con.amended && G.A.inst.some((v, i) => !v && S.rsvC[i] && S.act[i]),
    pre: G => { const ix = []; for (let i = 0; i < S.n && ix.length < 60; i++) if (!G.A.inst[i] && S.rsvC[i] && S.act[i]) ix.push(i); return { ix, n: ix.length }; },
    opts: [{ l: 'Install them promptly', d: 'Capital cost falls on you (' + M(60 * BOXCOST) + ' at most).', fn: (G, p) => { for (const i of p.ix) { G.A.inst[i] = 1; G.A.tech[i] = G.proj.mobile ? 2 : 1; G.A.cond[i] = 100; capex(G, BOXCOST); } G.con.sisAdj *= 0.8; fx(G, { fin: 8, mayor: 4, council: 3 }); note(G, 'city', p.n + ' reserve pay boxes installed. The City keeps 85% of their revenue.'); } },
      { l: 'Slow-walk the installation', d: 'Keep the true-up larger for longer.', fn: (G, p) => fx(G, { fin: -8, mayor: -4, ig: -4 }) }] },
  statebill: { deck: 1, from: 'Springfield', title: G => 'A bill to void the concession', body: G => 'A state legislator has introduced a bill declaring long-term leases of public rights-of-way unenforceable. It is unlikely to pass, and unlikely to survive a court if it did, but lenders are calling.',
    opts: [{ l: 'Retain lobbyists and outside counsel', d: '$1.2M.', fn: G => fx(G, { cash: -1.2e6, inv: 4 }) }, { l: 'Ignore it', d: '25% chance it advances and rattles investors.', fn: G => { if (rnd(G) < 0.25) fx(G, { inv: -10, press: -3 }); } }] },
  dynamic: { deck: 1, from: 'CDOT', title: G => 'City proposes a demand-based pricing pilot', body: G => 'The City wants to pilot demand-responsive rates downtown. Setting rates is the City\'s power; it needs your technology and data to do it. Higher peak prices raise revenue and free up curb, but the politics are the City\'s to manage.',
    ok: G => !!G.proj.sensors && !G.flags.dyn,
    opts: [{ l: 'Provide the platform', d: '$1.5M integration. Downtown demand index +4%.', fn: G => { G.flags.dyn = 1; capex(G, 1.5e6); G.idx *= 1.012; fx(G, { mayor: 5, fin: 5, press: -2 }); } }, { l: 'Decline', d: '', fn: G => fx(G, { mayor: -3 }) }] },
  hedge: { deck: 1, from: 'Finance', title: G => 'Fix the floating-rate exposure?', body: G => 'Your CFO proposes swapping the notes to a fixed rate at ' + ((G.debtRate + 0.004) * 100).toFixed(2) + '%. It costs 40 basis points today and removes rate risk.',
    ok: G => G.debt > 2e8 && !G.flags.hedged,
    opts: [{ l: 'Hedge', d: '', fn: G => { G.debtRate += 0.004; G.flags.hedged = 1; fx(G, { inv: 2 }); } }, { l: 'Stay floating', d: 'One-in-three chance rates move 100bp against you.', fn: G => { if (rnd(G) < 0.33) { G.debtRate += 0.01; note(G, 'fin', 'Rates rise. Interest expense on the notes steps up.'); } else G.debtRate = Math.max(0.03, G.debtRate - 0.003); } }] },
  av: { deck: 1, from: 'Strategy', title: G => 'Robotaxi fleets want curb access', body: G => 'Autonomous ride-hail operators are cruising instead of parking, and metered demand downtown is drifting down. They would pay for guaranteed pick-up zones. Allocating curb is the City\'s decision; operating it could be yours.',
    ok: G => ymd(G.day).y >= 2032 && !!G.proj.curb && !G.flags.av,
    opts: [{ l: 'Propose a managed-curb program to the City', d: 'Converts some metered space to fee-paying zones with the City\'s consent.', fn: G => { G.flags.av = 1; G.idx *= 1.03; fx(G, { mayor: 3, biz: 4 }); } }, { l: 'Defend the meters as they are', d: '', fn: G => { G.flags.av = 1; G.idx *= 0.985; } }] },
  congest: { deck: 1, from: 'City Council', title: G => 'Downtown congestion charge', body: G => 'The Council is debating a congestion charge for the central area. Fewer cars downtown means fewer paid hours. Your lawyers believe it qualifies as an adverse action requiring compensation under the concession.',
    ok: G => ymd(G.day).y >= 2029 && !G.flags.congest,
    opts: [{ l: 'Assert the compensation claim', d: 'Annual true-up rises; so does the political temperature.', fn: G => { G.flags.congest = 1; G.idx *= 0.965; G.con.sisAdj += 5e6 * G.wage / 1.5; fx(G, { mayor: -8, council: -8, press: -6 }); } },
      { l: 'Negotiate curb-fee income in place of a claim', d: 'Needs Government Relations ≥ 5.', ok: G => G.staff.gov >= 5, fn: G => { G.flags.congest = 1; G.idx *= 0.985; fx(G, { mayor: 5, council: 4 }); } },
      { l: 'Absorb it quietly', d: '', fn: G => { G.flags.congest = 1; G.idx *= 0.965; fx(G, { mayor: 4, council: 3, inv: -5 }); } }] },
  buyback: { deck: 1, from: 'Office of the Mayor', title: G => 'The City explores a buyback', body: G => 'A new administration floats repurchasing the concession with revenue bonds. Your valuation today is about ' + M(valuation(G)) + '. A sale would end the campaign with a final payout to investors.',
    ok: G => ymd(G.day).y >= 2034 && G.rel.mayor > 35 && !G.cool.buybackDone,
    opts: [{ l: 'Negotiate a sale to the City', d: 'Ends the game: investors receive the equity value.', fn: G => { const v = valuation(G) * 1.05; const eqv = Math.max(0, v - G.debt); G.dist += eqv; G.flags.buyback = v; endGame(G, 'buyback'); } }, { l: 'Not for sale', d: '', fn: G => { G.cool.buybackDone = 1; fx(G, { inv: 3, mayor: -3 }); } }] }
};
function amend(G, cents, swap) { const c = G.con; const amt = c.disputed * cents; G.cash += amt; G.mo.trueup += amt; c.disputed = 0; c.disputes = false; c.amended = true; c.freeSun = swap; c.claimMult = 0.9; c.method = 'Amended 2013 method'; G.placD = Math.min(G.placD, 0.18); fx(G, { mayor: 14, council: 8, fin: 14, hoods: swap ? 8 : 0, press: 6, inv: -4 }); note(G, 'city', 'The concession is amended. ' + (swap ? 'Free neighborhood Sundays begin; paid hours extend to 10pm.' : 'Seven-day operation continues.') + ' Disputed claims settle for ' + M(amt) + '.'); calibrate(G, ymd(G.day).y); }
function drawDecision(G) { const ks = Object.keys(DEC).filter(k => DEC[k].deck && (!G.cool[k] || G.cool[k] < G.day) && (!DEC[k].ok || DEC[k].ok(G))); if (!ks.length) return; const k = pick(G, ks); G.cool[k] = G.day + 900 + Math.floor(rnd(G) * 900); const p = DEC[k].pre ? DEC[k].pre(G) : {}; if (DEC[k].pre && ((p.ix && !p.ix.length))) return; G.pending.push({ id: k, p }); }
function decide(G, j) {
  const pd = G.pending[0]; if (!pd) return null; const d = DEC[pd.id]; let real = null;
  if (d.report) { G.pending.shift(); return null; }
  const o = d.opts[j]; o.fn(G, pd.p); real = d.real ? { real: d.real, hist: !!o.hist, choice: o.l } : null;
  const title = typeof d.title === 'function' ? d.title(G) : d.title; note(G, 'dec', title + ' — ' + o.l + '.');
  for (const k in G.rel) G.rel[k] = clamp(G.rel[k], 0, 100);
  G.pending.shift(); return real;
}
function bid(G, city, amt) {
  G.pending.shift(); G.bids.push(city.k); if (!amt) { note(G, 'co', 'Passed on the ' + city.n + ' parking concession.'); return { won: false, pass: 1 }; }
  const rival = city.rival || city.up * (0.9 + rnd(G) * 0.3);
  if (amt < rival) { note(G, 'co', 'Outbid for the ' + city.n + ' concession.'); return { won: false, rival }; }
  if (city.veto && !G.alt && true) { if (rnd(G) < 0.85) { note(G, 'co', city.n + ': your bid was highest, but the city council killed the deal.'); G.rel.press -= 2; return { won: false, veto: 1, rival }; } }
  if (G.cash < amt) { const need = amt - G.cash + 5e6; if (debtCapacity(G) + G.cash < amt) { note(G, 'co', 'Could not finance the ' + city.n + ' bid.'); return { won: false, fin: 1 }; } borrow(G, need); }
  G.cash -= amt; G.equip += 0; G.purchase += amt; G.portfolio.push({ n: city.n, noi: city.noi / G.wage, cost: amt, y: city.yr, term: city.term }); G.rel.inv = clamp(G.rel.inv + 4, 0, 100);
  note(G, 'co', 'Won the ' + city.n + ' parking concession for ' + M(amt) + '.'); return { won: true, rival };
}

/* ---------- scripted history ---------- */
function script(G, t) {
  const d = G.day, on = (y, m, dd) => d === D(y, m, dd), hist = !G.alt;
  if (G.mode === 'modern') return scriptFuture(G, t);
  if (on(2009, 2, 13)) { note(G, 'co', 'Closing day. $1.1565B wired to the City. CPM takes over the meters; neighborhood rates go from 25¢ to $1 an hour, the Loop from $3.00 to $3.50.'); G.rel.hoods -= 12; G.rel.press -= 10; }
  if (on(2009, 3, 22)) G.pending.push({ id: 'revolt' });
  if (G.flags.surge && d === G.flags.surge) { G.staff.ops = Math.max(20, G.staff.ops - 30); G.staff.mnt = Math.max(10, G.staff.mnt - 16); note(G, 'co', 'Emergency crew contracts expire.'); G.flags.surge = 0; }
  if (on(2009, 6, 2)) G.pending.push({ id: 'ig' });
  if (on(2010, 9, 7)) note(G, 'city', 'Mayor Daley announces he will not seek a seventh term.');
  if (on(2011, 5, 16)) { note(G, 'city', 'Rahm Emanuel is sworn in as mayor.'); G.rel.mayor = Math.min(G.rel.mayor, 42); G.pending.push({ id: 'emanuel' }); }
  if (on(2013, 4, 29)) G.pending.push({ id: 'amend' });
  if (on(2014, 1, 1)) { G.placD = 0.03; G.placN = 0.02; note(G, 'city', 'Illinois\' disabled-placard reform takes effect: only meter-exempt placards park free. Placard abuse downtown collapses, and so does that piece of the true-up.'); }
  if (hist || d < D(2013, 6, 1)) {
    if (on(2018, 3, 26)) { G.surgeWrig = true; note(G, 'city', 'The City introduces higher event-day meter rates around Wrigley Field.'); }
    if (on(2019, 5, 20)) { note(G, 'city', 'Lori Lightfoot is sworn in as mayor.'); G.rel.mayor = 48; }
    if (on(2019, 11, 26)) note(G, 'city', 'Mayor Lightfoot\'s first budget raises downtown meter rates for 2020 and creates a West Loop rate zone.');
    if (on(2020, 3, 18)) { G.shocks.push({ s: d, e: D(2020, 5, 31), f: 0.28 }, { s: D(2020, 6, 1), e: D(2020, 12, 31), f: 0.82 }); G.enforce = 0.75; G.pending.push({ id: 'covid' }); note(G, 'biz', 'COVID-19: Illinois issues a stay-at-home order. Downtown empties.'); }
    if (on(2020, 7, 1)) G.enforce = 1;
    if (on(2023, 5, 15)) { note(G, 'city', 'Brandon Johnson is sworn in as mayor.'); G.rel.mayor = 46; }
    if (on(2025, 5, 14) && G.con.covid === 1) { G.cash += 15.5e6; G.mo.trueup += 15.5e6; G.con.covid = 2; note(G, 'city', 'The City settles the pandemic-era claims for $15.5M.'); }
    if (on(2026, 6, 26) && !G.flags.sold) { G.flags.offer = Math.round(valuation(G) / 1e7) * 1e7; G.pending.push({ id: 'sale' }); }
  } else {
    if (t.d === 1 && t.m === 5 && t.y > 2013 && (t.y - 2015) % 4 === 0) { const nm = pick(G, FIRST) + ' ' + pick(G, LAST); (G.mayors = G.mayors || []).push([d + 14, nm]); G.rel.mayor = 40 + rnd(G) * 20; note(G, 'city', nm + ' wins the mayoral runoff.'); }
    if (t.d === 1 && t.m === 2 && t.y > 2016 && !G.flags.sold && valuation(G) > G.purchase * 1.7 && rnd(G) < 0.12) { G.flags.offer = Math.round(valuation(G) / 1e7) * 1e7; G.pending.push({ id: 'sale' }); }
  }
  if (d > D(2026, 12, 31)) scriptFuture(G, t);
}
function scriptFuture(G, t) {
  if (t.d === 15 && t.m === 5 && t.y > 2026 && (t.y - 2027) % 4 === 0 && G.mayors && G.mayors.length) { const m = G.mayors[G.mayors.length - 1]; if (m[0] === G.day) { G.rel.mayor = 38 + rnd(G) * 24; note(G, 'city', m[1] + ' is sworn in as mayor.'); } }
}

/* ---------- achievements & endings ---------- */
const ACH = [
  ['first100', 'Nine figures', 'Book $100M of revenue in a calendar year', G => Object.values(G.yearRev).some(v => v >= 100e6)],
  ['paybox', 'Quarters no more', 'Replace every legacy coin meter', G => !!G.flags.rolled],
  ['fast', 'Ahead of history', 'Finish the pay-box rollout before October 2009', G => G.flags.rolled && G.flags.rolled < D(2009, 10, 1)],
  ['up98', 'Five nines (almost)', 'Average 98% uptime over a quarter', G => G.qlog.some(q => q.up >= 0.98)],
  ['mobile', 'There\'s an app for that', 'Launch pay-by-cell', G => !!G.proj.mobile && G.mode !== 'modern'],
  ['payback', 'Made whole', 'Distribute the full original purchase price to investors', G => G.dist >= 1.1565e9],
  ['double', 'Twice over', 'Distribute $2.3B to investors', G => G.dist >= 2.313e9],
  ['val2', 'Two-billion-dollar curb', 'Reach a $2B valuation', G => G.months.length > 12 && valuation(G) >= 2e9],
  ['val4', 'Four-billion-dollar curb', 'Reach a $4B valuation', G => G.months.length > 12 && valuation(G) >= 4e9],
  ['par5', 'Better than the real thing', 'Beat the real CPM\'s annual revenue five times', G => (G.flags.beatPar || 0) >= 5],
  ['peace', 'Detente', 'Mayor and Council standing both above 70', G => G.rel.mayor > 70 && G.rel.council > 70],
  ['loved', 'Tolerated', 'Neighborhood sentiment above 65', G => G.rel.hoods > 65],
  ['clean', 'Clean slate', 'Carry zero operating-standard notices for ten years', G => G.con.notices === 0 && G.day - G.start > 3650],
  ['city2', 'Second city', 'Win a concession outside Chicago', G => G.portfolio.length >= 1],
  ['city4', 'Curb empire', 'Operate four concessions', G => G.portfolio.length >= 3],
  ['rd', 'Fully modern', 'Complete every technology project', G => PROJECTS.every(p => G.proj[p.k])],
  ['y25', 'Silver jubilee', 'Run the concession for 25 years', G => G.day - G.start > 25 * 365],
  ['y50', 'Half a century', 'Run the concession for 50 years', G => G.day - G.start > 50 * 365],
  ['debtfree', 'Unlevered', 'Hold zero debt ten years in', G => G.debt === 0 && G.day - G.start > 3650]];
function achievements(G) { for (const a of ACH) if (!G.ach[a[0]] && a[3](G)) { G.ach[a[0]] = G.day; note(G, 'ach', 'Milestone: ' + a[1] + ' — ' + a[2] + '.'); G.newAch = a; } }
function endGame(G, why) { G.over = { why, day: G.day, dist: G.dist, val: valuation(G), score: score(G) }; }
function score(G) { const yrs = Math.max(1, (G.day - G.start) / 365); const moic = (G.dist + Math.max(0, valuation(G) - G.debt) * (G.flags.sold ? 0 : 0.0)) / 1.1565e9; const pol = (G.rel.mayor + G.rel.council + G.rel.hoods + G.rel.press) / 4; return { moic, pol, yrs, grade: moic > 6 ? 'A+' : moic > 4 ? 'A' : moic > 2.5 ? 'B' : moic > 1.2 ? 'C' : moic > 0.6 ? 'D' : 'F', civic: pol > 62 ? 'A' : pol > 52 ? 'B' : pol > 42 ? 'C' : pol > 30 ? 'D' : 'F' }; }

/* ---------- views ---------- */
function hoodStats(G) {
  const H = S.hoods.map((nm, h) => ({ h, name: nm, boxes: 0, spaces: 0, revM: 0, revP: 0, revY: 0, rev7: 0, broken: 0, closed: 0, legacy: 0, occ: 0, occN: 0, cost: 0, resv: 0 })), A = G.A;
  for (let i = 0; i < S.n; i++) { if (!A.inst[i] || A.rem[i]) continue; const o = H[S.hood[i]]; o.boxes++; o.spaces += S.sp[i]; const k = A.resv[i] ? 0.15 : 1; o.revM += A.revM[i] * k; o.revP += A.revP[i] * k; o.revY += A.revY[i] * k; o.rev7 += A.rev7[i] * k; if (A.brk[i]) o.broken++; if (A.st[i] === 3) o.closed++; if (A.tech[i] === 0) o.legacy++; if (A.resv[i]) o.resv++; o.occ += A.occ[i] * S.sp[i]; }
  const last = G.months[G.months.length - 1]; const fieldCost = last ? (last.opex.ops + last.opex.mnt + last.opex.parts + last.opex.fees) : 0; const tb = H.reduce((a, o) => a + o.boxes, 0) || 1, tr = H.reduce((a, o) => a + o.revP, 0) || 1;
  for (const o of H) { o.occ = o.spaces ? o.occ / o.spaces : 0; o.cost = fieldCost * (0.6 * o.boxes / tb + 0.4 * o.revP / tr); o.profit = o.revP - o.cost; o.perSpace = o.spaces ? o.rev7 / o.spaces : 0; o.margin = o.revP > 0 ? o.profit / o.revP : 0; }
  return H;
}
function assetView(G, i) {
  const A = G.A, z = S.zone[i], r = ratesAt(G, G.day); const live = G.day >= G.revStart;
  const st = !A.inst[i] ? (S.act[i] ? 'Not yet installed' : 'Inactive in source inventory') : A.rem[i] ? 'Removed by the City' : A.st[i] === 3 ? 'Closed (street closure)' : A.brk[i] === 2 ? 'Out of service — coin canister full' : A.brk[i] === 1 ? 'Out of service — awaiting repair since ' + fmtDate(A.bsince[i]) : 'In service';
  const hist = []; const mi = ymd(G.day).m - 1; for (let k = 1; k <= 12; k++) hist.push(A.hist[i * 12 + ((mi + k) % 12)]);
  const log = []; for (let k = 0; k < 5; k++) if (A.rlog[i * 5 + k]) log.push(fmtDate(A.rlog[i * 5 + k]));
  return { i, id: S.id[i], addr: S.addr[i], hood: S.hoods[S.hood[i]], spaces: S.sp[i], zone: ZONES[z], cls: A.resv[i] ? 'Reserve' : 'Concession', clz: S.clz[i], rate: live ? r[z] : [0.25, 1, 3, 0.25][z], sched: scheduleText(G, i), maxStay: z === 2 ? '2 hours' : S.late[i] ? '3 hours' : '2 hours', today: A.revT[i], avg7: A.rev7[i], mtd: A.revM[i], prev: A.revP[i], ytd: A.revY[i], occ: A.occ[i], cond: A.cond[i], status: st, state: A.st[i], brk: A.brk[i], tech: TECH[A.tech[i]], techN: A.tech[i], reps: A.reps[i], log, hist, ver: S.ver[i], lat: S.lat[i], lng: S.lng[i], coin: A.coin[i], inst: A.inst[i], rem: A.rem[i], prio: A.prio[i] };
}
function sis(G) { const A = G.A; let cur = 0, base = 0; for (let i = 0; i < S.n; i++) { if (A.resv[i] || !S.act[i] || S.clz[i]) continue; const v = S.sp[i] * BASE[S.zone[i]] * S.base[i] * S.hoodF0[S.hood[i]] * [1, 2, 3.25, 1.5][S.zone[i]]; base += v; if (A.inst[i] && !A.rem[i]) cur += v; }
  const adj = G.con.sisAdj / Math.max(1, (METER_REF[Math.min(2026, Math.max(2009, ymd(G.day).y))] || 150) * 1e6 * G.wage / (ymd(G.day).y > 2026 ? 1.5 : G.wage)); return clamp(cur / base - adj, 0, 1.05); }

/* ---------- save / load ---------- */
function save(G) { const o = {}; for (const k in G) { if (k[0] === '_' || k === 'A' || k === 'cal' || k === 'todayEvents' || k === 'dt') continue; o[k] = G[k]; } o.closures = G.closures.map(c => Object.assign({}, c, { ix: Array.from(c.ix) }));
  o.A = {}; for (const k in G.A) o.A[k] = Array.from(G.A[k], v => (k === 'cond' || k === 'coin' || k === 'occ') ? Math.round(v * 100) / 100 : Math.round(v)); o.deptPay = DEPTS.map(d => d.pay); return JSON.stringify(o); }
function load(str) { const o = JSON.parse(str); if (o.v !== 3) return null; const G = newGame(o.mode, o.seed); const A = G.A; for (const k in o) if (k !== 'A') G[k] = o[k]; for (const k in A) if (o.A[k]) A[k].set(o.A[k]); G.A = A; if (o.deptPay) o.deptPay.forEach((p, i) => DEPTS[i].pay = p); G._mult = new Float32Array(S.n); G._cl = new Uint8Array(S.n); G._sg = new Float32Array(S.n); genCal(G, ymd(G.day).y); G.dt = ymd(G.day); return G; }

root.CPE = { D, ymd, fmtDate, MON, ZONES, DEPTS, EXEC_TITLES, PROJECTS, DEC, ACH, PAR, TECH, VENUES, MARATHON, BOXCOST, M, buildStatic, newGame, tick, ratesAt, hoursFor, scheduleText, mayorAt, valuation, trailing, hoodStats, assetView, sis, distribute, borrow, repay, refi, debtCapacity, debtQuote, setStaff, hire, startProject, projReady, refurb, refurbHood, lobby, community, decide, bid, score, save, load, evIdx, get S() { return S; } };
})(typeof window !== 'undefined' ? window : globalThis);
