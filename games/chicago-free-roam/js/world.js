'use strict';
/* ============================================================
   WORLD DATA — Chicago in "address units".
   x = east(+)/west(-) of State St, y = north(+)/south(-) of Madison St,
   exactly like Chicago street addresses (800 units = 1 real mile).
   S metres per unit compresses the city ~2.5x for fun travel times.
   World space: X = x*S, Z = -y*S.
   ============================================================ */
const S = 0.8, CELL = 25, CH = 400;
const WB = { x0: -3400, x1: 1300, y0: -1700, y1: 10900 };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hash = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + (k || 0) * 74.7) * 43758.5453; return s - Math.floor(s); };
function interp(tab, y) {
  if (y <= tab[0][0]) return tab[0][1];
  for (let k = 1; k < tab.length; k++) if (y <= tab[k][0]) { const a = tab[k - 1], b = tab[k]; return lerp(a[1], b[1], (y - a[0]) / (b[0] - a[0])); }
  return tab[tab.length - 1][1];
}
const BEACHES = [[950, 1130], [1450, 1900], [2330, 2480], [-1420, -1340], [4480, 4640], [5120, 5300], [5680, 5860], [6850, 7250], [7460, 7590], [8140, 8270], [8560, 8700], [8900, 9000], [9190, 9290], [10110, 10230], [10720, 10860]];
const inRect = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = clamp(t, 0, 1);
  const x = ax + dx * t - px, y = ay + dy * t - py; return Math.sqrt(x * x + y * y);
}
function mkPoly(p) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } return { p, x0, x1, y0, y1 }; }
function dPoly(P, x, y, m) {
  if (x < P.x0 - m || x > P.x1 + m || y < P.y0 - m || y > P.y1 + m) return 1e9;
  let d = 1e9; const p = P.p;
  for (let k = 1; k < p.length; k++) { const v = distSeg(x, y, p[k - 1][0], p[k - 1][1], p[k][0], p[k][1]); if (v < d) d = v; }
  return d;
}

/* ---------- Lake Michigan shoreline (y -> x of the water's edge) ---------- */
const SHORE = [[-1700, 520], [-1200, 560], [-600, 480], [0, 470], [300, 560], [600, 620], [800, 480], [1000, 230], [1300, 200], [1600, 150], [2000, 20], [2400, -100], [2800, -230], [3200, -360], [3600, -500], [4000, -600], [4250, -560], [4400, -420], [4500, -430], [4600, -560], [4800, -660], [5200, -800], [5600, -900], [5800, -910], [6300, -930], [6450, -1060], [6700, -1130], [7200, -1230], [7600, -1280], [8000, -1330], [8400, -1400], [8800, -1450], [9100, -1470], [9300, -1560], [9450, -1500], [9900, -1480], [10050, -1620], [10200, -1700], [10400, -1780], [10700, -1880], [10900, -1950]];
const shoreX = y => interp(SHORE, y);
// land that juts into the lake
const LANDX = [
  { n: 'Navy Pier', x0: 600, x1: 1250, y0: 565, y1: 635 },
  { n: 'Museum Campus point', x0: 540, x1: 900, y0: -1335, y1: -1265 },
  { n: 'Northerly Island', x0: 800, x1: 900, y0: -1700, y1: -1335 },
  { n: 'Montrose Point', x0: -440, x1: -150, y0: 4385, y1: 4470 },
];
function isLake(x, y) { if (x <= shoreX(y)) return false; for (const r of LANDX) if (inRect(r, x, y)) return false; return true; }

/* ---------- Chicago River ---------- */
const RIVERS = [
  { n: 'Chicago River', hw: 18, P: mkPoly([[610, 340], [-450, 340]]) },
  { n: 'South Branch', hw: 18, P: mkPoly([[-450, 340], [-450, -1700]]) },
  { n: 'North Branch', hw: 16, P: mkPoly([[-450, 340], [-520, 600], [-800, 1000], [-1000, 1300], [-1300, 1900], [-1500, 2400], [-1750, 2800], [-2100, 3100], [-2400, 3500], [-2700, 4000], [-2900, 4500], [-3100, 4900], [-3225, 5200], [-3225, 8800], [-3100, 9300], [-2900, 9750], [-2600, 10200], [-2350, 10450], [-2100, 10600], [-1900, 10650], [-1855, 10652]]) },
];
function isRiver(x, y) { for (const r of RIVERS) if (dPoly(r.P, x, y, r.hw) < r.hw) return true; return false; }

/* ---------- Parks ---------- */
const LPW = [[1600, -90], [2000, -190], [2400, -290], [2800, -340]];
const lpWest = y => y >= 2800 ? shoreX(y) - 110 : interp(LPW, y);
const PARKS = [
  { n: 'Grant Park', x0: 113, x1: 999, y0: -1150, y1: 138 },
  { n: 'Museum Campus', x0: 113, x1: 999, y0: -1700, y1: -1150 },
  { n: 'Washington Square', x0: -86, x1: -14, y0: 914, y1: 986 },
  { n: 'Oz Park', x0: -786, x1: -614, y0: 2014, y1: 2186 },
  { n: 'Union Park', x0: -1586, x1: -1514, y0: 14, y1: 86 },
  { n: 'Wicker Park', x0: -1986, x1: -1914, y0: 1414, y1: 1486 },
  { n: 'Humboldt Park', x0: -3186, x1: -2914, y0: 1214, y1: 1586 },
  { n: 'Calvary Cemetery', x0: -1586, x1: -1375, y0: 7614, y1: 7986 },
  { n: 'Evanston Lakefront', x0: -1450, x1: -1250, y0: 8000, y1: 8914 },
  { n: 'Dawes Park', x0: -1600, x1: -1380, y0: 8914, y1: 9290 },
  { n: 'Northwestern University', x0: -1788, x1: -1380, y0: 9330, y1: 10060 },
  { n: 'Lighthouse Beach Park', x0: -1810, x1: -1600, y0: 10075, y1: 10390 },
  { n: 'Gillson Park', x0: -1945, x1: -1700, y0: 10680, y1: 10900 },
  { n: 'James Park', x0: -2986, x1: -2814, y0: 7814, y1: 7986 },
  { n: 'Canal Shores Golf Course', x0: -2590, x1: -2410, y0: 10214, y1: 10386 },
];
function inPark(x, y) { if (y >= 1600 && y <= 5700 && x > lpWest(y)) return true; for (const p of PARKS) if (inRect(p, x, y)) return true; return false; }

/* ---------- Landmark zones (no generic buildings, local streets stop) ---------- */
const ZONES = [
  { id: 'wrigley', x0: -1128, x1: -1016, y0: 3616, y1: 3689 },
  { id: 'willis', x0: -384, x1: -311, y0: -284, y1: -211 },
  { id: 'hancock', x0: 116, x1: 189, y0: 816, y1: 889 },
  { id: 'marina', x0: -84, x1: -16, y0: 359, y1: 389 },
  { id: 'mart', x0: -289, x1: -216, y0: 359, y1: 389 },
  { id: 'theatre', x0: 16, x1: 41, y0: 166, y1: 189 },
  { id: 'uc', x0: -1984, x1: -1811, y0: -84, y1: -16 },
  { id: 'yard', x0: -389, x1: -216, y0: -1700, y1: -915 },
  { id: 'aon', x0: 205, x1: 250, y0: 166, y1: 215 }, { id: 'pru', x0: 118, x1: 190, y0: 166, y1: 215 }, { id: 'wabash', x0: 16, x1: 39, y0: 359, y1: 389 },
  { id: 'wrigleyb', x0: 62, x1: 85, y0: 359, y1: 389 }, { id: 'tribune', x0: 116, x1: 150, y0: 412, y1: 446 }, { id: 'cbot', x0: -176, x1: -124, y0: -388, y1: -316 },
  { id: 'watertower', x0: 62, x1: 85, y0: 816, y1: 842 }, { id: 'lakepoint', x0: 480, x1: 532, y0: 520, y1: 572 },
  { id: 'ryan', x0: -2290, x1: -2170, y0: 10216, y1: 10384 }, { id: 'eths', x0: -2986, x1: -2816, y0: 9016, y1: 9184 }, { id: 'bahai', x0: -2090, x1: -1985, y0: 10712, y1: 10808 }, { id: 'fountainsq', x0: -1788, x1: -1714, y0: 9112, y1: 9150 },
];

