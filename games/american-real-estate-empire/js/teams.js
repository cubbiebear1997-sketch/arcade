'use strict';
/* ============================================================
   PRO TEAMS & LEAGUES
   - Four leagues with a hard cap on franchises (NFL 30→32, MLB 28→30, NBA 29→30, NHL 26→32)
   - Every pro team in the 18 game cities, with real names, colors, rough 1995 values
   - Real history on real dates: relocations (Oilers→Nashville, Raiders→Vegas, Chargers→LA…),
     renames, expansions (Diamondbacks, Predators, Texans, Golden Knights, Kraken…) and champions
   - You can buy a team when one is for sale, win an expansion franchise, run it (payroll),
     relocate it to a city and stadium you choose, and win titles (big trophy + parade)
   Loaded after venues.js.
   ============================================================ */
const LEAGUES = {
  nfl: { name: 'NFL', sport: 'football', icon: '🏈', g: .128, size: [[1995, 30], [1999, 31], [2002, 32]], month: 1, final: 'Super Bowl', games: 16, seasonShift: -1 },
  mlb: { name: 'MLB', sport: 'baseball', icon: '⚾', g: .109, size: [[1995, 28], [1998, 30]], month: 9, final: 'World Series', games: 162, seasonShift: 0 },
  nba: { name: 'NBA', sport: 'arena', icon: '🏀', g: .13, size: [[1995, 29], [2004, 30]], month: 5, final: 'NBA Finals', games: 82, seasonShift: 0 },
  nhl: { name: 'NHL', sport: 'arena', icon: '🏒', g: .113, size: [[1995, 26], [1998, 27], [1999, 28], [2000, 30], [2017, 31], [2021, 32]], month: 5, final: 'Stanley Cup', games: 82, seasonShift: 0 },
};
const MKT = { ny: 1.6, la: 1.5, chi: 1.3, sf: 1.25, bos: 1.2, dal: 1.2, dc: 1.05, phl: 1.05, hou: 1.05, sea: 1, aus: 1, atl: .95, mia: .95, den: .95, lv: .95, phx: .9, sd: .85, nsh: .85 };
/* [id, league, city, full name, nickname, primary, accent, 1995-equivalent value $M] */
const TEAMS0 = [
  ['bears', 'nfl', 'chi', 'Chicago Bears', 'Bears', '#0b162a', '#c83803', 200], ['nygiants', 'nfl', 'ny', 'New York Giants', 'Giants', '#0b2265', '#a71930', 190],
  ['jets', 'nfl', 'ny', 'New York Jets', 'Jets', '#125740', '#ffffff', 170], ['rams', 'nfl', 'la', 'Los Angeles Rams', 'Rams', '#002244', '#b3995d', 160],
  ['raiders', 'nfl', 'la', 'Los Angeles Raiders', 'Raiders', '#111111', '#a5acaf', 170], ['patriots', 'nfl', 'bos', 'New England Patriots', 'Patriots', '#002244', '#c60c30', 165],
  ['eagles', 'nfl', 'phl', 'Philadelphia Eagles', 'Eagles', '#004c54', '#a5acaf', 180], ['niners', 'nfl', 'sf', 'San Francisco 49ers', '49ers', '#aa0000', '#b3995d', 210],
  ['seahawks', 'nfl', 'sea', 'Seattle Seahawks', 'Seahawks', '#002244', '#69be28', 150], ['cowboys', 'nfl', 'dal', 'Dallas Cowboys', 'Cowboys', '#041e42', '#869397', 270],
  ['oilers', 'nfl', 'hou', 'Houston Oilers', 'Oilers', '#4b92db', '#c8102e', 150], ['falcons', 'nfl', 'atl', 'Atlanta Falcons', 'Falcons', '#a71930', '#111111', 140],
  ['broncos', 'nfl', 'den', 'Denver Broncos', 'Broncos', '#fb4f14', '#002244', 170], ['dolphins', 'nfl', 'mia', 'Miami Dolphins', 'Dolphins', '#008e97', '#fc4c02', 200],
  ['cardinals', 'nfl', 'phx', 'Arizona Cardinals', 'Cardinals', '#97233f', '#111111', 145], ['chargers', 'nfl', 'sd', 'San Diego Chargers', 'Chargers', '#0080c6', '#ffc20e', 150],
  ['washfb', 'nfl', 'dc', 'Washington Redskins', 'Redskins', '#5a1414', '#ffb612', 220],
  ['cubs', 'mlb', 'chi', 'Chicago Cubs', 'Cubs', '#0e3386', '#cc3433', 140], ['whitesox', 'mlb', 'chi', 'Chicago White Sox', 'White Sox', '#27251f', '#c4ced4', 150],
  ['yankees', 'mlb', 'ny', 'New York Yankees', 'Yankees', '#0c2340', '#c4ced3', 330], ['mets', 'mlb', 'ny', 'New York Mets', 'Mets', '#002d72', '#ff5910', 150],
  ['dodgers', 'mlb', 'la', 'Los Angeles Dodgers', 'Dodgers', '#005a9c', '#f2f2f2', 260], ['angels', 'mlb', 'la', 'California Angels', 'Angels', '#ba0021', '#003263', 90],
  ['redsox', 'mlb', 'bos', 'Boston Red Sox', 'Red Sox', '#0c2340', '#bd3039', 170], ['phillies', 'mlb', 'phl', 'Philadelphia Phillies', 'Phillies', '#e81828', '#002d72', 100],
  ['sfgiants', 'mlb', 'sf', 'San Francisco Giants', 'Giants', '#fd5a1e', '#27251f', 120], ['athletics', 'mlb', 'sf', 'Oakland Athletics', 'Athletics', '#003831', '#efb21e', 85],
  ['mariners', 'mlb', 'sea', 'Seattle Mariners', 'Mariners', '#0c2c56', '#005c5c', 90], ['rangers', 'mlb', 'dal', 'Texas Rangers', 'Rangers', '#003278', '#c0111f', 130],
  ['astros', 'mlb', 'hou', 'Houston Astros', 'Astros', '#002d62', '#eb6e1f', 105], ['braves', 'mlb', 'atl', 'Atlanta Braves', 'Braves', '#13274f', '#ce1141', 160],
  ['rockies', 'mlb', 'den', 'Colorado Rockies', 'Rockies', '#33006f', '#c4ced4', 120], ['marlins', 'mlb', 'mia', 'Florida Marlins', 'Marlins', '#00a3e0', '#ef3340', 90],
  ['padres', 'mlb', 'sd', 'San Diego Padres', 'Padres', '#2f241d', '#ffc425', 80],
  ['bulls', 'nba', 'chi', 'Chicago Bulls', 'Bulls', '#ce1141', '#111111', 160], ['knicks', 'nba', 'ny', 'New York Knicks', 'Knicks', '#1d428a', '#f58426', 180],
  ['nets', 'nba', 'ny', 'New Jersey Nets', 'Nets', '#111111', '#f2f2f2', 80], ['lakers', 'nba', 'la', 'Los Angeles Lakers', 'Lakers', '#552583', '#fdb927', 190],
  ['clippers', 'nba', 'la', 'Los Angeles Clippers', 'Clippers', '#c8102e', '#1d428a', 70], ['celtics', 'nba', 'bos', 'Boston Celtics', 'Celtics', '#007a33', '#f2f2f2', 150],
  ['sixers', 'nba', 'phl', 'Philadelphia 76ers', '76ers', '#006bb6', '#ed174c', 100], ['warriors', 'nba', 'sf', 'Golden State Warriors', 'Warriors', '#1d428a', '#ffc72c', 130],
  ['sonics', 'nba', 'sea', 'Seattle SuperSonics', 'SuperSonics', '#00653a', '#ffc200', 100], ['mavericks', 'nba', 'dal', 'Dallas Mavericks', 'Mavericks', '#00538c', '#b8c4ca', 90],
  ['rockets', 'nba', 'hou', 'Houston Rockets', 'Rockets', '#ce1141', '#c4ced4', 120], ['hawks', 'nba', 'atl', 'Atlanta Hawks', 'Hawks', '#e03a3e', '#c1d32f', 80],
  ['nuggets', 'nba', 'den', 'Denver Nuggets', 'Nuggets', '#0e2240', '#fec524', 80], ['heat', 'nba', 'mia', 'Miami Heat', 'Heat', '#98002e', '#f9a01b', 90],
  ['suns', 'nba', 'phx', 'Phoenix Suns', 'Suns', '#1d1160', '#e56020', 140], ['wizards', 'nba', 'dc', 'Washington Bullets', 'Bullets', '#002b5c', '#e31837', 90],
  ['blackhawks', 'nhl', 'chi', 'Chicago Blackhawks', 'Blackhawks', '#cf0a2c', '#111111', 90], ['nyrangers', 'nhl', 'ny', 'New York Rangers', 'Rangers', '#0038a8', '#ce1126', 120],
  ['islanders', 'nhl', 'ny', 'New York Islanders', 'Islanders', '#00539b', '#f47d30', 60], ['devils', 'nhl', 'ny', 'New Jersey Devils', 'Devils', '#ce1126', '#111111', 70],
  ['kings', 'nhl', 'la', 'Los Angeles Kings', 'Kings', '#111111', '#a2aaad', 70], ['ducks', 'nhl', 'la', 'Mighty Ducks of Anaheim', 'Ducks', '#f47a38', '#b9975b', 80],
  ['bruins', 'nhl', 'bos', 'Boston Bruins', 'Bruins', '#111111', '#ffb81c', 90], ['flyers', 'nhl', 'phl', 'Philadelphia Flyers', 'Flyers', '#f74902', '#111111', 100],
  ['sharks', 'nhl', 'sf', 'San Jose Sharks', 'Sharks', '#006d75', '#ea7200', 70], ['stars', 'nhl', 'dal', 'Dallas Stars', 'Stars', '#006847', '#8f8f8c', 80],
  ['panthers', 'nhl', 'mia', 'Florida Panthers', 'Panthers', '#c8102e', '#041e42', 50], ['capitals', 'nhl', 'dc', 'Washington Capitals', 'Capitals', '#041e42', '#c8102e', 60],
];
/* real moves on real dates. arrive/expand need full team specs. */
const TEAM_EVENTS = [
  [[1995, 4], 'leave', 'rams', 'St. Louis'], [[1995, 6], 'move', 'raiders', 'sf', 'Oakland Raiders'],
  [[1995, 6], 'arrive', ['avalanche', 'nhl', 'den', 'Colorado Avalanche', 'Avalanche', '#6f263d', '#236192', 75], 'Quebec City'],
  [[1996, 7], 'arrive', ['coyotes', 'nhl', 'phx', 'Phoenix Coyotes', 'Coyotes', '#8c2633', '#e2d6b5', 65], 'Winnipeg'],
  [[1997, 1], 'move', 'oilers', 'nsh', 'Tennessee Oilers'], [[1997, 5], 'rename', 'wizards', 'Washington Wizards', 'Wizards'], [[1997, 2], 'rename', 'angels', 'Anaheim Angels', 'Angels'],
  [[1998, 3], 'expand', ['dbacks', 'mlb', 'phx', 'Arizona Diamondbacks', 'Diamondbacks', '#a71930', '#e3d4ad', 95], [1995, 3], 130e6],
  [[1998, 10], 'expand', ['predators', 'nhl', 'nsh', 'Nashville Predators', 'Predators', '#041e42', '#ffb81c', 55], [1997, 6], 80e6],
  [[1999, 2], 'rename', 'oilers', 'Tennessee Titans', 'Titans'],
  [[1999, 10], 'expand', ['thrashers', 'nhl', 'atl', 'Atlanta Thrashers', 'Thrashers', '#041e42', '#b9975b', 50], [1997, 6], 80e6],
  [[2002, 9], 'expand', ['texans', 'nfl', 'hou', 'Houston Texans', 'Texans', '#03202f', '#a71930', 280], [1999, 10], 700e6],
  [[2005, 4], 'arrive', ['nationals', 'mlb', 'dc', 'Washington Nationals', 'Nationals', '#ab0003', '#14225a', 150], 'Montreal'],
  [[2005, 1], 'rename', 'angels', 'Los Angeles Angels of Anaheim', 'Angels'], [[2006, 5], 'forsale', 'nationals', 450e6],
  [[2008, 7], 'leave', 'sonics', 'Oklahoma City'], [[2011, 6], 'leave', 'thrashers', 'Winnipeg'], [[2012, 1], 'rename', 'marlins', 'Miami Marlins', 'Marlins'],
  [[2012, 9], 'rename', 'nets', 'Brooklyn Nets', 'Nets'], [[2014, 6], 'rename', 'coyotes', 'Arizona Coyotes', 'Coyotes'],
  [[2016, 1], 'arrive', ['rams', 'nfl', 'la', 'Los Angeles Rams', 'Rams', '#003594', '#ffa300', 245], 'St. Louis'], [[2017, 1], 'move', 'chargers', 'la', 'Los Angeles Chargers'],
  [[2017, 10], 'expand', ['goldenknights', 'nhl', 'lv', 'Vegas Golden Knights', 'Golden Knights', '#b4975a', '#333f42', 50], [2016, 6], 500e6],
  [[2020, 3], 'move', 'raiders', 'lv', 'Las Vegas Raiders'], [[2020, 7], 'rename', 'washfb', 'Washington Football Team', 'Football Team'], [[2022, 2], 'rename', 'washfb', 'Washington Commanders', 'Commanders'],
  [[2021, 10], 'expand', ['kraken', 'nhl', 'sea', 'Seattle Kraken', 'Kraken', '#001628', '#99d9d9', 40], [2018, 12], 650e6],
  [[2024, 4], 'leave', 'coyotes', 'Salt Lake City'], [[2025, 4], 'leave', 'athletics', 'Sacramento'],
];
/* after real history runs out, leagues keep expanding — and you can pick the city */
const OPEN_EXPANSIONS = [[[2028, 10], 'nba', 2, 2.6e9], [[2029, 4], 'mlb', 2, 2.2e9], [[2030, 10], 'nhl', 1, 1.4e9], [[2032, 9], 'nfl', 1, 7e9], [[2034, 10], 'nba', 2, 3.2e9]];
/* real champions by season (only teams in the 18 game cities; anyone else = 'x') */
const CHAMPS = {
  nfl: { 1995: 'cowboys', 1996: 'x', 1997: 'broncos', 1998: 'broncos', 1999: 'x', 2000: 'x', 2001: 'patriots', 2002: 'x', 2003: 'patriots', 2004: 'patriots', 2005: 'x', 2006: 'x', 2007: 'nygiants', 2008: 'x', 2009: 'x', 2010: 'x', 2011: 'nygiants', 2012: 'x', 2013: 'seahawks', 2014: 'patriots', 2015: 'broncos', 2016: 'patriots', 2017: 'eagles', 2018: 'patriots', 2019: 'x', 2020: 'x', 2021: 'rams', 2022: 'x', 2023: 'x', 2024: 'eagles' },
  mlb: { 1995: 'braves', 1996: 'yankees', 1997: 'marlins', 1998: 'yankees', 1999: 'yankees', 2000: 'yankees', 2001: 'dbacks', 2002: 'angels', 2003: 'marlins', 2004: 'redsox', 2005: 'whitesox', 2006: 'x', 2007: 'redsox', 2008: 'phillies', 2009: 'yankees', 2010: 'sfgiants', 2011: 'x', 2012: 'sfgiants', 2013: 'redsox', 2014: 'sfgiants', 2015: 'x', 2016: 'cubs', 2017: 'astros', 2018: 'redsox', 2019: 'nationals', 2020: 'dodgers', 2021: 'braves', 2022: 'astros', 2023: 'rangers', 2024: 'dodgers', 2025: 'dodgers' },
  nba: { 1995: 'rockets', 1996: 'bulls', 1997: 'bulls', 1998: 'bulls', 1999: 'x', 2000: 'lakers', 2001: 'lakers', 2002: 'lakers', 2003: 'x', 2004: 'x', 2005: 'x', 2006: 'heat', 2007: 'x', 2008: 'celtics', 2009: 'lakers', 2010: 'lakers', 2011: 'mavericks', 2012: 'heat', 2013: 'heat', 2014: 'x', 2015: 'warriors', 2016: 'x', 2017: 'warriors', 2018: 'warriors', 2019: 'x', 2020: 'lakers', 2021: 'x', 2022: 'warriors', 2023: 'nuggets', 2024: 'celtics', 2025: 'x' },
  nhl: { 1995: 'devils', 1996: 'avalanche', 1997: 'x', 1998: 'x', 1999: 'stars', 2000: 'devils', 2001: 'avalanche', 2002: 'x', 2003: 'devils', 2004: 'x', 2005: null, 2006: 'x', 2007: 'ducks', 2008: 'x', 2009: 'x', 2010: 'blackhawks', 2011: 'bruins', 2012: 'kings', 2013: 'blackhawks', 2014: 'kings', 2015: 'blackhawks', 2016: 'x', 2017: 'x', 2018: 'capitals', 2019: 'x', 2020: 'x', 2021: 'x', 2022: 'avalanche', 2023: 'goldenknights', 2024: 'panthers', 2025: 'panthers' },
};
const PAYROLL = { cheap: { n: 'Penny-pinch', y: .045, str: -.035 }, bal: { n: 'Balanced', y: .028, str: 0 }, allin: { n: 'All-in', y: -.012, str: .045 } };

