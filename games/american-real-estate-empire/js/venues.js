'use strict';
/* ============================================================
   REAL VENUES ON THE REAL TIMELINE
   - Venues open on their real dates (announcement → construction → ribbon cutting)
   - Naming-rights changes happen on their real dates (Enron Field → Minute Maid → Daikin)
   - Old venues retire on their real dates and their sites go on the market
   - When a venue is announced you can bid to be a development partner (luck + clout + cash)
   - Partners design it (roof, facade, board, suites, signature feature), earn a share of
     its income for life, and cut the ribbon with the real mayor of the day — and get a trophy.
   Loaded after engine.js.
   ============================================================ */

/* [year, month] dates; eras: [y, m, 'Name'] or [y, m, { name, sport, seats, home, c1, c2 }]
   cost = real reported construction cost (nominal $) */
const VTL = {
  'Wrigley Field': { open: [1914, 4] },
  'Rate Field': { open: [1991, 4], eras: [[1991, 4, 'Comiskey Park'], [2003, 1, 'U.S. Cellular Field'], [2016, 11, 'Guaranteed Rate Field'], [2024, 10, 'Rate Field']] },
  'Soldier Field': { open: [1924, 10] },
  'United Center': { open: [1994, 8] },
  'Madison Square Garden': { open: [1968, 2] },
  'Citi Field': { ann: [2006, 6], open: [2009, 4], cost: 850e6 },
  'Barclays Center': { ann: [2009, 12], open: [2012, 9], cost: 1.0e9 },
  'Dodger Stadium': { open: [1962, 4] },
  'LA Memorial Coliseum': { open: [1923, 5] },
  'Crypto.com Arena': { ann: [1997, 3], open: [1999, 10], cost: 375e6, eras: [[1999, 10, 'Staples Center'], [2021, 12, 'Crypto.com Arena']] },
  'Fenway Park': { open: [1912, 4] },
  'TD Garden': { ann: [1993, 4], open: [1995, 9], cost: 160e6, eras: [[1995, 9, 'FleetCenter'], [2005, 3, 'TD Banknorth Garden'], [2009, 7, 'TD Garden']] },
  'Citizens Bank Park': { ann: [2001, 6], open: [2004, 4], cost: 458e6 },
  'Lincoln Financial Field': { ann: [2000, 12], open: [2003, 8], cost: 512e6 },
  'Xfinity Mobile Arena': { ann: [1994, 9], open: [1996, 8], cost: 210e6, eras: [[1996, 8, 'CoreStates Center'], [1998, 8, 'First Union Center'], [2003, 6, 'Wachovia Center'], [2010, 7, 'Wells Fargo Center'], [2025, 8, 'Xfinity Mobile Arena']] },
  'Oracle Park': { ann: [1996, 3], open: [2000, 4], cost: 357e6, eras: [[2000, 4, 'Pacific Bell Park'], [2004, 1, 'SBC Park'], [2006, 3, 'AT&T Park'], [2019, 1, 'Oracle Park']] },
  'Chase Center': { ann: [2016, 1], open: [2019, 9], cost: 1.4e9 },
  'T-Mobile Park': { ann: [1996, 9], open: [1999, 7], cost: 517e6, eras: [[1999, 7, 'Safeco Field'], [2019, 1, 'T-Mobile Park']] },
  'Lumen Field': { ann: [1997, 6], open: [2002, 7], cost: 430e6, eras: [[2002, 7, 'Seahawks Stadium'], [2004, 6, 'Qwest Field'], [2011, 6, 'CenturyLink Field'], [2020, 11, 'Lumen Field']] },
  'American Airlines Center': { ann: [1998, 1], open: [2001, 7], cost: 420e6 },
  'Cotton Bowl': { open: [1930, 10] },
  'Daikin Park': { ann: [1996, 11], open: [2000, 3], cost: 250e6, eras: [[2000, 3, 'Enron Field'], [2002, 6, 'Minute Maid Park'], [2025, 1, 'Daikin Park']] },
  'NRG Stadium': { ann: [1999, 10], open: [2002, 8], cost: 352e6, eras: [[2002, 8, 'Reliant Stadium'], [2014, 3, 'NRG Stadium']] },
  'Toyota Center': { ann: [2001, 1], open: [2003, 10], cost: 235e6 },
  'Mercedes-Benz Stadium': { ann: [2013, 3], open: [2017, 8], cost: 1.6e9 },
  'State Farm Arena': { ann: [1997, 1], open: [1999, 9], cost: 213e6, eras: [[1999, 9, 'Philips Arena'], [2018, 6, 'State Farm Arena']] },
  'Center Parc Stadium': { ann: [1993, 9], open: [1996, 7], cost: 209e6, eras: [
    [1996, 7, { name: 'Centennial Olympic Stadium', sport: 'soccer', seats: 85, home: '1996 Summer Olympics', c1: '#1f4e9c', c2: '#e8b923' }],
    [1997, 3, { name: 'Turner Field', sport: 'baseball', seats: 49, home: 'Braves', c1: '#13274f', c2: '#ce1141' }],
    [2017, 8, { name: 'Georgia State Stadium', sport: 'football', seats: 25, home: 'Georgia State Panthers', c1: '#0039a6', c2: '#cc0000' }],
    [2020, 1, 'Center Parc Stadium']] },
  'Coors Field': { ann: [1991, 1], open: [1995, 4], cost: 215e6 },
  'Empower Field at Mile High': { ann: [1998, 11], open: [2001, 9], cost: 400e6, eras: [[2001, 9, 'Invesco Field at Mile High'], [2011, 5, 'Sports Authority Field at Mile High'], [2018, 8, 'Broncos Stadium at Mile High'], [2019, 9, 'Empower Field at Mile High']] },
  'Ball Arena': { ann: [1997, 1], open: [1999, 10], cost: 187e6, eras: [[1999, 10, 'Pepsi Center'], [2020, 10, 'Ball Arena']] },
  'Kaseya Center': { ann: [1996, 9], open: [1999, 12], cost: 213e6, eras: [[1999, 12, 'American Airlines Arena'], [2021, 6, 'FTX Arena'], [2023, 4, 'Kaseya Center']] },
  'loanDepot park': { ann: [2009, 3], open: [2012, 4], cost: 634e6, eras: [[2012, 4, 'Marlins Park'], [2021, 4, 'loanDepot park']] },
  'Chase Field': { ann: [1995, 3], open: [1998, 3], cost: 354e6, eras: [[1998, 3, 'Bank One Ballpark'], [2005, 9, 'Chase Field']] },
  'Mortgage Matchup Center': { open: [1992, 6], eras: [[1992, 6, 'America West Arena'], [2006, 1, 'US Airways Center'], [2015, 1, 'Talking Stick Resort Arena'], [2020, 7, 'Phoenix Suns Arena'], [2021, 7, 'Footprint Center'], [2025, 2, 'PHX Arena'], [2025, 10, 'Mortgage Matchup Center']] },
  'Petco Park': { ann: [1998, 11], open: [2004, 4], cost: 450e6 },
  'Nissan Stadium': { ann: [1995, 11], open: [1999, 8], cost: 292e6, retire: [2027, 6], eras: [[1999, 8, 'Adelphia Coliseum'], [2002, 8, 'The Coliseum'], [2006, 6, 'LP Field'], [2015, 6, 'Nissan Stadium']] },
  'New Nissan Stadium': { ann: [2023, 2], open: [2027, 3], cost: 2.1e9 },
  'Bridgestone Arena': { ann: [1994, 1], open: [1996, 12], cost: 144e6, eras: [[1996, 12, 'Nashville Arena'], [1999, 10, 'Gaylord Entertainment Center'], [2007, 11, 'Sommet Center'], [2010, 2, 'Bridgestone Arena']] },
  'Allegiant Stadium': { ann: [2017, 3], open: [2020, 7], cost: 1.9e9 },
  'T-Mobile Arena': { ann: [2014, 5], open: [2016, 4], cost: 375e6 },
  'Darrell K Royal–Texas Memorial Stadium': { open: [1924, 11], eras: [[1924, 11, 'Texas Memorial Stadium'], [1996, 11, 'Darrell K Royal–Texas Memorial Stadium']] },
  'Moody Center': { ann: [2018, 12], open: [2022, 4], cost: 375e6 },
  'Nationals Park': { ann: [2005, 12], open: [2008, 3], cost: 693e6 },
  'Capital One Arena': { ann: [1995, 10], open: [1997, 12], cost: 260e6, eras: [[1997, 12, 'MCI Center'], [2006, 1, 'Verizon Center'], [2017, 8, 'Capital One Arena']] },
  // standing in 1995, demolished later — their sites hit the market
  'Boston Garden': { open: [1928, 11], retire: [1995, 10] },
  'Veterans Stadium': { open: [1971, 4], retire: [2004, 3] },
  'The Spectrum': { open: [1967, 9], retire: [2009, 11] },
  'Kingdome': { open: [1976, 3], retire: [2000, 3] },
  'Mile High Stadium': { open: [1948, 9], retire: [2002, 1] },
  'McNichols Arena': { open: [1975, 8], retire: [1999, 11] },
  'Georgia Dome': { open: [1992, 8], retire: [2017, 11] },
  'The Omni': { open: [1972, 10], retire: [1997, 7] },
  'Shea Stadium': { open: [1964, 4], retire: [2009, 2] },
  'Reunion Arena': { open: [1980, 4], retire: [2009, 11] },
  'Miami Arena': { open: [1988, 7], retire: [2008, 7] },
};
const OLD_VENUES = {
  bos: [['arena', 20, 10, 'Boston Garden', 15, '#007a33', '#f2f2f2', 'Celtics · Bruins']],
  phl: [['football', 22, 26, 'Veterans Stadium', 62, '#e81828', '#004c54', 'Phillies · Eagles'], ['arena', 18, 27, 'The Spectrum', 18, '#006bb6', '#f74902', '76ers · Flyers']],
  sea: [['football', 13, 17, 'Kingdome', 66, '#0c2c56', '#69be28', 'Seahawks · Mariners']],
  den: [['football', 10, 14, 'Mile High Stadium', 76, '#fb4f14', '#002244', 'Broncos'], ['arena', 11, 16, 'McNichols Arena', 17, '#0e2240', '#fec524', 'Nuggets · Avalanche']],
  atl: [['football', 12, 16, 'Georgia Dome', 71, '#a71930', '#111111', 'Falcons'], ['arena', 15, 18, 'The Omni', 16, '#e03a3e', '#c1d32f', 'Hawks']],
  ny:  [['baseball', 25, 6, 'Shea Stadium', 57, '#002d72', '#ff5910', 'Mets']],
  dal: [['arena', 13, 15, 'Reunion Arena', 18, '#00538c', '#006847', 'Mavericks · Stars']],
  mia: [['arena', 15, 10, 'Miami Arena', 15, '#98002e', '#c8102e', 'Heat · Panthers']],
  nsh: [['football', 19, 16, 'New Nissan Stadium', 60, '#0c2340', '#4b92db', 'Titans']],
};
Object.assign(VENUE_ADDR, {
  'Boston Garden': ['150 Causeway St', 'West End'], 'Veterans Stadium': ['3501 S Broad St', 'South Philadelphia'], 'The Spectrum': ['3601 S Broad St', 'South Philadelphia'],
  'Kingdome': ['201 S King St', 'Pioneer Square'], 'Mile High Stadium': ['1900 Eliot St', 'Sun Valley'], 'McNichols Arena': ['1635 Clay St', 'Sun Valley'],
  'Georgia Dome': ['1 Georgia Dome Dr NW', 'Vine City'], 'The Omni': ['100 Techwood Dr NW', 'Downtown'], 'Shea Stadium': ['123-01 Roosevelt Ave', 'Flushing'],
  'Reunion Arena': ['777 Sports St', 'Reunion District'], 'Miami Arena': ['701 Arena Blvd', 'Overtown'], 'New Nissan Stadium': ['1 Titans Way', 'East Bank'],
});