/* ---------- Diagonal / curving roads ---------- */
const DIAG = [
  { id: 'lsd', name: 'DuSable Lake Shore Dr', w: 34, speed: 26, major: 1, exp: 1, p: SHORE.filter(s => s[0] <= 5600).map(([y, x]) => [x - 45, y]).concat([[-1005, 5700]]) },
  { id: 'clark', name: 'N Clark St', w: 20, speed: 13, major: 1, p: [[-100, 1600], [-450, 2400], [-650, 2800], [-900, 3200], [-1100, 3600], [-1300, 4000], [-1500, 4500], [-1520, 5200], [-1600, 5900], [-1750, 6400], [-1900, 7000], [-2000, 7590]] },
  { id: 'sher', name: 'N Sheridan Rd', w: 20, speed: 13, major: 1, p: [[-1010, 5700], [-1010, 6360], [-1190, 6420], [-1260, 6700], [-1380, 7200], [-1420, 7590], [-1350, 7700], [-1390, 8000], [-1470, 8400], [-1560, 8800], [-1640, 9150], [-1800, 9320], [-1800, 10050], [-1830, 10200], [-1900, 10400], [-1960, 10600], [-1960, 10890]] },
  { id: 'bway', name: 'N Broadway', w: 20, speed: 13, major: 1, p: [[-650, 2800], [-700, 3200], [-750, 3600], [-800, 3800], [-950, 4200], [-1100, 4500], [-1200, 5000], [-1200, 6400]] },
  { id: 'kennedy', name: 'I-90/94 Kennedy Expy', w: 40, speed: 30, major: 1, exp: 1, p: [[-700, 700], [-900, 1000], [-1250, 1400], [-1650, 1900], [-2100, 2350], [-2500, 2800], [-2900, 3250], [-3390, 3800]] },
];
DIAG.forEach(d => d.P = mkPoly(d.p));

/* ---------- Rail corridors that cut through blocks (building exclusion) ---------- */
const RAILX = [
  [[-960, 2060], [-960, 3850], [-1000, 3950], [-1100, 4100], [-1100, 6300], [-1180, 6500], [-1400, 6950], [-1500, 7400], [-1550, 7590]],
  [[-900, 1850], [-960, 2060]],
  [[-966, 2060], [-600, 1700], [-400, 1500], [-300, 1400]],
  [[-300, 480], [-200, 400]],
  [[-1010, 3400], [-966, 3340]],
  [[-560, 60], [-600, 450], [-900, 900], [-1090, 1300], [-1400, 1900], [-1560, 2300], [-1650, 2600], [-1750, 3000], [-1750, 9350], [-1800, 9500], [-2200, 9900], [-2500, 10200], [-2650, 10500], [-2700, 10890]],
  [[-1575, 7610], [-1735, 7950], [-1735, 9650], [-1850, 9800], [-2100, 10080], [-2150, 10200], [-2150, 10500], [-2100, 10690]],
].map(mkPoly);

/* ---------- The street grid ---------- */
const LINES = { ns: [], ew: [] }, LMAP = { ns: {}, ew: {} };
function ln(axis, c, name, major, lo, hi, o) {
  const l = Object.assign({ axis, c, name, major: !!major, lo, hi, w: major ? 22 : 14, speed: major ? 14 : 10, oneway: 0, segs: [], cross: [] }, o || {});
  LINES[axis].push(l); (LMAP[axis][c] = LMAP[axis][c] || []).push(l); return l;
}
const A = -1700, Z = 7600;
ln('ns', 400, 'McClurg Ct', 0, 400, 800);
ln('ns', 300, 'Columbus Dr', 1, -1150, 900, { br: 1 });
ln('ns', 200, 'St Clair St', 0, 400, 1000);
ln('ns', 100, 'Michigan Ave', 1, A, 1000);
ln('ns', 50, 'Wabash Ave', 0, -1200, 800, { br: 1 });
ln('ns', 0, 'State St', 1, A, 1600);
ln('ns', -100, 'Clark St', 1, A, 1600, { oneway: -1 });
ln('ns', -200, 'Wells St', 1, A, 1800);
ln('ns', -300, 'Franklin St', 0, A, 330, { oneway: 1, br: 1 });
ln('ns', -300, 'Orleans St', 0, 331, 2400, { br: 1 });
ln('ns', -400, 'Wacker Dr', 1, -700, 318);
ln('ns', -400, 'Sedgwick St', 0, 362, 2400);
ln('ns', -500, 'Canal St', 0, A, 330);
ln('ns', -500, 'Cleveland Ave', 0, 700, 2400);
ln('ns', -600, 'Desplaines St', 0, A, 400);
ln('ns', -600, 'Larrabee St', 0, 401, 2800);
ln('ns', -600, 'Pine Grove Ave', 0, 2801, 3900);
ln('ns', -700, 'I-90/94 Kennedy Expy', 1, A, 700, { exp: 1, w: 40, speed: 30 });
ln('ns', -700, 'Burling St', 0, 1200, 3600);
ln('ns', -800, 'Halsted St', 1, A, 3800);
ln('ns', -900, 'Peoria St', 0, A, 1000);
ln('ns', -900, 'Fremont St', 0, 1600, 3900);
ln('ns', -1000, 'Morgan St', 0, A, 1000);
ln('ns', -1000, 'Sheffield Ave', 1, 1600, 3900);
ln('ns', -1100, 'Aberdeen St', 0, A, 1000);
ln('ns', -1100, 'Seminary Ave', 0, 1900, 4000);
ln('ns', -1200, 'Racine Ave', 1, A, 5000);
ln('ns', -1000, 'Kenmore Ave', 0, 4500, 5650);
ln('ns', -900, 'Sheridan Rd', 1, 3901, 5650);
ln('ns', -800, 'Marine Dr', 0, 4400, 5200);
ln('ns', -1300, 'Throop St', 0, A, 1300);
ln('ns', -1300, 'Lakewood Ave', 0, 2000, Z);
ln('ns', -1400, 'Loomis St', 0, A, 1300);
ln('ns', -1400, 'Southport Ave', 1, 2000, 4400);
ln('ns', -1400, 'Glenwood Ave', 0, 4401, 6900);
ln('ns', -1500, 'Laflin St', 0, A, 1300);
ln('ns', -1500, 'Greenview Ave', 0, 1600, Z);
ln('ns', -1600, 'Ashland Ave', 1, A, Z);
ln('ns', -1700, 'Paulina St', 0, A, Z);
ln('ns', -1800, 'Wood St', 0, A, Z);
ln('ns', -1900, 'Wolcott Ave', 0, A, Z);
ln('ns', -2000, 'Damen Ave', 1, A, Z);
const N = 10900;
[[-2100, 'Hoyne Ave'], [-2200, 'Leavitt St'], [-2300, 'Oakley Ave'], [-2400, 'Western Ave', 1], [-2500, 'Campbell Ave'], [-2600, 'Rockwell St'], [-2700, 'Washtenaw Ave'], [-2800, 'California Ave', 1], [-2900, 'Francisco Ave'], [-3000, 'Sacramento Ave'], [-3100, 'Albany Ave']].forEach(r => ln('ns', r[0], r[1], r[2], A, Z));
ln('ns', -3200, 'Kedzie Ave', 1, A, 5100); ln('ns', -3300, 'Spaulding Ave', 0, A, 5250); ln('ns', -3300, 'McCormick Blvd', 1, 5251, N); ln('ns', -3200, 'Fowler Ave', 0, 9400, N);
[[-1500, 'Judson Ave'], [-1600, 'Hinman Ave'], [-1700, 'Chicago Ave', 1, 9200], [-1800, 'Sherman Ave', 0, 9250], [-1900, 'Maple Ave'], [-2000, 'Ridge Ave', 1, 10600], [-2100, 'Wesley Ave'], [-2200, 'Florence Ave'], [-2300, 'Ashland Ave'], [-2400, 'Asbury Ave', 1], [-2500, 'Dewey Ave'], [-2600, 'Darrow Ave'], [-2700, 'Grey Ave'], [-2800, 'Dodge Ave', 1], [-2900, 'Brown Ave'], [-3000, 'Hartrey Ave'], [-3100, 'Pitner Ave']].forEach(r => ln('ns', r[0], r[1], r[2], Z + 1, r[3] || N));
const X0 = -3400, X1 = 1300;
const EWN = { '-1600': '16th St', '-1500': '15th St', '-1400': '14th St', '-1300': '13th St', '-1200': 'Roosevelt Rd*', '-1100': '11th St', '-1000': 'Taylor St', '-900': '9th St', '-800': 'Polk St', '-700': 'Balbo Dr', '-600': 'Harrison St', '-400': 'Van Buren St', '-300': 'Jackson Blvd*>', '-200': 'Adams St<', '-100': 'Monroe St*', '200': 'Lake St', '400': 'Kinzie St', '500': 'Grand Ave*', '600': 'Ohio St>', '700': 'Huron St', '800': 'Chicago Ave*', '900': 'Delaware Pl', '1000': 'Oak St', '1100': 'Elm St', '1200': 'Division St*', '1300': 'Goethe St', '1400': 'Schiller St', '1500': 'Blackhawk St', '1600': 'North Ave*', '1700': 'Eugenie St', '1800': 'Willow St', '1900': 'Wisconsin St', '2100': 'Dickens Ave', '2200': 'Webster Ave', '2300': 'Belden Ave', '2400': 'Fullerton Ave*', '2500': 'Altgeld St', '2600': 'Wrightwood Ave', '2700': 'Schubert Ave', '2800': 'Diversey Pkwy*', '2900': 'George St', '3000': 'Wellington Ave', '3100': 'Barry Ave', '3200': 'Belmont Ave*', '3300': 'School St', '3400': 'Roscoe St', '3500': 'Cornelia Ave', '3600': 'Addison St*', '3700': 'Waveland Ave', '3800': 'Grace St', '3900': 'Byron St', '4000': 'Irving Park Rd*', '4100': 'Belle Plaine Ave', '4200': 'Berteau Ave', '4300': 'Pensacola Ave', '4400': 'Montrose Ave*', '4500': 'Sunnyside Ave', '4600': 'Wilson Ave*', '4700': 'Leland Ave', '4800': 'Lawrence Ave*', '4900': 'Ainslie St', '5000': 'Argyle St', '5100': 'Winona St', '5200': 'Foster Ave*', '5300': 'Berwyn Ave', '5400': 'Balmoral Ave', '5500': 'Catalpa Ave', '5600': 'Bryn Mawr Ave*', '5700': 'Hollywood Ave*', '5800': 'Ardmore Ave', '5900': 'Thorndale Ave', '6000': 'Elmdale Ave', '6100': 'Glenlake Ave', '6200': 'Granville Ave*', '6300': 'Rosemont Ave', '6400': 'Devon Ave*', '6500': 'Arthur Ave', '6600': 'Albion Ave', '6700': 'North Shore Ave', '6800': 'Pratt Blvd*', '6900': 'Farwell Ave', '7000': 'Morse Ave', '7100': 'Estes Ave', '7200': 'Touhy Ave*', '7300': 'Chase Ave', '7400': 'Jarvis Ave', '7500': 'Birchwood Ave', '7600': 'Howard St*', '7700': 'Brummel St', '7800': 'Mulford St', '7900': 'Harvard Ter', '8000': 'Oakton St*', '8100': 'Austin St', '8200': 'South Blvd', '8300': 'Keeney St', '8400': 'Main St*', '8500': 'Greenleaf St', '8600': 'Lee St', '8700': 'Crain St', '8800': 'Dempster St*', '8900': 'Greenwood St', '9000': 'Grove St', '9100': 'Davis St', '9200': 'Church St*', '9300': 'Clark St', '9400': 'University Pl', '9500': 'Emerson St*', '9600': 'Foster St', '9700': 'Simpson St', '9800': 'Noyes St', '9900': 'Colfax St', '10000': 'Lincoln St', '10100': 'Milburn St', '10200': 'Central St*', '10300': 'Harrison St', '10400': 'Isabella St*', '10500': 'Laurel Ave', '10600': 'Greenleaf Ave', '10700': 'Linden Ave*', '10800': 'Michigan Ave' };
for (const k in EWN) { let n = EWN[k], o = {}; if (n.endsWith('>')) { o.oneway = 1; n = n.slice(0, -1); } if (n.endsWith('<')) { o.oneway = -1; n = n.slice(0, -1); } const mj = n.endsWith('*'); if (mj) n = n.slice(0, -1); ln('ew', +k, n, mj, X0, X1, o); }
ln('ew', -500, 'Ida B. Wells Dr', 1, -700, 300);
ln('ew', -500, 'I-290 Eisenhower Expy', 1, X0, -701, { exp: 1, w: 34, speed: 28 });
ln('ew', 0, 'Madison St', 1, X0, 100);
ln('ew', 100, 'Washington St', 0, X0, 100, { oneway: 1 });
ln('ew', 150, 'Randolph St', 1, -1250, X1, { oneway: -1 });
ln('ew', 300, 'Wacker Dr', 1, -400, X1);
ln('ew', 300, 'Fulton St', 0, X0, -470);
ln('ew', 2000, 'Armitage Ave', 1, X0, -200);