/* ---------- helpers ---------- */
function lgSize(lg, t) { let n = 0; for (const [y, s] of LEAGUES[lg].size) if (ymT([y, 1]) <= t) n = s; for (const x of (G.openExp || [])) if (x.lg === lg && x.done) n += x.filled || 0; return n; }
function lgGrowth(lg, t) { const yrs = t / 12; const core = Math.min(yrs, 31), tail = Math.max(0, yrs - 31); return Math.pow(1 + LEAGUES[lg].g, core) * Math.pow(1.06, tail); }
function teamValue(tm) {
  const m = tm.city ? (MKT[tm.city] || 1) / (MKT[tm.city0] || 1) : .85 / (MKT[tm.city0] || 1);
  const hp = tm.vp != null ? G.props[tm.vp] : null; const vf = hp && hp.st && hp.st.design && typeof designMults === 'function' ? 1 + .3 * designMults(hp.st.design).rev : 1;
  return tm.base * 1e6 * lgGrowth(tm.lg, G.t) * m * (1 + .35 * (tm.str - .5)) * (1 + .04 * Math.min(5, tm.titles.length)) * (tm.newBuilding ? 1.08 : 1) * vf;
}
function teamFromSpec(s) { const [id, lg, city, name, nick, c1, c2, base] = s; return { id, lg, city, city0: city, name, nick, c1, c2, base, owner: -1, str: .4 + R() * .25, titles: [], rec: null, pay: 'bal', vp: null, fixed: false, since: G.t }; }
function teamById(id) { return (G.teams || []).find(t => t.id === id); }
function teamsIn(c) { return (G.teams || []).filter(t => t.city === c); }
function venueProps() { return G.props.filter(p => p.type === 'stadium' && p.st); }
function venueHosts(p) { return (G.teams || []).filter(t => t.vp === p.id); }
function sportMatch(lg, p) { const s = LEAGUES[lg].sport; return p.st.sport === s || (s === 'football' && p.st.sport === 'soccer'); }
function sportOk(lg, p) { return p.owner === 0 || sportMatch(lg, p); }   // your own stadium can be converted for any of your teams
function needsConvert(tm, p) { return p.owner === 0 && !sportMatch(tm.lg, p) && !venueHosts(p).some(t => t !== tm); }
function convertCost(p) { return Math.round(stadiumCost(p.c, p.st.seats) * .12); }
function addHome(p, nick) { if (!p || !p.st) return; const parts = (p.st.home || '').split(' · ').filter(Boolean); if (!parts.includes(nick)) parts.unshift(nick); p.st.home = parts.join(' · '); p._sk = null; }
function dropHome(p, nick) { if (!p || !p.st) return; p.st.home = (p.st.home || '').split(' · ').filter(x => x && x !== nick).join(' · '); p._sk = null; }
function resolveVenue(tm) {   // AI teams follow their real venue (matched by nickname); moved teams stay where they were put
  if (!tm.city) { tm.vp = null; return; }
  const cur = tm.vp != null ? G.props[tm.vp] : null;
  if (tm.fixed && cur && cur.type === 'stadium') return;
  const cands = venueProps().filter(p => p.c === tm.city && sportOk(tm.lg, p) && (p.st.home || '').split(' · ').includes(tm.nick));
  if (!cands.length) { if (!(cur && cur.type === 'stadium')) tm.vp = null; return; }
  const opened = p => { const pr = (G.projects || []).find(x => x.real && x.stadiumId === p.id); return pr ? pr.done : -999; };
  cands.sort((a, b) => opened(b) - opened(a)); tm.vp = cands[0].id;
}