/* the real architecture of each venue → its default design */
const VDESIGN = {
  'Wrigley Field': { facade: 'brick', board: 'manual', feature: 'ivy', suites: 'standard' }, 'Fenway Park': { facade: 'brick', board: 'manual', feature: 'monster', suites: 'standard' },
  'Rate Field': { facade: 'steel', board: 'mega' }, 'Soldier Field': { facade: 'stone', feature: 'columns', roof: 'canopy', suites: 'luxury' }, 'Citi Field': { facade: 'brick', board: 'mega', suites: 'luxury' },
  'Dodger Stadium': { facade: 'stone' }, 'LA Memorial Coliseum': { facade: 'stone', feature: 'columns' }, 'Citizens Bank Park': { facade: 'brick', board: 'mega', feature: 'marquee', suites: 'club' },
  'Lincoln Financial Field': { facade: 'steel', board: 'mega', roof: 'canopy', suites: 'luxury' }, 'Oracle Park': { facade: 'brick', board: 'mega', feature: 'sculpture', suites: 'club' },
  'T-Mobile Park': { facade: 'brick', roof: 'retractable', board: 'mega', suites: 'club' }, 'Lumen Field': { facade: 'steel', roof: 'canopy', board: 'mega', suites: 'luxury' },
  'Cotton Bowl': { facade: 'stone' }, 'Daikin Park': { facade: 'brick', roof: 'retractable', feature: 'marquee', suites: 'club' }, 'NRG Stadium': { facade: 'steel', roof: 'retractable', board: 'mega', suites: 'luxury' },
  'Mercedes-Benz Stadium': { facade: 'glass', roof: 'retractable', board: 'halo', suites: 'luxury' }, 'Center Parc Stadium': { facade: 'steel' }, 'Coors Field': { facade: 'brick', board: 'mega', suites: 'club' },
  'Empower Field at Mile High': { facade: 'steel', board: 'mega', suites: 'luxury' }, 'loanDepot park': { facade: 'glass', roof: 'retractable', feature: 'sculpture', suites: 'club' },
  'Chase Field': { facade: 'brick', roof: 'retractable', feature: 'pool', suites: 'club' }, 'Petco Park': { facade: 'stone', board: 'mega', suites: 'club' }, 'Nissan Stadium': { facade: 'steel', suites: 'luxury' },
  'New Nissan Stadium': { facade: 'glass', roof: 'dome', board: 'halo', suites: 'luxury' }, 'Allegiant Stadium': { facade: 'glass', roof: 'dome', board: 'mega', feature: 'marquee', suites: 'luxury' },
  'Darrell K Royal–Texas Memorial Stadium': { facade: 'stone', board: 'mega', suites: 'luxury' }, 'Nationals Park': { facade: 'glass', board: 'mega', suites: 'club' },
  'Veterans Stadium': { facade: 'steel' }, 'Kingdome': { facade: 'stone', roof: 'dome' }, 'Mile High Stadium': { facade: 'steel' }, 'Georgia Dome': { facade: 'steel', roof: 'dome', board: 'halo' }, 'Shea Stadium': { facade: 'steel' },
  'Madison Square Garden': { facade: 'stone', board: 'halo', suites: 'luxury' }, 'Barclays Center': { facade: 'steel', board: 'halo', suites: 'luxury' }, 'Chase Center': { facade: 'glass', board: 'halo', suites: 'luxury' },
};
const VOPTS = {
  roof:    [['open', 'Open air', 0, 0], ['canopy', 'Canopy roof', .08, .04], ['retractable', 'Retractable roof', .25, .14], ['dome', 'Fixed dome', .18, .10]],
  facade:  [['steel', 'Steel & truss', 0, .01], ['brick', 'Retro brick', .03, .05], ['stone', 'Limestone colonnade', .05, .03], ['glass', 'Glass curtain wall', .07, .04]],
  board:   [['classic', 'Classic scoreboard', 0, 0], ['manual', 'Hand-turned manual board', .005, .025], ['mega', 'Mega videoboard', .03, .04], ['halo', 'Center-hung halo board', .04, .05]],
  suites:  [['standard', 'Standard seating', 0, 0], ['club', 'Club level', .04, .07], ['luxury', 'Luxury suite ring', .08, .12]],
  feature: [['none', 'None', 0, 0], ['ivy', 'Ivy-covered walls', .005, .035], ['monster', 'Big green wall', .01, .03], ['columns', 'Peristyle colonnade', .02, .02], ['pool', 'Outfield pool', .01, .03], ['sculpture', 'Home-run sculpture', .01, .025], ['marquee', 'Neon marquee', .005, .03], ['clock', 'Retro clock tower', .01, .02]],
  field:   [['grass', 'Natural grass', 0, .01], ['turf', 'Artificial turf', -.01, 0], ['hybrid', 'Hybrid grass (pro-grade)', .01, .015]],
  glow:    [['none', 'Standard lighting', 0, 0], ['ribbon', 'LED ribbon boards', .02, .025], ['crown', 'Crown light ring', .03, .03]],
  plaza:   [['none', 'Just parking', 0, 0], ['fan', 'Fan plaza & trees', .02, .03], ['statue', 'Legends statue plaza', .015, .02], ['fountain', 'Fountain plaza', .02, .02], ['beer', 'Beer garden & rooftops', .02, .035]],
};
const VOPT_LABEL = { roof: 'Roof', facade: 'Facade', board: 'Scoreboard', suites: 'Premium seating', feature: 'Signature feature', field: 'Playing surface', glow: 'Exterior lighting', plaza: 'Outside the gates' };
function defaultDesign(vid, sport) {
  const d = Object.assign({ roof: sport === 'arena' ? 'dome' : 'open', facade: 'steel', board: sport === 'arena' ? 'halo' : 'classic', suites: 'club', feature: 'none', field: 'grass', glow: 'none', plaza: 'none' }, VDESIGN[vid] || {});
  if (sport === 'arena') d.roof = 'dome';
  return d;
}
function designMults(d) { let cost = 1, rev = 0; for (const k in VOPTS) { const o = VOPTS[k].find(x => x[0] === d[k]); if (o) { cost += o[2]; rev += o[3]; } } return { cost, rev }; }

