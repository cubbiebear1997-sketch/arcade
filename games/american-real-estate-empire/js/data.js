'use strict';
/* ============================================================
   AMERICAN REAL ESTATE EMPIRE — static game data
   ============================================================ */
const START_YEAR = 1995;
const N = 30;                       // city grid size (tiles)
const ROAD_LINES = [2, 7, 12, 17, 22, 27];  // road rows/cols
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MON3 = MONTHS.map(m => m.slice(0, 3));

/* ---------- Cities ---------- */
const FLAT = [1,1,1,1,1,1,1,1,1,1,1,1];
/* Grid: x runs west→east, y runs north→south. 30×30 tiles; roads every 5th row/col.
   hoods are a 3×3 grid in reading order: NW, N, NE / W, C, E / SW, S, SE.
   cols = north–south streets west→east · rows = east–west streets north→south. */
const CITIES = [
  { id:'chi', name:'Chicago', st:'IL', mult:1.00, stage:0, lat:41.88, lon:-87.63, center:[20,13], tz:'America/Chicago',
    g:[.010,.006], beta:1.0, hotel:1.0, season:[.72,.78,.88,1,1.1,1.22,1.28,1.22,1.1,1,.84,.78],
    hoods:['Logan Square','Lincoln Park','Lakeview','Wicker Park','The Loop','Streeterville','Pilsen','Bronzeville','Hyde Park'],
    cols:['Western Ave','Ashland Ave','Halsted St','Clark St','State St','Michigan Ave'], rows:['Lawrence Ave','Belmont Ave','North Ave','Madison St','Roosevelt Rd','Cermak Rd'] },
  { id:'nsh', name:'Nashville', st:'TN', mult:0.82, stage:1, lat:36.16, lon:-86.78, center:[12,15], tz:'America/Chicago',
    g:[.014,.052], beta:1.0, hotel:1.05, season:[.8,.85,.95,1.05,1.1,1.15,1.1,1.05,1,1.05,.95,.9],
    hoods:['Bordeaux','Germantown','Inglewood','Sylvan Park','Downtown','East Nashville','Belle Meade','12 South','Antioch'],
    cols:['White Bridge Rd','28th Ave','West End Ave','Broadway','Main St','Gallatin Ave'], rows:['Trinity Ln','Jefferson St','Charlotte Ave','Demonbreun St','Wedgewood Ave','Thompson Ln'] },
  { id:'phx', name:'Phoenix', st:'AZ', mult:0.84, stage:1, lat:33.45, lon:-112.07, desert:true, center:[14,16], tz:'America/Phoenix',
    g:[.022,.046], beta:1.65, hotel:1.0, season:[1.25,1.3,1.3,1.1,.85,.65,.6,.62,.75,.95,1.1,1.2],
    hoods:['Glendale','North Central','Paradise Valley','Maryvale','Downtown','Arcadia','Laveen','South Phoenix','Tempe'],
    cols:['43rd Ave','19th Ave','7th Ave','Central Ave','24th St','Scottsdale Rd'], rows:['Bell Rd','Glendale Ave','Camelback Rd','Indian School Rd','Van Buren St','Baseline Rd'] },
  { id:'lv', name:'Las Vegas', st:'NV', mult:0.90, stage:1, lat:36.17, lon:-115.14, desert:true, strip:17, center:[17,16], tz:'America/Los_Angeles',
    g:[.030,.040], beta:1.8, hotel:1.35, season:[1.1,1.02,1.08,1,1,.94,.9,.9,.98,1.04,1.06,.98],
    hoods:['Summerlin','Downtown','North Las Vegas','Spring Valley','The Strip','Paradise','Enterprise','Airport','Henderson'],
    cols:['Rainbow Blvd','Decatur Blvd','Valley View Blvd','Las Vegas Blvd','Paradise Rd','Boulder Hwy'], rows:['Lake Mead Blvd','Charleston Blvd','Sahara Ave','Flamingo Rd','Tropicana Ave','Sunset Rd'] },
  { id:'dal', name:'Dallas', st:'TX', mult:0.95, stage:2, lat:32.78, lon:-96.80, center:[16,15], tz:'America/Chicago',
    g:[.016,.040], beta:0.7, hotel:1.0, season:FLAT,
    hoods:['Bachman Lake','Highland Park','Lakewood','West Dallas','Downtown','Deep Ellum','Oak Cliff','The Cedars','South Dallas'],
    cols:['Hampton Rd','Inwood Rd','Lemmon Ave','Akard St','Haskell Ave','Greenville Ave'], rows:['Northwest Hwy','Mockingbird Ln','McKinney Ave','Main St','Lamar St','Ledbetter Dr'] },
  { id:'atl', name:'Atlanta', st:'GA', mult:0.90, stage:2, lat:33.75, lon:-84.39, center:[15,15], tz:'America/New_York',
    g:[.013,.040], beta:1.2, hotel:1.0, season:FLAT,
    hoods:['Buckhead','Midtown','Virginia-Highland','West Midtown','Downtown','Old Fourth Ward','West End','Grant Park','East Atlanta'],
    cols:['Hollowell Pkwy','Northside Dr','Spring St','Peachtree St','Boulevard','Moreland Ave'], rows:['Collier Rd','14th St','North Ave','Edgewood Ave','Memorial Dr','University Ave'] },
  { id:'den', name:'Denver', st:'CO', mult:1.00, stage:2, lat:39.74, lon:-104.99, center:[15,13], tz:'America/Denver',
    g:[.015,.044], beta:0.9, hotel:1.05, season:[1.15,1.15,1.1,.95,.95,1.05,1.1,1.05,1,.95,.9,1.05],
    hoods:['Arvada','Highlands','Park Hill','Lakewood','Downtown','Cherry Creek','Ruby Hill','Wash Park','Glendale'],
    cols:['Sheridan Blvd','Federal Blvd','Speer Blvd','Broadway','Colorado Blvd','Quebec St'], rows:['48th Ave','38th Ave','Colfax Ave','6th Ave','Alameda Ave','Evans Ave'] },
  { id:'hou', name:'Houston', st:'TX', mult:0.90, stage:2, lat:29.76, lon:-95.37, center:[17,14], tz:'America/Chicago', industrial:true,
    g:[.012,.030], beta:1.1, hotel:1.0, season:FLAT,
    hoods:['Spring Branch','The Heights','Fifth Ward','Memorial','Downtown','East End','Galleria','Museum District','Pasadena'],
    cols:['Gessner Rd','Post Oak Blvd','Shepherd Dr','Main St','Navigation Blvd','Wayside Dr'], rows:['Tidwell Rd','Washington Ave','Memorial Dr','Westheimer Rd','Holcombe Blvd','Bellfort Ave'] },
  { id:'phl', name:'Philadelphia', st:'PA', mult:1.05, stage:2, lat:39.95, lon:-75.17, center:[18,14], tz:'America/New_York',
    g:[.012,.025], beta:0.8, hotel:1.05, season:[.8,.8,.9,1,1.1,1.1,1.05,1.05,1.05,1.05,.95,.95],
    hoods:['Manayunk','North Philly','Fishtown','West Philly','Center City','Camden','Southwest','South Philly','Navy Yard'],
    cols:['52nd St','34th St','Broad St','5th St','Delaware Ave','Admiral Wilson Blvd'], rows:['Lehigh Ave','Girard Ave','Spring Garden St','Market St','Washington Ave','Oregon Ave'] },
  { id:'mia', name:'Miami', st:'FL', mult:1.15, stage:3, lat:25.76, lon:-80.19, center:[14,15], tz:'America/New_York',
    g:[.020,.035], beta:1.6, hotel:1.25, season:[1.25,1.3,1.22,1.05,.9,.78,.78,.78,.72,.88,1,1.15],
    hoods:['Little Haiti','Edgewater','North Beach','Little Havana','Downtown','Miami Beach','Coral Gables','Brickell','Key Biscayne'],
    cols:['NW 27th Ave','NW 12th Ave','Miami Ave','Biscayne Blvd','Venetian Way','Collins Ave'], rows:['NE 79th St','NE 36th St','NE 14th St','Flagler St','SW 8th St','Coral Way'] },
  { id:'sea', name:'Seattle', st:'WA', mult:1.30, stage:3, lat:47.61, lon:-122.33, center:[12,14], tz:'America/Los_Angeles',
    g:[.020,.044], beta:0.9, hotel:1.05, season:[.8,.8,.9,1,1.1,1.25,1.3,1.25,1.1,.95,.85,.85],
    hoods:['Ballard','Fremont','Laurelhurst','Magnolia','Downtown','Capitol Hill','West Seattle','SoDo','Mercer Island'],
    cols:['15th Ave W','Western Ave','4th Ave','Broadway','23rd Ave','Lake Washington Blvd'], rows:['NW Market St','N 45th St','Mercer St','Madison St','S Jackson St','S Spokane St'] },
  { id:'bos', name:'Boston', st:'MA', mult:1.50, stage:3, lat:42.36, lon:-71.06, center:[17,13], tz:'America/New_York',
    g:[.020,.030], beta:0.8, hotel:1.1, season:[.75,.75,.85,.95,1.1,1.2,1.25,1.2,1.15,1.15,.9,.85],
    hoods:['Allston','Cambridge','Charlestown','Back Bay Fens','Back Bay','Downtown','Jamaica Plain','South End','South Boston'],
    cols:['Harvard St','Mass Ave','Arlington St','Tremont St','Atlantic Ave','Summer St'], rows:['Cambridge St','Beacon St','Boylston St','Washington St','Broadway','Columbia Rd'] },
  { id:'aus', name:'Austin', st:'TX', mult:1.10, stage:3, lat:30.27, lon:-97.74, center:[16,13], tz:'America/Chicago',
    g:[.018,.055], beta:0.8, hotel:1.05, season:[.95,.95,1.2,1.05,1,.95,.9,.9,.95,1.1,1,.95],
    hoods:['Hill Country','Hyde Park','Mueller','Westlake','Downtown','East Austin','Barton Hills','South Congress','Montopolis'],
    cols:['Loop 360','Lamar Blvd','Congress Ave','I-35','Chicon St','Airport Blvd'], rows:['Koenig Ln','45th St','MLK Blvd','6th St','Riverside Dr','Oltorf St'] },
  { id:'sd', name:'San Diego', st:'CA', mult:1.40, stage:3, lat:32.72, lon:-117.16, center:[13,15], tz:'America/Los_Angeles',
    g:[.022,.035], beta:1.2, hotel:1.1, season:[.9,.9,.95,1,1,1.15,1.25,1.2,1,.95,.9,.9],
    hoods:['Pacific Beach','Mission Valley','North Park','Point Loma','Downtown','Golden Hill','Coronado','Barrio Logan','National City'],
    cols:['Sunset Cliffs Blvd','Rosecrans St','India St','5th Ave','30th St','Euclid Ave'], rows:['Garnet Ave','Morena Blvd','Washington St','Broadway','Imperial Ave','National Ave'] },
  { id:'dc', name:'Washington', st:'DC', mult:1.45, stage:3, lat:38.91, lon:-77.04, center:[19,13], tz:'America/New_York', noTowers:true,
    g:[.020,.025], beta:0.6, hotel:1.1, season:[.85,.85,1.1,1.15,1.1,1.05,1,.9,1,1.05,.95,.85],
    hoods:['Georgetown','Adams Morgan','Brookland','Arlington','Downtown','Capitol Hill','Pentagon City','Navy Yard','Anacostia'],
    cols:['Wisconsin Ave','Connecticut Ave','16th St','North Capitol St','8th St NE','Benning Rd'], rows:['Military Rd','U St','K St','Constitution Ave','M St SE','Alabama Ave'] },
  { id:'la', name:'Los Angeles', st:'CA', mult:1.70, stage:4, lat:34.05, lon:-118.24, center:[22,16], tz:'America/Los_Angeles',
    g:[.020,.030], beta:1.3, hotel:1.1, season:[.92,.95,1,1,1,1.05,1.1,1.1,1,.98,.95,.95],
    hoods:['Santa Monica','Hollywood Hills','Los Feliz','Venice','Mid-Wilshire','Downtown','Marina del Rey','Inglewood','Boyle Heights'],
    cols:['Ocean Ave','Lincoln Blvd','La Cienega Blvd','Western Ave','Figueroa St','Alameda St'], rows:['Mulholland Dr','Sunset Blvd','Wilshire Blvd','Olympic Blvd','Pico Blvd','Venice Blvd'] },
  { id:'ny', name:'New York', st:'NY', mult:2.10, stage:4, lat:40.71, lon:-74.00, center:[16,13], tz:'America/New_York',
    g:[.020,.026], beta:0.8, hotel:1.2, season:[.85,.85,.95,1,1.05,1.05,1,1,1.1,1.1,1.05,1.15],
    hoods:['Weehawken','Harlem & Upper West Side','Astoria','Hoboken','Midtown','Williamsburg','Jersey City','Financial District','Brooklyn Heights'],
    cols:['Kennedy Blvd','Hudson St','Amsterdam Ave','5th Ave','Lexington Ave','Bedford Ave'], rows:['W 125th St','W 86th St','W 57th St','W 34th St','Houston St','Atlantic Ave'] },
  { id:'sf', name:'San Francisco', st:'CA', mult:2.00, stage:4, lat:37.77, lon:-122.42, center:[21,11], tz:'America/Los_Angeles',
    g:[.025,.035], beta:0.9, hotel:1.15, season:[.9,.9,.95,1,1.05,1.1,1.1,1.1,1.1,1.05,.95,.9],
    hoods:['Presidio','Marina','Treasure Island','Richmond','Pacific Heights','Financial District','Sunset','Mission','SoMa'],
    cols:['Great Hwy','Park Presidio','Divisadero St','Van Ness Ave','Montgomery St','Embarcadero'], rows:['Lombard St','California St','Geary Blvd','Market St','16th St','Cesar Chavez St'] },
];
const CITY = Object.fromEntries(CITIES.map(c => [c.id, c]));