/* real home stadiums that sit outside the 30×30 city maps (suburbs etc.), by year */
const OFF_VENUE = {
  cowboys: [[1971, 'Texas Stadium'], [2009, 'AT&T Stadium']], rangers: [[1994, 'The Ballpark in Arlington'], [2020, 'Globe Life Field']],
  nygiants: [[1976, 'Giants Stadium'], [2010, 'MetLife Stadium']], jets: [[1984, 'Giants Stadium'], [2010, 'MetLife Stadium']], nets: [[1981, 'Continental Airlines Arena'], [2010, 'Prudential Center']],
  devils: [[1982, 'Continental Airlines Arena'], [2007, 'Prudential Center']], islanders: [[1972, 'Nassau Coliseum'], [2021, 'UBS Arena']], yankees: [[1923, 'Yankee Stadium']],
  patriots: [[1971, 'Foxboro Stadium'], [2002, 'Gillette Stadium']], washfb: [[1961, 'RFK Stadium'], [1997, 'FedExField']], capitals: [[1974, 'USAir Arena']], wizards: [[1973, 'USAir Arena']],
  niners: [[1971, 'Candlestick Park'], [2014, "Levi's Stadium"]], athletics: [[1968, 'Oakland Coliseum']], warriors: [[1966, 'Oakland Arena']], sharks: [[1993, 'San Jose Arena']], raiders: [[1995, 'Oakland Coliseum']],
  dolphins: [[1987, 'Joe Robbie Stadium'], [2016, 'Hard Rock Stadium']], marlins: [[1993, 'Joe Robbie Stadium']], panthers: [[1993, 'Miami Arena'], [1998, 'National Car Rental Center'], [2021, 'Amerant Bank Arena']],
  cardinals: [[1988, 'Sun Devil Stadium'], [2006, 'State Farm Stadium']], coyotes: [[1996, 'America West Arena'], [2003, 'Gila River Arena'], [2022, 'Mullett Arena']],
  chargers: [[1967, 'Jack Murphy Stadium'], [2017, 'StubHub Center'], [2020, 'SoFi Stadium']], rams: [[1980, 'Anaheim Stadium'], [2016, 'LA Memorial Coliseum'], [2020, 'SoFi Stadium']],
  angels: [[1966, 'Anaheim Stadium']], ducks: [[1993, 'Arrowhead Pond'], [2006, 'Honda Center']], kings: [[1967, 'Great Western Forum']], lakers: [[1967, 'Great Western Forum']], clippers: [[1994, 'LA Sports Arena']],
  padres: [[1969, 'Jack Murphy Stadium']], falcons: [[1992, 'Georgia Dome']], oilers: [[1968, 'Astrodome'], [1997, 'Liberty Bowl'], [1998, 'Vanderbilt Stadium']], astros: [[1965, 'Astrodome']], rockets: [[1975, 'The Summit']],
  mariners: [[1977, 'Kingdome']], sonics: [[1995, 'KeyArena']], kraken: [[2021, 'Climate Pledge Arena']], stars: [[1993, 'Reunion Arena']], mavericks: [[1980, 'Reunion Arena']],
  broncos: [[1960, 'Mile High Stadium']], rockies: [[1993, 'Mile High Stadium']], nuggets: [[1975, 'McNichols Arena']], heat: [[1988, 'Miami Arena']], suns: [[1992, 'America West Arena']],
  hawks: [[1972, 'The Omni']], braves: [[1966, 'Fulton County Stadium']], whitesox: [[1991, 'Comiskey Park']], texans: [[2002, 'Reliant Stadium']], seahawks: [[1976, 'Kingdome'], [2000, 'Husky Stadium']],
  eagles: [[1971, 'Veterans Stadium']], phillies: [[1971, 'Veterans Stadium']], sixers: [[1967, 'The Spectrum']], flyers: [[1967, 'The Spectrum']], celtics: [[1928, 'Boston Garden']], bruins: [[1928, 'Boston Garden']],
  nationals: [[2005, 'RFK Stadium']], goldenknights: [[2016, 'T-Mobile Arena']], predators: [[1996, 'Nashville Arena']], thrashers: [[1999, 'Philips Arena']], dbacks: [[1998, 'Bank One Ballpark']],
};
function offVenueName(tm) { const L = OFF_VENUE[tm.id]; if (!L || tm.fixed) return null; const y = START_YEAR + Math.floor(G.t / 12); let n = null; for (const [yy, nm] of L) if (yy <= y) n = nm; return n; }
function teamVenueName(tm) { const p = tm.vp != null ? G.props[tm.vp] : null; if (p && p.st) return p.st.name; const o = offVenueName(tm); return o ? o + ' (off map)' : tm.city ? 'temporary home' : 'out of your markets'; }