/* real mayors: [year, month, name] — the mayor of the day cuts the ribbon */
const MAYORS = {
  chi: [[1989, 4, 'Richard M. Daley'], [2011, 5, 'Rahm Emanuel'], [2019, 5, 'Lori Lightfoot'], [2023, 5, 'Brandon Johnson']],
  ny:  [[1994, 1, 'Rudy Giuliani'], [2002, 1, 'Michael Bloomberg'], [2014, 1, 'Bill de Blasio'], [2022, 1, 'Eric Adams'], [2026, 1, 'Zohran Mamdani']],
  la:  [[1993, 7, 'Richard Riordan'], [2001, 7, 'James Hahn'], [2005, 7, 'Antonio Villaraigosa'], [2013, 7, 'Eric Garcetti'], [2022, 12, 'Karen Bass']],
  bos: [[1993, 7, 'Thomas Menino'], [2014, 1, 'Marty Walsh'], [2021, 3, 'Kim Janey'], [2021, 11, 'Michelle Wu']],
  phl: [[1992, 1, 'Ed Rendell'], [2000, 1, 'John Street'], [2008, 1, 'Michael Nutter'], [2016, 1, 'Jim Kenney'], [2024, 1, 'Cherelle Parker']],
  sf:  [[1992, 1, 'Frank Jordan'], [1996, 1, 'Willie Brown'], [2004, 1, 'Gavin Newsom'], [2011, 1, 'Ed Lee'], [2017, 12, 'Mark Farrell'], [2018, 7, 'London Breed'], [2025, 1, 'Daniel Lurie']],
  sea: [[1990, 1, 'Norm Rice'], [1998, 1, 'Paul Schell'], [2002, 1, 'Greg Nickels'], [2010, 1, 'Mike McGinn'], [2014, 1, 'Ed Murray'], [2017, 11, 'Jenny Durkan'], [2022, 1, 'Bruce Harrell'], [2026, 1, 'Katie Wilson']],
  dal: [[1991, 6, 'Steve Bartlett'], [1995, 6, 'Ron Kirk'], [2002, 2, 'Laura Miller'], [2007, 6, 'Tom Leppert'], [2011, 6, 'Mike Rawlings'], [2019, 6, 'Eric Johnson']],
  hou: [[1992, 1, 'Bob Lanier'], [1998, 1, 'Lee Brown'], [2004, 1, 'Bill White'], [2010, 1, 'Annise Parker'], [2016, 1, 'Sylvester Turner'], [2024, 1, 'John Whitmire']],
  atl: [[1994, 1, 'Bill Campbell'], [2002, 1, 'Shirley Franklin'], [2010, 1, 'Kasim Reed'], [2018, 1, 'Keisha Lance Bottoms'], [2022, 1, 'Andre Dickens']],
  den: [[1991, 7, 'Wellington Webb'], [2003, 7, 'John Hickenlooper'], [2011, 7, 'Michael Hancock'], [2023, 7, 'Mike Johnston']],
  mia: [[1996, 3, 'Joe Carollo'], [2001, 11, 'Manny Diaz'], [2009, 11, 'Tomás Regalado'], [2017, 11, 'Francis Suarez'], [2025, 12, 'Eileen Higgins']],
  phx: [[1994, 1, 'Skip Rimsza'], [2004, 1, 'Phil Gordon'], [2012, 1, 'Greg Stanton'], [2018, 6, 'Thelda Williams'], [2019, 3, 'Kate Gallego']],
  sd:  [[1992, 12, 'Susan Golding'], [2000, 12, 'Dick Murphy'], [2005, 12, 'Jerry Sanders'], [2012, 12, 'Bob Filner'], [2014, 3, 'Kevin Faulconer'], [2020, 12, 'Todd Gloria']],
  nsh: [[1991, 9, 'Phil Bredesen'], [1999, 9, 'Bill Purcell'], [2007, 9, 'Karl Dean'], [2015, 9, 'Megan Barry'], [2018, 3, 'David Briley'], [2019, 9, 'John Cooper'], [2023, 9, "Freddie O'Connell"]],
  lv:  [[1991, 6, 'Jan Jones'], [1999, 6, 'Oscar Goodman'], [2011, 7, 'Carolyn Goodman'], [2024, 12, 'Shelley Berkley']],
  aus: [[1991, 6, 'Bruce Todd'], [1997, 6, 'Kirk Watson'], [2001, 12, 'Gus Garcia'], [2003, 6, 'Will Wynn'], [2009, 6, 'Lee Leffingwell'], [2015, 1, 'Steve Adler'], [2023, 1, 'Kirk Watson']],
  dc:  [[1995, 1, 'Marion Barry'], [1999, 1, 'Anthony Williams'], [2007, 1, 'Adrian Fenty'], [2011, 1, 'Vincent Gray'], [2015, 1, 'Muriel Bowser']],
};
const ymT = ym => (ym[0] - START_YEAR) * 12 + (ym[1] - 1);
function mayorAt(c, t) { const L = MAYORS[c] || []; let m = null; for (const e of L) if (ymT(e) <= t) m = e[2]; return m || (L[0] && L[0][2]) || 'the Mayor'; }
function eraAt(vid, t) {
  const tl = VTL[vid]; const out = {}; if (!tl || !tl.eras) return out;
  for (const e of tl.eras) if (ymT(e) <= t) { if (typeof e[2] === 'string') out.name = e[2]; else Object.assign(out, e[2]); }
  if (!out.name) { const e0 = tl.eras[0]; if (typeof e0[2] === 'string') out.name = e0[2]; else Object.assign(out, e0[2]); }
  return out;
}
const theN = n => /^The /.test(n) ? n : 'the ' + n;
const SPORT_ICON = { baseball: '⚾', football: '🏈', soccer: '⚽', arena: '🏀' };