/* ---------- Property types ----------
   rent: monthly rent per unit (Chicago, 1995 dollars, 100% condition)
   nightly: hospitality (adr = average daily rate, hopex = opex % of revenue, fixed = fixed $/room/mo)
   bpu: build cost per unit · mo: construction months · cap: cap-rate premium · stage: rank required */
const TYPES = {
  sfh:       { name:'Single-Family Home', cat:'Residential', sector:'res', style:'house', u:[1,1], un:'home', rent:1450, opex:340, reno:28000, bpu:165000, mo:4, cap:-.004, stage:0, risk:1 },
  duplex:    { name:'Duplex', cat:'Residential', sector:'res', style:'duplex', u:[2,2], un:'units', rent:1100, opex:270, reno:14000, bpu:98000, mo:4, cap:-.003, stage:0, risk:1 },
  smallapt:  { name:'Small Apartment Building', cat:'Residential', sector:'res', style:'walkup', u:[6,12], un:'units', rent:720, opex:230, reno:7500, bpu:52000, mo:7, cap:0, stage:0, risk:2 },
  vacation:  { name:'Vacation Rental', cat:'Hospitality', sector:'hotel', style:'vacation', u:[1,1], un:'home', nightly:true, occ:.62, adr:165, hopex:.42, fixed:600, reno:30000, bpu:210000, mo:5, cap:.010, stage:0, risk:3 },
  storefront:{ name:'Retail Storefront', cat:'Commercial', sector:'retail', style:'storefront', u:[1,3], un:'stores', rent:3300, opex:700, reno:30000, bpu:260000, mo:6, cap:.006, stage:0, risk:2 },
  condo:     { name:'Condominiums', cat:'Residential', sector:'res', style:'midrise', u:[18,36], un:'units', rent:1300, opex:400, reno:12000, bpu:85000, mo:12, cap:-.005, stage:1, risk:2 },
  motel:     { name:'Motel', cat:'Hospitality', sector:'hotel', style:'motel', u:[18,40], un:'rooms', nightly:true, occ:.60, adr:58, hopex:.56, fixed:60, reno:8000, bpu:65000, mo:8, cap:.020, stage:1, risk:3 },
  strip:     { name:'Strip Mall', cat:'Commercial', sector:'retail', style:'strip', u:[5,10], un:'stores', rent:2300, opex:620, reno:24000, bpu:190000, mo:8, cap:.0085, stage:1, risk:2 },
  warehouse: { name:'Warehouse', cat:'Commercial', sector:'ind', style:'warehouse', u:[3,8], un:'bays', rent:5200, opex:800, reno:40000, bpu:520000, mo:9, cap:.006, stage:1, risk:2 },
  garage:    { name:'Parking Garage', cat:'Special', sector:'park', style:'garage', u:[180,480], un:'spaces', rent:140, opex:34, reno:3500, bpu:11000, mo:10, cap:.007, stage:1, risk:2 },
  complex:   { name:'Large Apartment Complex', cat:'Residential', sector:'res', style:'complex', u:[80,180], un:'units', rent:820, opex:250, reno:8500, bpu:62000, mo:16, cap:-.001, stage:2, risk:1 },
  office:    { name:'Office Building', cat:'Commercial', sector:'office', style:'office', u:[6,14], un:'floors', rent:9200, opex:3400, reno:110000, bpu:650000, mo:18, cap:.005, stage:2, risk:3 },
  mall:      { name:'Shopping Center', cat:'Commercial', sector:'retail', style:'mall', u:[18,40], un:'stores', rent:3100, opex:820, reno:32000, bpu:190000, mo:14, cap:.009, stage:3, risk:3 },
  luxury:    { name:'Luxury Apartments', cat:'Residential', sector:'res', style:'luxury', u:[60,140], un:'units', rent:2000, opex:560, reno:22000, bpu:170000, mo:20, cap:-.004, stage:3, risk:2, minDes:.55 },
  hotel:     { name:'Hotel', cat:'Hospitality', sector:'hotel', style:'hotel', u:[110,260], un:'rooms', nightly:true, occ:.72, adr:115, hopex:.64, fixed:120, reno:14000, bpu:95000, mo:20, cap:.015, stage:3, risk:3 },
  industrial:{ name:'Industrial Park', cat:'Special', sector:'ind', style:'factory', u:[3,6], un:'buildings', rent:16000, opex:3000, reno:120000, bpu:1050000, mo:14, cap:.008, stage:3, risk:2 },
  tower:     { name:'Skyscraper', cat:'Commercial', sector:'office', style:'skyscraper', u:[30,52], un:'floors', rent:14500, opex:5200, reno:180000, bpu:1050000, mo:34, cap:.004, stage:4, risk:3, minDes:.62 },
  mixed:     { name:'Mixed-Use Development', cat:'Special', sector:'mixed', style:'mixed', u:[50,110], un:'units', rent:1500, opex:420, reno:16000, bpu:120000, mo:22, cap:.001, stage:4, risk:2, minDes:.5 },
  resort:    { name:'Luxury Resort', cat:'Hospitality', sector:'hotel', style:'resort', u:[200,420], un:'rooms', nightly:true, occ:.72, adr:270, hopex:.66, fixed:220, reno:30000, bpu:260000, mo:28, cap:.016, stage:5, risk:4, minDes:.62 },
  stadium:   { name:'Stadium', cat:'Special', sector:'hotel', style:'stadium', u:[30,70], un:'k seats', rent:21000, opex:6200, reno:250000, bpu:9e6, mo:30, cap:.02, stage:99, risk:3, occ:.9 },
  parking:   { name:'Surface Parking', cat:'Special', sector:'park', style:'parking', u:[100,160], un:'spaces', rent:70, opex:12, reno:600, bpu:2500, mo:2, cap:.01, stage:99, risk:1 },
  monument:  { name:'Monument', cat:'Special', sector:'land', style:'monument', u:[0,0], un:'', stage:99, risk:1 },
  land:      { name:'Development Land', cat:'Special', sector:'land', style:'land', u:[0,0], un:'acres', stage:0, risk:2 },
};
const TYPE_ORDER = ['sfh','duplex','smallapt','vacation','storefront','condo','motel','strip','warehouse','garage','complex','office','mall','luxury','hotel','industrial','tower','mixed','resort','land'];
const BUILDABLE = TYPE_ORDER.filter(t => t !== 'land');
const CATS = ['Residential','Commercial','Hospitality','Special'];