function lineAllowed(l, x, y) {
  if (x < WB.x0 + 4 || y < WB.y0 + 4 || y > WB.y1 - 4) return false;
  if (x > shoreX(y) - 48) return false;
  if (isRiver(x, y)) return !!(l.major || l.exp || l.br || (l.axis === 'ew' && y < 300 && y > -650));
  if (l.exp) return true;
  for (const z of ZONES) if (x >= z.x0 - 2 && x <= z.x1 + 2 && y >= z.y0 - 2 && y <= z.y1 + 2 && !l.major) return false;
  if (!l.major && inPark(x, y)) return false;
  return true;
}
function computeSegs() {
  for (const axis of ['ns', 'ew']) for (const l of LINES[axis]) {
    const lo = Math.max(l.lo, axis === 'ns' ? WB.y0 : WB.x0), hi = Math.min(l.hi, axis === 'ns' ? WB.y1 : WB.x1);
    let st = null;
    for (let t = lo; t <= hi + 0.01; t += 5) {
      const ok = axis === 'ns' ? lineAllowed(l, l.c, t) : lineAllowed(l, t, l.c);
      if (ok && st === null) st = t;
      if ((!ok || t + 5 > hi) && st !== null) { const en = ok ? t : t - 5; if (en - st >= 60) l.segs.push([st, en]); st = null; }
    }
  }
}
function lineAt(axis, c, t, pad) {
  const arr = LMAP[axis][c]; if (!arr) return null; pad = pad || 0;
  for (const l of arr) for (const s of l.segs) if (t >= s[0] - pad && t <= s[1] + pad) return l;
  return null;
}
function segOf(l, t) { for (const s of l.segs) if (t >= s[0] - 1 && t <= s[1] + 1) return s; return null; }
const INTERS = [];
function computeCross() {
  for (const n of LINES.ns) for (const e of LINES.ew) {
    if (!segOf(n, e.c) || !segOf(e, n.c)) continue;
    const sig = (n.major || e.major) && !n.exp && !e.exp;
    n.cross.push({ t: e.c, other: e, sig }); e.cross.push({ t: n.c, other: n, sig });
    INTERS.push({ x: n.c, y: e.c, ns: n, ew: e, sig });
  }
  for (const a of ['ns', 'ew']) for (const l of LINES[a]) l.cross.sort((p, q) => p.t - q.t);
}
/* what road is under this point? */
function roadAt(x, y) {
  let best = null, bd = 1e9;
  const cn = Math.round(x / 50) * 50, ce = Math.round(y / 50) * 50;
  let l = lineAt('ns', cn, y, 12); if (l && Math.abs(x - cn) <= l.w / 2 + 1) { best = l; bd = Math.abs(x - cn) / l.w; }
  l = lineAt('ew', ce, x, 12); if (l && Math.abs(y - ce) <= l.w / 2 + 1) { const d = Math.abs(y - ce) / l.w; if (!best || d < bd || (l.major && !best.major)) { best = l; bd = d; } }
  for (const d of DIAG) { const v = dPoly(d.P, x, y, d.w); if (v <= d.w / 2 + 1) { const q = v / d.w; if (!best || q < bd || d.exp) { best = d; bd = q; } } }
  return best;
}
function isWater(x, y, boat) {
  if (isLake(x, y)) return true;
  if (isRiver(x, y)) return boat ? true : !roadAt(x, y);
  return false;
}