/* ---------- setup & monthly ---------- */
function initTeams() {
  G.teams = TEAMS0.map(teamFromSpec); G.teamSale = []; G.expBids = []; G.openExp = OPEN_EXPANSIONS.map(([ym, lg, n, fee]) => ({ t: ymT(ym), ann: ymT(ym) - 24, lg, n, fee, filled: 0, done: false }));
  G.teamEv = 0; for (const tm of G.teams) resolveVenue(tm);
}
function tickTeams() {
  if (!G.teams) initTeams();
  // real history
  while (G.teamEv < TEAM_EVENTS.length && ymT(TEAM_EVENTS[G.teamEv][0]) <= G.t) { runTeamEvent(TEAM_EVENTS[G.teamEv]); G.teamEv++; }
  for (const ev of TEAM_EVENTS) if (ev[1] === 'expand' && ymT(ev[3]) === G.t) announceExpansion(ev);
  for (const x of G.openExp) if (!x.done && G.t === x.ann && CITIES.some(c => isUnlockedCity(c.id))) news(`📣 The ${LEAGUES[x.lg].name} will add ${x.n} expansion team${x.n > 1 ? 's' : ''} in ${START_YEAR + Math.floor(x.t / 12)} — ${fmt(x.fee)} entry fee. Owners pick the city. Bids open now.`, 'gold');
  for (const x of G.openExp) if (!x.done && G.t >= x.t) resolveOpenExpansion(x);
  for (const b of G.expBids.slice()) if (G.t >= b.decide && !b.resolved) resolveExpBid(b);
  for (const tm of G.teams) resolveVenue(tm);
  for (const p of venueProps()) p._ten = 0; for (const tm of G.teams) if (tm.vp != null && G.props[tm.vp]) G.props[tm.vp]._ten = (G.props[tm.vp]._ten || 0) + 1;
  // owned teams: cash + strength drift
  G._dist = {};
  for (const tm of G.teams) if (tm.owner === 0) {
    const hp = tm.vp != null ? G.props[tm.vp] : null; if (hp) (G._dist[hp.c] = G._dist[hp.c] || []).push({ x: hp.x - .5, y: hp.y - .5 });
    const rent = leaseRent(tm);
    const P = PAYROLL[tm.pay]; const cf = teamValue(tm) * P.y / 12 - rent; G.cash[0] += cf; led('rent', cf); tm.cf = cf; tm.rent = rent;
    tm.str = clamp(tm.str + P.str / 12 + (R() - .5) * .01, .15, .95);
    if (tm.reloc && G.t >= tm.reloc.t) finishRelocation(tm);
  }
  // naming-rights deals on stadiums you control
  for (const p of venueProps()) if (p.st.nr && canControl(p)) { const m = p.st.nr.annual / 12; G.cash[0] += m; led('rent', m); }
  // seasons
  for (const lg in LEAGUES) if (G.t % 12 === LEAGUES[lg].month) playSeason(lg);
  // owners sell teams now and then (only in markets you've unlocked)
  G.teamSale = G.teamSale.filter(s => s.until > G.t && teamById(s.id) && teamById(s.id).owner !== 0);
  if (R() < .03) { const pool = G.teams.filter(t => t.owner < 0 && t.city && isUnlockedCity(t.city) && !G.teamSale.some(s => s.id === t.id)); if (pool.length) { const tm = pool[Math.floor(R() * pool.length)]; listTeam(tm, teamValue(tm) * (1.04 + R() * .14)); } }
  // temporary departure scars fade
  G.projects = (G.projects || []).filter(pr => !(pr.k === 'teamleave' && G.t > pr.until));
}
function listTeam(tm, price) {
  G.teamSale.push({ id: tm.id, price: Math.round(price), until: G.t + 6 });
  if (isUnlockedCity(tm.city)) { news(`💼 FOR SALE: the ${tm.name} — asking ${fmt(price)}. Window closes in 6 months.`, 'gold', tm.city); typeof BUS !== 'undefined' && BUS.emit({ type: 'toast', text: `💼 The ${tm.name} are for sale`, kind: 'gold' }); }
}
function runTeamEvent(ev) {
  const [ym, kind, a, b, c2, d] = ev;
  if (kind === 'forsale') { const tm = teamById(a); if (tm && tm.owner < 0) listTeam(tm, b * G.cpi / Math.max(1, G.cpi)); return; }
  if (kind === 'rename') { const tm = teamById(a); if (!tm || tm.owner === 0) return; const old = tm.nick; const vp = tm.vp != null ? G.props[tm.vp] : null; tm.name = b; tm.nick = c2;
    if (vp && old !== c2) { dropHome(vp, old); addHome(vp, c2); } if (tm.city && isUnlockedCity(tm.city)) news(`🏷 The ${CITY[tm.city].name} team is now the ${b}.`, 'info', tm.city); return; }
  if (kind === 'leave') { const tm = teamById(a); if (!tm || tm.owner === 0) return;   // your team, your call
    departTeam(tm, b); G.teams = G.teams.filter(t => t !== tm); return; }
  if (kind === 'move') { const tm = teamById(a); if (!tm || tm.owner === 0) return; const from = tm.city; departTeam(tm, c2.split(' ').slice(0, -1).join(' ') || CITY[b].name); tm.city = b; tm.name = c2; tm.vp = null; tm.fixed = false;
    if (isUnlockedCity(b)) news(`🚚 The ${c2} have arrived in ${CITY[b].name}.`, 'gold', b); arriveBoost(tm); return; }
  if (kind === 'arrive') { if (teamById(a[0])) return; const tm = teamFromSpec(a); tm.since = G.t; G.teams.push(tm); resolveVenue(tm);
    if (isUnlockedCity(tm.city)) news(`🚚 The ${tm.name} arrive from ${b} — big-league ${LEAGUES[tm.lg].name} action is coming to ${CITY[tm.city].name}.`, 'gold', tm.city); arriveBoost(tm); return; }
  if (kind === 'expand') { const spec = a; if (teamById(spec[0])) return; const bid = G.expBids.find(x => x.spec && x.spec[0] === spec[0]); if (bid && !bid.resolved) resolveExpBid(bid);
    if (teamById(spec[0])) return; const tm = teamFromSpec(spec); tm.str = .3 + R() * .1; G.teams.push(tm); resolveVenue(tm);
    if (isUnlockedCity(tm.city)) news(`🎉 Expansion: the ${tm.name} take the ${tm.lg === 'nhl' ? 'ice' : tm.lg === 'nba' ? 'court' : 'field'} for the first time in ${CITY[tm.city].name}.`, 'gold', tm.city); arriveBoost(tm); }
}
function departTeam(tm, dest) {
  const vp = tm.vp != null ? G.props[tm.vp] : null; if (vp) dropHome(vp, tm.nick);
  if (tm.city) { const at = vp || { x: (CITY[tm.city].center || [15, 15])[0], y: (CITY[tm.city].center || [15, 15])[1] };
    G.projects.push({ id: 'tl_' + tm.id + G.t, c: tm.city, k: 'teamleave', icon: '💔', name: `${tm.name} leave town`, x: at.x, y: at.y, r: 2.6, boost: -.06, ann: G.t, done: G.t, announced: true, opened: true, until: G.t + 36, hood: '', prob: 1, lobby: 0 }); PROJ_IDX = null;
    if (isUnlockedCity(tm.city)) news(`💔 The ${tm.name} are leaving for ${dest}. Blocks around ${vp ? vp.st.name : 'their old home'} take a hit.`, 'bad', tm.city); }
}
function arriveBoost(tm) {
  if (!tm.city) return; resolveVenue(tm); const vp = tm.vp != null ? G.props[tm.vp] : null; const at = vp || { x: (CITY[tm.city].center || [15, 15])[0], y: (CITY[tm.city].center || [15, 15])[1] };
  G.projects.push({ id: 'ta_' + tm.id + G.t, c: tm.city, k: 'teamarrive', icon: LEAGUES[tm.lg].icon, name: `${tm.name} arrive`, x: at.x, y: at.y, r: 2.6, boost: .05, ann: G.t, done: G.t, announced: true, opened: true, hood: '', prob: 1, lobby: 0 }); PROJ_IDX = null;
}
function playSeason(lg) {
  const L = LEAGUES[lg]; const year = START_YEAR + Math.floor(G.t / 12) + L.seasonShift; if (year < START_YEAR) return;
  const real = CHAMPS[lg][year]; if (real === null) { if (G.teams.some(t => t.lg === lg && t.owner === 0)) news(`🚫 No ${year} ${L.final} — the season was lost to a lockout.`, 'bad'); return; }
  const mine = G.teams.filter(t => t.lg === lg && t.owner === 0);
  let champ = null;
  for (const tm of mine) {
    const games = L.games + (lg === 'nfl' && year >= 2021 ? 1 : 0); const wp = clamp(.5 + (tm.str - .5) * .9 + (R() - .5) * .16, .12, .88); const w = Math.round(games * wp);
    tm.rec = { year, w, l: games - w, po: wp > .56 };
    let odds = tm.rec.po ? .02 + Math.max(0, tm.str - .6) * .38 + (real === tm.id ? .4 : 0) : 0; if (R() < odds && !champ) champ = tm;
    if (!champ) news(`${L.icon} ${tm.name} finish ${w}-${games - w}${tm.rec.po ? ' — playoffs, but no title.' : '. Missed the playoffs.'}`, tm.rec.po ? 'info' : 'bad');
  }
  if (!champ && real && real !== 'x') { const tm = teamById(real); if (tm && tm.owner !== 0) champ = tm; }
  if (!champ && year > 2025) { const pool = G.teams.filter(t => t.lg === lg && t.owner !== 0); if (pool.length && R() < pool.length / lgSize(lg, G.t)) champ = pool[Math.floor(R() * pool.length)]; }
  if (!champ) return;
  champ.titles.push(year);
  if (champ.owner === 0) {
    G.st.titles = (G.st.titles || 0) + 1; G.trophies = G.trophies || [];
    const tro = { id: 'title_' + champ.id + year, title: true, name: champ.name, league: lg, final: L.final, year, city: champ.city || 'chi', day: G.day, t: G.t, stake: 1, mayor: champ.city ? mayorAt(champ.city, G.t) : 'the Mayor', sport: L.sport, c1: champ.c1, c2: champ.c2, owner: true };
    G.trophies.push(tro); career(`🏆 The ${champ.name} won the ${year} ${L.final}.`, 'gold');
    news(`🏆 CHAMPIONS! The ${champ.name} win the ${year} ${L.final}. Parade down the main drag — and the franchise just got more valuable.`, 'gold', champ.city);
    typeof BUS !== 'undefined' && BUS.emit({ type: 'ribbon', tro });
  } else if (champ.city && isUnlockedCity(champ.city)) news(`🏆 The ${champ.name} win the ${year} ${L.final}. ${CITY[champ.city].name} is partying.`, 'good', champ.city);
}