/* ---------- Ranks ---------- */
const RANKS = [
  { n:'Small Investor',          nw:0,     spread:1.25, perk:'Chicago · homes, duplexes, small apartments, storefronts, vacation rentals' },
  { n:'Local Landlord',          nw:5e5,   spread:1.10, perk:'Nashville, Phoenix & Las Vegas · condos, motels, strip malls, warehouses, parking garages' },
  { n:'Property Developer',      nw:2.5e6, spread:0.95, perk:'Ground-up development · Dallas, Atlanta, Denver, Houston, Philadelphia · complexes, offices' },
  { n:'Regional Investor',       nw:1.5e7, spread:0.50, perk:'Miami, Seattle, Boston, Austin, San Diego, Washington · hotels, malls, luxury, industrial' },
  { n:'Real Estate Executive',   nw:7.5e7, spread:0.40, perk:'Los Angeles, New York & San Francisco · skyscrapers, mixed-use developments' },
  { n:'National Property Owner', nw:3e8,   spread:0.60, perk:'Luxury resorts · national lender relationships' },
  { n:'Billionaire Developer',   nw:1e9,   spread:0.80, perk:'The cheapest capital in the country' },
  { n:'Real Estate Legend',      nw:1e10,  spread:0.70, perk:'The $10 billion empire. You did it.' },
];

/* ---------- Loans ---------- */
const LOANS = {
  fixed30: { name:'30-yr Fixed',  term:360, adj:0,    desc:'Locked rate, lowest payment' },
  fixed15: { name:'15-yr Fixed',  term:180, adj:-0.5, desc:'Cheaper rate, fast payoff, bigger payment' },
  arm:     { name:'5/1 ARM',      term:360, adj:-1.1, arm:60, desc:'Teaser rate for 5 years, then floats with the market' },
  io:      { name:'5-yr Interest-Only Bridge', term:60, adj:0.75, io:true, desc:'No principal for 5 years; balloon converts at market +0.5%' },
};

/* ---------- Employees ---------- */
const ROLES = {
  pm:      { name:'Property Manager',     sal:2400, max:99, icon:'🗝', desc:'Each manages 12 properties (you can personally run 5). Understaffed portfolios lose occupancy and leak expenses.' },
  maint:   { name:'Maintenance Team',     sal:4400, max:99, icon:'🛠', desc:'Each crew covers 15 properties: condition decays 45% slower, operating costs −6%, renovations −3%.' },
  acct:    { name:'Accountant',           sal:3900, max:4,  icon:'📒', desc:'Each wins property-tax appeals worth −5% on your tax bill (max 4).' },
  agent:   { name:'Real Estate Agent',    sal:3200, max:5,  icon:'🤝', desc:'Each brings one off-market deal a month and cuts closing costs and sale commissions.' },
  cm:      { name:'Construction Manager', sal:6500, max:4,  icon:'🏗', desc:'Each allows one more concurrent development, builds 12% faster, and cuts build costs 4%.' },
  analyst: { name:'Investment Analyst',   sal:4800, max:3,  icon:'📊', desc:'Reveals Bargain / Overpriced ratings and true values. More analysts surface rare acquisitions.' },
};

/* ---------- Rivals ---------- */
const RIVALS = [
  { id:1, name:'Victor Kane', firm:'Kane Capital', color:'#ff5d6c', style:'aggr', down:.15, buyP:.65, ltv:.80,
    bio:'Leverage to the eyeballs. Buys anything with a pulse — and blows up in every downturn.', pref:['smallapt','duplex','storefront','strip','office','tower'],
    cash:150000, start:[['chi','smallapt',3],['chi','duplex',3],['chi','storefront',1],['ny','smallapt',2]] },
  { id:2, name:'Margaret Whitlock', firm:'Whitlock Trust', color:'#b48cff', style:'cons', down:.40, buyP:.40, ltv:.35,
    bio:'Boston old money. Huge down payments, never sells, never panics.', pref:['complex','office','luxury','condo'],
    cash:1200000, start:[['bos','complex',1],['chi','complex',1]] },
  { id:3, name:'Sal Benedetti', firm:'Benedetti Bros.', color:'#36d399', style:'dev', down:.25, buyP:.50, ltv:.60,
    bio:'Buys dirt, pours concrete, builds towers. Chicago born and bred.', pref:['land','smallapt','condo','complex','mixed'],
    cash:600000, start:[['chi','land',4],['chi','smallapt',2],['chi','condo',1]] },
  { id:4, name:'Dolores Castillo', firm:'Sunbelt Equity', color:'#ff9f43', style:'growth', down:.20, buyP:.60, ltv:.70,
    bio:'Bet early on the Sun Belt. Phoenix, Dallas, Atlanta, Nashville — wherever the moving trucks go.', pref:['sfh','duplex','strip','motel','warehouse','complex'],
    cities:['phx','dal','atl','nsh','mia','den','hou','aus','lv'],
    cash:300000, start:[['phx','sfh',4],['phx','strip',1],['dal','duplex',3],['dal','motel',1],['atl','sfh',2]] },
  { id:5, name:'Hollis Grant III', firm:'Grant Pacific', color:'#2fd4d4', style:'trophy', down:.35, buyP:.35, ltv:.55,
    bio:'Third-generation West Coast landlord. Collects trophy towers and grand hotels.', pref:['office','hotel','tower','resort','luxury','mall'],
    cash:1500000, start:[['la','office',1],['la','hotel',1]] },
];
const OUTSIDE_BUYERS = ['Meridian Development Group','Blackwater REIT','Lakeshore Partners','Pinnacle Pension Fund','Atlas Global Realty','Northstar Opportunity Fund','Harbor Point Capital'];

/* ---------- Macro: 30-yr mortgage rate (annual avg, approx) ---------- */
const RATES = { 1995:7.9, 1996:7.8, 1997:7.6, 1998:6.9, 1999:7.4, 2000:8.0, 2001:7.0, 2002:6.5, 2003:5.8, 2004:5.8, 2005:5.9, 2006:6.4, 2007:6.3, 2008:6.0, 2009:5.0, 2010:4.7, 2011:4.5, 2012:3.7, 2013:4.0, 2014:4.2, 2015:3.9, 2016:3.7, 2017:4.0, 2018:4.5, 2019:3.9, 2020:3.1, 2021:3.0, 2022:5.3, 2023:6.8, 2024:6.7, 2025:6.6 };

/* Sector cycle keyframes: [year, month, price, res, office, retail, hotel, ind, park] */
const KF = [
  [1995,0, 1.00, 1.00,1.00,1.00,1.00,1.00,1.00],
  [1997,0, 1.04, 1.01,1.03,1.02,1.04,1.00,1.00],
  [2000,3, 1.10, 1.02,1.10,1.03,1.08,1.02,1.03],
  [2001,7, 1.07, 1.00,.95,1.00,1.00,.99,1.00],
  [2001,9, 1.02, .99,.90,.97,.70,.97,.95],
  [2002,6, 1.05, .99,.89,.98,.88,.98,.97],
  [2004,0, 1.14, 1.00,.92,1.01,.96,1.00,.99],
  [2006,3, 1.26, 1.00,.99,1.03,1.03,1.01,1.01],
  [2007,6, 1.24, .99,1.01,1.02,1.03,1.01,1.01],
  [2008,7, 1.12, .97,.98,.97,.96,.99,.99],
  [2008,11,.96, .95,.93,.92,.82,.95,.95],
  [2009,9, .82, .94,.87,.89,.76,.93,.93],
  [2011,0, .88, .97,.88,.93,.90,.96,.96],
  [2013,0, .98, 1.00,.92,.96,.98,.99,.99],
  [2016,0, 1.08, 1.01,.96,.97,1.02,1.03,1.00],
  [2020,1, 1.14, 1.01,.96,.93,1.03,1.05,1.01],
  [2020,3, 1.06, .97,.88,.78,.30,1.03,.70],
  [2020,11,1.10, .98,.84,.85,.55,1.06,.82],
  [2021,11,1.22, 1.02,.80,.91,.86,1.08,.92],
  [2022,11,1.16, 1.02,.78,.94,.97,1.07,.95],
  [2023,11,1.02, 1.01,.73,.95,1.00,1.04,.96],
  [2025,11,1.04, 1.01,.76,.96,1.01,1.03,.97],
];