/* ---------- Neighborhoods (first match wins) ---------- */
const HOODS = [
  { id: 'wrigleyville', n: 'Wrigleyville', st: 'threeflat', x0: -1300, x1: -800, y0: 3400, y1: 3900 },
  { id: 'loop', n: 'The Loop', st: 'tower', x0: -420, x1: 112, y0: -500, y1: 322 },
  { id: 'lakeshoreeast', n: 'Lakeshore East', st: 'highrise', x0: 112, x1: 700, y0: 138, y1: 322 },
  { id: 'southloop', n: 'South Loop', st: 'midrise', x0: -420, x1: 700, y0: -1700, y1: -500 },
  { id: 'streeterville', n: 'Streeterville', st: 'highrise', x0: 50, x1: 800, y0: 358, y1: 900 },
  { id: 'rivernorth', n: 'River North', st: 'rivern', x0: -420, x1: 50, y0: 358, y1: 800 },
  { id: 'goldcoast', n: 'Gold Coast', st: 'brownstone', x0: -100, x1: 400, y0: 800, y1: 1600 },
  { id: 'nearnorth', n: 'Near North', st: 'midrise', x0: -700, x1: -100, y0: 800, y1: 1200 },
  { id: 'oldtown', n: 'Old Town', st: 'brownstone', x0: -700, x1: -100, y0: 1200, y1: 2000 },
  { id: 'westloop', n: 'West Loop', st: 'loft', x0: -1250, x1: -420, y0: -500, y1: 250 },
  { id: 'fulton', n: 'Fulton Market', st: 'loft', x0: -1250, x1: -420, y0: 250, y1: 500 },
  { id: 'riverwest', n: 'River West · Goose Island', st: 'warehouse', x0: -1300, x1: -420, y0: 500, y1: 1600 },
  { id: 'univ', n: 'University Village', st: 'mixed', x0: -1250, x1: -420, y0: -1700, y1: -500 },
  { id: 'nearwest', n: 'Near West Side', st: 'mixed', x0: -2100, x1: -1250, y0: -1700, y1: 500 },
  { id: 'wicker', n: 'Wicker Park', st: 'flatB', x0: -2100, x1: -1600, y0: 1200, y1: 2000 },
  { id: 'westtown', n: 'West Town', st: 'flatB', x0: -2100, x1: -1300, y0: 500, y1: 1600 },
  { id: 'bucktown', n: 'Bucktown', st: 'flatB', x0: -2100, x1: -1500, y0: 2000, y1: 2800 },
  { id: 'clybourn', n: 'Clybourn Corridor', st: 'warehouse', x0: -1600, x1: -1300, y0: 1600, y1: 2000 },
  { id: 'lincolnpark', n: 'Lincoln Park', st: 'brownstone', x0: -1500, x1: 200, y0: 1600, y1: 2800 },
  { id: 'roscoe', n: 'Roscoe Village', st: 'threeflat', x0: -2100, x1: -1700, y0: 2800, y1: 3900 },
  { id: 'lakeview', n: 'Lakeview', st: 'threeflat', x0: -1700, x1: 0, y0: 2800, y1: 3900 },
  { id: 'uptown', n: 'Uptown', st: 'midrise', x0: -1400, x1: 0, y0: 3900, y1: 5100 },
  { id: 'northcenter', n: 'North Center', st: 'threeflat', x0: -2100, x1: -1400, y0: 3900, y1: 4500 },
  { id: 'andersonville', n: 'Andersonville', st: 'threeflat', x0: -1700, x1: -1400, y0: 4800, y1: 5700 },
  { id: 'ravenswood', n: 'Ravenswood · Lincoln Square', st: 'threeflat', x0: -2100, x1: -1400, y0: 4500, y1: 5700 },
  { id: 'edgewater', n: 'Edgewater', st: 'court', x0: -1700, x1: 0, y0: 5100, y1: 6400 },
  { id: 'westridge', n: 'West Ridge', st: 'flatB', x0: -2100, x1: -1700, y0: 5700, y1: 7600 },
  { id: 'rogerspark', n: 'Rogers Park', st: 'court', x0: -1700, x1: 0, y0: 6400, y1: 7600 },
];
HOODS.push(
  { id: 'evdown', n: 'Downtown Evanston', st: 'evdown', x0: -2000, x1: -1640, y0: 8950, y1: 9350 },
  { id: 'nu', n: 'Northwestern University', st: 'suburb', x0: -1800, x1: 0, y0: 9330, y1: 10060 },
  { id: 'sevanston', n: 'South Evanston', st: 'evflat', x0: -2000, x1: 0, y0: 7600, y1: 8950 },
  { id: 'skokie', n: 'Skokie', st: 'bungalow', x0: -3400, x1: -3240, y0: 7600, y1: 9200 },
  { id: 'wilmette', n: 'Wilmette', st: 'suburb', x0: -3400, x1: 0, y0: 10400, y1: 10900 },
  { id: 'nevanston', n: 'North Evanston', st: 'suburb', x0: -3400, x1: 0, y0: 9500, y1: 10400 },
  { id: 'wevanston', n: 'West Evanston', st: 'suburb', x0: -3400, x1: -2400, y0: 7600, y1: 9500 },
  { id: 'evanston', n: 'Evanston', st: 'suburb', x0: -3400, x1: 0, y0: 7600, y1: 10400 },
  { id: 'garfield', n: 'Near West Side · Garfield Park', st: 'mixed', x0: -3400, x1: -2100, y0: -1700, y1: 500 },
  { id: 'ukrainian', n: 'Ukrainian Village', st: 'flatB', x0: -2800, x1: -2100, y0: 500, y1: 1200 },
  { id: 'humboldt', n: 'Humboldt Park', st: 'flatB', x0: -3400, x1: -2100, y0: 500, y1: 1600 },
  { id: 'logan', n: 'Logan Square', st: 'threeflat', x0: -3400, x1: -2100, y0: 1600, y1: 3200 },
  { id: 'avondale', n: 'Avondale', st: 'flatB', x0: -3400, x1: -2100, y0: 3200, y1: 3900 },
  { id: 'irvingpark', n: 'Irving Park', st: 'bungalow', x0: -3400, x1: -2100, y0: 3900, y1: 4500 },
  { id: 'lincolnsq', n: 'Lincoln Square', st: 'threeflat', x0: -2600, x1: -2100, y0: 4500, y1: 5600 },
  { id: 'albany', n: 'Albany Park', st: 'flatB', x0: -3400, x1: -2100, y0: 4500, y1: 5200 },
  { id: 'northpark', n: 'North Park', st: 'bungalow', x0: -3400, x1: -2100, y0: 5200, y1: 6000 },
  { id: 'wrp', n: 'West Rogers Park', st: 'bungalow', x0: -3400, x1: -2100, y0: 6000, y1: 7600 },
);
const HOOD0 = { id: 'chi', n: 'Chicago', st: 'mixed' };
function hoodAt(x, y) { for (const h of HOODS) if (inRect(h, x, y)) return h; return HOOD0; }
const STY = {
  tower: { tex: ['glass', 'deco', 'mies', 'glass', 'ribbon', 'stone', 'terra', 'glass'], h: [45, 205], pw: 2.1, big: .34, gap: 0 },
  highrise: { tex: ['glass', 'ribbon', 'conc', 'stone', 'balc', 'mies'], h: [32, 150], pw: 1.6, big: .22, gap: 0 },
  rivern: { tex: ['loft', 'glass', 'mies', 'stone', 'terra', 'loft'], h: [16, 110], pw: 2.2, big: .2, gap: 0 },
  lakefront: { tex: ['balc', 'stone', 'ribbon', 'brick', 'conc', 'balc'], h: [30, 92], pw: 1.2, big: .2, gap: 0 },
  midrise: { tex: ['stone', 'brick', 'conc', 'ribbon', 'brick'], h: [12, 50], pw: 1.6, big: .15, gap: 0 },
  brownstone: { tex: ['brown', 'grey', 'brown'], h: [10, 14], pw: 1, big: 0, gap: 1, res: 1, gable: .04 },
  threeflat: { tex: ['brick', 'grey', 'brick'], h: [9.5, 12.5], pw: 1, big: 0, gap: 1, res: 1, gable: .16 },
  flatB: { tex: ['brick', 'grey', 'brick'], h: [7, 10.5], pw: 1, big: 0, gap: 1, res: 1, gable: .5 },
  court: { tex: ['brick', 'brown', 'brick'], h: [10, 17], pw: 1.4, big: .32, gap: 0 },
  evflat: { tex: ['brick', 'grey', 'brown', 'brick'], h: [8, 12.5], pw: 1, big: 0, gap: 1, res: 1, gable: .55 },
  bungalow: { tex: ['brick'], h: [6, 7.5], pw: 1, big: 0, gap: 1, res: 1, gable: .9, gtex: 'brick', gh: [4.6, 5.6] },
  suburb: { tex: ['brick', 'grey'], h: [7, 9], pw: 1, big: 0, gap: 1, res: 1, gable: .93, gh: [6.2, 8.6], leafy: 1 },
  evdown: { tex: ['brick', 'stone', 'ribbon', 'glass', 'conc', 'terra', 'brick'], h: [9, 78], pw: 2.7, big: .3, gap: 0 },
  loft: { tex: ['loft'], h: [13, 30], pw: 1.3, big: .25, gap: 0 },
  warehouse: { tex: ['ware', 'loft'], h: [7, 13], pw: 1, big: .5, gap: 0 },
  mixed: { tex: ['brick', 'stone', 'ware'], h: [7, 17], pw: 1.4, big: .1, gap: 0 },
};
const PAL = {
  glass: [0x9fc3d9, 0x6f8ea3, 0x4a5a68, 0xb9c9c9, 0x39485a, 0x7fa9a3],
  stone: [0xd9cfbd, 0xc8b99c, 0xe6dfd0, 0xb0a48f, 0xcfc4c0],
  brick: [0xa04a36, 0x8c3f2e, 0xb5694d, 0xc9a27a, 0x7d4a3a, 0xbf8a62],
  brown: [0x8a6a56, 0xa39686, 0x6e5346, 0xb7ad9f, 0x94593f],
  loft: [0x9a4b38, 0x7f4435, 0xa8572f, 0xb08a6a],
  ware: [0xb8b4aa, 0x9a9a92, 0x8c7f6f, 0xc2b8a3, 0x7f8a8f],
  mies: [0x25292d, 0x30343a, 0x3d3428, 0x1f2428], ribbon: [0xd9d4c8, 0xb8b2a6, 0xe8e4da, 0x9aa0a4, 0xc9b9a0], deco: [0xd8cfbb, 0xcfc5ae, 0xe2dccb, 0xbfb39c, 0xc9bda8],
  terra: [0xf2efe6, 0xe9e6dc, 0xf6f3ec], conc: [0xb9b6ae, 0xa8a59c, 0xc9c5bb, 0x9a9890], grey: [0xa39a8c, 0xb7ad9f, 0x8f887c, 0xc2b8a8], balc: [0xd9d2c4, 0xc9c0ae, 0xb5aea0, 0xe4ddd0, 0xa89f90, 0xb08a6a],
  frame: [0xf2f0e8, 0xe9e0c4, 0xb9c7cf, 0xa9b89a, 0xd8c9a8, 0x8fa3b3, 0xe6d2c0, 0x9c8f7f, 0xc9a08a, 0x7f8f8a],
};