/* ---------- player actions ---------- */
function doBuyTeam(id) {
  const s = G.teamSale.find(x => x.id === id); const tm = teamById(id); if (!s || !tm || tm.owner === 0) return { ok: false, msg: 'Not for sale anymore.' };
  if (s.price > G.cash[0]) return { ok: false, msg: `You need ${fmt(s.price)} in cash — leagues cap team debt.` };
  G.cash[0] -= s.price; led('constr', s.price); tm.owner = 0; tm.paid = s.price; tm.bought = G.t; G.teamSale = G.teamSale.filter(x => x !== s);
  const hp = tm.vp != null ? G.props[tm.vp] : null; if (hp && venueOwner(hp)[0] === 'team' && hp.owner !== 0) { transferVenue(hp, 0); news(`🔑 ${hp.st.name} comes with the team — the ballpark is yours.`, 'gold', hp.c); }
  G.st.teams = (G.st.teams || 0) + 1; career(`Bought the ${tm.name} for ${fmt(s.price)}.`, 'gold');
  news(`🔑 You now own the ${tm.name}. Set the payroll, chase a title — or move them.`, 'gold', tm.city); afterAction(); return { ok: true };
}
function doSellTeam(id) {
  const tm = teamById(id); if (!tm || tm.owner !== 0) return { ok: false }; const v = Math.round(teamValue(tm) * .97);
  G.cash[0] += v; led('sales', v); tm.owner = -1; tm.reloc = null;
  const hp = tm.vp != null ? G.props[tm.vp] : null; if (hp && hp.owner === 0 && VENUE_OWNER[hp.st.vid || hp.st.name] && VENUE_OWNER[hp.st.vid || hp.st.name][0] === 'team' && !hp.st.builtByYou) { const bv = Math.round(value(hp)); G.cash[0] += bv; led('sales', bv); transferVenue(hp, -1); } news(`🤝 You sold the ${tm.name} for ${fmt(v)}.`, 'gold'); afterAction(); return { ok: true };
}
function doSetPayroll(id, pay) { const tm = teamById(id); if (!tm || tm.owner !== 0 || !PAYROLL[pay]) return { ok: false }; tm.pay = pay; afterAction(); return { ok: true }; }
function relocTargets(tm) {   // venues you could move to: matching sport, no team from this league there
  const out = [];
  for (const p of venueProps()) {
    if (p.c === tm.city && tm.vp === p.id) continue; if (!isUnlockedCity(p.c) || !sportOk(tm.lg, p)) continue;
    if (venueHosts(p).some(t => t.lg === tm.lg && t !== tm)) continue;
    out.push({ p, own: p.owner === 0, city: p.c, mkt: MKT[p.c] || 1 });
  }
  return out.sort((a, b) => (b.own - a.own) || (b.mkt - a.mkt));
}
function relocOdds(tm, p) { if (tm.city === p.c) return p.owner === 0 ? .97 : .9;
  const sameLg = teamsIn(p.c).filter(t => t.lg === tm.lg).length; return clamp(.5 + share(0, p.c) * 1.2 + G.rank * .02 + (p.owner === 0 ? .15 : 0) - sameLg * .12, .1, .92); }