const HEADLINES = [
  [1995,0,'Welcome to Chicago, 1995. Mortgage rates sit near 8%. Buildings are cheap if you know where to look.'],
  [1996,6,'Atlanta hosts the Olympic Games — Sun Belt hotels sell out.'],
  [1998,8,'Hedge fund LTCM collapses. The Fed cuts rates three times.'],
  [1999,11,'Dot-com mania: tech tenants are signing office leases sight unseen.'],
  [2000,2,'The NASDAQ peaks. Office tenants start to wobble.'],
  [2001,8,'September 11 attacks. Air travel halts and hotel occupancy collapses.'],
  [2003,5,'Fed funds rate hits 1%. Cheap money floods into real estate.'],
  [2005,6,'Housing frenzy: "flipping" goes mainstream. Phoenix and Miami are on fire.'],
  [2007,7,'Subprime lenders fail. Credit markets seize up.'],
  [2008,8,'Lehman Brothers collapses. Property values are in free fall.'],
  [2009,2,'Stocks bottom. Distressed sales everywhere — cash buyers are kings.'],
  [2010,6,'Dodd-Frank becomes law. Banks tighten lending standards.'],
  [2012,8,'QE3 announced. Mortgage rates hit record lows.'],
  [2014,5,'E-commerce boom: warehouse rents start climbing.'],
  [2016,0,'Apartment boom — cranes in every Sun Belt skyline.'],
  [2018,10,'Amazon picks its HQ2. Every mayor in America is bidding for headquarters.'],
  [2020,2,'COVID-19 pandemic. Hotels shut, offices empty, eviction moratoriums declared.'],
  [2021,2,'Vaccines roll out. Travel snaps back; Sun Belt migration explodes.'],
  [2022,2,'The Fed begins its fastest rate hikes in 40 years.'],
  [2023,2,'Regional bank failures. Office towers face a reckoning.'],
  [2024,8,'The Fed starts cutting rates.'],
  [2026,0,'The future is unwritten — from here on, the market moves on its own.'],
];

/* ---------- Simplified contiguous US outline (lon, lat) ---------- */
const US_OUTLINE = [
  [-124.7,48.4],[-123.0,49.0],[-95.2,49.0],[-95.2,49.4],[-94.6,48.7],[-92.1,46.8],[-90.4,46.6],[-87.4,46.5],[-84.4,46.5],
  [-83.6,46.1],[-82.4,45.0],[-82.4,43.0],[-83.1,42.3],[-82.5,41.7],[-79.0,42.6],[-79.1,43.3],[-76.4,43.5],[-75.3,44.6],
  [-74.7,45.0],[-71.5,45.0],[-70.8,45.4],[-70.0,46.7],[-69.2,47.45],[-68.2,47.35],[-67.8,47.1],[-67.8,45.7],[-67.0,44.9],
  [-68.8,44.3],[-70.2,43.6],[-70.8,42.6],[-70.0,41.8],[-71.9,41.3],[-73.9,40.6],[-74.0,39.6],[-75.0,38.8],[-75.9,37.4],
  [-76.0,36.9],[-75.5,35.2],[-77.9,33.9],[-79.2,33.2],[-80.9,32.0],[-81.4,30.4],[-80.6,28.4],[-80.1,26.5],[-80.4,25.2],
  [-81.1,25.1],[-81.8,26.1],[-82.7,27.9],[-83.6,29.9],[-85.3,29.7],[-87.6,30.3],[-89.4,30.3],[-89.4,29.0],[-90.5,29.1],
  [-93.8,29.7],[-94.8,29.3],[-97.2,27.6],[-97.4,25.9],[-99.2,26.6],[-100.3,28.5],[-101.4,29.8],[-103.0,29.0],[-104.5,29.7],
  [-106.5,31.8],[-108.2,31.8],[-108.2,31.3],[-111.1,31.3],[-114.8,32.5],[-117.1,32.5],[-118.4,33.8],[-120.6,34.6],
  [-121.9,36.6],[-122.5,37.8],[-123.8,39.4],[-124.4,40.4],[-124.2,42.0],[-124.0,44.6],[-123.9,46.2],[-124.1,47.0],[-124.7,48.4],
];

/* ---------- Achievements ---------- */
const ACH = [
  ['first_prop','First Property','Buy your first property', c => c.cnt >= 1],
  ['first_check','First Rent Check','Collect your first month of rent', c => c.st.rentMonths >= 1],
  ['nw100k','First $100K','Reach $100,000 net worth', c => c.nw >= 1e5],
  ['nw250k','Quarter Millionaire','Reach $250,000 net worth', c => c.nw >= 2.5e5],
  ['nw1m','First Million','Reach $1 million net worth', c => c.nw >= 1e6],
  ['nw10m','First $10 Million','Reach $10 million net worth', c => c.nw >= 1e7],
  ['nw100m','First $100 Million','Reach $100 million net worth', c => c.nw >= 1e8],
  ['nw1b','Billionaire Status','Reach $1 billion net worth', c => c.nw >= 1e9],
  ['nw10b','The $10 Billion Empire','Reach $10 billion net worth', c => c.nw >= 1e10],
  ['p10','First 10 Properties','Own 10 properties', c => c.cnt >= 10],
  ['p25','Landlord of the Block','Own 25 properties', c => c.cnt >= 25],
  ['p50','Fifty Deep','Own 50 properties', c => c.cnt >= 50],
  ['p100','100 Properties Owned','Own 100 properties', c => c.cnt >= 100],
  ['p250','Portfolio of 250','Own 250 properties', c => c.cnt >= 250],
  ['t_complex','First Apartment Complex','Own a large apartment complex', c => c.types.complex > 0],
  ['t_tower','First Skyscraper','Own a skyscraper', c => c.types.tower > 0],
  ['t_hotel','Hotelier','Own a hotel', c => c.types.hotel > 0],
  ['t_resort','Resort Mogul','Own a luxury resort', c => c.types.resort > 0],
  ['t_mall','Mall Rat','Own a shopping center', c => c.types.mall > 0],
  ['t_warehouse','Logistics Play','Own a warehouse', c => c.types.warehouse > 0],
  ['t_garage','Parking Baron','Own a parking garage', c => c.types.garage > 0],
  ['t_industrial','Smokestack','Own an industrial park', c => c.types.industrial > 0],
  ['t_mixed','Live Work Play','Own a mixed-use development', c => c.types.mixed > 0],
  ['t_luxury','Penthouse Living','Own luxury apartments', c => c.types.luxury > 0],
  ['t_vacation','Host With the Most','Own a vacation rental', c => c.types.vacation > 0],
  ['reno1','Fixer-Upper','Complete a renovation', c => c.st.renos >= 1],
  ['classA','Class A','Upgrade a building to Class A', c => c.st.classA >= 1],
  ['refi1','Pull Equity','Complete a cash-out refinance', c => c.st.refis >= 1],
  ['cashout1m','Cash-Out King','Pull $1 million from a single refinance', c => c.st.bigCashout >= 1],
  ['build1','Groundbreaker','Complete a ground-up development', c => c.st.builds >= 1],
  ['build10','Master Builder','Complete 10 developments', c => c.st.builds >= 10],
  ['flip','Quick Flip','Sell a property for 20%+ profit within 18 months', c => c.st.flips >= 1],
  ['demo','Wrecking Ball','Demolish a building to redevelop', c => c.st.demos >= 1],
  ['bargain5','Bargain Hunter','Buy 5 Bargain-rated deals', c => c.st.bargains >= 5],
  ['rare','Rare Find','Close a rare acquisition', c => c.st.rares >= 1],
  ['hostile','Hostile Takeover','Buy a property from a competitor', c => c.st.fromRival >= 1],
  ['declined5','Not For Sale','Turn down 5 purchase offers', c => c.st.declined >= 5],
  ['c3','Regional Player','Own property in 3 cities', c => c.cities >= 3],
  ['c5','Multi-Market','Own property in 5 cities', c => c.cities >= 5],
  ['c10','Own Properties in 10 Cities','Own property in 10 cities', c => c.cities >= 10],
  ['c15','Coast to Coast','Own property in 15 cities', c => c.cities >= 15],
  ['c11','National Real Estate Empire','Own property in every city', c => c.cities >= CITIES.length],
  ['hire1','First Hire','Hire your first employee', c => c.staff >= 1],
  ['allroles','Full Org Chart','Employ at least one of every role', c => c.allRoles],
  ['staff25','A Real Company','Employ 25 people', c => c.staff >= 25],
  ['survivor','Survivor','Own properties before Lehman and still own 5+ in 2011', c => c.st.survivor],
  ['debtfree','Free and Clear','Own 10+ properties with zero debt', c => c.cnt >= 10 && c.debt < 1],
  ['leverage','Leverage Junkie','Run debt-to-equity above 4x with 5+ properties', c => c.cnt >= 5 && c.de > 4],
  ['top','Top Dog','Rank #1 in net worth among all competitors', c => c.place === 1],
  ['monopoly','Monopoly','Own 25% of a city\'s real estate value', c => c.maxShare >= .25],
  ['stadium1','Field of Dreams','Open your own stadium', c => (c.st.stadiums || 0) >= 1],
  ['assemble1','Land Assembler','Combine four lots into one development site', c => (c.st.assembled || 0) >= 1],
  ['quest10','Contractor','Complete 10 contracts', c => (c.st.quests || 0) >= 10],
  ['monument1','Philanthropist','Commission a public monument', c => (c.st.monuments || 0) >= 1],
  ['owner1',"Owner's Box",'Own a pro sports team', c => (c.st.teams || 0) >= 1],
  ['title1','Champions!','Win a championship with your team', c => (c.st.titles || 0) >= 1],
  ['reloc1','Moving Day','Relocate a franchise', c => (c.st.relocs || 0) >= 1],
  ['expand1','Founding Owner','Win an expansion franchise', c => (c.st.expand || 0) >= 1],
  ['ribbon1','Ribbon Cutter','Cut the ribbon on a stadium or arena', c => (c.st.ribbons || 0) >= 1],
  ['ribbon3','Stadium Mogul','Cut the ribbon on 3 venues', c => (c.st.ribbons || 0) >= 3],
  ['domain1','Right Place, Right Time','Get bought out for a stadium site', c => (c.st.domainWins || 0) >= 1],
  ['gross1m','Million-Dollar Month','Collect $1M of revenue in one month', c => c.gross >= 1e6],
];
RANKS.forEach((r, i) => { if (i > 0) ACH.push(['rank' + i, r.n, 'Reach the rank of ' + r.n, c => c.rank >= i]); });