/* ---------- Building lots: deterministic per 25-unit cell ---------- */
const RAW = new Map(), LOTS = new Map();
const lk = (i, j) => (i + 4096) * 8192 + (j + 4096);
function styleAt(cx, cy, h) {
  let st = h.st;
  if (h.id === 'goldcoast' && cx > 0) st = 'highrise';
  if ((h.id === 'lakeview' || h.id === 'uptown' || h.id === 'lincolnpark' || h.id === 'edgewater') && cx > shoreX(cy) - 250) st = 'lakefront';
  if (cy > 450 && cy < 3300 && st !== 'tower' && st !== 'highrise' && st !== 'lakefront' && dPoly(RIVERS[2].P, cx, cy, 130) < 110) st = 'warehouse';
  return st;
}
function lotRaw(i, j) {
  const k = lk(i, j); let r = RAW.get(k); if (r !== undefined) return r;
  r = _lotRaw(i, j); RAW.set(k, r); return r;
}
function _lotRaw(i, j) {
  let x0 = i * CELL, x1 = x0 + CELL, y0 = j * CELL, y1 = y0 + CELL; const cx = x0 + 12.5, cy = y0 + 12.5;
  if (x0 < WB.x0 || x1 > WB.x1 || y0 < WB.y0 || y1 > WB.y1) return null;
  const sx = Math.min(shoreX(y0), shoreX(y1)); if (x1 > sx - 64) return null;
  if (inPark(cx, cy) || inPark(x0 + 2, y0 + 2) || inPark(x1 - 2, y1 - 2) || inPark(x0 + 2, y1 - 2) || inPark(x1 - 2, y0 + 2)) return null;
  for (const R of RIVERS) if (dPoly(R.P, cx, cy, 45) < R.hw + 17) return null;
  for (const d of DIAG) if (dPoly(d.P, cx, cy, 55) < d.w / 2 + 17) return null;
  for (const P of RAILX) if (dPoly(P, cx, cy, 30) < 15) return null;
  for (const z of ZONES) if (x1 > z.x0 && x0 < z.x1 && y1 > z.y0 && y0 < z.y1) return null;
  let rw = 0, re = 0, rs = 0, rn = 0, l;
  if (x0 % 50 === 0 && (l = lineAt('ns', x0, cy, 6))) { x0 += l.w / 2 + 4; rw = l.major ? 2 : 1; }
  if (x1 % 50 === 0 && (l = lineAt('ns', x1, cy, 6))) { x1 -= l.w / 2 + 4; re = l.major ? 2 : 1; }
  if (y0 % 50 === 0 && (l = lineAt('ew', y0, cx, 6))) { y0 += l.w / 2 + 4; rs = l.major ? 2 : 1; }
  if (y1 % 50 === 0 && (l = lineAt('ew', y1, cx, 6))) { y1 -= l.w / 2 + 4; rn = l.major ? 2 : 1; }
  if (x1 - x0 < 9 || y1 - y0 < 9) return null;
  const hd = hoodAt(cx, cy);
  return { x0, x1, y0, y1, i, j, hd, st: styleAt(cx, cy, hd), rw, re, rs, rn };
}
function lot(i, j) {
  const k = lk(i, j); let r = LOTS.get(k); if (r !== undefined) return r;
  r = _lot(i, j); LOTS.set(k, r); return r;
}
function _lot(i, j) {
  const raw = lotRaw(i, j); if (!raw) return null;
  if (STY[raw.st].res && !raw.rw && !raw.re && raw.rs !== 2 && raw.rn !== 2) { // mid-block cell behind a house: yard, garage, alley
    const wn = lotRaw(i - 1, j), en = lotRaw(i + 1, j), hw = wn && wn.rw && STY[wn.st].res, he = en && en.re && STY[en.st].res;
    if (hw || he) {
      const al = hw ? 'e' : 'w', ax = al === 'e' ? raw.x1 - 2 : raw.x0 + 2, gar = hash(i, j, 73) < .82, gy = raw.y0 + 3 + hash(i, j, 71) * Math.max(0, raw.y1 - raw.y0 - 15);
      const o = { yard: true, i, j, al, gar, yx0: raw.x0, yx1: raw.x1, yy0: raw.y0, yy1: raw.y1, hd: raw.hd, st: raw.st, rs: raw.rs, rn: raw.rn, h: 3 };
      if (gar) { o.x0 = al === 'e' ? ax - 8 : ax; o.x1 = al === 'e' ? ax : ax + 8; o.y0 = gy; o.y1 = gy + 8.6; } else o.x0 = o.x1 = o.y0 = o.y1 = 1e7;
      return o;
    }
  }
  const pi = i & ~1, pj = j & ~1, a = lotRaw(pi, pj), b = lotRaw(pi + 1, pj), c = lotRaw(pi, pj + 1), d = lotRaw(pi + 1, pj + 1);
  let big = false;
  if (a && b && c && d && a.st === b.st && a.st === c.st && a.st === d.st && hash(pi, pj, 7) < STY[a.st].big
    && b.x0 - a.x1 < 1 && c.y0 - a.y1 < 1) big = true;
  if (big && !(i === pi && j === pj)) return { child: true, pi, pj };
  const s = STY[raw.st], o = big ? { x0: a.x0, x1: d.x1, y0: a.y0, y1: d.y1, i, j, hd: a.hd, st: a.st, rw: a.rw, re: d.re, rs: a.rs, rn: d.rn, big: true } : Object.assign({}, raw);
  let u = Math.pow(hash(i, j, 3), s.pw); o.h = s.h[0] + (s.h[1] - s.h[0]) * u;
  if (big) o.h *= raw.st === 'tower' ? 1.3 : raw.st === 'warehouse' ? 0.9 : 1.12;
  o.tex = s.tex[Math.floor(hash(i, j, 5) * s.tex.length)];
  const mj = o.rw === 2 || o.re === 2 || o.rs === 2 || o.rn === 2;
  if (s.res && mj) { o.shop = true; o.h += 3.2; if (hash(i, j, 9) < .4) o.tex = 'stone'; }
  if (s.gable && !o.shop && hash(i, j, 15) < s.gable) { const gh = s.gh || [5.6, 7.4]; o.gable = true; o.tex = s.gtex || 'frame'; o.h = gh[0] + hash(i, j, 16) * (gh[1] - gh[0]); }
  const pal = PAL[o.tex]; o.col = pal[Math.floor(hash(i, j, 11) * pal.length)];
  // Wrigleyville rooftops: buildings facing the ballpark across Waveland and Sheffield
  const cx = (o.x0 + o.x1) / 2, cy = (o.y0 + o.y1) / 2;
  if (cy > 3705 && cy < 3740 && cx > -1120 && cx < -1005) { o.deck = 's'; o.h = 12.5; o.tex = 'brick'; o.gable = false; o.col = PAL.brick[Math.floor(hash(i, j, 11) * 6)]; }
  if (cx > -1000 && cx < -972 && cy > 3610 && cy < 3700) { o.deck = 'w'; o.h = 12.5; o.tex = 'brick'; o.gable = false; o.col = PAL.brick[Math.floor(hash(i, j, 11) * 6)]; }
  if (o.hd.id === 'wrigleyville' && o.shop && hash(i, j, 13) < .7) o.bar = true;
  return o;
}
/* building footprints near a world point (metres) for collision */
function lotsNear(wx, wz, out) {
  const ax = wx / S, ay = -wz / S, ci = Math.floor(ax / CELL), cj = Math.floor(ay / CELL); out.length = 0;
  for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) {
    const o = lot(i, j); if (o && !o.child) out.push(o);
  }
  return out;
}