/* ---------- placement ---------- */
function venueSite(c, x, y) {
  const cands = G.props.filter(p => p.c === c && p.merged == null && !p.landmark && p.type !== 'stadium' && p.type !== 'monument' && !p.build && p.size !== 2 && Math.hypot(p.x - x, p.y - y) <= 6)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
  for (const p of cands) { if (inComplex(p)) continue; const sq = stadiumSite(p); if (sq && sq.every(q => !q.landmark && !inComplex(q))) return sq; }
  return null;
}
function venueSt(v, t) {
  const [sport, , , vid, seats, c1, c2, home] = v;
  const st = Object.assign({ name: vid, sport, seats, c1, c2, home, vid }, eraAt(vid, t));
  st.design = defaultDesign(vid, st.sport); return st;
}
function venueProject(c, v, f) {
  const vid = v[3]; const tl = VTL[vid] || {};
  return { id: 'v_' + vid.replace(/\W+/g, '_'), vid, c, k: 'stadium', icon: SPORT_ICON[v[0]] || '🏟', name: vid, x: f ? f.x : v[1], y: f ? f.y : v[2], r: 2.4, boost: .09,
    ann: tl.ann ? ymT(tl.ann) : -1, done: ymT(tl.open || [1990, 1]), announced: true, opened: true, hood: f ? hoodName(f) : CITY[c].hoods[0], prob: 1, lobby: 0, stadiumId: f ? f.id : null, venue: true, real: true,
    cost: tl.cost || 0, retire: tl.retire ? ymT(tl.retire) : null, spec: v };
}
function reserveSite(pr, sq, st, months) {
  for (const q of sq) {
    if (q.owner >= 0) { const pay = value(q) * 1.25; const bal = q.loan ? q.loan.bal : 0; G.cash[q.owner] += pay - bal;
      if (q.owner === 0) { led('sales', pay); led('prin', bal); G.st.domainWins = (G.st.domainWins || 0) + 1;
        news(`💰 Jackpot: the city bought ${addr(q)} for the ${pr.name} site — ${fmt(pay)} (125% of value) wired to you.`, 'gold', pr.c);
        typeof BUS !== 'undefined' && BUS.emit({ type: 'toast', text: `💰 Eminent domain payout: ${fmt(pay)} for the ${pr.name} site`, kind: 'gold' }); } }
    Object.assign(q, { owner: -1, landmark: true, loan: null, forSale: false, deal: null, leases: null, reno: null, merged: null, size: undefined, basis: 0 });
  }
  const f = sq[0];
  for (const q of sq.slice(1)) { q.type = 'parking'; q.units = unitsFor('parking', .5, q.c); q.cond = 100; q.tier = 0; q.occ = .7; q.stad = sq[0].id; }
  f.st = st; f.build = { type: 'stadium', units: st.seats, cost: 0, total: Math.max(1, months), m: 0 };
  pr.site = sq.map(q => q.id); pr.stadiumId = f.id; pr.x = f.x; pr.y = f.y; pr.hood = hoodName(f);
}
/* game start: everything standing in Jan 1995 is placed; everything later is scheduled on its real date */
function placeVenues() {
  const all = [];
  for (const c of CITIES) { for (const v of (OLD_VENUES[c.id] || [])) all.push({ c: c.id, v }); for (const v of (VENUES[c.id] || [])) all.push({ c: c.id, v }); }
  for (const o of all) o.tl = VTL[o.v[3]] || { open: [1990, 1] };
  for (const o of all.filter(o => ymT(o.tl.open) <= 0)) {
    const sq = venueSite(o.c, o.v[1], o.v[2]); if (!sq) continue;
    const f = makeStadium(sq, -1, venueSt(o.v, 0), { paid: true });
    const pr = venueProject(o.c, o.v, f); pr.site = sq.map(q => q.id); pr.name = f.st.name; G.projects.push(pr);
  }
  for (const o of all.filter(o => ymT(o.tl.open) > 0)) {
    const pr = venueProject(o.c, o.v, null); pr.opened = false; pr.announced = false; pr.ann = o.tl.ann ? ymT(o.tl.ann) : pr.done - 30;
    pr.name = venueSt(o.v, pr.done).name;
    pr.bidT = pr.ann + clamp(Math.round((pr.done - pr.ann) * .25), 2, 6);
    if (pr.ann <= 0) announceVenue(pr, true);
    G.projects.push(pr);
  }
  PROJ_IDX = null;
}
function announceVenue(pr, quiet) {
  const [, x, y] = pr.spec; const sq = venueSite(pr.c, x, y);
  pr.announced = true;
  if (!sq) { pr.canceled = true; return; }
  reserveSite(pr, sq, venueSt(pr.spec, pr.done), pr.done - Math.max(0, G.t));
  if (quiet || !isUnlockedCity(pr.c)) return;
  const canBid = G.t < pr.bidT;
  news(`${pr.icon} ${CITY[pr.c].name} announces the ${pr.name} (${pr.hood}) — ${fmt(pr.cost)} project, opens ${MON3[pr.done % 12]} ${START_YEAR + Math.floor(pr.done / 12)}.${canBid ? ' Development partner bids are open.' : ''}`, 'gold', pr.c);
  if (canBid && typeof BUS !== 'undefined') BUS.emit({ type: 'toast', text: `🏟 Bids open: be a development partner on the ${pr.name}`, kind: 'gold' });
}