/* ---------- Real-world city footprints (30×30, north at top-right of the iso view) ----------
   g.rect · g.set · g.poly(points) · g.path(points,width) · g.restore(x0,y0,x1,y1,kind) re-lands islands ·
   g.span(axis,line,a,b) turns a road over water into a bridge · g.label(text,x,y,style)
   opt.keepRoads: roads survive · opt.bridge: true → roads crossing become bridges ('x' east-west only, 'y' north-south only) */
const GEO = {
  chi(g) {
    g.freeway('y',12); g.freeway('x',22);
    g.poly([[22,0],[30,0],[30,30],[27.5,30],[26,24],[24.6,19],[25,14],[25.4,11],[24,7],[22.6,3]], 'water');
    g.poly([[21,0],[22,0],[22.6,3],[24,7],[25.4,11],[25,14],[24.6,19],[26,24],[27.5,30],[26.4,30],[25,24],[23.6,19],[24,14],[24.4,11],[23,7],[21.6,3]], 'park', { keepRoads: true });
    g.rect(18, 0, 21, 4, 'park', { keepRoads: true });   // Lincoln Park
    g.rect(22, 13, 24, 17, 'park', { keepRoads: true }); // Grant Park
    g.rect(4, 8, 6, 9, 'park', { keepRoads: true });     // Humboldt Park
    g.rect(4, 15, 6, 16, 'park', { keepRoads: true });   // Garfield Park
    g.rect(18, 24, 20, 26, 'park', { keepRoads: true }); // Washington Park
    g.rect(26, 25, 27, 28, 'park', { keepRoads: true }); // Jackson Park
    g.path([[25.6, 10.5], [16.5, 10.5]], 1, 'river', { bridge: true });
    g.path([[16.5, 10.5], [16.5, 6], [14.5, 2.5], [13.5, 0]], 1, 'river', { bridge: true });
    g.path([[16.5, 10.5], [16.5, 15], [14, 19.5], [8, 23.5], [0, 24.5]], 1, 'river', { bridge: true });
    g.rect(25, 11, 28, 11, 'pier');
    g.label('LAKE MICHIGAN', 28, 19, 'water'); g.label('Chicago River', 21, 10.5, 'river'); g.label('Navy Pier', 27, 10.2, 'park');
    g.label('Lincoln Park', 19.5, 1.8, 'park'); g.label('Grant Park', 23, 15, 'park'); g.label('Humboldt Park', 5, 8.5, 'park');
    g.label('Garfield Park', 5, 15.5, 'park'); g.label('Washington Park', 19, 25, 'park'); g.label('Jackson Park', 26.5, 26.5, 'park');
    g.monument('fountain', 23, 15, 'Buckingham Fountain');
    g.monument('castle', 21, 8, 'Water Tower');
  },
  nsh(g) {
    g.freeway('y',17); g.freeway('x',12);
    g.rect(1, 25, 6, 29, 'hills', { keepRoads: true });   // Percy Warner Park
    g.rect(7, 15, 8, 16, 'park', { keepRoads: true });     // Centennial Park
    g.rect(23, 11, 25, 13, 'park', { keepRoads: true });   // Shelby Park
    g.path([[0, 23], [6, 21.5], [11, 19.5], [15.5, 16], [17.5, 11], [16, 5.5], [19, 3], [24, 4], [27, 9], [30, 9]], 2, 'river', { bridge: true });
    g.label('CUMBERLAND RIVER', 20, 5, 'water'); g.label('Centennial Park', 7.5, 15.5, 'park'); g.label('Shelby Park', 24, 12, 'park'); g.label('Percy Warner Park', 3.5, 27, 'park');
    g.monument('temple_tan', 8, 15, 'The Parthenon');
  },
  phx(g) {
    g.freeway('x',17);
    g.rect(0, 20, 29, 21, 'wash', { bridge: 'y' });                 // Salt River
    g.rect(23, 20, 26, 21, 'water', { bridge: 'y' });               // Tempe Town Lake
    g.rect(17, 5, 19, 6, 'mountain', { keepRoads: true });          // Camelback
    g.rect(13, 0, 14, 1, 'mountain', { keepRoads: true });          // Piestewa Peak
    g.rect(23, 15, 24, 16, 'mountain', { keepRoads: true });        // Papago Buttes
    g.rect(4, 27, 21, 29, 'mountain', { keepRoads: true });         // South Mountain
    g.path([[0, 10], [30, 5]], 1, 'canal', { bridge: true });       // Arizona Canal
    g.rect(24, 7, 26, 9, 'park', { keepRoads: true }); g.rect(3, 13, 5, 14, 'park', { keepRoads: true });
    g.rect(18, 18, 21, 19, 'airport');                              // Sky Harbor
    g.label('Camelback Mtn', 18, 5.5, 'park'); g.label('Piestewa Peak', 13.5, 0.5, 'park'); g.label('SALT RIVER', 9, 20.8, 'river');
    g.label('Tempe Town Lake', 24.5, 20.6, 'river'); g.label('South Mountain', 12, 28.2, 'park'); g.label('Arizona Canal', 5, 9.4, 'river'); g.label('Sky Harbor', 19.5, 18.5, 'park');
    g.monument('dome_copper', 9, 18, 'Arizona State Capitol');
  },
  lv(g) {
    g.freeway('y',12);
    g.poly([[0, 0], [2.6, 0], [3.4, 10], [2.4, 20], [3, 30], [0, 30]], 'mountain', { snow: true });
    g.poly([[27, 0], [30, 0], [30, 14], [27.6, 12], [27.2, 5]], 'mountain');
    g.path([[18, 10], [24, 13.5], [30, 16]], 1, 'wash', { bridge: true });
    g.rect(19, 22, 23, 26, 'airport');
    g.rect(22, 14, 24, 15, 'park', { keepRoads: true });
    g.set(18, 6, 'plaza');
    g.label('SPRING MOUNTAINS', 1.4, 15, 'water'); g.label('Frenchman Mtn', 28.6, 7, 'park'); g.label('THE STRIP', 17.5, 20.5, 'river');
    g.label('Fremont St', 18.5, 6.3, 'park'); g.label('Harry Reid Airport', 21, 24, 'park'); g.label('Las Vegas Wash', 25, 14.6, 'river');
    g.monument('sign', 18, 26, 'Welcome to Las Vegas');
  },
  dal(g) {
    g.freeway('y',22); g.freeway('x',7);
    g.path([[0, 9], [6, 11], [10, 14], [12, 18], [14, 24], [16, 30]], 4, 'park', { keepRoads: true });
    g.path([[0, 9], [6, 11], [10, 14], [12, 18], [14, 24], [16, 30]], 1.5, 'river', { bridge: true });
    g.rect(21, 3, 27, 9, 'park', { keepRoads: true }); g.poly([[23, 4], [25.6, 4], [26.2, 7.2], [24.6, 8.6], [23, 7]], 'water');
    g.rect(21, 18, 23, 19, 'park', { keepRoads: true });
    g.set(16, 11, 'park');
    g.rect(10, 3, 13, 5, 'airport'); g.rect(8, 5, 9, 6, 'water');
    g.label('TRINITY RIVER', 7, 12.6, 'river'); g.label('White Rock Lake', 24.6, 6, 'river'); g.label('Fair Park', 22, 18.5, 'park');
    g.label('Love Field', 11.5, 4, 'park'); g.label('Klyde Warren', 16.5, 10.7, 'park');
    g.monument('balltower', 15, 16, 'Reunion Tower');
  },
  atl(g) {
    g.freeway('y',17);
    g.path([[0, 11], [5, 6], [9, 2], [11, 0]], 1.5, 'river', { bridge: true });
    g.rect(18, 6, 20, 9, 'park', { keepRoads: true }); g.set(19, 8, 'water');
    g.rect(13, 15, 14, 16, 'park', { keepRoads: true });
    g.rect(19, 23, 21, 25, 'park', { keepRoads: true });
    g.path([[0, 19.5], [13.5, 19.5], [30, 13.5]], 1, 'rail', { keepRoads: true });
    g.path([[13.5, 19.5], [13.5, 30]], 1, 'rail', { keepRoads: true });
    g.rect(8, 26, 12, 29, 'airport');
    g.label('Chattahoochee', 4, 5.6, 'river'); g.label('Piedmont Park', 19, 6.5, 'park'); g.label('Centennial Park', 13.5, 15.4, 'park');
    g.label('Grant Park', 20, 24, 'park'); g.label('Hartsfield-Jackson', 10, 27.5, 'park');
    g.monument('dome_gold', 16, 16, 'Georgia State Capitol');
  },
  den(g) {
    g.freeway('y',12);
    g.poly([[0, 0], [2.8, 0], [3.6, 8], [2.6, 16], [3.4, 24], [2.6, 30], [0, 30]], 'mountain', { snow: true });
    g.poly([[2.8, 0], [4.6, 0], [5.2, 8], [4.2, 16], [5, 24], [4.2, 30], [2.6, 30], [3.4, 24], [2.6, 16], [3.6, 8]], 'hills', { keepRoads: true });
    g.path([[8, 30], [10.5, 22], [13, 14], [14.5, 8], [17, 0]], 1, 'river', { bridge: true });
    g.path([[30, 24], [24, 20], [18.5, 16], [13.6, 13.4]], 1, 'river', { bridge: true });
    g.rect(8, 10, 9, 11, 'water');
    g.rect(21, 8, 23, 10, 'park', { keepRoads: true }); g.set(22, 9, 'water');
    g.rect(19, 23, 21, 25, 'park', { keepRoads: true });
    g.label('FRONT RANGE', 1.5, 15, 'water'); g.label('South Platte', 10.6, 20, 'river'); g.label('Cherry Creek', 24, 19.2, 'river');
    g.label("Sloan's Lake", 8.5, 10, 'park'); g.label('City Park', 22, 8.4, 'park'); g.label('Wash Park', 20, 24, 'park');
    g.monument('dome_gold', 18, 11, 'Colorado State Capitol');
  },
  hou(g) {
    g.freeway('x',12); g.freeway('y',22);
    g.rect(6, 11, 8, 13, 'park', { keepRoads: true });    // Memorial Park
    g.rect(15, 22, 17, 24, 'park', { keepRoads: true });  // Hermann Park
    g.path([[0, 10], [6, 10.5], [11, 13.4], [15.5, 14], [19, 14], [23, 16]], 1, 'river', { bridge: true });   // Buffalo Bayou
    g.path([[5, 3], [12, 9], [15.5, 14]], 1, 'river', { bridge: true });                                      // White Oak Bayou
    g.path([[0, 20], [10, 19.5], [16, 21], [24, 20]], 1, 'river', { bridge: true });                          // Brays Bayou
    g.path([[23, 16], [27, 18], [30, 19]], 2, 'water', { bridge: true });                                     // Ship Channel
    g.poly([[24, 25], [30, 22], [30, 30], [22, 30]], 'water');                                                  // Galveston Bay
    g.rect(19, 26, 22, 28, 'airport');
    g.label('Buffalo Bayou', 8, 11, 'river'); g.label('Ship Channel', 27, 17.4, 'river'); g.label('Memorial Park', 7, 12, 'park');
    g.label('Hermann Park', 16, 23, 'park'); g.label('GALVESTON BAY', 27.5, 27, 'water'); g.label('Hobby Airport', 20.5, 27, 'park'); g.label('Brays Bayou', 6, 19.4, 'river');
    g.monument('obelisk_star', 26, 20, 'San Jacinto Monument');
  },
  phl(g) {
    g.freeway('x',17);
    g.poly([[6, 0], [12, 0], [13.6, 9], [12, 10], [9, 6], [6, 3]], 'park', { keepRoads: true });   // Fairmount Park
    g.rect(15, 26, 17, 28, 'park', { keepRoads: true });   // FDR Park
    g.set(16, 15, 'park'); g.set(18, 14, 'plaza');
    g.path([[9, 0], [11, 6], [13.6, 11], [14, 18], [16, 24], [18.5, 30]], 1.5, 'river', { bridge: true }); // Schuylkill
    g.poly([[23, 0], [26, 0], [27.2, 8], [26.4, 16], [27.6, 24], [28.4, 30], [24.6, 30], [23.8, 22], [24.2, 14], [23.8, 6]], 'water'); // Delaware
    g.span('x', 12, 23, 28); g.span('x', 22, 23, 28);
    g.rect(8, 26, 12, 28, 'airport');
    g.label('DELAWARE RIVER', 25.4, 18, 'water'); g.label('Schuylkill', 13, 13, 'river'); g.label('Fairmount Park', 9.5, 3, 'park');
    g.label('City Hall', 18.5, 14.3, 'park'); g.label('Camden, NJ', 28.8, 6, 'park'); g.label('Ben Franklin Bridge', 25.5, 11.6, 'park'); g.label('PHL Airport', 10, 27, 'park');
    g.monument('hall', 21, 13, 'Independence Hall');
  },
  mia(g) {
    g.freeway('y',7);
    g.poly([[17, 0], [22.5, 0], [22.5, 30], [15, 30], [15.8, 24], [17.2, 18], [16.6, 11], [17.4, 5]], 'water');   // Biscayne Bay
    g.poly([[26, 0], [30, 0], [30, 30], [25.6, 30], [26.2, 20]], 'water');                                         // Atlantic
    g.rect(25, 0, 25, 29, 'beach', { keepRoads: true });
    g.restore(19, 24, 21, 28, 'lot'); g.rect(21, 24, 21, 28, 'beach', { keepRoads: true });                        // Key Biscayne
    g.restore(18, 15, 19, 15, 'plaza');                                                                              // PortMiami
    g.rect(3, 23, 5, 25, 'park', { keepRoads: true });
    g.path([[0, 19.5], [7, 18.5], [12, 16.5], [17, 14.5]], 1, 'river', { bridge: true });
    g.span('x', 7, 17, 23); g.span('x', 12, 17, 23); g.span('x', 22, 15, 19);
    g.label('BISCAYNE BAY', 19.8, 19, 'water'); g.label('ATLANTIC OCEAN', 28, 12, 'water'); g.label('Miami Beach', 24.5, 4, 'park');
    g.label('Miami River', 8, 18.4, 'river'); g.label('Key Biscayne', 20, 26, 'park'); g.label('PortMiami', 18.5, 15.4, 'park'); g.label('Coral Gables', 4, 24, 'park');
    g.monument('deco', 15, 13, 'Freedom Tower');
  },
  sea(g) {
    g.freeway('y',17);
    g.poly([[0, 0], [5.5, 0], [5, 6], [8, 10], [10.5, 13.5], [11, 16], [9, 17.5], [6.5, 18], [5, 24], [4, 30], [0, 30]], 'water');
    g.poly([[24, 0], [30, 0], [30, 30], [25, 30], [23.6, 22], [24.4, 12], [23.6, 5]], 'water');
    g.restore(27, 15, 28, 22, 'lot');
    g.poly([[13, 3], [16.5, 3], [17, 7], [14.5, 8.2], [12.6, 6]], 'water');
    g.path([[5, 4.5], [13, 4.5]], 1, 'river', { bridge: true });
    g.path([[16.8, 5.5], [24, 6]], 1, 'river', { bridge: true });
    g.path([[9, 17.5], [11, 22], [11.5, 30]], 1, 'river', { bridge: true });
    g.span('x', 12, 23, 29); g.span('x', 7, 23, 30);
    g.rect(6, 1, 8, 3, 'park', { keepRoads: true }); g.rect(11, 8, 11, 9, 'plaza'); g.rect(17, 9, 18, 9, 'park', { keepRoads: true });
    g.label('PUGET SOUND', 2, 10, 'water'); g.label('ELLIOTT BAY', 7.6, 14.6, 'water'); g.label('LAKE WASHINGTON', 26.5, 9, 'water');
    g.label('Lake Union', 14.8, 5.4, 'river'); g.label('Mercer Island', 27.5, 18.5, 'park'); g.label('Seattle Center', 11.5, 8.4, 'park');
    g.label('Discovery Park', 7, 2, 'park'); g.label('Duwamish', 10.6, 24, 'river');
    g.monument('lighthouse', 6, 1, 'West Point Lighthouse');
  },
  bos(g) {
    g.freeway('y',17);
    g.poly([[21, 0], [30, 0], [30, 30], [24.5, 30], [22.5, 25], [24.6, 21], [21, 18.5], [19.8, 15], [21.4, 11], [20.4, 6]], 'water');
    g.restore(25, 4, 29, 13, 'lot'); g.rect(26, 6, 29, 12, 'airport');
    g.rect(15, 11, 16, 12, 'park', { keepRoads: true }); g.rect(13, 11, 14, 11, 'park', { keepRoads: true });
    g.rect(8, 13, 10, 15, 'park', { keepRoads: true }); g.rect(10, 24, 13, 26, 'park', { keepRoads: true }); g.rect(6, 25, 8, 26, 'park', { keepRoads: true });
    g.path([[0, 5], [6, 5], [12, 5.5], [17, 6], [20.6, 8.6]], 2, 'river', { bridge: true });
    g.path([[20, 15], [19.5, 20]], 1, 'river', { bridge: true });
    g.rect(21, 13, 23, 13, 'pier');
    g.label('CHARLES RIVER', 9, 4.8, 'water'); g.label('BOSTON HARBOR', 27, 20, 'water'); g.label('Boston Common', 15.5, 11.5, 'park');
    g.label('Back Bay Fens', 9, 14, 'park'); g.label('Franklin Park', 11.5, 25, 'park'); g.label('Logan Airport', 27.5, 9, 'park'); g.label('Cambridge', 9, 2, 'park');
    g.monument('obelisk', 19, 3, 'Bunker Hill Monument');
    g.monument('steeple', 18, 10, 'Old North Church');
  },
  aus(g) {
    g.freeway('y',17);
    g.poly([[0, 0], [5, 0], [6, 10], [4, 20], [5, 30], [0, 30]], 'hills', { keepRoads: true });
    g.rect(11, 15, 13, 17, 'park', { keepRoads: true });
    g.path([[0, 4], [4, 7], [8, 10.5], [12, 13.6], [17, 15], [23, 15.4], [30, 18.5]], 1.6, 'river', { bridge: true });
    g.path([[0, 23], [6, 19.6], [11, 16.6]], 1, 'river', { bridge: true });
    g.rect(17, 8, 18, 10, 'plaza');
    g.rect(25, 24, 28, 27, 'airport');
    g.label('LADY BIRD LAKE', 20, 15.2, 'water'); g.label('Zilker Park', 12, 16.6, 'park'); g.label('UT Austin', 17.5, 8.6, 'park');
    g.label('Barton Creek', 5, 20, 'river'); g.label('HILL COUNTRY', 2, 14, 'water'); g.label('Bergstrom', 26.5, 25.5, 'park');
    g.monument('dome_pink', 16, 11, 'Texas State Capitol');
  },
  sd(g) {
    g.freeway('y',17);
    g.poly([[0, 0], [3.4, 0], [3, 8], [2.4, 12], [1.6, 18], [2.2, 30], [0, 30]], 'water');
    g.poly([[3.2, 4], [8.6, 4], [9.2, 7.4], [6, 9], [3, 8.4]], 'water'); g.restore(5, 6, 6, 6, 'park');
    g.poly([[5, 10.6], [9, 11], [12.4, 13.6], [13.4, 18], [16, 23], [18.6, 30], [12, 30], [10.8, 24], [9.4, 20.4], [7.2, 19.2], [6, 15]], 'water');
    g.span('x', 22, 10, 16);
    g.rect(9, 8, 11, 9, 'airport'); g.rect(4, 22, 6, 23, 'airport');
    g.rect(15, 9, 17, 12, 'park', { keepRoads: true });
    g.label('PACIFIC OCEAN', 1, 22, 'water'); g.label('Mission Bay', 6, 5.4, 'river'); g.label('SAN DIEGO BAY', 12.2, 21, 'water');
    g.label('Coronado', 6, 26, 'park'); g.label('Point Loma', 3.8, 13, 'park'); g.label('Balboa Park', 16, 10.5, 'park'); g.label('Coronado Bridge', 13.5, 22.6, 'park');
    g.monument('lighthouse', 3, 16, 'Point Loma Lighthouse');
    g.monument('steeple', 16, 10, 'California Tower');
  },
  dc(g) {
    g.path([[12, 0], [14, 6], [15, 11]], 2, 'park', { keepRoads: true });             // Rock Creek Park
    g.rect(6, 13, 8, 15, 'park', { keepRoads: true });                                // Arlington
    g.rect(14, 14, 23, 15, 'park', { keepRoads: true });                              // National Mall
    g.set(24, 15, 'plaza');
    g.poly([[7, 0], [9.5, 0], [11, 7], [12.6, 12], [14.4, 17], [16.4, 21], [17.6, 30], [13.6, 30], [12.8, 22], [11, 17], [9.4, 12], [8.2, 6]], 'water');
    g.path([[30, 11], [25, 14.6], [20.5, 19], [16, 21]], 1.5, 'river', { bridge: true });
    g.restore(10, 10, 10, 10, 'park');
    g.span('x', 7, 8, 11); g.span('x', 12, 9, 13); g.span('x', 17, 11, 15); g.span('x', 22, 12, 17);
    g.rect(10, 21, 12, 24, 'airport');
    g.label('POTOMAC RIVER', 11.2, 9.5, 'water'); g.label('Anacostia', 23.6, 15.6, 'river'); g.label('National Mall', 19, 15.4, 'park');
    g.label('Rock Creek Park', 13.5, 3.5, 'park');
    g.label('Arlington', 7, 14, 'park'); g.label('Reagan National', 11, 22.5, 'park');
    g.monument('dome_white', 24, 14, 'U.S. Capitol');
    g.monument('obelisk', 19, 14, 'Washington Monument');
    g.monument('temple_white', 14, 15, 'Lincoln Memorial');
    g.monument('mansion', 18, 11, 'White House');
  },
  la(g) {
    g.freeway('y',17); g.freeway('x',17);
    g.poly([[0, 0], [3, 0], [2.6, 7], [3.6, 13], [5.2, 19], [6.2, 24], [7.6, 30], [0, 30]], 'water');
    g.poly([[3, 0], [4, 0], [3.6, 7], [4.6, 13], [6.2, 19], [7.2, 24], [8.6, 30], [7.6, 30], [6.2, 24], [5.2, 19], [3.6, 13], [2.6, 7]], 'beach', { keepRoads: true });
    g.rect(1, 13, 3, 13, 'pier');
    g.poly([[4, 0], [30, 0], [30, 2.6], [22, 3.2], [14, 3.6], [6, 3.4]], 'hills', { keepRoads: true });
    g.rect(19, 4, 22, 6, 'hills', { keepRoads: true });
    g.path([[24.5, 0], [24, 7], [25.5, 13], [25.5, 21], [23.5, 30]], 1, 'channel', { bridge: true });
    g.path([[6, 22], [11, 20], [16, 18.6]], 1, 'channel', { bridge: true });
    g.rect(8, 25, 11, 28, 'airport');
    g.rect(21, 20, 22, 21, 'park', { keepRoads: true });
    g.label('PACIFIC OCEAN', 1.4, 20, 'water'); g.label('Santa Monica Pier', 2, 12.2, 'park'); g.label('Hollywood Hills', 14, 1.4, 'park');
    g.label('Griffith Park', 20.5, 5, 'park'); g.label('L.A. River', 25.6, 17, 'river'); g.label('LAX', 9.5, 26.5, 'park');
    g.label('Ballona Creek', 10, 20.6, 'river'); g.label('Exposition Park', 21.5, 20.5, 'park');
    g.monument('observatory', 20, 4, 'Griffith Observatory');
  },
  ny(g) {
    g.poly([[8, 0], [11.3, 0], [12.2, 8], [11.8, 16], [11.2, 22], [10.6, 26.5], [7.6, 26.5], [8.4, 18], [9, 9]], 'water');
    g.poly([[19.6, 0], [21.6, 0], [21.2, 6], [22.6, 12], [22.2, 19], [20.8, 25.5], [17.4, 26.5], [19.6, 20], [20.2, 13], [19.2, 6]], 'water');
    g.poly([[0, 26], [11, 26], [16, 28], [22, 26.5], [30, 25.5], [30, 30], [0, 30]], 'water');
    g.restore(21, 10, 21, 13, 'lot'); g.restore(4, 28, 4, 28, 'lot'); g.restore(14, 28, 15, 28, 'park');
    g.rect(14, 3, 16, 9, 'park', { keepRoads: true }); g.rect(15, 5, 15, 6, 'water');
    g.set(15, 13, 'plaza'); g.rect(25, 21, 27, 23, 'park', { keepRoads: true });
    g.span('x', 12, 19, 23); g.span('x', 17, 19, 23); g.span('x', 22, 18, 22); g.span('x', 2, 8, 12);
    g.label('HUDSON RIVER', 9.8, 14, 'water'); g.label('EAST RIVER', 21.4, 18, 'water'); g.label('UPPER NEW YORK BAY', 12, 28.6, 'water');
    g.label('Central Park', 15, 4.5, 'park'); g.label('BROOKLYN', 26, 17, 'water'); g.label('QUEENS', 26, 6, 'water'); g.label('NEW JERSEY', 4, 12, 'water');
    g.label('Times Sq', 15.5, 13.4, 'park'); g.label('Prospect Park', 26, 22, 'park'); g.label('G.W. Bridge', 10, 1.6, 'park');
    g.monument('statue', 4, 28, 'Statue of Liberty');
  },
  sf(g) {
    g.freeway('y',22);
    g.poly([[0, 0], [30, 0], [30, 30], [26, 30], [25, 22], [24.4, 15], [25.2, 9], [23.4, 5.6], [17, 4.4], [11, 5], [5, 4.4], [1.6, 6.6], [1.4, 30], [0, 30]], 'water');
    g.rect(0, 0, 12, 1, 'hills');
    g.span('y', 7, 2, 4);
    g.restore(28, 10, 29, 13, 'lot'); g.span('x', 12, 25, 28);
    g.set(16, 1, 'plaza');
    g.rect(3, 13, 13, 14, 'park', { keepRoads: true }); g.rect(3, 6, 8, 9, 'park', { keepRoads: true });
    g.rect(11, 17, 12, 19, 'hills', { keepRoads: true }); g.rect(15, 26, 17, 28, 'park', { keepRoads: true });
    g.label('PACIFIC OCEAN', 0.7, 20, 'water'); g.label('SAN FRANCISCO BAY', 27.6, 20, 'water'); g.label('Golden Gate', 7.5, 3, 'park');
    g.label('Bay Bridge', 26.5, 11.6, 'park'); g.label('Golden Gate Park', 8, 13.5, 'park'); g.label('Presidio', 5.5, 7.5, 'park');
    g.label('Alcatraz', 16.5, 1.2, 'park'); g.label('Twin Peaks', 11.5, 18, 'park'); g.label('Treasure Is.', 28.5, 11, 'park'); g.label('Marin Headlands', 6, 0.6, 'park');
    g.monument('column', 19, 6, 'Coit Tower');
  },
};