function relocFee(tm, p) { return Math.round(teamValue(tm) * (p && p.c === tm.city ? .02 : .12)) + (p && needsConvert(tm, p) ? convertCost(p) : 0); }
function doRelocate(id, pid) {
  const tm = teamById(id); const p = G.props[pid]; if (!tm || tm.owner !== 0 || !p) return { ok: false }; if (tm.reloc) return { ok: false, msg: 'Already moving.' };
  const fee = relocFee(tm, p); if (fee > G.cash[0]) return { ok: false, msg: `The move costs ${fmt(fee)}.` };
  G.cash[0] -= fee; led('other', -fee);
  if (R() > relocOdds(tm, p)) { news(`🚫 The ${LEAGUES[tm.lg].name} owners voted down your move to ${CITY[p.c].name}. Half the fee is refunded.`, 'bad'); G.cash[0] += fee / 2; afterAction(); return { ok: true, denied: true }; }
  const same = p.c === tm.city; tm.reloc = { t: G.t + (same ? 1 : 3), pid, city: p.c, convert: needsConvert(tm, p) }; if (!same) G.st.relocs = (G.st.relocs || 0) + 1;
  news(`✅ Approved: the ${tm.name} move ${same ? 'across town ' : ''}to ${p.st.name}${tm.reloc.convert ? ' (converted for ' + LEAGUES[tm.lg].name + ' play)' : ''} — ${same ? 'next month' : 'in 3 months'}.`, 'gold', p.c);
  afterAction(); return { ok: true };
}
function finishRelocation(tm) {
  const r = tm.reloc; tm.reloc = null; const p = G.props[r.pid]; if (!p || p.type !== 'stadium') return;
  const moving = tm.city !== r.city;
  if (moving) departTeam(tm, CITY[r.city].name); else { const vp = tm.vp != null ? G.props[tm.vp] : null; if (vp) dropHome(vp, tm.nick); }
  if (r.convert && p.owner === 0) { p.st.sport = LEAGUES[tm.lg].sport; if (p.st.sport === 'arena' && p.st.design) p.st.design.roof = 'dome'; p._sk = null; typeof CityView !== 'undefined' && (CityView.dirty = true); }
  tm.city = r.city; tm.vp = p.id; tm.fixed = true; tm.newBuilding = true; addHome(p, tm.nick);
  if (moving) tm.name = `${CITY[r.city].name} ${tm.nick}`;
  arriveBoost(tm); career(`Moved the ${tm.name} into ${p.st.name}.`, 'gold');
  news(`🚚 Welcome home: the ${tm.name} play their first game at ${p.st.name}. ${moving ? 'The whole neighborhood is buzzing.' : ''}`, 'gold', r.city);
  typeof BUS !== 'undefined' && BUS.emit({ type: 'toast', text: `🚚 The ${tm.name} moved in`, kind: 'gold' });
}
function doRenameTeam(id, nick, c1, c2) { const tm = teamById(id); if (!tm || tm.owner !== 0 || !nick) return { ok: false }; const vp = tm.vp != null ? G.props[tm.vp] : null; if (vp) dropHome(vp, tm.nick);
  tm.nick = nick.trim().slice(0, 18); tm.name = `${tm.city ? CITY[tm.city].name : ''} ${tm.nick}`.trim(); if (c1) tm.c1 = c1; if (c2) tm.c2 = c2; if (vp) addHome(vp, tm.nick); afterAction(); return { ok: true }; }