/* ---------- partnership ---------- */
function bidOdds(pr, stake, prem) {
  return clamp(.16 + share(0, pr.c) * 1.4 + G.rank * .025 + prem * 1.1 + (G.staff.analyst ? .05 : 0) + (pr.lobbied || 0) * .05 - stake * .35 + (G.st.ribbons || 0) * .03, .04, .82);
}
function bidStatus(pr) {
  if (!pr.real || pr.canceled) return 'closed';
  if (pr.partner) return 'partner';
  if (pr.opened) return 'closed';
  if (pr.bid) return 'pending';
  if (pr.lost) return 'lost';
  if (!pr.announced) return 'soon';
  if (G.t >= pr.bidT) return 'closed';
  if (!isUnlockedCity(pr.c)) return 'locked';
  return 'open';
}
function doVenueBid(prid, stake, prem) {
  const pr = G.projects.find(x => x.id === prid); if (!pr || bidStatus(pr) !== 'open') return { ok: false, msg: 'Bidding is closed.' };
  stake = clamp(stake, .05, .4); prem = clamp(prem, 0, .3);
  const pay = Math.round(pr.cost * stake * (1 + prem));
  if (pay > G.cash[0]) return { ok: false, msg: `You need ${fmt(pay)} in cash (held in escrow, refunded if you lose).` };
  G.cash[0] -= pay; led('constr', pay);
  pr.bid = { stake, prem, pay, odds: bidOdds(pr, stake, prem) };
  news(`📨 You bid ${fmt(pay)} for a ${pct(stake, 0)} development stake in the ${pr.name}. Decision ${MON3[pr.bidT % 12]} ${START_YEAR + Math.floor(pr.bidT / 12)}.`, 'gold', pr.c);
  afterAction(); return { ok: true };
}
function doVenueBidLobby(prid) {
  const pr = G.projects.find(x => x.id === prid); if (!pr || !['open', 'pending'].includes(bidStatus(pr))) return { ok: false };
  const c = lobbyCost(pr) * 2; if (c > G.cash[0]) return { ok: false, msg: 'Not enough cash.' }; if ((pr.lobbied || 0) >= 3) return { ok: false, msg: 'Maxed out.' };
  G.cash[0] -= c; led('other', -c); pr.lobbied = (pr.lobbied || 0) + 1; if (pr.bid) pr.bid.odds = clamp(pr.bid.odds + .05, .04, .85);
  news(`🍷 You wined and dined the ${CITY[pr.c].name} selection committee (${fmt(c)}).`, 'info'); afterAction(); return { ok: true };
}
function resolveBid(pr) {
  const b = pr.bid; pr.bid = null;
  if (R() < b.odds) {
    pr.partner = { stake: b.stake, paid: b.pay, cpi0: G.cpi, ci0: G.ci[pr.c] || 1, inc: 0 };
    const f = G.props[pr.stadiumId]; pr.partner.design = Object.assign({}, (f && f.st && f.st.design) || defaultDesign(pr.vid, pr.spec[0]));
    news(`🏆 YOU WON: you're a ${pct(b.stake, 0)} development partner on the ${pr.name}! Design it before it opens.`, 'gold', pr.c);
    career(`Won a ${pct(b.stake, 0)} development stake in the ${pr.name}, ${CITY[pr.c].name}.`, 'gold');
    typeof BUS !== 'undefined' && BUS.emit({ type: 'bidwon', prid: pr.id });
  } else {
    pr.lost = true; G.cash[0] += b.pay; led('constr', -b.pay);
    const rv = RIVALS[Math.floor(R() * RIVALS.length)];
    news(`📭 The ${pr.name} partnership went to ${rv.firm}. Your ${fmt(b.pay)} escrow is refunded.`, 'bad', pr.c);
  }
}
function designCostDelta(pr, d) { const base = designMults(defaultDesign(pr.vid, pr.spec[0])).cost; return pr.cost * (designMults(d).cost - designMults(pr.partner.design).cost) * pr.partner.stake / base; }
function doVenueDesign(prid, d) {
  const pr = G.projects.find(x => x.id === prid); if (!pr || !pr.partner || pr.opened) return { ok: false, msg: 'Design is locked.' };
  if (pr.done - G.t < 2) return { ok: false, msg: 'Too late — the design is locked 2 months before opening.' };
  const delta = Math.round(designCostDelta(pr, d));
  if (delta > G.cash[0]) return { ok: false, msg: `Your share of the change is ${fmt(delta)}.` };
  G.cash[0] -= delta; led('constr', delta); pr.partner.paid += delta; pr.partner.design = Object.assign({}, d);
  const f = G.props[pr.stadiumId]; if (f && f.st) { f.st.design = Object.assign({}, d); f._sk = null; }
  typeof CityView !== 'undefined' && CityView.markDirty && CityView.markDirty();
  afterAction(); return { ok: true, delta };
}
function stakeValue(pr) {
  const P = pr.partner; if (!P) return 0;
  const m = designMults(P.design);
  const grow = pr.opened ? (G.cpi / P.cpi0) * Math.pow((G.ci[pr.c] || 1) / P.ci0, .6) * (1 + m.rev * .5) : 1;
  return P.paid * grow;
}
function stakeYield(pr) { return .055 * (1 + designMults(pr.partner.design).rev); }
function stakeIncome(pr) { return pr.opened && pr.partner ? stakeValue(pr) * stakeYield(pr) / 12 : 0; }
function stakesTotal() { let v = 0; for (const pr of G.projects || []) if (pr.partner) v += stakeValue(pr); return v; }
function doSellStake(prid) {
  const pr = G.projects.find(x => x.id === prid); if (!pr || !pr.partner) return { ok: false };
  const v = Math.round(stakeValue(pr) * .95); G.cash[0] += v; led('sales', v);
  news(`🤝 You sold your ${pct(pr.partner.stake, 0)} stake in the ${pr.name} for ${fmt(v)}.`, 'gold', pr.c);
  pr.partner = null; pr.soldStake = true; afterAction(); return { ok: true };
}