/* ---------- Real venues — real names, tenants, sports and capacities (thousand seats) ----------
   [sport, x, y, name, seats, primary, accent, home team(s), old placeholder name] — placed on the nearest 2×2 block at game start */
const VENUES = {
  chi: [['baseball', 18, 2, 'Wrigley Field', 41, '#0e3386', '#cc3433', 'Cubs', 'North Side Ballpark'], ['baseball', 16, 25, 'Rate Field', 40, '#27251f', '#c4ced4', 'White Sox', 'South Side Ballpark'], ['football', 23, 20, 'Soldier Field', 61, '#0b162a', '#c83803', 'Bears · Fire', 'Lakefront Stadium'], ['arena', 9, 12, 'United Center', 21, '#ce1141', '#111111', 'Bulls · Blackhawks', 'West Side Arena']],
  ny:  [['arena', 14, 14, 'Madison Square Garden', 20, '#1d428a', '#f58426', 'Knicks · Rangers', 'Midtown Garden Arena'], ['baseball', 26, 6, 'Citi Field', 42, '#002d72', '#ff5910', 'Mets', 'Flushing Ballpark'], ['arena', 25, 21, 'Barclays Center', 18, '#111111', '#f2f2f2', 'Nets · Liberty', 'Brooklyn Arena']],
  la:  [['baseball', 23, 11, 'Dodger Stadium', 56, '#005a9c', '#f2f2f2', 'Dodgers', 'Chavez Ravine Ballpark'], ['football', 21, 21, 'LA Memorial Coliseum', 77, '#990000', '#ffc72c', 'USC Trojans', 'Exposition Park Coliseum'], ['arena', 22, 17, 'Crypto.com Arena', 19, '#552583', '#fdb927', 'Lakers · Clippers · Kings', 'Downtown L.A. Arena']],
  bos: [['baseball', 9, 11, 'Fenway Park', 37, '#0c2340', '#bd3039', 'Red Sox', 'Fenway Ballpark'], ['arena', 20, 9, 'TD Garden', 19, '#007a33', '#f2f2f2', 'Celtics · Bruins', 'North Station Arena']],
  phl: [['baseball', 21, 26, 'Citizens Bank Park', 43, '#e81828', '#002d72', 'Phillies', 'South Philly Ballpark'], ['football', 23, 28, 'Lincoln Financial Field', 69, '#004c54', '#a5acaf', 'Eagles', 'South Philly Stadium'], ['arena', 19, 28, 'Xfinity Mobile Arena', 20, '#006bb6', '#ed174c', '76ers · Flyers', 'South Philly Arena']],
  sf:  [['baseball', 24, 14, 'Oracle Park', 41, '#fd5a1e', '#27251f', 'Giants', 'China Basin Ballpark'], ['arena', 23, 18, 'Chase Center', 18, '#1d428a', '#ffc72c', 'Warriors · Valkyries', 'Mission Bay Arena']],
  sea: [['baseball', 13, 19, 'T-Mobile Park', 47, '#0c2c56', '#005c5c', 'Mariners', 'SoDo Ballpark'], ['football', 13, 17, 'Lumen Field', 68, '#002244', '#69be28', 'Seahawks · Sounders', 'SoDo Stadium']],
  dal: [['arena', 14, 11, 'American Airlines Center', 19, '#00538c', '#b8c4ca', 'Mavericks · Stars', 'Victory Park Arena'], ['football', 20, 23, 'Cotton Bowl', 92, '#7a1f2b', '#f2f2f2', 'Red River Rivalry', 'Cotton Bowl Stadium']],
  hou: [['baseball', 19, 15, 'Daikin Park', 41, '#002d62', '#eb6e1f', 'Astros', 'Downtown Houston Ballpark'], ['football', 14, 27, 'NRG Stadium', 72, '#03202f', '#a71930', 'Texans', 'South Loop Stadium'], ['arena', 20, 13, 'Toyota Center', 18, '#ce1141', '#c4ced4', 'Rockets', 'Downtown Houston Arena']],
  atl: [['football', 13, 17, 'Mercedes-Benz Stadium', 71, '#a71930', '#111111', 'Falcons · Atlanta United', 'Westside Stadium'], ['arena', 15, 18, 'State Farm Arena', 18, '#e03a3e', '#c1d32f', 'Hawks', 'Downtown Atlanta Arena'], ['football', 17, 22, 'Center Parc Stadium', 25, '#0039a6', '#cc0000', 'Georgia State', 'Summerhill Ballpark']],
  den: [['baseball', 16, 10, 'Coors Field', 50, '#33006f', '#c4ced4', 'Rockies', 'LoDo Ballpark'], ['football', 10, 15, 'Empower Field at Mile High', 76, '#fb4f14', '#002244', 'Broncos', 'Mile High Stadium'], ['arena', 13, 12, 'Ball Arena', 19, '#0e2240', '#fec524', 'Nuggets · Avalanche', 'Auraria Arena']],
  mia: [['arena', 16, 11, 'Kaseya Center', 20, '#98002e', '#f9a01b', 'Heat', 'Bayfront Arena'], ['baseball', 8, 17, 'loanDepot park', 37, '#00a3e0', '#ef3340', 'Marlins', 'Little Havana Ballpark']],
  phx: [['baseball', 15, 18, 'Chase Field', 48, '#a71930', '#e3d4ad', 'Diamondbacks', 'Downtown Phoenix Ballpark'], ['arena', 13, 18, 'Mortgage Matchup Center', 18, '#1d1160', '#e56020', 'Suns · Mercury', 'Downtown Phoenix Arena']],
  sd:  [['baseball', 14, 16, 'Petco Park', 41, '#2f241d', '#ffc425', 'Padres', 'East Village Ballpark']],
  nsh: [['football', 18, 15, 'Nissan Stadium', 69, '#0c2340', '#4b92db', 'Titans', 'East Bank Stadium'], ['arena', 13, 17, 'Bridgestone Arena', 17, '#041e42', '#ffb81c', 'Predators', 'Broadway Arena']],
  lv:  [['football', 14, 24, 'Allegiant Stadium', 65, '#111111', '#a5acaf', 'Raiders', 'Paradise Stadium'], ['arena', 16, 21, 'T-Mobile Arena', 18, '#b4975a', '#333f42', 'Golden Knights', 'Strip Arena']],
  aus: [['football', 16, 9, 'Darrell K Royal–Texas Memorial Stadium', 100, '#bf5700', '#f2f2f2', 'Texas Longhorns', 'University Stadium'], ['arena', 17, 7, 'Moody Center', 15, '#bf5700', '#333f48', 'Longhorns basketball', null]],
  dc:  [['baseball', 21, 23, 'Nationals Park', 41, '#ab0003', '#14225a', 'Nationals', 'Navy Yard Ballpark'], ['arena', 19, 12, 'Capital One Arena', 20, '#002b5c', '#e31837', 'Wizards · Capitals', 'Penn Quarter Arena']],
};