/* ---------- expansion bids ---------- */
function announceExpansion(ev) {
  const [, , spec, ann, fee] = ev; if (G.expBids.some(b => b.spec && b.spec[0] === spec[0])) return;
  G.expBids.push({ id: 'x_' + spec[0], spec, fee, lg: spec[1], city: spec[2], decide: Math.min(ymT(ev[0]) - 1, G.t + 9), resolved: false, bid: null });
  if (isUnlockedCity(spec[2])) news(`📣 The ${LEAGUES[spec[1]].name} is awarding an expansion team to ${CITY[spec[2]].name} — ${fmt(fee)} franchise fee. Ownership groups can bid now.`, 'gold', spec[2]);
}
function expOdds(b, prem) { return clamp(.18 + share(0, b.city || 'chi') * 1.3 + G.rank * .03 + prem * 1.2 + (G.st.ribbons || 0) * .03, .05, .85); }
function doExpBid(id, prem, pid) {
  const b = G.expBids.find(x => x.id === id); if (!b || b.resolved || b.bid) return { ok: false, msg: 'Closed.' };
  const pay = Math.round(b.fee * (1 + prem)); if (pay > G.cash[0]) return { ok: false, msg: `You need ${fmt(pay)} in escrow.` };
  G.cash[0] -= pay; led('constr', pay); b.bid = { pay, odds: clamp(expOdds(b, prem) + (pid != null ? .08 : 0), .05, .9) }; if (pid != null) b.pid = pid; news(`📨 You bid ${fmt(pay)} for the ${b.spec[3]} expansion franchise.`, 'gold'); afterAction(); return { ok: true };
}
function resolveExpBid(b) {
  b.resolved = true; if (!b.bid) return;
  if (R() < b.bid.odds) { const tm = teamFromSpec(b.spec); tm.owner = 0; tm.paid = b.bid.pay; tm.bought = G.t; tm.str = .3 + R() * .1; G.teams.push(tm);
    const own = b.pid != null ? G.props[b.pid] : null;
    if (own && own.type === 'stadium' && own.owner === 0) { if (needsConvert(tm, own)) { own.st.sport = LEAGUES[tm.lg].sport; if (own.st.sport === 'arena' && own.st.design) own.st.design.roof = 'dome'; own._sk = null; } tm.vp = own.id; tm.fixed = true; addHome(own, tm.nick); } else resolveVenue(tm);
    arriveBoost(tm);
    G.st.teams = (G.st.teams || 0) + 1; G.st.expand = (G.st.expand || 0) + 1; career(`Awarded the ${tm.name} expansion franchise.`, 'gold');
    news(`🎉 AWARDED: you're the founding owner of the ${tm.name}!`, 'gold', tm.city); typeof BUS !== 'undefined' && BUS.emit({ type: 'toast', text: `🎉 You own the ${tm.name}!`, kind: 'gold' }); }
  else { G.cash[0] += b.bid.pay; led('constr', -b.bid.pay); news(`📭 Another ownership group won the ${b.spec[3]} franchise. Escrow refunded.`, 'bad'); }
}
/* open expansions: you choose the city + stadium + name */
function openExpTargets(lg) {
  return venueProps().filter(p => isUnlockedCity(p.c) && sportOk(lg, p) && !venueHosts(p).some(t => t.lg === lg) && teamsIn(p.c).filter(t => t.lg === lg).length < 2);
}
function doOpenExpBid(i, pid, nick, c1, c2, prem) {
  const x = G.openExp[i]; const p = G.props[pid]; if (!x || x.done || G.t < x.ann || !p) return { ok: false, msg: 'Not open.' };
  if ((G.expBids || []).some(b => b.open === i)) return { ok: false, msg: 'You already have a bid in.' };
  const pay = Math.round(x.fee * (1 + prem)); if (pay > G.cash[0]) return { ok: false, msg: `You need ${fmt(pay)} in escrow.` };
  G.cash[0] -= pay; led('constr', pay);
  const id = 'exp_' + nick.toLowerCase().replace(/\W+/g, '') + '_' + x.t;
  G.expBids.push({ id, open: i, spec: [id, x.lg, p.c, `${CITY[p.c].name} ${nick}`, nick, c1, c2, x.fee / 1e6 / lgGrowth(x.lg, x.t)], pid, fee: x.fee, lg: x.lg, city: p.c, decide: x.t, resolved: false, bid: { pay, odds: clamp(expOdds({ city: p.c }, prem) + (p.owner === 0 ? .12 : 0) + (MKT[p.c] || 1) * .05, .05, .9) } });
  news(`📨 Bid in: the ${CITY[p.c].name} ${nick} at ${p.st.name}. The ${LEAGUES[x.lg].name} decides ${MON3[x.t % 12]} ${START_YEAR + Math.floor(x.t / 12)}.`, 'gold', p.c); afterAction(); return { ok: true };
}
function resolveOpenExpansion(x) {
  x.done = true; const i = G.openExp.indexOf(x); let filled = 0;
  const mine = (G.expBids || []).find(b => b.open === i && !b.resolved);
  if (mine) { resolveExpBid(mine); const tm = teamById(mine.spec[0]); if (tm) { tm.vp = mine.pid; tm.fixed = true; addHome(G.props[mine.pid], tm.nick); filled++; } }
  const want = ['sea', 'lv', 'nsh', 'aus', 'sd', 'phx'].filter(c => !teamsIn(c).some(t => t.lg === x.lg));
  while (filled < x.n && want.length) { const c = want.shift(); const tm = teamFromSpec([`ai_${x.lg}_${c}_${x.t}`, x.lg, c, `${CITY[c].name} ${['Founders', 'Lightning', 'Monarchs', 'Pioneers', 'Outlaws'][Math.floor(R() * 5)]}`, '', '#20324a', '#e8b923', x.fee / 1e6 / lgGrowth(x.lg, x.t)]);
    tm.nick = tm.name.split(' ').slice(-1)[0]; G.teams.push(tm); const v = openExpTargets(x.lg).find(p => p.c === c); if (v) { tm.vp = v.id; tm.fixed = true; addHome(v, tm.nick); } arriveBoost(tm); filled++;
    if (isUnlockedCity(c)) news(`🎉 The ${LEAGUES[x.lg].name} expands to ${CITY[c].name}: meet the ${tm.name}.`, 'gold', c); }
  x.filled = filled;
}
function leaseRent(tm) { const p = tm.vp != null ? G.props[tm.vp] : null; if (!p || p.owner === 0 || !p.st) return 0; const k = venueOwner(p)[0]; if (k === 'team') return 0; return stadiumCost(p.c, p.st.seats) * (k === 'private' ? .018 : .01) / 12; }
function teamOwnsBuilding(tm) { const p = tm.vp != null ? G.props[tm.vp] : null; return !!p && venueOwner(p)[0] === 'team'; }
function transferVenue(p, to) {
  // a venue that comes with the team is booked at its value (it's part of what you paid for the club)
  for (const q of complexOf(p).slice(1)) { q.owner = to; q.landmark = to < 0; q.basis = to === 0 ? Math.round(value(q)) : 0; q.inv = 0; q.out = 0; q.bought = G.t; q.forSale = false; q.loan = null; q.deal = null; }
  Object.assign(p, { owner: to, landmark: to < 0, basis: to === 0 ? Math.round(value(p)) : 0, bought: G.t, inv: 0, out: 0, forSale: false }); p._sk = null;
}
function districtCount(tm) { const p = tm.vp != null ? G.props[tm.vp] : null; if (!p) return 0; return G.props.filter(q => q.owner === 0 && q.c === p.c && q.merged == null && q.type !== 'stadium' && q.type !== 'parking' && Math.hypot(q.x - p.x + .5, q.y - p.y + .5) <= 3.2).length; }
function teamsValue() { let v = 0; for (const tm of G.teams || []) if (tm.owner === 0) v += teamValue(tm); return v; }