/* ---------- monthly ---------- */
function tickVenues() {
  G.trophies = G.trophies || [];
  for (const pr of (G.projects || []).slice()) {
    if (!pr.real || pr.canceled) continue;
    if (!pr.announced) {
      if (G.t === pr.ann - 8 && G.staff.analyst && isUnlockedCity(pr.c)) news(`🕵️ Your analyst hears ${CITY[pr.c].name} is about to green-light a new ${pr.spec[0] === 'arena' ? 'arena' : 'stadium'}. Land near the rumored site could spike.`, 'gold', pr.c);
      if (G.t >= pr.ann) announceVenue(pr);
      continue;
    }
    if (pr.bid && G.t >= pr.bidT) resolveBid(pr);
    if (!pr.opened && pr.stadiumId != null) { const f = G.props[pr.stadiumId]; if (f && f.build) { f.build.total = Math.max(1, pr.done - Math.max(0, pr.ann)); f.build.m = Math.min(f.build.total - 1, Math.max(0, G.t - Math.max(0, pr.ann))); } }
    if (!pr.opened && G.t >= pr.done) openVenue(pr);
    if (pr.opened && pr.partner) { const inc = stakeIncome(pr); G.cash[0] += inc; led('rent', inc); pr.partner.inc += inc; }
    if (pr.opened && pr.stadiumId != null) {
      const f = G.props[pr.stadiumId];
      if (f && f.st && f.type === 'stadium') { const e = eraAt(pr.vid, G.t);
        if (e.name && e.name !== f.st.name && !f.st.custom && f.owner !== 0) { const old = f.st.name; const sp0 = f.st.sport; Object.assign(f.st, e); f.units = f.st.seats;
          if (f.st.sport !== sp0) { f.st.design = defaultDesign(pr.vid, f.st.sport); pr.icon = SPORT_ICON[f.st.sport] || pr.icon; }
          f._sk = null; pr.name = e.name;
          if (isUnlockedCity(pr.c)) news(`🏷 Naming rights: ${old} is now ${e.name}${e.home ? ' — home of the ' + e.home : ''}.`, 'info', pr.c); } }
    }
    if (pr.retire != null && G.t >= pr.retire && pr.opened) retireVenue(pr);
  }
}
function openVenue(pr) {
  pr.opened = true; const sq = (pr.site || []).map(id => G.props[id]).filter(Boolean); if (!sq.length) return;
  const f = sq[0]; const st = Object.assign({}, f.st || venueSt(pr.spec, G.t), eraAt(pr.vid, G.t));
  if (pr.partner) st.design = Object.assign({}, pr.partner.design);
  makeStadium(sq, -1, st, { paid: true }); f.basis = 0; f._sk = null; pr.name = st.name;
  const mayor = mayorAt(pr.c, G.t);
  if (pr.partner) {
    G.st.ribbons = (G.st.ribbons || 0) + 1;
    const tro = { id: pr.id, name: st.name, vid: pr.vid, city: pr.c, day: G.day, t: G.t, stake: pr.partner.stake, mayor, sport: st.sport, c1: st.c1, c2: st.c2, home: st.home, seats: st.seats, design: st.design, cost: pr.cost };
    G.trophies.push(tro);
    career(`Cut the ribbon on the ${st.name} with Mayor ${mayor}.`, 'gold');
    typeof BUS !== 'undefined' && BUS.emit({ type: 'ribbon', tro });
  } else if (isUnlockedCity(pr.c)) news(`${pr.icon} Opening day: Mayor ${mayor} cuts the ribbon on the ${st.name}${st.home ? ' — home of the ' + st.home : ''}.`, 'good', pr.c);
  PROJ_IDX = null;
}
function retireVenue(pr) {
  const own = pr.stadiumId != null ? G.props[pr.stadiumId] : null;
  if (own && own.owner === 0) { pr.retire = null; news(`🏟 ${own.st.name} was due to be torn down — but you own it, so it stays.`, 'info', pr.c); return; }
  const sq = (pr.site || []).map(id => G.props[id]).filter(Boolean);
  const name = pr.name;
  for (const q of sq) Object.assign(q, { type: 'land', units: 0, owner: -1, landmark: false, st: null, build: null, cond: 100, tier: 0, occ: 0, forSale: false, _sk: null });
  pr.canceled = true; pr.retired = true; G.projects = G.projects.filter(x => x !== pr);
  for (const q of sq) listProp(q, R() < .5 ? 'bargain' : 'fair', .9 + R() * .15);
  if (isUnlockedCity(pr.c)) { news(`💥 ${theN(name).replace(/^the/, 'The')} has been demolished. The city is selling the ${sq.length}-lot site — a rare chance to build big.`, 'gold', pr.c);
    typeof BUS !== 'undefined' && BUS.emit({ type: 'toast', text: `💥 ${name} demolished — its site is for sale`, kind: 'gold' }); }
  PROJ_IDX = null;
}