/* real street addresses + neighborhoods for venues */
const VENUE_ADDR = {
  'Wrigley Field': ['1060 W Addison St', 'Lakeview'], 'Rate Field': ['333 W 35th St', 'Bridgeport'], 'Soldier Field': ['1410 Special Olympics Dr', 'Museum Campus'], 'United Center': ['1901 W Madison St', 'Near West Side'],
  'Madison Square Garden': ['4 Pennsylvania Plaza', 'Midtown'], 'Citi Field': ['41 Seaver Way', 'Flushing'], 'Barclays Center': ['620 Atlantic Ave', 'Prospect Heights'],
  'Dodger Stadium': ['1000 Vin Scully Ave', 'Elysian Park'], 'LA Memorial Coliseum': ['3911 S Figueroa St', 'Exposition Park'], 'Crypto.com Arena': ['1111 S Figueroa St', 'Downtown'],
  'Fenway Park': ['4 Jersey St', 'Fenway–Kenmore'], 'TD Garden': ['100 Legends Way', 'West End'],
  'Citizens Bank Park': ['1 Citizens Bank Way', 'South Philadelphia'], 'Lincoln Financial Field': ['1 Lincoln Financial Field Way', 'South Philadelphia'], 'Xfinity Mobile Arena': ['3601 S Broad St', 'South Philadelphia'],
  'Oracle Park': ['24 Willie Mays Plaza', 'South Beach'], 'Chase Center': ['1 Warriors Way', 'Mission Bay'],
  'T-Mobile Park': ['1250 1st Ave S', 'SoDo'], 'Lumen Field': ['800 Occidental Ave S', 'SoDo'],
  'American Airlines Center': ['2500 Victory Ave', 'Victory Park'], 'Cotton Bowl': ['3750 The Midway', 'Fair Park'],
  'Daikin Park': ['501 Crawford St', 'Downtown'], 'NRG Stadium': ['NRG Pkwy', 'NRG Park'], 'Toyota Center': ['1510 Polk St', 'Downtown'],
  'Mercedes-Benz Stadium': ['1 AMB Dr NW', 'Westside'], 'State Farm Arena': ['1 State Farm Dr', 'Downtown'], 'Center Parc Stadium': ['755 Hank Aaron Dr SE', 'Summerhill'],
  'Coors Field': ['2001 Blake St', 'LoDo'], 'Empower Field at Mile High': ['1701 Bryant St', 'Sun Valley'], 'Ball Arena': ['1000 Chopper Cir', 'Auraria'],
  'Kaseya Center': ['601 Biscayne Blvd', 'Downtown'], 'loanDepot park': ['501 Marlins Way', 'Little Havana'],
  'Chase Field': ['401 E Jefferson St', 'Downtown'], 'Mortgage Matchup Center': ['201 E Jefferson St', 'Downtown'],
  'Petco Park': ['100 Park Blvd', 'East Village'], 'Nissan Stadium': ['1 Titans Way', 'East Bank'], 'Bridgestone Arena': ['501 Broadway', 'Downtown'],
  'Allegiant Stadium': ['3333 Al Davis Way', 'Paradise'], 'T-Mobile Arena': ['3780 S Las Vegas Blvd', 'The Strip'],
  'Darrell K Royal–Texas Memorial Stadium': ['2139 San Jacinto Blvd', 'UT Campus'], 'Moody Center': ['2001 Robert Dedman Dr', 'UT Campus'],
  'Nationals Park': ['1500 S Capitol St SE', 'Navy Yard'], 'Capital One Arena': ['601 F St NW', 'Penn Quarter'],
};