/* ---------- Curbside parking: deterministic parked cars on side streets ---------- */
const TAKEN = new Set(), SLOTS = new Map(), SLOT = 7.2;
const PCOLS = [0xd9d9d9, 0x2b2b2b, 0x8b1e1e, 0x1e3f66, 0x9aa3ab, 0xf2f2f2, 0x3f5a3f, 0x6b4a2f, 0x101214, 0xb9bcc0, 0x7a8794, 0x5a1f28];
const slotKey = (l, idx, side) => l.axis + l.c + '/' + l.lo + ':' + idx + ':' + side;
function parkSlot(l, idx, side) {
  const key = slotKey(l, idx, side); let s = SLOTS.get(key); if (s !== undefined) return s;
  s = null; const t = idx * SLOT + SLOT / 2;
  if (!TAKEN.has(key) && hash(l.c * .37 + (l.axis === 'ns' ? 0 : 911), idx, side + 3) < .46) {
    const sg = segOf(l, t);
    if (sg && t > sg[0] + 12 && t < sg[1] - 12 && !l.cross.some(c => Math.abs(c.t - t) < c.other.w / 2 + 9)) {
      const off = side * (l.w / 2 - 1.45), r = hash(idx, l.c, side + 7), type = r < .4 ? 'sedan' : r < .66 ? 'hatch' : r < .9 ? 'suv' : r < .95 ? 'taxi' : r < .985 ? 'coupe' : 'vintage', dir = l.oneway || side;
      const ax = l.axis === 'ns' ? l.c + off : t, ay = l.axis === 'ns' ? t : l.c - off;
      if (!isRiver(ax, ay)) s = { key, type, col: type === 'taxi' ? 0xf2c230 : PCOLS[Math.floor(hash(idx, l.c, side + 11) * PCOLS.length)], X: ax * S, Z: -ay * S, yaw: l.axis === 'ns' ? (dir > 0 ? Math.PI : 0) : (dir > 0 ? Math.PI / 2 : -Math.PI / 2), ns: l.axis === 'ns' };
    }
  }
  SLOTS.set(key, s); return s;
}
function parkedNear(ax, ay, cb) {
  const cn = Math.round(ax / 50) * 50, ce = Math.round(ay / 50) * 50;
  for (const l of LMAP.ns[cn] || []) if (!l.major && !l.exp && Math.abs(ax - cn) < l.w / 2 + 4) { const i0 = Math.floor(ay / SLOT); for (let i = i0 - 1; i <= i0 + 1; i++) for (const sd of [-1, 1]) { const s = parkSlot(l, i, sd); if (s) cb(s); } }
  for (const l of LMAP.ew[ce] || []) if (!l.major && !l.exp && Math.abs(ay - ce) < l.w / 2 + 4) { const i0 = Math.floor(ax / SLOT); for (let i = i0 - 1; i <= i0 + 1; i++) for (const sd of [-1, 1]) { const s = parkSlot(l, i, sd); if (s) cb(s); } }
}
/* ---------- Transit ---------- */
const U = -8, E = 7, EC = 5.5;
const TRANSIT = [
  {
    id: 'red', n: 'Red Line', col: 0xc60c30, css: '#c60c30', ends: ['Howard', 'Roosevelt'],
    pts: [[0, -1250, U], [0, 1200, U], [-600, 1200, U], [-800, 1600, U], [-900, 1850, U], [-954, 2060, E], [-954, 3850, E], [-1000, 3950, E], [-1100, 4100, E], [-1100, 6300, E], [-1180, 6500, E], [-1400, 6950, E], [-1500, 7400, E], [-1550, 7590, E]],
    st: [['Roosevelt', 0, -1200], ['Jackson', 0, -300], ['Lake', 0, 200], ['Grand', 0, 500], ['Chicago', 0, 800], ['Clark/Division', -100, 1200], ['North/Clybourn', -800, 1600], ['Fullerton', -954, 2400], ['Belmont', -954, 3200], ['Addison', -954, 3600], ['Sheridan', -977, 3900], ['Wilson', -1100, 4600], ['Lawrence', -1100, 4800], ['Argyle', -1100, 5000], ['Berwyn', -1100, 5300], ['Bryn Mawr', -1100, 5600], ['Thorndale', -1100, 5900], ['Granville', -1100, 6200], ['Loyola', -1180, 6500], ['Morse', -1400, 6950], ['Jarvis', -1500, 7400], ['Howard', -1546, 7570]]
  },
  {
    id: 'brown', n: 'Brown Line', col: 0x62361b, css: '#7a4a2a', ends: ['the Loop', 'Southport'], loop: 1,
    pts: [[-1400, 3400, E], [-1010, 3400, E], [-966, 3340, E], [-966, 2060, E], [-600, 1700, E], [-400, 1500, E], [-300, 1400, E], [-300, 480, E], [-200, 400, E], [-200, 200, E]],
    loopPts: [[-200, -400, E], [50, -400, E], [50, 200, E], [-200, 200, E]],
    st: [['Southport', -1400, 3400], ['Belmont', -966, 3200], ['Fullerton', -966, 2400], ['Armitage', -966, 2100], ['Sedgwick', -400, 1500], ['Chicago', -300, 800], ['Merchandise Mart', -200, 400], ['Washington/Wells', -200, 100], ['Quincy', -200, -250], ['LaSalle/Van Buren', -100, -400], ['Adams/Wabash', 50, -200], ['Washington/Wabash', 50, 50], ['State/Lake', 0, 200], ['Clark/Lake', -100, 200]]
  },
  {
    id: 'rail', n: 'North Line commuter rail', col: 0xe8a33d, css: '#d98e1f', ends: ['Wilmette', 'West Loop Terminal'], heavy: 1,
    pts: [[-560, 60, EC], [-600, 450, EC], [-900, 900, EC], [-1090, 1300, EC], [-1400, 1900, EC], [-1560, 2300, EC], [-1650, 2600, EC], [-1750, 3000, EC], [-1750, 9350, EC], [-1800, 9500, EC], [-2200, 9900, EC], [-2500, 10200, EC], [-2650, 10500, EC], [-2700, 10880, EC]],
    st: [['West Loop Terminal', -560, 80], ['Clybourn', -1400, 1900], ['Ravenswood', -1750, 4800], ['Rogers Park', -1750, 7000], ['Evanston Main St', -1750, 8400], ['Evanston Davis St', -1750, 9100], ['Central St', -2500, 10200], ['Wilmette', -2690, 10800]]
  },
  {
    id: 'purple', n: 'Purple Line', col: 0x522398, css: '#522398', ends: ['Linden', 'Howard'],
    pts: [[-1575, 7610, E], [-1735, 7950, E], [-1735, 9650, E], [-1850, 9800, E], [-2100, 10080, E], [-2150, 10200, E], [-2150, 10500, E], [-2100, 10690, E]],
    st: [['Howard', -1580, 7622], ['South Blvd', -1735, 8200], ['Main', -1735, 8400], ['Dempster', -1735, 8800], ['Davis', -1735, 9100], ['Foster', -1735, 9600], ['Noyes', -1850, 9800], ['Central', -2150, 10200], ['Linden', -2103, 10680]]
  },
];

/* ---------- Points of interest ---------- */
const K = (x, y, qx, qy) => { const a = [x + qx * 13, y + qy * 13]; a.c = [x, y, qx, qy]; return a; };
const POIS = [
  { t: 'food', n: 'Addison Red Hots', p: K(-1000, 3600, 1, -1), cost: 9, en: 30 },
  { t: 'bar', n: 'The Ivy Wall Sports Bar', p: K(-1000, 3700, 1, 1), cost: 14, en: 15 },
  { t: 'food', n: 'Southport Corner Diner', p: K(-1400, 3400, 1, -1), cost: 16, en: 45 },
  { t: 'store', n: 'Lakeview Outfitters', p: K(-800, 3200, -1, 1) },
  { t: 'food', n: 'Lincoln Park Bistro', p: K(-800, 2400, 1, 1), cost: 38, en: 70 },
  { t: 'bar', n: 'Old Town Tap', p: K(-200, 1600, -1, -1), cost: 12, en: 15 },
  { t: 'food', n: 'Deep Dish Dan’s', p: K(-100, 600, 1, 1), cost: 24, en: 60 },
  { t: 'food', n: 'Fulton Chop House', p: K(-900, 300, 1, 1), cost: 85, en: 100 },
  { t: 'food', n: 'Riverwalk Café', p: [60, 316], cost: 12, en: 30 },
  { t: 'food', n: 'Loop Coffee Co.', p: K(-100, -100, -1, 1), cost: 6, en: 18 },
  { t: 'store', n: 'Mag Mile Department Store', p: K(100, 700, -1, 1) },
  { t: 'bar', n: 'Uptown Jazz Lounge', p: K(-1200, 4400, 1, -1), cost: 18, en: 15 },
  { t: 'office', n: 'LaSalle Tower Offices', p: K(-200, -100, 1, 1) },
  { t: 'dealer', n: 'Clark Street Motors', p: K(-100, 1000, -1, 1) },
  { t: 'garage', n: 'Loop Self-Park', p: K(-200, 0, -1, -1) },
  { t: 'garage', n: 'Wrigleyville Lot', p: K(-1200, 3600, 1, 1) },
  { t: 'garage', n: 'River North Garage', p: K(-100, 500, 1, -1) },
  { t: 'garage', n: 'Millennium Garages', p: K(100, -100, -1, -1) },
  { t: 'boat', n: 'Belmont Harbor boat rental', p: [-383, 3250], w: [-345, 3250] },
  { t: 'boat', n: 'Navy Pier boat rental', p: [720, 630], w: [720, 655] },
  { t: 'boat', n: 'Riverwalk boat rental', p: [20, 318], w: [20, 340] },
  { t: 'boat', n: 'Montrose Harbor boat rental', p: [-300, 4390], w: [-300, 4368] },
  { t: 'boat', n: 'Burnham Harbor boat rental', p: [546, -1400], w: [590, -1400] },
  { t: 'golf', n: 'Lakefront Links clubhouse', p: [-558, 3790] },
  { t: 'game', n: 'Ballpark box office', p: [-1070, 3609] },
  { t: 'bikes', n: 'Bike share · Wrigleyville', p: K(-1000, 3600, -1, -1) },
  { t: 'bikes', n: 'Bike share · North Ave Beach', p: [128, 1640] },
  { t: 'bikes', n: 'Bike share · Millennium Park', p: [122, -30] },
  { t: 'bikes', n: 'Bike share · Fullerton lakefront', p: [-124, 2425] },
  { t: 'bikes', n: 'Bike share · Museum Campus', p: [330, -1218] },
  { t: 'bikes', n: 'Bike share · Belmont Harbor', p: [-388, 3215] },
  { t: 'bikes', n: 'Bike share · Foster Beach', p: [-828, 5215] },
  { t: 'bikes', n: 'Bike share · Loyola Beach', p: [-1215, 7000] },
  { t: 'food', n: 'Andersonville Bakehouse', p: K(-1600, 5200, 1, 1), cost: 11, en: 35 },
  { t: 'food', n: 'Argyle Noodle House', p: K(-1200, 5000, -1, 1), cost: 14, en: 50 },
  { t: 'bar', n: 'Rogers Park Tap', p: K(-1400, 7000, 1, 1), cost: 11, en: 15 },
  { t: 'food', n: 'Fountain Square Diner', p: K(-1800, 9100, 1, -1), cost: 15, en: 45 },
  { t: 'food', n: 'Main Street Bagels', p: K(-1700, 8400, -1, 1), cost: 8, en: 28 },
  { t: 'bar', n: 'Purple Line Tap', p: K(-1700, 8800, 1, 1), cost: 12, en: 15 },
  { t: 'food', n: 'Central Street Creamery', p: K(-2400, 10200, 1, 1), cost: 7, en: 20 },
  { t: 'garage', n: 'Sherman Avenue Garage', p: K(-1800, 9200, -1, -1) },
  { t: 'bikes', n: 'Bike share · Northwestern', p: [-1775, 9345] },
  { t: 'golf', n: 'Canal Shores clubhouse', p: [-2428, 10236] },
  { t: 'bikes', n: 'Bike share · Dawes Park', p: [-1520, 9100] },
  { t: 'boat', n: 'Wilmette Harbor boat rental', p: [-1900, 10674], w: [-1885, 10651] },
  { t: 'food', n: 'Logan Square Taquería', p: K(-2600, 2400, 1, 1), cost: 12, en: 40 },
  { t: 'bar', n: 'Humboldt Corner Tap', p: K(-2800, 1600, -1, 1), cost: 10, en: 15 },
];