/* ---------- fun owner moves (once per year each) ---------- */
const FIRST = ['Marcus', 'Tyrell', 'Jake', 'Luka', 'Andre', 'Cole', 'Mateo', 'Devin', 'Bryce', 'Jalen', 'Nikolai', 'Hector', 'Trey', 'Kenji', 'Darius', 'Owen'];
const LAST = ['Hale', 'Brooks', 'Okafor', 'Vance', 'Castillo', 'Whitaker', 'Moreau', 'Sutton', 'Reyes', 'Kowalski', 'Price', 'Abernathy', 'Lindqvist', 'Carver', 'Mendez', 'Rhodes'];
const TEAM_MOVES = {
  star: { n: '✍️ Sign a superstar', cost: .045, str: .1, d: 'Big free-agent splash. Roster jumps, fans flood in.' },
  coach: { n: '📋 Hire a star coach', cost: .012, str: .045, d: 'A proven winner on the sideline.' },
  deadline: { n: '🔁 Trade-deadline deal', cost: .015, str: .035, d: 'Rent a veteran for the playoff push.' },
};
function teamMoveCost(tm, k) { return Math.round(teamValue(tm) * TEAM_MOVES[k].cost); }
function doTeamMove(id, k) {
  const tm = teamById(id); const M = TEAM_MOVES[k]; if (!tm || tm.owner !== 0 || !M) return { ok: false };
  const yr = Math.floor(G.t / 12); tm.moves = tm.moves || {}; if (tm.moves[k] === yr) return { ok: false, msg: 'Already done this year.' };
  const c = teamMoveCost(tm, k); if (c > G.cash[0]) return { ok: false, msg: `That costs ${fmt(c)}.` };
  G.cash[0] -= c; led('other', -c); tm.moves[k] = yr; tm.str = clamp(tm.str + M.str, .15, .97);
  const who = FIRST[Math.floor(R() * FIRST.length)] + ' ' + LAST[Math.floor(R() * LAST.length)];
  news(k === 'star' ? `✍️ The ${tm.name} sign superstar ${who} (${fmt(c)}). Season tickets are flying.` : k === 'coach' ? `📋 The ${tm.name} hire ${who} as head coach.` : `🔁 The ${tm.name} trade for veteran ${who} at the deadline.`, 'gold', tm.city);
  afterAction(); return { ok: true };
}