/* who actually owns each building (simplified from real arrangements) */
const VENUE_OWNER = {
  'Wrigley Field': ['team', 'the Cubs'], 'Fenway Park': ['team', 'the Red Sox'], 'Dodger Stadium': ['team', 'the Dodgers'], 'United Center': ['team', 'the Bulls & Blackhawks owners'],
  'Chase Center': ['team', 'the Warriors'], 'Oracle Park': ['team', 'the Giants (on Port of SF land)'], 'Madison Square Garden': ['team', 'MSG (Knicks & Rangers owner)'], 'American Airlines Center': ['team', 'the Mavericks & Stars owners'],
  'Capital One Arena': ['team', 'Monumental Sports (Wizards & Capitals owner)'], 'Ball Arena': ['team', 'Kroenke Sports (Nuggets & Avalanche owner)'], 'Xfinity Mobile Arena': ['team', 'Comcast Spectacor (Flyers owner)'],
  'TD Garden': ['team', 'Delaware North (Bruins owner)'], 'The Spectrum': ['team', 'Spectacor'], 'Boston Garden': ['team', 'Delaware North'],
  'Crypto.com Arena': ['private', 'AEG'], 'T-Mobile Arena': ['private', 'MGM & AEG'], 'Barclays Center': ['private', 'Brooklyn Events Center'],
  'Rate Field': ['public', 'Illinois Sports Facilities Authority'], 'Soldier Field': ['public', 'Chicago Park District'], 'LA Memorial Coliseum': ['public', 'the State of California'],
  'Citi Field': ['public', 'City of New York (Mets lease)'], 'Citizens Bank Park': ['public', 'City of Philadelphia'], 'Lincoln Financial Field': ['public', 'City of Philadelphia'],
  'T-Mobile Park': ['public', 'Washington–King County Public Facilities District'], 'Lumen Field': ['public', 'Washington State Public Stadium Authority'],
  'Cotton Bowl': ['public', 'City of Dallas'], 'Daikin Park': ['public', 'Harris County–Houston Sports Authority'], 'NRG Stadium': ['public', 'Harris County'], 'Toyota Center': ['public', 'City of Houston'],
  'Mercedes-Benz Stadium': ['public', 'Georgia World Congress Center Authority'], 'State Farm Arena': ['public', 'City of Atlanta & Fulton County'], 'Center Parc Stadium': ['public', 'Georgia State University'],
  'Coors Field': ['public', 'Denver Metropolitan Major League Baseball Stadium District'], 'Empower Field at Mile High': ['public', 'Metropolitan Football Stadium District'],
  'Kaseya Center': ['public', 'Miami-Dade County'], 'loanDepot park': ['public', 'Miami-Dade County'], 'Chase Field': ['public', 'Maricopa County Stadium District'], 'Mortgage Matchup Center': ['public', 'City of Phoenix'],
  'Petco Park': ['public', 'City of San Diego'], 'Nissan Stadium': ['public', 'Metro Nashville'], 'New Nissan Stadium': ['public', 'Metro Nashville'], 'Bridgestone Arena': ['public', 'Metro Nashville'],
  'Allegiant Stadium': ['public', 'Las Vegas Stadium Authority'], 'Darrell K Royal–Texas Memorial Stadium': ['public', 'University of Texas'], 'Moody Center': ['public', 'University of Texas'],
  'Nationals Park': ['public', 'District of Columbia'],
};
function venueOwner(p) {
  if (!p || !p.st) return ['public', 'the city'];
  if (p.owner === 0) return ['you', 'you'];
  return VENUE_OWNER[p.st.vid || p.st.name] || ['public', `City of ${CITY[p.c].name}`];
}