/* ---------- Real estate, businesses, vehicles, stocks ---------- */
const PROPS = [
  { id: 'studio', n: 'Lakeview studio walk-up', hood: 'Lakeview', p: K(-1100, 3400, 1, 1), price: 96000, rent: 2100, start: 1 },
  { id: 'condo', n: 'Lakeview two-bedroom condo', hood: 'Lakeview', p: K(-800, 3500, 1, 1), price: 245000, rent: 5600 },
  { id: 'rooftop', n: 'Waveland three-flat with rooftop deck', hood: 'Wrigleyville', p: K(-1000, 3700, -1, 1), price: 780000, rent: 19500, game: 1 },
  { id: 'oldtown', n: 'Old Town row house', hood: 'Old Town', p: K(-200, 1700, -1, 1), price: 640000, rent: 15000 },
  { id: 'brown', n: 'Lincoln Park brownstone', hood: 'Lincoln Park', p: K(-600, 2300, -1, 1), price: 1450000, rent: 33000 },
  { id: 'loft', n: 'West Loop timber loft', hood: 'West Loop', p: K(-900, 100, 1, 1), price: 560000, rent: 13400 },
  { id: 'rn', n: 'River North high-rise condo', hood: 'River North', p: K(-200, 600, 1, 1), price: 410000, rent: 9800 },
  { id: 'loopc', n: 'Loop skyline condo', hood: 'The Loop', p: K(0, -100, 1, 1), price: 690000, rent: 16200 },
  { id: 'strv', n: 'Streeterville penthouse', hood: 'Streeterville', p: K(300, 700, 1, 1), price: 3100000, rent: 70000 },
  { id: 'pent', n: 'Gold Coast lakefront penthouse', hood: 'Gold Coast', p: K(100, 1300, 1, 1), price: 4800000, rent: 104000 },
  { id: 'edge', n: 'Edgewater lakefront condo', hood: 'Edgewater', p: K(-1000, 5900, 1, 1), price: 330000, rent: 7600 },
  { id: 'rp', n: 'Rogers Park courtyard building', hood: 'Rogers Park', p: K(-1400, 6800, 1, 1), price: 1250000, rent: 30000 },
  { id: 'logan', n: 'Logan Square greystone two-flat', hood: 'Logan Square', p: K(-2600, 2500, 1, 1), price: 520000, rent: 12400 },
  { id: 'evhouse', n: 'Evanston four-square house', hood: 'Evanston', p: K(-2200, 8700, 1, 1), price: 890000, rent: 20500 },
  { id: 'mansion', n: 'Evanston lakefront mansion', hood: 'Evanston', p: K(-1500, 8600, 1, 1), price: 7500000, rent: 168000 },
];
const BIZ = [
  { id: 'dog', n: 'Hot dog stand', where: 'Clark & Addison', p: K(-1100, 3600, -1, -1), price: 18000, inc: 1400, game: 3 },
  { id: 'bikes', n: 'Lakefront bike rentals', where: 'North Avenue Beach', p: [120, 1700], price: 65000, inc: 4800, summer: 1 },
  { id: 'bar', n: 'Wrigleyville sports bar', where: 'Clark Street', p: K(-1200, 3700, 1, -1), price: 420000, inc: 31000, game: 2.4 },
  { id: 'chop', n: 'Fulton Market restaurant', where: 'Fulton Market', p: K(-1000, 300, 1, 1), price: 650000, inc: 48000 },
  { id: 'tours', n: 'Architecture river cruises', where: 'Riverwalk', p: [-60, 316], price: 900000, inc: 66000, summer: 1 },
  { id: 'evcafe', n: 'Downtown Evanston café', where: 'Sherman & Davis', p: K(-1800, 9100, -1, 1), price: 240000, inc: 17500 },
  { id: 'garage', n: 'Loop parking garage', where: 'Wells & Madison', p: K(-200, 0, 1, 1), price: 1600000, inc: 118000 },
  { id: 'hotel', n: 'Michigan Avenue boutique hotel', where: 'Magnificent Mile', p: K(100, 800, -1, -1), price: 6000000, inc: 440000 },
];
const VT = {
  hatch: { n: '’98 Hatchback', price: 3500, vmax: 40, acc: 4.4, grip: .92, col: 0x8a8f6a, L: 3.8, W: 1.7, H: 1.35 },
  sedan: { n: 'Lakeshore Sedan', price: 24000, vmax: 52, acc: 5.8, grip: 1, col: 0x2f4a6b, L: 4.6, W: 1.85, H: 1.4 },
  suv: { prof: 'suv', n: 'North Shore SUV', price: 52000, vmax: 50, acc: 5.4, grip: 1.05, col: 0x1d1f22, L: 4.9, W: 2, H: 1.75 },
  taxi: { n: 'Taxi', price: 0, vmax: 48, acc: 5.4, grip: 1, col: 0xf2c230, L: 4.6, W: 1.85, H: 1.45, hide: 1 },
  coupe: { n: 'Gold Coast GT', price: 98000, vmax: 70, acc: 8.8, grip: 1.18, col: 0xb01e28, L: 4.4, W: 1.9, H: 1.22 },
  vintage: { n: '’65 Boulevard Convertible', price: 145000, vmax: 50, acc: 5.2, grip: .9, col: 0x7fc4c9, L: 5.2, W: 1.95, H: 1.2 },
  super: { n: 'Magnificent V12', price: 340000, vmax: 92, acc: 12.5, grip: 1.35, col: 0xf07a1a, L: 4.5, W: 2, H: 1.1 },
  bike: { n: 'City bike', price: 450, vmax: 9.5, acc: 5, grip: 1.4, col: 0x41b6e6, L: 1.8, W: .5, H: 1, kind: 'bike' },
  skiff: { n: 'Harbor skiff', price: 28000, vmax: 17, acc: 5, grip: .6, col: 0xf4f4f0, L: 6, W: 2.2, H: 1, kind: 'boat' },
  runner: { n: 'Lake Runner speedboat', price: 120000, vmax: 33, acc: 9, grip: .7, col: 0xd22f2f, L: 8, W: 2.6, H: 1.2, kind: 'boat' },
  yacht: { n: 'Mackinac 60 motor yacht', price: 1450000, vmax: 20, acc: 3.5, grip: .5, col: 0xffffff, L: 18, W: 5, H: 3.4, kind: 'boat' },
};
const STOCKS = [
  { s: 'LKMI', n: 'Lake Michigan Shipping', p: 42, vol: .022, drift: .0006 },
  { s: 'ELTR', n: 'El Transit Technologies', p: 118, vol: .034, drift: .0011 },
  { s: 'DEEP', n: 'Deep Dish Foods', p: 27, vol: .018, drift: .0005 },
  { s: 'WNDY', n: 'Windy City Energy', p: 64, vol: .028, drift: .0004 },
  { s: 'MAGM', n: 'Mag Mile Retail Group', p: 15, vol: .04, drift: .0002 },
  { s: 'PRAI', n: 'Prairie State Bancorp', p: 88, vol: .015, drift: .0007 },
];
const MISSIONS = [
  { id: 'sprint', n: 'Lake Shore Sprint', d: 'Drive DuSable Lake Shore Drive from Belmont to the Museum Campus before the clock runs out.', need: 'car', start: [-405, 3240], cps: [[-145, 2400], [105, 1600], [185, 1000], [575, 600], [425, 0], [515, -1200]], time: 125, pay: 2400 },
  { id: 'kegs', n: 'Game Day Keg Run', d: 'A Clark Street bar is dry. Haul kegs from Fulton Market to Wrigleyville.', need: 'car', start: [-913, 313], cps: [[-800, 1600], [-1000, 3200], [-1113, 3587]], time: 150, pay: 1800 },
  { id: 'tour', n: 'Architecture Tour', d: 'Visit six landmarks in any order, however you like to travel.', start: [20, 300], cps: [[-347, -300], [-250, 400], [-50, 400], [28, 150], [152, 800], [380, -455]], any: 1, time: 600, pay: 3000 },
  { id: 'harbor', n: 'Harbor Hop', d: 'Take a boat from Belmont Harbor around Navy Pier and up the river to Wolf Point.', need: 'boat', start: [-383, 3262], cps: [[60, 2000], [520, 1000], [1320, 600], [700, 340], [-380, 340]], time: 260, pay: 3200 },
  { id: 'north', n: 'Rush Hour Courier', d: 'Bike a contract from the Loop to Lincoln Park without using a car.', need: 'bike', start: [-213, -87], cps: [[-200, 800], [-200, 1600], [-600, 2313]], time: 240, pay: 1500 },
  { id: 'shore', n: 'North Shore Cruise', d: 'Follow Sheridan Road from Loyola past Northwestern to the Bahá’í temple in Wilmette.', need: 'car', start: [-1010, 6300], cps: [[-1260, 6700], [-1380, 7200], [-1390, 8000], [-1560, 8800], [-1800, 9700], [-1900, 10400], [-1960, 10700]], time: 230, pay: 2800 },
];
const LANDMARKS = [
  ['Wrigley Field', -1060, 3652, 34], ['Gallagher Way', -1112, 3668, 10], ['Willis Tower', -347, -247, 300], ['875 North Michigan', 152, 852, 240],
  ['Marina City', -50, 374, 120], ['Merchandise Mart', -252, 374, 76], ['Chicago Theatre', 28, 177, 34], ['United Center', -1897, -50, 40],
  ['Soldier Field', 300, -1480, 46], ['Field Museum', 300, -1285, 30], ['Shedd Aquarium', 580, -1300, 24], ['Adler Planetarium', 870, -1300, 24],
  ['Buckingham Fountain', 366, -500, 20], ['Navy Pier', 900, 600, 40], ['Lincoln Park Zoo', -180, 2200, 16], ['Millennium Park', 200, 70, 22],
  ['Chicago Riverwalk', 200, 316, 10], ['Montrose Harbor', -420, 4320, 14], ['Belmont Harbor', -330, 3300, 14], ['Monroe Harbor', 580, -300, 14],
  ['Oak Street Beach', 215, 1040, 10], ['North Avenue Beach', 120, 1700, 10], ['Lakefront Links', -565, 3850, 12], ['Rail Yards', -300, -1300, 14], ['Uptown Square', -1195, 4800, 14], ['Aon Center', 227, 190, 262], ['Two Prudential Plaza', 154, 190, 232], ['401 North Wabash', 28, 374, 300], ['Wrigley Building', 73, 374, 104], ['Tribune Tower', 133, 429, 118], ['Chicago Board of Trade', -150, -352, 176], ['Water Tower', 73, 829, 40], ['Lake Point Tower', 506, 546, 182], ['Art Institute', 150, -200, 20], ['Foster Beach', -815, 5200, 10], ['Andersonville', -1535, 5300, 12], ['Loyola University', -1120, 6520, 14], ['Loyola Beach', -1200, 7050, 10], ['Howard Street', -1500, 7560, 12], ['Northwestern University', -1600, 9640, 30], ['Downtown Evanston', -1760, 9130, 70], ['Ryan Field', -2230, 10300, 36], ['Grosse Point Lighthouse', -1765, 10240, 40], ['Bahá’í House of Worship', -2038, 10760, 50], ['Evanston Township High School', -2900, 9100, 22], ['Canal Shores Golf Course', -2500, 10300, 12], ['Dawes Park', -1480, 9100, 10], ['Main-Dempster Mile', -1700, 8600, 14], ['Calvary Cemetery', -1480, 7800, 10], ['Humboldt Park', -3050, 1400, 12], ['Logan Square', -2600, 2600, 14], ['North Shore Channel', -3225, 7000, 10],
];

/* ---------- GPS graph + A* ---------- */
const NODES = new Map();
function node(k, x, y) { let n = NODES.get(k); if (!n) { n = { k, x, y, adj: [] }; NODES.set(k, n); } return n; }
function link(a, b, sp) { const c = Math.hypot(a.x - b.x, a.y - b.y) / sp; a.adj.push({ n: b, c }); b.adj.push({ n: a, c }); }
function buildGraph() {
  for (const l of LINES.ns) for (const s of l.segs) { let prev = null; for (const c of l.cross) { if (c.t < s[0] - 1 || c.t > s[1] + 1) continue; const n = node(l.c + ',' + c.t, l.c, c.t); if (prev) link(prev, n, l.speed); prev = n; } }
  for (const l of LINES.ew) for (const s of l.segs) { let prev = null; for (const c of l.cross) { if (c.t < s[0] - 1 || c.t > s[1] + 1) continue; const n = node(c.t + ',' + l.c, c.t, l.c); if (prev) link(prev, n, l.speed); prev = n; } }
  for (const d of DIAG) {
    let prev = null, idx = 0;
    for (let k = 1; k < d.p.length; k++) {
      const a = d.p[k - 1], b = d.p[k], len = Math.hypot(b[0] - a[0], b[1] - a[1]), nseg = Math.max(1, Math.round(len / 50));
      for (let q = (k === 1 ? 0 : 1); q <= nseg; q++) {
        const x = lerp(a[0], b[0], q / nseg), y = lerp(a[1], b[1], q / nseg), n = node(d.id + (idx++), x, y);
        if (prev) link(prev, n, d.speed * 1.15); prev = n;
        let best = null, bd = 75;
        for (const gx of [Math.floor(x / 100) * 100, Math.ceil(x / 100) * 100]) for (const gy of [Math.floor(y / 100) * 100, Math.ceil(y / 100) * 100]) {
          const g = NODES.get(gx + ',' + gy); if (g) { const dd = Math.hypot(gx - x, gy - y); if (dd < bd) { bd = dd; best = g; } }
        }
        if (best) link(n, best, 9);
      }
    }
  }
}
function nearestNode(x, y) { let b = null, bd = 1e18; for (const n of NODES.values()) { const d = (n.x - x) * (n.x - x) + (n.y - y) * (n.y - y); if (d < bd) { bd = d; b = n; } } return b; }
function route(ax, ay, bx, by) {
  const s = nearestNode(ax, ay), g = nearestNode(bx, by); if (!s || !g) return null;
  const open = [s], came = new Map(), gs = new Map([[s, 0]]), fs = new Map([[s, 0]]), closed = new Set();
  let guard = 0;
  while (open.length && guard++ < 20000) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (fs.get(open[i]) < fs.get(open[bi])) bi = i;
    const cur = open.splice(bi, 1)[0]; if (cur === g) break; closed.add(cur);
    for (const e of cur.adj) {
      if (closed.has(e.n)) continue; const t = gs.get(cur) + e.c;
      if (!gs.has(e.n) || t < gs.get(e.n)) { came.set(e.n, cur); gs.set(e.n, t); fs.set(e.n, t + Math.hypot(e.n.x - g.x, e.n.y - g.y) / 30); if (open.indexOf(e.n) < 0) open.push(e.n); }
    }
  }
  if (!came.has(g) && g !== s) return null;
  const path = [[bx, by]]; let c = g; while (c) { path.push([c.x, c.y]); c = came.get(c); } path.push([ax, ay]); path.reverse();
  let len = 0; for (let i = 1; i < path.length; i++) len += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
  return { path, len: len * S };
}
function fixCorners(list) { for (const o of list) if (o.p && o.p.c) { const [x, y, qx, qy] = o.p.c, n = lineAt('ns', x, y, 8), e = lineAt('ew', y, x, 8); o.p[0] = x + qx * ((n ? n.w : 14) / 2 + 2); o.p[1] = y + qy * ((e ? e.w : 14) / 2 + 2); } }
function initWorld() { computeSegs(); computeCross(); buildGraph(); fixCorners(POIS); fixCorners(PROPS); fixCorners(BIZ); }
