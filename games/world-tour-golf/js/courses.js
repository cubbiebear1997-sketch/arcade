// courses.js — the twelve courses and the hole architect.
// Each hole is authored as a short design code (par/length, shape, water, bunkering, green, elevation) plus a name.
// genHole() turns that design into geometry using the course's land, turf, hazards and vegetation.
import * as C from './course.js';

const YD = C.YD;
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const PARK = { deep: '#34491f', rough: '#43632a', first: '#517a33', fw: '#5a8c3a', green: '#68a848', fringe: '#5f9440', tee: '#639a42', sand: '#eadfbd', sandHi: '#f3ead0', far: 0x3c5426, wall: ['#2f4a22', '#39582a', '#2a431f', '#446636'], blotA: 'rgba(70,60,25,0.09)', blotB: 'rgba(110,140,60,0.07)', blade: [0.25, 0.5, 0.36] };
const BASE = {
  alt: 190, windK: 1, stimpAdj: 0, fw: 16, green: [12.5, 16.5], greenSlope: 1, bunker: { style: 'park', depth: 0.75 },
  t: { amp: 9, wave: 95, ripple: 1.3, mound: 5.2, m0: 24, m1: 62, mf: 23, elevK: 1, cross: 0.012 }, roughW: 44, bank: 13, sea: 2.2,
  deep: { surf: 'deep', label: null, blade: [0.14, 0.3] }, pal: PARK, trees: [['oak', 0.55], ['maple', 0.3], ['spruce', 0.15]], treeDensity: 1,
  shrubs: null, backdrop: null, water: 0x24424a, carryAs: 'water', leaf: {},
};

// design code: "<par><len> <shape> <water> <bunkers> <green> <elev>|<name>"
//  len S/M/L/X · shape S straight, L/R dogleg, LL/RR sharp, Z/W double · water - none, pl/pr pond at the corner, gl/gr greenside,
//  gf fronting the green, c forced carry, i island green, ol/or shoreline · bunkers fNgN · green T tier, F false front, C crown, B bowl,
//  R redan, P plain · elev f flat, d down, u up, D big drop
const DEFS = [
  { key: 'north-shore', name: 'North Shore Country Club', tag: 'Chicago parkland · mature oaks', diff: 2, par: 72, yards: 7080, sig: 6,
    blurb: 'Classic Chicago-area parkland: mature oaks, rolling fairways, strategic bunkers.',
    holes: ['4M S - f1g2 P d|First Light', '5M L - f2g2 T f|Sheridan', '3M S gl f0g2 P f|Lagoon', '4L R - f2g3 F u|The Ridge', '4M L pl f1g2 P f|Skokie Bend', '3L S - f0g3 C f|Plateau', '4M L pl f1g3 T d|Oak Bend', '5S RR pr f2g2 P f|Gambler', '4L S - f2g2 F u|Homeward',
      '4M R - f1g3 T d|Tower Road', '3S S gf f0g2 B f|Wishing Well', '5L Z - f3g2 P f|Long Elm', '4S L - f2g3 C f|Temptation', '4X S - f2g2 P f|The Mile', '3M S - f0g4 T u|Bunker Hill', '4M R pr f1g2 F f|Willow Pond', '5M L gl f2g3 T d|Lakeside', '4L R gr f2g3 T u|The Clubhouse'] },
  { key: 'royal-highland', name: 'Royal Highland Links', tag: 'Scottish links · wind and pot bunkers', diff: 4, par: 70, yards: 7210, sig: 15,
    blurb: 'Firm, fast linksland: fescue, pot bunkers, dunes and a wind that never stops.',
    alt: 10, windK: 1.7, fw: 17, green: [13.5, 17], greenSlope: 0.9, firmK: 1.2, paths: false, bunker: { style: 'pot', depth: 1.5 }, roughW: 34, bank: 9, sea: 2.6,
    t: { amp: 5, wave: 60, ripple: 2.6, mound: 7.5, m0: 15, m1: 36, mf: 15, elevK: 0.4, cross: 0.006 },
    deep: { surf: 'deep', label: 'Fescue', blade: [0.22, 0.5] }, trees: [], treeDensity: 0,
    pal: { deep: '#8d8348', rough: '#737d3f', first: '#6f8a40', fw: '#789844', green: '#7dab4c', fringe: '#76a046', tee: '#78a046', sand: '#e2d3a6', sandHi: '#eee2bd', far: 0x77753f, wall: ['#77753f', '#84804a', '#6b6c3a', '#908a52'], blotA: 'rgba(140,120,50,0.12)', blotB: 'rgba(70,90,40,0.10)', blade: [0.14, 0.42, 0.45] },
    shrubs: { colors: [0xc9b42c, 0x5d6b2c, 0x7a5a8a, 0x64702e], n: 420, size: 1.3 }, water: 0x2c4d5c,
    holes: ['4M S or f2g2 P f|Burn Mouth', '4L L - f3g2 F f|Whins', '3M S - f0g4 C f|Wee Bogle', '5L S ol f3g2 P f|Lang Stride', '4M R or f2g3 T f|Cockle Shore', '4S L - f3g3 C f|Hinny', '3S S - f0g5 B f|Postbox', '4X S - f2g2 F u|Heich Road', '4M R - f2g3 P f|Turn Hame',
      '4L S ol f3g2 P f|Sea Gate', '3L S or f0g3 R f|Redan', '4M L - f3g2 T f|Dyke', '4M RR - f2g3 P f|Crook', '5M W - f4g3 F f|Lang Whang', '4L S - f3g2 C f|Heather Bank', '3M S ol f0g3 T f|Cliff Edge', '4X L ol f3g2 P f|The Road', '4M S - f2g3 F f|Hame'] },
  { key: 'great-lakes', name: 'Great Lakes National', tag: 'Northern Michigan · birch, pine and sand', diff: 3, par: 72, yards: 7150, sig: 16,
    blurb: 'Northern Michigan: birch and pine on sandy soil, with the big lake out past the bluff.',
    alt: 190, windK: 1.15, bunker: { style: 'waste', depth: 0.6 }, sea: 5, bank: 9,
    t: { amp: 12, wave: 90, ripple: 1.5, mound: 6, m0: 22, m1: 58, mf: 22, elevK: 1.1, cross: 0.014 },
    trees: [['birch', 0.34], ['pine', 0.36], ['spruce', 0.3]], treeDensity: 1.1,
    pal: Object.assign({}, PARK, { deep: '#3a4a24', sand: '#dccb9f', sandHi: '#e9dbb4', wall: ['#243d22', '#2f4a28', '#1f361e', '#3c5a30'] }), water: 0x1f4f66,
    holes: ['4M S - f1g2 P d|Pine Barrens', '5M R - f2g2 T f|Sleeping Bear', '4L L pl f2g2 F f|Birch Run', '3M S gr f0g2 P d|Kettle Pond', '4S R - f3g2 C u|Dune Climb', '4L S or f2g2 P d|Big Water', '3L S or f0g3 T f|Lighthouse', '5L LL - f3g2 P f|Manitou', '4M R - f2g3 F u|Ridgetop',
      '4M L - f2g2 T d|Tamarack', '5S Z pl f2g3 P f|Two-Hearted', '3S S gf f0g2 B f|Cedar Swamp', '4X S - f2g2 P f|Sand Plains', '4M RR pr f1g3 T f|Trout Lake', '3M S - f0g4 C u|Blowout', '5M L ol f2g2 F d|Leelanau', '4L R ol f2g3 P f|Empire Bluff', '4M S ol f2g3 T d|Sunset Shore'] },
  { key: 'pacific-crest', name: 'Pacific Crest Golf Club', tag: 'Oceanfront cliffs · small greens', diff: 4, par: 72, yards: 7020, sig: 6,
    blurb: 'Clifftop holes over the Pacific: windswept cypress, rock, and small, well-defended greens.',
    alt: 30, windK: 1.45, fw: 15, green: [10, 13.5], greenSlope: 1.05, sea: 11, bank: 6,
    t: { amp: 11, wave: 85, ripple: 1.6, mound: 5, m0: 22, m1: 55, mf: 20, elevK: 1.1, cross: 0.016 },
    trees: [['cypress', 0.7], ['pine', 0.2], ['rock', 0.1]], treeDensity: 0.45, rock: 0x6b665c,
    pal: Object.assign({}, PARK, { deep: '#56653a', rough: '#4d6b30', far: 0x4a5a34, wall: ['#3a4a2a', '#465832', '#324226', '#52643a'] }), water: 0x1c4a66,
    shrubs: { colors: [0x6b7a3a, 0xc9a23a, 0x8a9a52], n: 260, size: 1.2 },
    holes: ['4M S - f1g2 P d|Headland', '5M R or f2g2 P f|Sea Lion Cove', '4S L ol f2g3 C f|Cypress Point', '3M S ol f0g2 P d|Spindrift', '4L R or f2g2 F u|Lookout', '5L S or f3g2 T f|Long Reach', '3S S or f0g4 B D|Postage', '4L RR or f1g2 P f|The Chasm', '4M S or f2g3 F f|Breakers',
      '4M L ol f2g2 P f|Tidepool', '4L S - f3g2 T u|Fog Bank', '3L S - f0g3 C f|Coyote Ridge', '4M R - f2g3 P u|Monterey Pine', '5M Z - f3g3 F f|Dogleg Canyon', '4S L ol f2g3 C d|Whale Watch', '3X S ol f0g2 P f|The Carry', '4L R ol f2g2 T f|Lone Cypress', '5M L ol f2g3 P f|Pacific Finish'] },
  { key: 'magnolia', name: 'Magnolia National', tag: 'Southern championship · fast greens', diff: 5, par: 72, yards: 7480, sig: 12,
    blurb: 'Towering pines, flowering borders, white sand and the fastest greens on tour.',
    alt: 100, stimpAdj: 1.6, fw: 17.5, green: [13, 17.5], greenSlope: 1.3, bunker: { style: 'park', depth: 0.9 },
    t: { amp: 13, wave: 110, ripple: 1.0, mound: 4, m0: 26, m1: 64, mf: 26, elevK: 1.5, cross: 0.018 },
    deep: { surf: 'deep', label: 'Pine straw', blade: [0.02, 0.05] }, trees: [['pine', 0.72], ['oak', 0.16], ['cherry', 0.12]], treeDensity: 1.25, leaf: { cherry: [0.93, 0.5, 0.82] },
    pal: { deep: '#7b5c38', rough: '#2f6b2a', first: '#3a7c30', fw: '#3f8a34', green: '#56a544', fringe: '#479438', tee: '#4a9638', sand: '#f4efe0', sandHi: '#ffffff', far: 0x2f5426, wall: ['#1f3a1c', '#274522', '#1a3218', '#2f5028'], blotA: 'rgba(90,55,25,0.14)', blotB: 'rgba(150,100,50,0.10)', blade: [0.3, 0.6, 0.3] },
    shrubs: { colors: [0xe0457b, 0xf2a0c0, 0xffffff, 0xc22a6a, 0xff7fa8], n: 520, size: 1.5 }, water: 0x1f3d38,
    holes: ['4L R - f1g2 F u|Wisteria', '5M L - f2g3 T d|Crape Myrtle', '4S S - f4g2 C f|Sweetbay', '3X S - f0g3 F d|Gardenia', '4X L - f2g2 T u|Live Oak', '3M S - f0g2 T D|Jessamine', '4L S - f0g5 P u|Loblolly', '5L R - f1g1 B u|Palmetto', '4L L - f0g2 F d|Honeysuckle',
      '4X L - f1g2 P d|Longleaf', '4X R gl f0g1 P d|Cypress Knee', '3S S gf f0g3 P f|Mockingbird', '5S LL pl f0g4 T f|Azalea Walk', '4L L - f0g1 T f|Sweetgum', '5S S gf f0g2 F d|Mimosa', '3M S gl f0g3 T d|Tupelo', '4L S - f0g2 C u|Spanish Moss', '4L R - f2g2 T u|Verandah'] },
  { key: 'sonoran', name: 'Sonoran Canyon', tag: 'Desert · red rock and saguaro', diff: 3, par: 71, yards: 7350, sig: 6,
    blurb: 'Ribbons of green through red rock and saguaro. Miss the grass and you are in the desert.',
    alt: 720, windK: 0.9, firmK: 1.15, fw: 16.5, roughW: 27, bunker: { style: 'waste', depth: 0.55 }, carryAs: 'sand',
    t: { amp: 10, wave: 80, ripple: 1.8, mound: 8, m0: 20, m1: 46, mf: 18, elevK: 1.3, cross: 0.014 },
    deep: { surf: 'desert', label: 'Desert', blade: [0, 0] }, trees: [['saguaro', 0.5], ['rock', 0.3], ['mesquite', 0.2]], treeDensity: 0.75, rock: 0xa4532e, leaf: { mesquite: [0.2, 0.3, 0.32] },
    pal: { deep: '#b98858', rough: '#4e7a30', first: '#56883a', fw: '#5c963c', green: '#66a846', fringe: '#5f9c40', tee: '#62a042', sand: '#e6cfa0', sandHi: '#f2e0b8', far: 0xa87a50, wall: ['#9a6a44', '#aa7a50', '#8a5c3a', '#b4855a'], blotA: 'rgba(120,60,30,0.14)', blotB: 'rgba(220,180,120,0.12)', blade: [0.25, 0.5, 0.36] },
    shrubs: { colors: [0x7a8244, 0x8f9450, 0x6a7238, 0xc9b44a], n: 520, size: 0.9 }, backdrop: { type: 'mountains', color: '#9a5a3c', hi: '#c98a5e', snow: 0, h: 430 }, water: 0x2a5a66,
    holes: ['4M S - f2g2 P d|Arroyo', '4L R c f2g2 F f|The Wash', '3M S - f0g3 C d|Saguaro', '5L L - f3g2 T u|Mesa', '4S RR - f3g3 P f|Rattler', '4L S - f2g2 T u|Red Wall', '3L S c f0g2 P D|Canyon Drop', '4M L - f2g3 F f|Ocotillo', '5M Z - f3g2 P d|Coyote Run',
      '4M R - f2g2 C u|Javelina', '4X S - f2g2 P f|Long Shadow', '3S S - f0g4 B f|Prickly Pear', '4M L c f1g3 T f|Dry Creek', '4L RR - f2g2 F u|Switchback', '5L S - f4g2 P d|Thunderbird', '3M S - f0g3 T u|Hoodoo', '4S L - f3g3 C d|Gila', '4L R gr f2g3 T f|Oasis'] },
  { key: 'alpine', name: 'Alpine Summit', tag: 'High altitude · huge elevation change', diff: 4, par: 72, yards: 7400, sig: 14,
    blurb: 'Mountain golf at 7,000 feet. The ball flies a club further and the drops are enormous.',
    alt: 2150, windK: 1.1, fw: 15.5, green: [12, 15.5], sea: 3, bank: 10,
    t: { amp: 20, wave: 105, ripple: 1.8, mound: 9, m0: 22, m1: 54, mf: 24, elevK: 2.3, cross: 0.03 },
    trees: [['spruce', 0.74], ['rock', 0.14], ['birch', 0.12]], treeDensity: 1.25, rock: 0x7d7f84,
    pal: Object.assign({}, PARK, { deep: '#2f4526', rough: '#3f632e', fw: '#549040', green: '#63a84c', far: 0x34492c, wall: ['#1f3524', '#28402a', '#1a2e20', '#304a30'] }), water: 0x1d5560,
    shrubs: { colors: [0xf2e04a, 0x8a5ac0, 0xffffff, 0xe06a8a], n: 380, size: 0.55 }, backdrop: { type: 'mountains', color: '#5a6672', hi: '#8a96a2', snow: 0.55, h: 620 },
    holes: ['4M S - f1g2 P D|First Chair', '5L R - f2g2 T d|Glacier Run', '3M S gf f0g2 P D|Tarn', '4L L - f2g3 F u|Switchback', '4S R pr f2g2 C d|Marmot', '5M LL pl f2g3 P f|Alpenglow', '3L S - f0g3 T u|Cornice', '4L S - f2g2 P D|The Plunge', '4M R - f2g3 F u|Midstation',
      '4L L - f2g2 T D|Avalanche', '3S S gl f0g3 B d|Waterfall', '5L Z - f3g2 P u|Long Ascent', '4M R - f1g3 C f|Meadow', '4X S - f2g2 F d|Valley View', "3X S c f0g2 P D|Eagle's Nest", '4M LL pl f2g2 T f|Mirror Lake', '5M R - f3g3 P d|Timberline', '4L L gl f2g3 T D|Base Lodge'] },
  { key: 'sakura', name: 'Sakura Mountain Club', tag: 'Japan · cherry blossom gardens', diff: 3, par: 72, yards: 6890, sig: 5,
    blurb: 'Immaculate garden golf under cherry blossom, with the volcano on the horizon.',
    alt: 420, windK: 0.8, stimpAdj: 0.5, fw: 15.5, green: [12, 15.5], bunker: { style: 'park', depth: 0.8 },
    t: { amp: 9, wave: 90, ripple: 1.0, mound: 4.5, m0: 24, m1: 60, mf: 24, elevK: 1.1, cross: 0.012 },
    trees: [['cherry', 0.46], ['maple', 0.22], ['pine', 0.32]], treeDensity: 1.05, leaf: { cherry: [0.94, 0.62, 0.84], maple: [0.02, 0.62, 0.4] },
    pal: Object.assign({}, PARK, { deep: '#2f4a22', rough: '#3d682c', fw: '#4f9038', green: '#62ac48', sand: '#efe6cc', sandHi: '#fbf5e2', wall: ['#243f22', '#2e4c28', '#b06a8a', '#3a5a30'] }), water: 0x1f4a44,
    shrubs: { colors: [0xf7b8d0, 0xe85a8a, 0xffffff, 0x3f7a34], n: 360, size: 1.2 }, backdrop: { type: 'volcano', color: '#5c6a86', hi: '#8f9ab4', snow: 0.42, h: 760 },
    holes: ['4M S - f2g2 P d|Torii', '4S L gl f2g3 C f|Koi Pond', '3M S gf f0g2 P f|Moon Bridge', '5M R - f3g2 T u|Bamboo Walk', '4M L - f2g3 F f|Tea House', '3S S i f0g0 P f|Lantern', '4L R pr f2g2 T d|Crane', '5S Z pl f2g3 P f|Dragonfly', '4M S - f3g2 F u|Stone Garden',
      '4M R - f2g2 P d|Maple Gate', '5M L gl f2g3 T f|Blossom Way', '3M S - f0g4 C u|Shrine', '4S RR - f3g3 B f|Fox', '4L S - f2g2 F f|Cedar Row', '3L S gr f0g2 T d|Reflection', '4M L pl f2g3 P f|Heron', '5L R - f3g2 T u|Mountain Road', '4M S gf f2g2 F d|Sakura'] },
  { key: 'emerald', name: 'Emerald Pacific Resort', tag: 'Tropical island · ocean carries', diff: 3, par: 73, yards: 7510, sig: 6,
    blurb: 'Palms, black lava and ocean carries on a tropical island.',
    alt: 15, windK: 1.3, fw: 17.5, green: [13.5, 17], sea: 3.2, bank: 8, roughW: 34, bunker: { style: 'park', depth: 0.7 },
    t: { amp: 8, wave: 85, ripple: 1.4, mound: 6, m0: 20, m1: 50, mf: 20, elevK: 1, cross: 0.012 },
    deep: { surf: 'desert', label: 'Lava rock', blade: [0, 0] }, trees: [['palm', 0.72], ['rock', 0.2], ['oak', 0.08]], treeDensity: 0.75, rock: 0x2c2b2d,
    pal: { deep: '#3b3a38', rough: '#3f8a3a', first: '#489640', fw: '#4fa444', green: '#62b850', fringe: '#57ac48', tee: '#58ac48', sand: '#f3ead2', sandHi: '#fffaf0', far: 0x3a6a3a, wall: ['#2a5a2c', '#347034', '#255026', '#3e7c3c'], blotA: 'rgba(20,20,20,0.16)', blotB: 'rgba(80,110,60,0.10)', blade: [0.3, 0.62, 0.36] },
    shrubs: { colors: [0xe8362e, 0xff8a2a, 0xf6d23a, 0x3c8a3a, 0xff5a9a], n: 420, size: 1.2 }, backdrop: { type: 'volcano', color: '#3e5c44', hi: '#5c7a58', snow: 0, h: 520 }, water: 0x148aa0,
    holes: ['5M S - f2g2 P d|Aloha', '4M R or f2g2 F f|Trade Winds', '3M S or f0g3 P d|Blowhole', '4L L - f2g3 T u|Lava Field', '5L R or f3g2 P f|Long Board', '4S L ol f3g3 C f|Reef Break', '3S S i f0g0 B f|Honu', '4L S ol f2g2 F f|Black Sand', '5M LL - f2g3 T u|Volcano',
      '4M R - f2g2 P d|Plumeria', '3L S ol f0g2 T f|Sea Cliff', '5S Z pl f2g3 P f|Lagoon', '4M L - f3g2 F u|Banyan', '4L R or f2g3 C f|Shorebreak', '3M S c f0g3 P D|Crater', '4X S or f2g2 T f|Coastline', '4M LL ol f2g3 P d|Sunset Point', '5L L ol f3g3 F f|Mahalo'] },
  { key: 'atlantic', name: 'Atlantic Dunes', tag: 'Long Island · firm turf, big bunkers', diff: 5, par: 70, yards: 7300, sig: 6,
    blurb: 'Firm turf, golden fescue and bunkers the size of tennis courts, all of it in the wind.',
    alt: 15, windK: 1.55, firmK: 1.25, stimpAdj: 1, fw: 15, green: [12.5, 16], greenSlope: 1.2, bunker: { style: 'waste', depth: 1.0 }, roughW: 33, bank: 9,
    t: { amp: 7, wave: 70, ripple: 2.2, mound: 6.5, m0: 16, m1: 40, mf: 17, elevK: 0.7, cross: 0.01 },
    deep: { surf: 'deep', label: 'Fescue', blade: [0.24, 0.55] }, trees: [['pine', 0.55], ['mesquite', 0.45]], treeDensity: 0.22, leaf: { mesquite: [0.23, 0.36, 0.3] },
    pal: { deep: '#9a8a4c', rough: '#6c7c3c', first: '#648a3c', fw: '#6c9a40', green: '#72aa48', fringe: '#6ca042', tee: '#6ea244', sand: '#ead9ad', sandHi: '#f6e9c6', far: 0x7d7a44, wall: ['#6a6c3a', '#7a7a44', '#5c6234', '#868250'], blotA: 'rgba(150,120,50,0.13)', blotB: 'rgba(80,100,40,0.10)', blade: [0.13, 0.45, 0.47] },
    shrubs: { colors: [0x55703a, 0x6a7c40, 0x8a8a4a], n: 360, size: 1.3 }, water: 0x27505c,
    holes: ['4M S - f3g2 P f|Inlet', '3L S - f0g4 C u|Windmill', '4L R - f3g3 F f|Bayberry', '4X S - f3g2 P u|Long Road', '5M Z - f4g3 T f|Zigzag', '4M L pl f3g2 P f|The Pond', '3M S - f0g5 R f|Redan Dune', '4S RR - f4g3 C f|Short Dune', '4L S - f3g2 F u|Plateau',
      '4L L - f3g3 T d|Eastward', '3S S - f0g5 B f|Sandbox', '4X R - f3g2 P f|Beach Plum', '4M S - f4g2 F u|Hilltop', '4L LL - f3g3 P d|Elbow', '4M R - f3g2 C f|Scrub Oak', '5L W - f4g3 T f|The Narrows', '3M S gl f0g4 P f|Eel Pot', '4X S - f3g3 F u|Home'] },
  { key: 'mackinac', name: 'Mackinac Island Grand', tag: 'Lake Huron · Victorian resort golf', diff: 2, par: 70, yards: 6450, sig: 17,
    blurb: 'Short, charming island golf above Lake Huron, lilacs in bloom and the straits beyond.',
    alt: 190, windK: 1.2, fw: 16.5, green: [12, 15.5], greenSlope: 0.9, sea: 6, bank: 9,
    t: { amp: 10, wave: 85, ripple: 1.3, mound: 5, m0: 23, m1: 58, mf: 22, elevK: 1.2, cross: 0.014 },
    trees: [['maple', 0.34], ['birch', 0.26], ['spruce', 0.24], ['oak', 0.16]], treeDensity: 1.1,
    pal: Object.assign({}, PARK, { wall: ['#2a4526', '#34522c', '#253e22', '#3e6034'] }), water: 0x1e5a78,
    shrubs: { colors: [0xb08ad8, 0x8a5ac0, 0xd8b8ee, 0xffffff], n: 420, size: 1.4 },
    holes: ['4M S ol f1g2 P d|Grand Porch', '4S L - f2g2 C f|Carriage Road', '3M S or f0g2 P d|Round Island', '5M R - f2g2 T f|Fort Hill', '4M L - f1g3 F u|Arch Rock', '3S S gf f0g2 B f|Lilac', '4L S or f2g2 P f|Straits', '4M RR - f2g3 T d|Sugar Loaf', '4S R - f2g2 C u|Jewel',
      '4M L ol f2g2 P d|Huron Shore', '3L S - f0g3 T f|Skull Cave', '4M S - f2g2 F u|Cadotte', '5S Z pl f2g3 P f|Turtle Park', '4L R - f2g2 T f|British Landing', '3M S ol f0g3 P d|Lake Shore', "4M L - f1g2 C f|Hubbard's Annex", '4S RR - f3g3 B f|The Woods', '4L S ol f2g3 T d|The Grand'] },
  { key: 'international', name: 'The International Championship', tag: 'Modern stadium course · water everywhere', diff: 5, par: 72, yards: 7850, sig: 5,
    blurb: 'A modern tournament brute: long, tight, and wet on almost every hole.',
    alt: 60, windK: 1.15, stimpAdj: 1.2, fw: 15, green: [13, 17], greenSlope: 1.15, bunker: { style: 'park', depth: 0.85 },
    t: { amp: 5, wave: 80, ripple: 0.9, mound: 6.5, m0: 20, m1: 48, mf: 19, elevK: 0.6, cross: 0.008 },
    trees: [['palm', 0.34], ['oak', 0.44], ['maple', 0.22]], treeDensity: 0.7,
    pal: Object.assign({}, PARK, { rough: '#3a6a2c', fw: '#4e9238', green: '#60ae48', sand: '#f6f1e2', sandHi: '#ffffff', wall: ['#2a4a26', '#34582c', '#254022', '#3e6634'] }), water: 0x1c4e6a,
    shrubs: { colors: [0xe84a3a, 0xffffff, 0xf2c83a, 0x3a7a34], n: 300, size: 1.1 },
    holes: ['4L S pr f2g2 P f|Opening Ceremony', '5L L pl f3g2 T f|Boulevard', '3L S gf f0g2 P f|Fountain', '4X R gr f2g3 F f|Embassy', '4L LL pl f2g2 T f|Meridian', '3M S i f0g0 P f|The Island', '5X Z pr f3g3 P f|Marathon', '4S L gl f3g3 C f|Risk', '4X S gr f2g2 F u|Grandstand',
      '4L R pr f2g3 T f|Skyline', '5M RR gf f2g2 P f|Reward', '3X S gl f0g3 T f|Long Iron', '4L L c f2g2 P f|Canal', '4X S pl f3g2 F f|Avenue', '5L W gl f3g3 T f|Double Cross', '4M RR pr f2g3 C f|Peninsula', '3M S i f0g1 T f|Amphitheater', '4X L gl f2g3 T f|Championship'] },
  { key: 'sawgrass', gs: { 17: { a: 11.5, b: 12.5, l1: 0.05, l2: 0.06, l3: 0, th: 0.3, tp: 0 } }, name: 'Sawgrass Marsh Stadium', tag: 'Florida stadium course · a tribute, not a replica', diff: 5, par: 72, yards: 7245, sig: 16,
    blurb: 'A tribute to the famous Florida stadium course: tight, flat, wet, with waste bunkers, small greens and an island par 3 at the 17th.',
    alt: 5, windK: 1.25, stimpAdj: 1.3, fw: 14.5, green: [11, 14.5], greenSlope: 1.15, bunker: { style: 'waste', depth: 0.7 }, sea: 1.3, bank: 7, roughW: 34,
    t: { amp: 3.5, wave: 75, ripple: 0.9, mound: 7, m0: 19, m1: 44, mf: 16, elevK: 0.4, cross: 0.006 },
    trees: [['palm', 0.4], ['oak', 0.32], ['pine', 0.28]], treeDensity: 0.95,
    pal: Object.assign({}, PARK, { deep: '#3d4a26', rough: '#3a6a2c', fw: '#4c9238', green: '#5eae48', sand: '#efe6cc', sandHi: '#fbf6e4', wall: ['#28452a', '#33552f', '#223c24', '#3d6236'] }), water: 0x1d3f42,
    shrubs: { colors: [0x4a7a3a, 0x6a8a44, 0xe8d04a, 0xd85a8a], n: 320, size: 1.2 },
    holes: ['4M R - f2g2 P f|Handshake', '5S L - f2g3 T f|Pine Alley', '3M S - f0g3 C f|Waste Not', '4S S gf f1g2 F f|The Moat', '4X R - f3g2 P f|Long Haul', '4M S - f2g3 T f|Palmetto', '4L S pl f2g2 P f|Gator Bank', '3X S - f0g4 P f|The Slog', '5L L - f3g2 C f|Marsh Bend',
      '4M L - f2g2 T f|The Turn', '5M R gr f3g2 P f|Crossroads', '4S L pl f2g3 C f|Tempter', '3M S gl f0g2 T f|Bulkhead', '4X S pl f2g2 F f|Narrow Way', '4L R - f2g3 P f|Live Oak', '5S L gr f1g1 T f|Last Chance', '3S S i f0g1 P f|The Island', '4L LL ol f2g2 T f|The Walk Home'] },
  // ---- tributes to three of the most famous courses in the game. Pars and yardages follow the published cards;
  //      hole shapes, hazards and elevation follow how each hole is known to play. They are not surveyed replicas.
  { key: 'carmel', gs: { 7: { a: 6.2, b: 8.2, l2: 0.08 }, 5: { a: 8, b: 13 }, 8: { a: 7.5, b: 11, ff: 0.5 }, 14: { a: 9, b: 9.5, th: 0.6, tp: -1 }, 17: { a: 15.5, b: 7, l2: 0.3, p2: 0, l1: 0, rot: 0.5 }, 18: { a: 9, b: 13 } }, name: 'Carmel Cliffs Golf Links', tag: 'Tribute to the Monterey Peninsula classic', tribute: true, diff: 4, sig: 6,
    blurb: 'Tiny greens, and nine holes hung on the cliffs above the Pacific: out along the cove from the 4th to the 10th, back to the ocean for the last two.',
    yardsExact: [381, 516, 404, 331, 195, 540, 106, 428, 504, 446, 390, 202, 445, 580, 397, 403, 178, 543],
    alt: 20, windK: 1.45, stimpAdj: 0.6, fw: 15.5, green: [8.8, 12], greenSlope: 1.1, sea: 12, bank: 6, bunker: { style: 'park', depth: 0.85 },
    t: { amp: 10, wave: 85, ripple: 1.6, mound: 5, m0: 22, m1: 55, mf: 20, elevK: 1.15, cross: 0.018 },
    trees: [['cypress', 0.66], ['pine', 0.26], ['rock', 0.08]], treeDensity: 0.5, rock: 0x6b665c,
    pal: Object.assign({}, PARK, { deep: '#5a683a', rough: '#4c6c30', fw: '#58903a', green: '#66aa48', sand: '#f0e8d2', sandHi: '#fffaf0', far: 0x4a5a34, wall: ['#3a4a2a', '#465832', '#324226', '#52643a'] }), water: 0x1a4c6c,
    shrubs: { colors: [0x6b7a3a, 0xc9a23a, 0x8a9a52, 0xd8d0a0], n: 280, size: 1.1 }, club: { wall: 0xe9e2d0, roof: 0x6a4a3a },
    holes: ['4M R - f2g2 P f|Opening Bend', '5S S - f3g2 P f|The Barranca', '4M L - f2g2 F d|To the Sea', '4S S or f3g2 C f|Cove Edge', '3M S or f0g3 P f|Clifftop', '5M S or f2g2 P u|The Headland', '3S S or f0g5 B D|The Little One', '4M R or f0g4 F f|Over the Chasm', '4X S or f1g2 P d|Sea Wall',
      '4L S or f2g2 P f|Carmel Beach', '4M S - f2g3 F u|Turn Inland', '3L S - f0g4 C f|Table Top', '4L S - f3g2 F u|The Climb', '5L R - f2g2 T u|Long Way Home', '4M S - f2g3 P f|Seventeen Mile', '4M R - f2g3 P d|Down to the Cove', '3M S ol f0g4 T f|The Hourglass', '5M L ol f2g3 P f|The Finisher'] },
  { key: 'georgia', gs: { 10: { tu: 0.026, tv: 0.012 }, 12: { a: 17, b: 5.2, l2: 0.12, p2: 0, l1: 0, l3: 0, rot: 0.42, ff: 0.5, tv: 0.02 }, 3: { a: 14, b: 8, l1: 0.15, rot: -0.3 }, 6: { th: 0.75, tp: 2 }, 9: { ff: 1.0, tv: 0.035 }, 13: { a: 15, b: 12, tv: 0.022 }, 14: { th: 0.8, tp: -3, ff: 0.6 }, 15: { a: 16, b: 8.5, ff: 0.4, rot: 0.1 }, 16: { a: 12, b: 17, tu: -0.03, th: 0.5, ts: 0.9, tc: 0.3 }, 18: { a: 9.5, b: 17, th: 0.55, tp: 0 } }, name: 'Georgia Pines National', tag: 'Tribute to the home of the spring major', tribute: true, diff: 5, sig: 11,
    blurb: 'Towering pines, white sand, flowering borders and savage greens. The corner at 11, 12 and 13 decides everything.',
    yardsExact: [445, 585, 350, 240, 495, 180, 450, 570, 460, 495, 520, 155, 545, 440, 550, 170, 440, 465],
    alt: 100, windK: 0.95, stimpAdj: 2.2, fw: 19, green: [12, 16.3], greenSlope: 1.4, bunker: { style: 'park', depth: 0.95 }, paths: false,
    t: { amp: 14, wave: 115, ripple: 0.9, mound: 3.5, m0: 28, m1: 66, mf: 26, elevK: 1.7, cross: 0.02 },
    deep: { surf: 'deep', label: 'Pine straw', blade: [0.02, 0.05] }, trees: [['pine', 0.74], ['oak', 0.14], ['cherry', 0.12]], treeDensity: 1.3, leaf: { cherry: [0.93, 0.5, 0.82] },
    pal: { deep: '#7b5c38', rough: '#2f6e2a', first: '#377a2e', fw: '#3d8a32', green: '#55a843', fringe: '#469637', tee: '#499838', sand: '#f7f3e6', sandHi: '#ffffff', far: 0x2f5426, wall: ['#1f3a1c', '#274522', '#1a3218', '#2f5028'], blotA: 'rgba(90,55,25,0.14)', blotB: 'rgba(150,100,50,0.10)', blade: [0.3, 0.6, 0.3] },
    shrubs: { colors: [0xe0457b, 0xf2a0c0, 0xffffff, 0xc22a6a, 0xff7fa8, 0xd03a5a], n: 640, size: 1.5 }, water: 0x1f3d38, club: { wall: 0xfaf8f0, roof: 0x2f4a3a },
    card: '2025 Masters card (par 72, 7,555 yards)',
    // every hole set by hand: where it bends, where each bunker sits, which side the water is on
    hx: {
      1: { bends: [[290, -0.2]], fb: [[150, 21, 1]], gb: [[-1, -0.35]] },                                   // Tea Olive: uphill, bends right past the big bunker on the right
      2: { bends: [[330, 0.44]], fb: [[262, 22]], gb: [[-0.85, -0.85], [0.85, -0.85]] },                    // Pink Dogwood: downhill and left, bunker right off the tee, two guarding the front
      3: { fb: [[82, -17], [64, -20]], gb: [[-1, -0.1]] },                                                  // Flowering Peach: the cluster of bunkers left, one at the green
      4: { gb: [[0.85, -0.85], [-1, -0.45]] },                                                              // Flowering Crab Apple
      5: { bends: [[300, 0.3]], fb: [[188, -19], [170, -22]], gb: [[0.15, 1.3]] },                          // Magnolia: two deep bunkers inside the corner, one behind
      6: { gb: [[-0.7, -1.05]] },                                                                           // Juniper
      7: { gb: [[-0.8, -0.95], [0, -1.2], [0.8, -0.95], [-0.6, 1.15], [0.6, 1.15]] },                       // Pampas: five around the green
      8: { bends: [[410, 0.36]], fb: [[262, 20, 1]], gb: [] },                                              // Yellow Jasmine: uphill, bunker right, no sand at the green
      9: { bends: [[300, 0.28]], gb: [[-1, -0.75], [-1.05, 0.05]] },                                        // Carolina Cherry: two left of a green that sheds everything short
      10: { bends: [[190, 0.2], [290, 0.22]], fb: [[62, 5, 1]], gb: [[1, -0.3]] },                          // Camellia: plunges and sweeps left past the big bunker short of the green
      11: { bends: [[330, -0.16]], gb: [[0.55, 1.2]] },                                                     // White Dogwood: pond left of the green, bunker behind
      12: { gb: [[0, -1.35], [-0.4, 1.5], [0.45, 1.5]] },                                                   // Golden Bell: creek in front, one bunker front, two behind
      13: { bends: [[245, 0.62]], gb: [[-0.5, 1.2], [0.2, 1.25], [0.85, 1.0], [-1, 0.5]] },                 // Azalea: hard left around the corner, creek in front, four behind
      14: { bends: [[285, 0.2]], gb: [] },                                                                  // Chinese Fir: no bunkers at all
      15: { gb: [[1, -0.15]] },                                                                             // Firethorn: pond in front, one bunker right
      16: { gb: [[1, -0.6], [1, 0.5], [-0.55, 1.25]] },                                                     // Redbud: water left, three bunkers
      17: { gb: [[-0.7, -1.0], [0.6, -1.0]] },                                                              // Nandina: two in front
      18: { bends: [[285, -0.42]], fb: [[168, -19], [150, -22]], gb: [[-0.9, -0.8], [1, 0.05]] },           // Holly: up the chute, right at the two bunkers
    },
    holes: ['4L R - f1g1 F u|Tea Olive', '5L L - f1g2 T d|Pink Dogwood', '4S S - f2g1 C u|Flowering Peach', '3X S - f0g2 F f|Flowering Crab Apple', '4X L - f2g1 T u|Magnolia', '3M S - f0g1 T d|Juniper', '4L S - f0g5 P u|Pampas', '5L L - f1g0 B u|Yellow Jasmine', '4L L - f0g2 F d|Carolina Cherry',
      '4X L - f1g1 P D|Camellia', '4X R gl f0g1 P d|White Dogwood', '3S S gf f0g3 P f|Golden Bell', '5S LL gf f0g4 T f|Azalea', '4L L - f0g0 F u|Chinese Fir', '5M S gf f0g1 F d|Firethorn', '3M S gl f0g3 T f|Redbud', '4L S - f0g2 C u|Nandina', '4L R - f2g2 T u|Holly'] },
  { key: 'barrens', gs: { 10: { a: 8.5, b: 10 }, 8: { a: 7.5, b: 9, crown: 0.4 }, 5: { a: 12, b: 17, tv: 0.03 }, 2: { a: 13, b: 15, crown: 0.45 }, 14: { a: 11, b: 14 } }, name: 'Pine Barrens Club', tag: 'Tribute to the New Jersey sand-barrens legend', tribute: true, diff: 5, sig: 9,
    blurb: 'Islands of turf in a sea of sand and scrub pine. There is no rough to speak of: you are on the grass or you are in the waste.',
    yardsExact: [421, 368, 198, 499, 238, 394, 636, 326, 459, 161, 397, 337, 486, 220, 615, 475, 345, 482],
    alt: 30, windK: 1.0, stimpAdj: 1.2, fw: 18, green: [13, 16.5], greenSlope: 1.3, bunker: { style: 'waste', depth: 1.1 }, carryAs: 'sand', paths: false, roughW: 25, bank: 9,
    t: { amp: 12, wave: 80, ripple: 1.9, mound: 8, m0: 19, m1: 44, mf: 17, elevK: 1.3, cross: 0.014 },
    deep: { surf: 'desert', label: 'Sandy waste', blade: [0, 0] }, trees: [['pine', 0.6], ['mesquite', 0.22], ['oak', 0.18]], treeDensity: 1.25, leaf: { mesquite: [0.24, 0.34, 0.28] },
    pal: { deep: '#cdbb8c', rough: '#46702e', first: '#4f7e34', fw: '#568c38', green: '#63a646', fringe: '#5a983e', tee: '#5c9a40', sand: '#e4d4a6', sandHi: '#f2e6c4', far: 0x3a5a2c, wall: ['#1f3a1c', '#284522', '#1a3218', '#30502a'], blotA: 'rgba(110,90,50,0.16)', blotB: 'rgba(240,225,180,0.14)', blade: [0.25, 0.5, 0.36] },
    shrubs: { colors: [0x5a6c34, 0x6f7c3e, 0x8a8a4a, 0x4a5c2c], n: 620, size: 1.0 }, water: 0x23464a, club: { wall: 0xd9d2c0, roof: 0x3a3a36 },
    holes: ['4M R - f2g2 F f|The Welcome', '4M S c f3g3 C u|The Wall of Sand', '3M S c f0g4 P d|No Way Round', '4X R - f2g2 P d|Over the Ridge', '3X S c f0g3 F u|The Long One-Shotter', '4M R c f2g2 P f|The Diagonal', '5X S c f4g3 P f|The Half Acre', '4S S - f3g4 C f|Two Greens', '4L L - f2g3 T u|The Plateau',
      '3S S - f0g5 B f|The Pit', '4M R - f2g2 P u|The Valley', '4S L - f3g3 P f|The Bend', '4X L - f2g2 F f|The Cape', '3L S gf f0g2 P D|Over the Lake', '5X S c f2g2 P u|The Marathon', '4X S gr f2g2 P d|Lakeside', '4S R - f3g3 C u|The Island Fairway', '4X S gf f2g2 T d|The Last Carry'] },
];


// ---- The rest of the tour: sixteen more venues. Each takes the landscape of an existing course and gets its own routing from a seeded
//      "architect" that deals out pars, doglegs, water and bunkering to a brief. They are original designs in the spirit of well-known
//      tour stops, not copies of them.
function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const ROUTES = { 72: [4, 5, 4, 3, 4, 4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 5, 3, 4], 71: [4, 4, 5, 3, 4, 4, 4, 3, 4, 4, 5, 3, 4, 4, 5, 4, 3, 4], 70: [4, 4, 3, 4, 5, 4, 4, 3, 4, 4, 4, 3, 4, 5, 4, 4, 3, 4], 73: [5, 4, 4, 3, 5, 4, 4, 3, 5, 4, 3, 4, 4, 4, 5, 4, 3, 5] };
function design(seed, o) {
  const r = mulberry(seed), pick = a => a[(r() * a.length) | 0], route = ROUTES[o.par].slice(), rot = (r() * 3) | 0;
  const pars = route.map((_, i) => route[(i + rot * 0) % 18]), out = []; if (rot === 1) { [pars[1], pars[2]] = [pars[2], pars[1]]; [pars[12], pars[13]] = [pars[13], pars[12]]; } if (rot === 2) { [pars[4], pars[5]] = [pars[5], pars[4]]; [pars[15], pars[16]] = [pars[16], pars[15]]; }
  // hand-set holes keep their par; the rest of the card is adjusted so the total still comes out right
  const fixed = Object.keys(o.set || {}).map(n => n - 1); for (const i of fixed) pars[i] = +o.set[i + 1][0];
  for (let guard = 0, sum = pars.reduce((a, b) => a + b, 0); sum !== o.par && guard < 12; guard++) {
    const up = sum < o.par, free = pars.map((p, i) => i).filter(i => !fixed.includes(i) && (up ? pars[i] === 4 : pars[i] === 5)), alt = pars.map((p, i) => i).filter(i => !fixed.includes(i) && (up ? pars[i] === 3 : pars[i] === 4));
    const i = (free.length ? free : alt)[(r() * (free.length || alt.length)) | 0]; pars[i] += up ? 1 : -1; sum += up ? 1 : -1;
  }
  let lastTurn = '';
  for (let i = 0; i < 18; i++) {
    const par = pars[i], len = par === 3 ? pick(['S', 'M', 'M', 'L', 'L', 'X']) : par === 4 ? (r() < o.long ? pick(['L', 'X', 'L']) : pick(['S', 'M', 'M', 'L'])) : (r() < o.long ? pick(['L', 'X', 'M']) : pick(['S', 'M', 'L']));
    let shape = 'S'; if (par > 3 && r() < o.dog) { shape = r() < 0.5 ? 'L' : 'R'; if (shape === lastTurn && r() < 0.6) shape = shape === 'L' ? 'R' : 'L'; lastTurn = shape; if (par === 5 && r() < 0.3) shape = pick(['LL', 'RR', 'Z', 'W']); else if (r() < 0.12) shape += shape; }
    let water = '-'; const u = r();
    if (o.shore && r() < o.shore) water = o.shoreSide || pick(['ol', 'or']);
    else if (u < o.water) water = par === 3 ? pick(['gf', 'gl', 'gr', 'c', 'gf']) : pick(['pl', 'pr', 'gl', 'gr', 'gf', 'pl', 'pr', par === 5 ? 'gf' : 'c']);
    const fb = par === 3 ? 0 : Math.min(4, o.fb[0] + ((r() * (o.fb[1] - o.fb[0] + 1)) | 0)), gb = Math.min(5, o.gb[0] + ((r() * (o.gb[1] - o.gb[0] + 1)) | 0));
    const green = pick(o.greens || ['P', 'P', 'T', 'F', 'C', 'T', 'B']), elev = r() < o.hill ? pick(['u', 'd', 'd', 'u', 'D']) : 'f';
    out.push(`${par}${len} ${shape} ${water} f${fb}g${gb} ${green} ${elev}|${o.names[i]}`);
  }
  for (const [n, code] of Object.entries(o.set || {})) out[n - 1] = code;
  return out;
}
const venue = (base, d, brief) => { const b = DEFS.find(x => x.key === base), c = Object.assign({}, b, d); delete c.gs; delete c.yardsExact; delete c.tribute; if (d.t) c.t = Object.assign({}, b.t, d.t); c.par = brief.par; c.holes = design(brief.seed, brief); return c; };
const N = s => s.split(',');
DEFS.push(
  venue('emerald', { key: 'maui', name: 'West Maui Plantation', tag: 'Hawaii · the season opener on the mountain', diff: 2, yards: 7596, sig: 17, fw: 26, green: [14, 19], windK: 1.5, t: { amp: 22, elevK: 2.1, wave: 130 },
    blurb: 'Huge fairways draped down a mountainside above the ocean. Trade winds, 400-yard drives downhill, and nowhere to hide from the slope.' },
    { seed: 11, par: 73, long: 0.7, dog: 0.6, water: 0.04, shore: 0.12, fb: [1, 3], gb: [1, 3], hill: 0.9, names: N('Mauka,Trade Wind,Pineapple Field,The Ledge,Makai,Long Swell,Ironwood,Gulch,Cliffside,Norfolk Pine,Windward,Honolua,Channel View,Red Dirt,Molokai,Double Green,Downhill Run,The Slide') }),
  venue('pacific-crest', { key: 'torrey', name: 'Torrey Bluffs South', tag: 'San Diego · clifftop brute', diff: 5, yards: 7765, sig: 3, fw: 14, green: [12, 16], t: { amp: 9, elevK: 0.9 },
    blurb: 'A long municipal monster on sandstone bluffs. Thick kikuyu rough, canyon carries, and a pond guarding the last green.' },
    { seed: 23, par: 72, long: 0.8, dog: 0.45, water: 0.05, shore: 0.22, fb: [2, 3], gb: [2, 3], hill: 0.45, names: N('Outbound,Canyon Rim,Glider Port,Bluff Edge,Marine Layer,Long Canyon,Pine Break,Lookout,Halfway,Homeward,The Ravine,Big Twelve,Barranca,Ridge Line,Eucalyptus,Short Carry,Sea View,Devlin Pond'), set: { 18: '5M S gf f2g2 T f|Devlin Pond' } }),
  venue('sonoran', { key: 'desert-stadium', name: 'Desert Stadium Course', tag: 'Arizona · the loudest hole in golf', diff: 3, yards: 7261, sig: 16, fw: 20,
    blurb: 'Desert target golf with a twist: the short 16th is ringed by grandstands, and the closing stretch asks for a decision on every tee.' },
    { seed: 37, par: 71, long: 0.45, dog: 0.55, water: 0.2, fb: [2, 3], gb: [2, 3], hill: 0.25, names: N('First Wash,Saguaro Row,Long Arroyo,Cholla,Mesa,Jackrabbit,Ocotillo,Dry Creek,The Turn,Ironwood,Lake Bend,Camelback,Risk Reward,Thunderbird,Island Fairway,The Coliseum,Drive It,Water Left'), set: { 16: '3S S - f0g4 P f|The Coliseum', 17: '4S S gl f2g2 P f|Drive It', 15: '5M S pl f2g2 T f|Island Fairway' } }),
  venue('north-shore', { key: 'palisades', name: 'Palisades Canyon Club', tag: 'Los Angeles · a classic in the canyon', diff: 4, yards: 7322, sig: 10, fw: 17, green: [10.5, 14], stimpAdj: 1.6, treeDensity: 0.9, t: { amp: 8, elevK: 1.0 },
    blurb: 'Eucalyptus-lined and subtle. The tee on the first sits 75 feet above the fairway, and the tiny tenth is the best short par four on tour.' },
    { seed: 41, par: 71, long: 0.5, dog: 0.6, water: 0, fb: [2, 4], gb: [2, 4], hill: 0.3, greens: ['P', 'T', 'C', 'C', 'F', 'B'], names: N('The Drop,Barranca,Long Left,Redan,Sycamore,Doughnut,Uphill,Split Fairway,Canyon Wall,Temptress,Eucalyptus Row,Bogey Tree,Arroyo,Short Iron,Dogleg Right,Postage,Long Climb,Amphitheater'), set: { 1: '5S S - f1g2 P D|The Drop', 10: '4S R - f4g4 C f|Temptress', 6: '3M S - f0g5 B f|Doughnut' } }),
  venue('international', { key: 'orlando-bay', name: 'Orlando Bay Club', tag: 'Florida · the King\'s place', diff: 4, yards: 7466, sig: 18, stimpAdj: 1.9,
    blurb: 'Big lakes, thick rough and greens like glass. The crescent-shaped 18th green wraps around the rocks and the water.' },
    { seed: 53, par: 72, long: 0.65, dog: 0.55, water: 0.5, fb: [2, 3], gb: [2, 3], hill: 0.1, names: N('Opening Bend,Long Iron,Lake Left,Straightaway,Sand Belt,Crescent Lake,Short Seven,Rock Wall,Uphill Home,Umbrella,Lake Right,Long Twelve,Creek Front,Over the Bunkers,Dogleg,Go For It,Peninsula,The Crescent'), set: { 6: '5M LL pl f1g2 P f|Crescent Lake', 18: '4L R gr f1g3 T f|The Crescent' } }),
  venue('sawgrass', { key: 'palm-coast', name: 'Palm Coast Champion Course', tag: 'Florida · the trap in the middle of the back nine', diff: 5, yards: 7125, sig: 15, sea: undefined,
    blurb: 'Wind off the Atlantic and water everywhere. Holes 15, 16 and 17 are three of the hardest in a row anywhere.' },
    { seed: 67, par: 70, long: 0.55, dog: 0.5, water: 0.62, fb: [2, 3], gb: [2, 3], hill: 0.05, names: N('Fair Start,Palmetto,Long Three,Canal,Sand Pine,Hard Six,Lake Five,Dogleg Left,Clubhouse Turn,Tenth,Water Right,Banyan,Short Four,Canal Bend,Trap I,Trap II,Trap III,Last Chance'), set: { 15: '3M S gr f0g3 P f|Trap I', 16: '4L R pr f2g2 T f|Trap II', 17: '3L S gf f0g2 P f|Trap III', 18: '5M L pl f3g2 T f|Last Chance' } }),
  venue('sawgrass', { key: 'lighthouse', name: 'Lighthouse Harbour Links', tag: 'South Carolina · tiny greens under the live oaks', diff: 3, yards: 7191, sig: 18, fw: 12.5, green: [8.5, 11.5], treeDensity: 1.35, trees: [['oak', 0.6], ['pine', 0.3], ['palm', 0.1]],
    blurb: 'Short, narrow and exact. Overhanging oaks decide the shape of every shot until the 18th breaks out along the sound to the lighthouse.' },
    { seed: 71, par: 71, long: 0.25, dog: 0.7, water: 0.3, fb: [1, 3], gb: [2, 3], hill: 0.03, names: N('Oak Chute,Reachable,Lagoon Left,Carry,Double Dogleg,Narrows,Sand Island,Hard Bend,Tiny Green,Lagoon Right,Pines,Long Twelve,Railroad Ties,Over Water,Last Five,Bend to the Sound,Marsh,Lighthouse'), set: { 17: '3M S ol f0g2 P f|Marsh', 18: '4X S ol f1g2 P f|Lighthouse' } }),
  venue('magnolia', { key: 'quail-ridge', name: 'Quail Ridge Club', tag: 'North Carolina · the Green Mile', diff: 5, yards: 7558, sig: 17, stimpAdj: 1.8, fw: 16,
    blurb: 'A big, brawny parkland course that saves its teeth for the last three holes: a long four, a par three over the lake, and a creek all the way up the 18th.' },
    { seed: 83, par: 71, long: 0.75, dog: 0.6, water: 0.22, fb: [2, 3], gb: [2, 3], hill: 0.5, names: N('Rolling Start,Dogwood,Uphill Three,Short Dogleg,Creek Side,Long Six,Lake Five,Drivable,The Turn,Easy Five,Ridge,Hollow,Short Iron,Reachable Four,Three Shots,Green Mile I,Green Mile II,Green Mile III'), set: { 16: '4X R gr f2g2 T d|Green Mile I', 17: '3X S gl f0g2 P f|Green Mile II', 18: '4X L pl f2g2 T u|Green Mile III' } }),
  venue('north-shore', { key: 'fort-worth', name: 'Fort Worth Oaks', tag: 'Texas · old, tight and tree-lined', diff: 3, yards: 7209, sig: 5, fw: 13.5, green: [10, 13.5], treeDensity: 1.25, windK: 1.25,
    blurb: 'A shot-maker\'s course along the river: doglegs both ways, small greens, and a brutal stretch at three, four and five.' },
    { seed: 97, par: 70, long: 0.4, dog: 0.85, water: 0.18, fb: [2, 4], gb: [2, 3], hill: 0.08, names: N('Easy Five,Short Four,Horseshoe I,Horseshoe II,Horseshoe III,Pecan,Bend,Pond,Over the Water,Trinity,Long Eleven,Dogleg Left,Lake Three,Hogan,Ditch,Short Sixteen,Tree Line,Clubhouse Pond') }),
  venue('great-lakes', { key: 'buckeye', name: 'Buckeye Village Golf Club', tag: 'Ohio · built for a tournament', diff: 5, yards: 7571, sig: 12, stimpAdj: 2.0, green: [10.5, 14.5], treeDensity: 1.0,
    blurb: 'A stadium for golf: creeks and ponds on eleven holes, slick greens, and a par three over water framed by bunkers and spectators.' },
    { seed: 101, par: 72, long: 0.6, dog: 0.6, water: 0.55, fb: [2, 3], gb: [2, 4], hill: 0.5, names: N('Downhill Start,Creek Left,Pond Front,Long Three,Split Five,Lake Six,Reachable,Valley,Creek Bend,Up the Hill,Winding Creek,Amphitheater,Dogleg,Tiny Target,Rolling Five,Lake Three,Valley Four,The Hill') , set: { 12: '3M S gf f0g4 P d|Amphitheater', 14: '4S S gr f1g3 C f|Tiny Target' } }),
  venue('great-lakes', { key: 'river-stadium', name: 'Connecticut River Stadium', tag: 'New England · low scores and a lake finish', diff: 2, yards: 6852, sig: 15, fw: 17,
    blurb: 'Short and fun. The last four holes wrap a lake: a drivable par four, a par three over water, and two fours with trouble all down one side.' },
    { seed: 113, par: 70, long: 0.25, dog: 0.55, water: 0.3, fb: [2, 3], gb: [2, 3], hill: 0.4, names: N('Gentle Start,Uphill,Bend Left,Long Four,Downhill Three,Reachable Five,Brook,Quarry,Railroad,Ridge,Short Iron,Valley,Pond Five,Blind Drive,Drive the Green,Over the Lake,Lake Right,Amphitheater'), set: { 15: '4S L pl f2g3 P f|Drive the Green', 16: '3M S gf f0g2 P f|Over the Lake', 17: '4M R pr f2g2 T f|Lake Right' } }),
  venue('royal-highland', { key: 'royal-county', name: 'Royal County Links', tag: 'Northern Ireland · dunes under the mountains', diff: 5, yards: 7186, sig: 9, t: { amp: 13, mound: 11 }, backdrop: 'mountains',
    blurb: 'Blind drives over towering dunes, gorse in bloom, bearded bunkers, and the mountains sweeping down to the sea behind the ninth.' },
    { seed: 127, par: 71, long: 0.55, dog: 0.5, water: 0, shore: 0.2, fb: [2, 4], gb: [2, 4], hill: 0.6, names: N('Along the Bay,Blind Ridge,Dune Wall,Gorse Three,Bearded,Narrow Neck,Wee Seven,Plateau,The Mountains,Spire,Blind Eleven,Long Home,Valley,Heather,Dogleg Dune,Short Four,Pond,The Flagstaff') }),
  venue('royal-highland', { key: 'auld-grey', name: 'Auld Grey Links', tag: 'Scotland · where the game began', diff: 4, yards: 7305, sig: 17, fw: 30, green: [18, 24], treeDensity: 0, t: { amp: 3.5, mound: 5, ripple: 1.6, elevK: 0.2 }, bunker: { style: 'pot', depth: 1.5 },
    blurb: 'Out and back along the bay on enormous shared greens. Hidden pot bunkers, a burn in front of the first, and a road behind the 17th.' },
    { seed: 131, par: 72, long: 0.45, dog: 0.3, water: 0, fb: [3, 4], gb: [1, 3], hill: 0.02, greens: ['P', 'T', 'F', 'B', 'P'], names: N('Burn,Dyke,Cartgate Out,Ginger Beer,Hole O Cross Out,Heathery Out,High Out,Short,End,Tenth,High In,Heathery In,Hole O Cross In,Long,Cartgate In,Corner of the Dyke,Road,Home'), set: { 1: '4S S gf f0g0 P f|Burn', 17: '4X R - f1g1 P f|Road', 18: '4S S - f0g0 F f|Home', 11: '3M S - f0g3 T f|High In', 14: '5L S - f4g2 P f|Long' } }),
  venue('magnolia', { key: 'eastwater', name: 'Eastwater Golf Club', tag: 'Atlanta · the season ends here', diff: 4, yards: 7346, sig: 18, stimpAdj: 1.9,
    blurb: 'A restored classic around a city lake, and the last stop of the year. Whoever leads the points list after 18 holes here takes the Tour Cup.' },
    { seed: 149, par: 70, long: 0.6, dog: 0.5, water: 0.3, fb: [2, 3], gb: [2, 3], hill: 0.45, names: N('Lake View,Peninsula Three,Uphill Four,Dogwood,Long Five,Island,Lakeside,Ridge,Short Nine,Turn Home,Shoreline,Pines,Valley,Hard Fourteen,Peninsula Green,Hilltop,Lake Left,Reachable Home'), set: { 15: '3L S gf f0g2 P f|Peninsula Green', 18: '5M S pl f2g3 T u|Reachable Home' } }),
  venue('north-shore', { key: 'oak-hollow', name: 'Oak Hollow Country Club', tag: 'Pennsylvania · the hardest greens in America', diff: 5, yards: 7372, sig: 3, stimpAdj: 3.0, greenSlope: 1.5, fw: 13, treeDensity: 0.12, roughW: 1.4, bunker: { style: 'park', depth: 1.2 }, t: { amp: 11, elevK: 1.3 },
    blurb: 'No water and almost no trees: just furrowed bunkers, ditches, ankle-deep rough and greens that tilt away from you. Par is a great score.' },
    { seed: 151, par: 70, long: 0.7, dog: 0.35, water: 0, fb: [3, 4], gb: [3, 5], hill: 0.6, greens: ['P', 'F', 'T', 'P', 'C'], names: N('Away You Go,Uphill Short,Church Pews,Long Left,Ditch,Sand Three,Blind Seven,Three Hundred,The Turnpike,Downhill,Ridge,Monster Five,Short Thirteen,Drive Zone,Pews Again,Long Three,Drivable,Home Hill'), set: { 3: '4M S - f4g4 P u|Church Pews', 8: '3X S - f0g4 P f|Three Hundred', 12: '5X S - f4g3 F d|Monster Five', 17: '4S S - f4g5 C u|Drivable' } }),
  venue('alpine', { key: 'rocky-reserve', name: 'Rocky Mountain Reserve', tag: 'Colorado · a mile high', diff: 3, yards: 8130, sig: 1, alt: 1900,
    blurb: 'At altitude the ball flies ten percent further, which is why the card says 8,130 yards. Pines, elk, and a 773-yard opening hole.' },
    { seed: 163, par: 72, long: 0.8, dog: 0.6, water: 0.25, fb: [2, 3], gb: [2, 3], hill: 0.85, names: N('The Long One,Elk Meadow,Ponderosa,Creek Three,Ridge Run,Switchback,Lake Four,Thin Air,Summit,Downhill Ten,Canyon,Pine Chute,Beaver Pond,Reachable,Boulder,Short Drop,Eagle Chance,Lodge'), set: { 1: '5X L - f3g2 P D|The Long One' } }),
);

// ---- Courses rebuilt hole by hole against a published championship scorecard. Par and yardage for every hole are the card's; the shape of each
//      hole and where its trouble sits are set by hand from how the real hole plays. `card` names the scorecard used and is shown in the game.
const REAL = {
  'quail-ridge': { card: '2025 PGA Championship setup at Quail Hollow (par 71, 7,626 yards)', yards: 7626,
    y: [505, 452, 483, 184, 449, 249, 546, 346, 530, 592, 462, 456, 205, 344, 577, 529, 223, 494],
    holes: ['4X R - f2g2 P d|Opening Bend', '4L L - f2g2 T f|Second', '4X L - f1g2 P u|Uphill Left', '3M S - f0g3 T f|Fourth', '4L R - f2g2 P f|Fifth', '3X S - f0g2 P d|Long Drop', '5M R gr f2g2 P f|Creek Five', '4S L - f3g3 C u|Short Four', '4X L - f2g2 T u|The Turn',
      '5L R - f3g2 P f|Tenth', '4L S - f2g2 P u|Eleventh', '4L R - f1g2 T d|Downhill Right', '3L S - f0g3 P f|Thirteenth', '4S L gl f2g2 P f|Drive the Lake', '5L L pl f2g2 T u|Lake Five', '4X R gl f2g2 T d|Green Mile I', '3X S gl f0g1 P f|Green Mile II', '4X S pl f2g2 T u|Green Mile III'] },
  'oak-hollow': { card: '2025 U.S. Open setup at Oakmont (par 70, 7,372 yards)', yards: 7372,
    y: [488, 346, 462, 611, 408, 200, 485, 289, 472, 461, 400, 632, 182, 379, 507, 236, 312, 502],
    holes: ['4X S - f4g2 F d|Away You Go', '4S S - f4g4 P u|Short Second', '4L S - f4g3 P u|Church Pews', '5X R - f4g3 P f|Pews Again', '4M S - f3g4 C f|Ditches', '3L S - f0g4 T f|Sixth', '4X S - f3g3 P f|Seventh', '3X S - f0g4 P f|Sahara', '4L S - f4g3 T u|Up the Hill',
      '4L S - f3g2 F d|Falls Away', '4M L - f3g3 P u|Eleventh', '5X S - f4g3 F d|The Long Five', '3M S - f0g5 P f|Thirteenth', '4S S - f4g4 P f|Fourteenth', '4X S - f4g3 P f|Pews Left', '3X S - f0g3 P f|Sixteenth', '4S L - f4g5 C u|Big Mouth', '4X S - f4g3 T f|Home'],
    gs: { 1: { tv: -0.022 }, 10: { tv: -0.02, tu: -0.012 }, 12: { tv: -0.018 } } },
  'auld-grey': { card: 'Open Championship setup of the Old Course (par 72, 7,305 yards)', yards: 7305,
    y: [376, 453, 397, 480, 568, 412, 371, 175, 352, 386, 174, 348, 465, 618, 455, 423, 495, 357],
    holes: ['4S S gf f0g0 P f|Burn', '4L S - f3g2 P f|Dyke', '4M S - f3g1 P f|Cartgate Out', '4X S - f3g2 P f|Ginger Beer', '5M S - f4g2 P f|Hole O Cross Out', '4M S - f3g1 P f|Heathery Out', '4S R - f2g2 P f|High Out', '3M S - f0g2 P f|Short', '4S S - f2g1 F f|End',
      '4S S - f2g1 P f|Bobby Jones', '3M S - f0g3 T f|High In', '4S S - f4g1 P f|Heathery In', '4L S - f4g2 P f|Hole O Cross In', '5X S - f4g2 P f|Long', '4L S - f3g1 P f|Cartgate In', '4M S - f3g2 P f|Corner of the Dyke', '4X R - f1g1 P f|Road', '4S S - f0g0 F f|Tom Morris'],
    gs: { 11: { tv: 0.035 }, 17: { a: 8, b: 19, rot: 0.6 }, 18: { ff: 0.7 } } },
};
for (const [key, R] of Object.entries(REAL)) { const d = DEFS.find(x => x.key === key); d.holes = R.holes; d.yardsExact = R.y; d.yards = R.yards; d.par = R.holes.reduce((a, h) => a + +h[0], 0); d.card = R.card; if (R.gs) d.gs = R.gs; delete d.sig; d.sig = key === 'auld-grey' ? 17 : key === 'quail-ridge' ? 17 : 3; }


// ---- Canal Shores, as redesigned by Todd Quitno (reopened 2024-25): the par-60 community course along the North Shore Channel in Evanston
//      and Wilmette. Pars follow the current card (3 4 3 3 4 3 3 3 3 / 3 3 4 3 3 4 3 4 4, about 3,415 yards from the back). Hole names, back-tee
//      yardages and green concepts follow the course's own construction notes: template greens (Punchbowl, Redan, Dell, Biarritz, Eden, Alps, Short,
//      Road), a 75-yard putting hole aimed at the temple, grass hollows instead of sand (one bunker on the whole course), and the canal throughout.
//      Yardages for 1, 2 and 5 and the exact position of the canal on each hole are estimates. It is a tribute, not a survey.
const HOL = (u, v, A, s) => ({ u, v, A, s });
DEFS.push(Object.assign({}, DEFS.find(x => x.key === 'north-shore'), {
  key: 'canal-shores', name: 'Canal Shores (2024 redesign)', tag: 'Evanston & Wilmette · templates, hollows and the canal', tribute: true, diff: 4, sig: 6,
  blurb: 'The redesigned community course along the canal: twelve par threes and six short fours squeezed between back yards, the El and the Metra. Template greens borrowed from the great old Chicago clubs, grass hollows where you expect sand, a putting hole aimed at the temple, and a Road Hole to finish.',
  yardsExact: [120, 290, 140, 155, 275, 170, 75, 150, 130, 195, 175, 275, 145, 155, 275, 130, 275, 285],
  gs: {
    1: { a: 9, b: 11 },
    3: { a: 9, b: 10.5, tv: 0.008, feat: [{ r: 1, u: -3.2, v: 0, nx: 1, ny: 0.25, A: 0.16, s: 1.1 }, { r: 1, u: 0, v: 0, nx: 1, ny: 0.25, A: 0.16, s: 1.1 }, { r: 1, u: 3.2, v: 0, nx: 1, ny: 0.25, A: 0.16, s: 1.1 }] },           // Rumble Strip: ripples left by the old sewer lines
    4: { a: 8.5, b: 12, rot: 0.45, ff: 0.45, feat: [{ r: 1, u: -2.5, v: 0, nx: 1, ny: 0, A: 0.3, s: 2.2 }], around: [HOL(-13, -2, -1.2, 5), HOL(4, 15, 0.8, 5)] },                                                                   // Crossing: ridge along the canal, short runs back to the water
    5: { a: 10, b: 14, rot: -0.6, tu: -0.03, tv: -0.022, th: 0, feat: [{ u: 7, v: -8, A: 0.45, s: 5 }], around: [HOL(13, -9, 1.1, 5), HOL(-13, 4, -1.4, 5), HOL(-4, 18, -1.0, 5)] },                                               // Redan: kick it in off the front-right shoulder
    6: { a: 12, b: 13, crown: -0.5, rim: 1.1, tv: 0.004, tu: 0, feat: [{ r: 1, u: 1, v: -1, nx: 0.75, ny: -0.66, A: 0.42, s: 2.1 }], around: [] },                                                                                 // Punchbowl: two bowls split by a ridge
    7: { a: 7.5, b: 23, l1: 0, l2: 0.2, p2: 1.2, l3: 0, tv: 0.006, tu: 0.012, feat: [{ u: 6, v: 6, A: 0.5, s: 6 }, { u: -3, v: -8, A: -0.25, s: 5 }, { r: 1, u: 0, v: 2, nx: 0.2, ny: 1, A: 0.22, s: 2.5 }], around: [HOL(12, 6, 1.2, 6)] }, // Temple: the putting hole, banked on the right
    8: { a: 10, b: 13, rot: -0.5, tv: -0.034, tu: -0.012, th: 0, feat: [{ u: 0, v: -9.5, A: 0.5, s: 4 }, { u: 7.5, v: 0, A: 0.55, s: 4.5 }], around: [HOL(-14, 0, -1.3, 5), HOL(13, 2, 0.9, 5), HOL(0, 18, -0.9, 5)] },             // Bank On It: Redan, falls away after the front quarter
    9: { a: 8.5, b: 11.5, th: 0.75, tp: 0, tc: 1, ts: 0, tv: 0.004, feat: [], around: [HOL(13.5, 0, -1.7, 4.5), HOL(-12, 5, 0.6, 5)] },                                                                                           // Upper Shelf: two levels, deep hollow right
    10: { a: 10.5, b: 13, tv: 0.01, around: [HOL(5, -21, 2.1, 7), HOL(-6, -19, 0.9, 6), HOL(-13, 8, 0.7, 5)] },                                                                                                                   // Dell: the green hides behind the rise
    11: { a: 11, b: 21, l1: 0, l2: 0.05, l3: 0, tv: 0.003, tu: 0, th: 0, crown: 0, feat: [{ r: 1, u: 0, v: 0, nx: 0, ny: 1, A: -0.62, s: 3.4 }], around: [HOL(-15, 0, -1.2, 5), HOL(15, 0, -1.2, 5)] },                             // Tunnel: Biarritz, swale across the middle
    12: { a: 9.5, b: 12.5, ff: 0.65, tv: 0.02, around: [HOL(-9, -13, -1.5, 5), HOL(11, 3, -0.9, 5), HOL(0, 17, 0.8, 5)] },                                                                                                        // Hollows: false front, hollow front-left
    13: { a: 6.3, b: 8.4, l1: 0.04, l2: 0.06, l3: 0, crown: 0.25, tv: 0.02, feat: [], around: [HOL(-10.5, 0, -1.3, 4), HOL(0, -12.5, -1.2, 4), HOL(8.5, -9, -1.1, 3.6), HOL(0, 13, -0.9, 4.5)] },                                   // Eden: 1,800 sq ft, a hollow on every side
    14: { a: 9, b: 11.5, crown: 0.3, feat: [{ u: -3, v: 3, A: 0.3, s: 3.5 }, { u: 3.5, v: -3, A: -0.22, s: 3.5 }], around: [HOL(-13, 0, -1.3, 4.5), HOL(13, 2, -1.3, 4.5), HOL(0, 16, -0.8, 5)] },                                 // Restoration: steep sides, hollows
    15: { a: 10, b: 12, tv: 0.012, around: [HOL(-3, -27, 2.6, 7.5), HOL(5, -26, 1.8, 7), HOL(13.5, 0, -1.6, 4.5), HOL(-13.5, 2, -1.6, 4.5)] },                                                                                    // Alps: the mound across the front hides the green
    16: { a: 9.5, b: 10.5, l1: 0, l2: 0.05, l3: 0, tv: 0.006, feat: [{ u: 0, v: 0, A: -0.34, s: 2.7 }, { u: 0, v: 0, A: 0.1, s: 6 }], around: [HOL(-12.5, -3, -1.2, 4), HOL(12, 4, -0.9, 4), HOL(0, 15, -1.2, 4.5)] },             // Don't Sleep On It: Short, thumbprint in the middle
    17: { a: 6.5, b: 16, rot: 0.12, tu: 0.014, tv: 0.008, feat: [{ u: 2.5, v: 9, A: -0.25, s: 4 }], around: [HOL(11, 2, -1.3, 4.5), HOL(8, 16, -1.2, 5), HOL(0, 22, -1.0, 5)] },                                                    // Narrows: long, thin, along the canal bank
    18: { a: 7, b: 16.5, rot: 0.55, tv: 0.006, tu: 0.01, feat: [{ r: 1, u: 0, v: 1, nx: 1, ny: 0.2, A: 0.34, s: 2.3 }], around: [HOL(11.5, -2, -2.0, 4.5), HOL(-10, 6, -0.8, 4.5), HOL(0, 22, -0.9, 5)] },                         // Road: narrow angled green, the Hellhole hollow on the right
  },
  alt: 180, windK: 1.2, stimpAdj: 1.6, firmK: 1.2, fw: 14, green: [8.5, 11.5], greenSlope: 1.2, bunker: { style: 'park', depth: 0.9 }, bank: 5, roughW: 1.15,
  t: { amp: 4, wave: 60, ripple: 1.5, mound: 7.5, m0: 13, m1: 32, mf: 11, elevK: 0.6, cross: 0.03, hum: 0.7 },
  trees: [['oak', 0.5], ['maple', 0.3], ['birch', 0.12], ['cherry', 0.08]], treeDensity: 1.05, leaf: undefined,
  pal: Object.assign({}, PARK, { rough: '#3a6a2c', fw: '#48922f', green: '#5cb045', sand: '#f7f3e4', sandHi: '#ffffff' }),
  shrubs: { colors: [0xf2c83a, 0xffffff, 0x9a6ad0, 0xe8a03a, 0x6a8a44, 0xd8d0a0], n: 520, size: 1.0 }, water: 0x2b4a44, club: { wall: 0xf3efe4, roof: 0x2f4a3a },
  landmarks: { temple: [6, 7, 8], train: [10, 11, 12, 17, 18], trainSide: -1 },
  holes: ['3S S - f0g1 P f|Old School', '4S S pl f0g0 T f|Bendelow', '3S S gr f0g0 P f|Rumble Strip', '3M S c f0g0 P f|Crossing', '4S L - f0g0 P f|Redan', '3M S pl f0g0 P f|Punchbowl',
    '3S S pl f0g0 P f|Temple', '3M S pr f0g0 P f|Bank On It', '3S S - f0g0 P f|Upper Shelf', '3L S - f0g0 P u|Dell', '3M S - f0g0 P f|Tunnel', '4S R - f0g0 F f|Hollows',
    '3S S - f0g0 C f|Eden', '3M S pr f0g0 P f|Restoration', '4S S pr f0g0 P f|Alps', '3S S c f0g0 P f|Don\'t Sleep On It', '4S L gl f0g0 P f|Narrows', '4S S pl f0g0 P f|Road'],
}));

// ---- Peter Jans: the old course, before the redesign. The routing follows the pre-renovation course map: 1-2 by the pro shop between Lincoln and
//      Central, 3-4 up the east bank, 5-7 on the west bank out past Linden to the temple, 8 back down the east side, 9 across the canal, 10-13 down
//      the west bank with the CTA tracks at 11-12, 14-15 around the bend south of Lincoln, 16 back across the canal, 17-18 home. Par 60, 3,612 yards,
//      twelve par 3s and six par 4s, the 330-yard third the longest hole. Individual yardages other than the third are estimates.
DEFS.push(Object.assign({}, DEFS.find(x => x.key === 'north-shore'), {
  key: 'peter-jans', name: 'Peter Jans', tag: 'Evanston & Wilmette · the old back-yard course on the canal', tribute: true, diff: 3, sig: 9,
  blurb: 'The way it was: little push-up greens, scruffy rough, overgrown canal banks and somebody\'s back fence always in play. Twelve par threes and six short fours up one bank of the canal and down the other, under the El, across four streets and out to the temple and back.',
  yardsExact: [140, 165, 330, 150, 300, 160, 125, 150, 135, 185, 170, 285, 135, 160, 290, 167, 265, 300],
  gs: { 3: { a: 7.5, b: 9 }, 7: { a: 6.5, b: 7.5, crown: 0.3 }, 9: { a: 8, b: 9, rot: 0.4, ff: 0.35 }, 13: { a: 6.3, b: 8.2, crown: 0.25 }, 16: { a: 8, b: 9, ff: 0.3 }, 18: { a: 8.5, b: 11 } },
  alt: 180, windK: 1.15, stimpAdj: -2.2, firmK: 0.9, fw: 12.5, green: [7.2, 9.6], greenSlope: 1.15, bunker: { style: 'park', depth: 0.7 }, bank: 5, roughW: 1.3,
  t: { amp: 3.2, wave: 62, ripple: 1.7, mound: 4.5, m0: 12, m1: 30, mf: 12, elevK: 0.5, cross: 0.03, hum: 0.8 },
  trees: [['oak', 0.44], ['maple', 0.34], ['birch', 0.1], ['spruce', 0.06], ['cherry', 0.06]], treeDensity: 1.5, leaf: undefined,
  pal: Object.assign({}, PARK, { rough: '#4c7030', fw: '#5a9434', green: '#66aa48', sand: '#e6dcc0', sandHi: '#f3ecd6' }),
  shrubs: { colors: [0x4f7a34, 0x6a8a3c, 0xd8c23a, 0xffffff, 0x8a6ab0], n: 420, size: 1.1 }, water: 0x34503f, club: { wall: 0x9a4a3a, roof: 0x3a3a3a },
  landmarks: { temple: [5, 6, 7, 8], train: [10, 11, 12], trainSide: 1, houses: true },
  holes: ['3M S - f0g1 P f|Pro Shop', '3M S pl f0g1 T f|Lincoln Street', '4M S pl f1g1 P f|The Long One', '3M S pl f0g1 P f|Isabella', '4S S pr f1g1 T f|Maple to Linden', '3M S pr f0g2 P f|Temple View',
    '3S S pl f0g1 C f|Wilmette Turn', '3M S pr f0g1 P f|Linden', '3S S c f0g0 P f|Over the Canal', '3L S pl f0g1 T f|The El', '3M S pl f0g1 P f|Under the Tracks', '4S R - f1g1 P f|Tunnel',
    '3S S pl f0g1 C f|Central Street', '3M S pl f0g1 P f|South of Lincoln', '4S L pl f1g1 T f|The Bend', '3M S c f0g0 P f|Back Across', '4S L pl f1g1 P f|Green Bay Road', '4S S pl f1g2 T u|Home'],
}));

{ const C2 = { 'canal-shores': 'current card pars; hole notes from the course\'s construction updates', 'peter-jans': 'pre-renovation course map; total 3,612 yards, par 60' };
  for (const [k, v] of Object.entries(C2)) { const d = DEFS.find(x => x.key === k); if (d) d.card = v; } }
const LEN = { 3: { S: 150, M: 178, L: 205, X: 232 }, 4: { S: 322, M: 395, L: 435, X: 470 }, 5: { S: 505, M: 540, L: 575, X: 610 } };
function parse(code) {
  const [d, name] = code.split('|'), t = d.split(' ');
  const b = /f(\d)g(\d)/.exec(t[3]);
  return { par: +t[0][0], len: t[0][1], shape: t[1], water: t[2], fb: +b[1], gb: +b[2], green: t[4], elev: t[5], name };
}
export const COURSES = DEFS.map((d, ci) => {
  const c = Object.assign({}, BASE, d); c.t = Object.assign({}, BASE.t, d.t || {}); c.index = ci;
  c.specs = c.holes.map(parse);
  // per-hole yardage: design length, nudged by a fixed pattern, then scaled so the card adds up to the course total
  const raw = c.specs.map((s, i) => LEN[s.par][s.len] * (1 + (((i * 7 + ci * 3) % 9) - 4) * 0.008));
  if (c.yardsExact) { c.yardsList = c.yardsExact.slice(); c.yards = c.yardsList.reduce((a, b) => a + b, 0); c.par = c.specs.reduce((a, x) => a + x.par, 0); }
  else { const k = c.yards / raw.reduce((a, b) => a + b, 0); c.yardsList = raw.map(v => Math.round(v * k)); c.yardsList[17] += c.yards - c.yardsList.reduce((a, b) => a + b, 0); }
  c.pars = c.specs.map(s => s.par);
  if (c.pars.reduce((a, b) => a + b, 0) !== c.par) console.warn('par mismatch', c.name);
  // handicap order: longer relative to par plays harder
  const order = c.specs.map((s, i) => ({ i, v: c.yardsList[i] / LEN[s.par].M + (s.water !== '-' ? 0.04 : 0) })).sort((a, b) => b.v - a.v);
  c.hcp = []; order.forEach((o, r) => { c.hcp[o.i] = r + 1; });
  return c;
});

const TEES = [{ id: 'black', name: 'Championship', color: '#16181b' }, { id: 'blue', name: 'Member', color: '#2f6fd0' }, { id: 'white', name: 'Club', color: '#f1f1ec' }, { id: 'red', name: 'Forward', color: '#c9382f' }];
export const TEE_FRAC = { 3: [0, 0.08, 0.18, 0.3], 4: [0, 0.06, 0.13, 0.22], 5: [0, 0.06, 0.13, 0.22] };

export function genHole(ci, hi) {
  const th = COURSES[ci], sp = th.specs[hi], r = rng(ci * 1009 + hi * 37 + 11), L = th.yardsList[hi] * YD, par = sp.par;
  // ---- routing
  let phi = 0, x = 0, z = 0; const P = [[0, 0]];
  const adv = len => { x += Math.sin(phi) * len; z += Math.cos(phi) * len; P.push([x, z]); };
  const turns = { S: [], L: [1], R: [-1], LL: [1.7], RR: [-1.7], Z: [1, -1], W: [-1, 1] }[sp.shape];
  let corner = 0; const X = (th.hx && th.hx[hi + 1]) || {};      // hand-set layout for this hole: bends [[yards from tee, angle (+ left)]], fb [[yards short of the green, yards right of centre]], gb [[u, v] around the green]
  if (X.bends) { let at = 0; for (const [yd, ang] of X.bends) { const d = Math.min(L - 60, yd * YD); adv((d - at) * 0.5); adv((d - at) * 0.5); phi += ang; at = d; } adv((L - at) * 0.5); adv((L - at) * 0.5); corner = Math.min(L - 60, X.bends[0][0] * YD); }
  else if (par === 3 || !turns.length) { adv(L * 0.5); P[1][0] += (r() - 0.5) * (par === 3 ? 4 : 14); adv(L * 0.5); }
  else {
    corner = par === 5 ? 250 : Math.min(238, L - 112);
    adv(corner * 0.55); adv(corner * 0.45); phi += turns[0] * (0.36 + r() * 0.1);
    if (turns.length === 2) { const d2 = Math.max(70, L - corner - 150); adv(d2); phi += turns[1] * (0.34 + r() * 0.1); adv(L - corner - d2); }
    else { const rest = L - corner; adv(rest * 0.5); adv(rest * 0.5); }
  }
  const control = C.buildCL(P, L);
  const end = C.pointAtDist(L), el = Math.hypot(end.dx, end.dz), hx = end.dx / el, hz = end.dz / el;
  // ---- green
  let ga = th.green[0] * (0.9 + r() * 0.2) * (sp.len === 'X' && par === 3 ? 1.12 : sp.len === 'S' && par === 4 ? 0.88 : 1), gb = th.green[1] * (0.9 + r() * 0.2) * (sp.len === 'X' && par === 3 ? 1.1 : 1);
  const rot = (r() - 0.5) * 0.8, ax = hx * Math.cos(rot) - hz * Math.sin(rot), az = hx * Math.sin(rot) + hz * Math.cos(rot), sgn = r() < 0.5 ? -1 : 1, k = th.greenSlope;
  let green = { l1: r() * 0.12, p1: r() * 6.28, l2: r() * 0.2, p2: r() * 6.28, l3: r() * 0.09, p3: r() * 6.28, feat: [], around: [], rim: 0, ff: 0, x: end.x, z: end.z, a: ga, b: gb, ax, az, tv: 0.012 * k, tu: sgn * 0.008 * k, th: 0, tp: 0, tc: 1, ts: 0, crown: 0, nz: 0.15, lift: sp.elev === 'u' ? 1.9 : 1.3 };
  if (sp.green === 'T') { green.th = (0.27 + r() * 0.09) * Math.min(1.15, k); green.tp = (r() - 0.5) * gb * 0.3; green.ts = (r() - 0.5) * 0.9; green.tv = 0.009 * k; }
  else if (sp.green === 'F') { green.tv = 0.027 * k; green.tu = sgn * 0.005 * k; }
  else if (sp.green === 'C') { green.crown = 0.3 * k; green.tv = 0.007 * k; }
  else if (sp.green === 'B') { green.crown = -0.22; green.tv = 0.008 * k; }
  else if (sp.green === 'R') { green.tu = sgn * 0.026 * k; green.tv = -0.011 * k; }
  // ---- the green complex: internal contour, then the ground around it
  { const g = green, A = 0.115 * Math.min(1.3, k) * Math.min(1.1, ga / 12.5), ridge = (u, v, ang, amp, s) => g.feat.push({ r: 1, u, v, nx: Math.cos(ang), ny: Math.sin(ang), A: amp, s }), knob = (u, v, amp, s) => g.feat.push({ u, v, A: amp, s });
    if (sp.green === 'T') { g.th *= 1.15; knob(sgn * ga * 0.45, -gb * 0.45, -A * 0.8, ga * 0.4); }
    else if (sp.green === 'F') { g.ff = 0.55 * k; ridge(0, gb * 0.15, 1.57 + (r() - 0.5) * 0.5, A * 0.9, gb * 0.22); }
    else if (sp.green === 'C') { knob(0, 0, A * 1.1, ga * 0.55); g.ff = 0.25; }
    else if (sp.green === 'B') { g.rim = 0.75; knob((r() - 0.5) * ga * 0.5, (r() - 0.5) * gb * 0.4, -A * 1.2, ga * 0.6); }
    else if (sp.green === 'R') { ridge(-sgn * ga * 0.2, -gb * 0.35, 0.6 * sgn, A * 1.3, ga * 0.3); g.ff = 0.2; }
    else { ridge((r() - 0.5) * ga * 0.6, (r() - 0.5) * gb * 0.5, r() * 3.14, A * 0.8, ga * 0.3); knob((r() - 0.5) * ga, (r() - 0.5) * gb, -A * 0.7, ga * 0.38); }
    knob((r() - 0.5) * ga * 1.1, (r() - 0.5) * gb * 1.1, (r() - 0.5) * A * 1.2, ga * 0.32);      // one more small feature so no two greens match
    for (let i = 0; i < 4; i++) { const a = r() * 6.2832, rr = 1.32 + r() * 0.3; g.around.push({ u: Math.cos(a) * ga * rr, v: Math.sin(a) * gb * rr, A: (r() < 0.55 ? 1 : -1) * (0.45 + r() * 0.55), s: 3.2 + r() * 2.6 }); }
    g.around.push({ u: (r() - 0.5) * ga, v: gb * 1.3, A: 0.7 + r() * 0.5, s: 5 });                 // a backstop behind most greens
    const o = th.gs && th.gs[hi + 1]; if (o) { const rot2 = o.rot != null ? o.rot : null; Object.assign(g, o); if (rot2 !== null) { g.ax = hx * Math.cos(rot2) - hz * Math.sin(rot2); g.az = hx * Math.sin(rot2) + hz * Math.cos(rot2); } }
    green = g; }
  ga = green.a; gb = green.b;
  const GA = green.a, GB = green.b, AX = green.ax, AZ = green.az;
  const shapeAt = th2 => Math.max(0.55, 1 + green.l1 * Math.cos(th2 - green.p1) + green.l2 * Math.cos(2 * th2 - green.p2) + green.l3 * Math.cos(3 * th2 - green.p3));
  const qAt = (px, pz) => { const dx = px - green.x, dz = pz - green.z, v = dx * AX + dz * AZ, u = -dx * AZ + dz * AX; return Math.hypot(u / GA, v / GB) / shapeAt(Math.atan2(v, u)); };
  const U = (u0, v0) => { const sh = shapeAt(Math.atan2(v0 / GB, u0 / GA)), u = u0 * sh, v = v0 * sh; return { x: green.x + v * AX - u * AZ, z: green.z + v * AZ + u * AX }; };     // green-local to world, following the outline
  // ---- fairway
  const tf = TEE_FRAC[par], fd = tf[3] * L, gmax = Math.max(ga, gb);
  const fw = { start: par === 3 ? L - (gb + 34) : fd + 24, end: L - (gb + 5), land: par === 3 ? L : Math.min(238, L - 110), base: th.fw * (par === 3 ? 0.62 : sp.len === 'X' ? 1.06 : 1), gaps: [] };
  if (par > 3 && fw.land + 56 < fw.end - 45) fw.neck = fw.land + 56;      // about 320 yards from the back tee: hit it that far and the target gets small
  const wEst = fw.base * 1.17;
  // ---- water
  let water = [], sea = null; const carryBlobs = new Set(), sandCarry = [];
  const side = sp.water[1] === 'l' ? -1 : 1, W = sp.water;
  const add = (p, rad, carry) => { const b = [p.x, p.z, rad]; water.push(b); if (carry) carryBlobs.add(b); };
  if (W === 'pl' || W === 'pr') { const s0 = corner || fw.land; for (let i = 0; i < 4; i++) { const rb = 14 + r() * 6; add(C.offsetPoint(s0 - 30 + i * 24, side * (wEst + rb + 4 + r() * 5)), rb); } }
  else if (W === 'gl' || W === 'gr') { for (let i = 0; i < 3; i++) { const rb = 13 + r() * 4; add(U(side * (ga + rb + 4.5 + i * 2), 5 - i * 15), rb); } }
  else if (W === 'gf') { const rb = 10; for (const lat of [-27, -13.5, 0, 13.5, 27]) add(U(lat, -(gb + 8 + rb)), rb, true); fw.end = Math.min(fw.end, L - gb - 8 - 2 * rb - 6); if (par === 3) fw.start = fw.end + 1; }
  else if (W === 'c') {
    const s0 = par === 3 ? L * 0.52 : fd + 31, rb = par === 3 ? 17 : 13, blobs = [];
    for (let lat = -52; lat <= 52; lat += 13) blobs.push([C.offsetPoint(s0 + (r() - 0.5) * 6, lat), rb]);
    if (th.carryAs === 'sand') sandCarry.push(blobs.map(b => [b[0].x, b[0].z, b[1] * 0.8])); else for (const b of blobs) add(b[0], b[1], true);
    if (par !== 3) fw.start = s0 + rb + 11;
  }
  else if (W === 'i') { const rb = 11; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; add(U(Math.cos(a) * (ga + 4 + rb), Math.sin(a) * (gb + 4 + rb)), rb, true); } fw.end = Math.min(fw.end, L - gb - 4 - 2 * rb - 7); if (par === 3) fw.start = fw.end + 1; }
  else if (W === 'ol' || W === 'or') {
    const R = 240; sea = th.sea;
    for (let s = -90; s <= L + 100; s += 55) { let off = (s > fw.start - 20 && s < fw.end + 10 ? wEst : 12) + 15 + r() * 9; if (s > L - 55) off = Math.max(off, gmax + 9 + r() * 4); add(C.offsetPoint(s, side * (off + R)), R); }
  }
  // keep water off greens, tees and (unless it is a carry) the fairway
  const tees = TEES.map((t, i) => Object.assign({}, t, { dist: tf[i] * L }));
  const teePts = tees.map(t => C.pointAtDist(t.dist));
  for (const b of water) {
    const dg = Math.hypot(b[0] - green.x, b[1] - green.z), qg = Math.max(1.0001, qAt(b[0], b[1])); let lim = dg * (1 - 1 / qg) - 3.5;
    for (const t of teePts) lim = Math.min(lim, Math.hypot(b[0] - t.x, b[1] - t.z) - 9.5);
    if (!carryBlobs.has(b)) for (let i = 0; i < C.CL.n; i += 2) { const s = C.CL.s[i]; if (s > fw.start && s < fw.end) lim = Math.min(lim, Math.hypot(b[0] - C.CL.x[i], b[1] - C.CL.z[i]) - wEst - 2.5); }
    if (lim < b[2]) b[2] = lim;
  }
  water = water.filter(b => b[2] > 4);
  { let open = null; for (let i = 0; i < C.CL.n; i++) { const s = C.CL.s[i]; let hit = false; for (const b of water) if (carryBlobs.has(b) && Math.hypot(b[0] - C.CL.x[i], b[1] - C.CL.z[i]) < b[2] + 7) { hit = true; break; } if (hit) { if (!open) { open = [s - 1, s + 1]; fw.gaps.push(open); } else open[1] = s + 1; } else open = null; } }
  const wsd = (px, pz) => water.length ? C.blobSD(water, px, pz) : 1e9;
  // ---- bunkers
  const st = th.bunker.style, bunkers = sandCarry.slice();
  const cluster = (cx, cz, dx, dz) => {
    const n = st === 'pot' ? 1 : 2 + (r() < 0.45 ? 1 : 0), g = []; let px = cx, pz = cz;
    for (let i = 0; i < n; i++) {
      const rb = st === 'pot' ? 2.5 + r() * 0.9 : st === 'waste' ? 6.5 + r() * 3.2 : 4.4 + r() * 1.9;
      if (wsd(px, pz) > rb + 1.6 && teePts.every(t => Math.hypot(px - t.x, pz - t.z) > rb + 9)) g.push([px, pz, rb]);
      px += dx * rb * 1.45 + (r() - 0.5) * 3; pz += dz * rb * 1.45 + (r() - 0.5) * 3;
    }
    // capes and bays: small lobes off the main shapes so the outline is not a row of circles
    if (st !== 'pot') for (const b of g.slice()) for (let i = 0; i < 2; i++) { const a = r() * 6.2832, rb = b[2] * (0.42 + r() * 0.22), px2 = b[0] + Math.cos(a) * b[2] * 0.82, pz2 = b[1] + Math.sin(a) * b[2] * 0.82; if (wsd(px2, pz2) > rb + 1.6) g.push([px2, pz2, rb]); }
    if (g.length) bunkers.push(g);
  };
  if (X.fb) for (const [yg, lat, big] of X.fb) { const s = L - yg * YD, p = C.offsetPoint(s, lat * YD), q = C.pointAtDist(s), l = Math.hypot(q.dx, q.dz) || 1; cluster(p.x, p.z, q.dx / l, q.dz / l); if (big) { const p2 = C.offsetPoint(s + 9, lat * YD + 5); cluster(p2.x, p2.z, q.dx / l, q.dz / l); } }
  if (!X.fb && fw.neck) {                                                 // and a bunker waits there, on the side a big hitter would cut the corner
    const sd = turns.length ? -Math.sign(turns[0]) * -1 * -1 : (r() < 0.5 ? -1 : 1), sN = fw.neck + (r() - 0.5) * 16, rb = st === 'pot' ? 3 : st === 'waste' ? 8 : 5.3, p = C.offsetPoint(sN, sd * (wEst * 0.62 + rb * 0.5)), q = C.pointAtDist(sN), l = Math.hypot(q.dx, q.dz) || 1;
    cluster(p.x, p.z, q.dx / l, q.dz / l);
  }
  if (X.fb) ; else if (par > 3 && sp.fb) {
    const out = turns.length ? -Math.sign(turns[0]) * -1 : (r() < 0.5 ? -1 : 1);   // outside of the dogleg: turning left (+1) leaves the right side (+1) outside
    const slots = [[fw.land + (r() - 0.5) * 18, out], [fw.land - 42, -out], [par === 5 ? L - 118 : fw.land + 52, out], [par === 5 ? L - 160 : fw.land + 20, -out]];
    for (let i = 0; i < Math.min(sp.fb, 4); i++) {
      const [s, sd] = slots[i]; if (s < fw.start + 15 || s > fw.end - 12) continue;
      const rb = st === 'pot' ? 3 : st === 'waste' ? 8 : 5.3, p = C.offsetPoint(s, sd * (wEst * 0.98 + rb * 0.5)), q = C.pointAtDist(s), l = Math.hypot(q.dx, q.dz) || 1;
      cluster(p.x, p.z, q.dx / l, q.dz / l);
      if (st === 'pot') { const p2 = C.offsetPoint(s + 16, sd * (wEst * 0.9)); cluster(p2.x, p2.z, 0, 0); }
    }
  }
  if (X.gb) { const rb0 = st === 'pot' ? 3 : st === 'waste' ? 7 : 5; for (const [u, v] of X.gb) { const pu = u * (ga + rb0 + 0.9), pv = v * (gb + rb0 + 0.9), n = Math.hypot(u, v) || 1, p = U(pu, pv), d0 = U(pu - v / n, pv + u / n); cluster(p.x, p.z, d0.x - p.x, d0.z - p.z); } }
  else if (sp.gb) {
    const rb0 = st === 'pot' ? 3 : st === 'waste' ? 7 : 5, sl = [[-(ga + rb0 + 0.9), -gb * 0.45, 0, 1], [ga + rb0 + 0.9, -gb * 0.5, 0, 1], [ga + rb0 + 0.9, gb * 0.45, 0, -1], [-(ga + rb0 + 0.9), gb * 0.5, 0, -1], [(r() - 0.5) * ga, -(gb + rb0 + 3), 1, 0]];
    const o = (r() * 5) | 0, order = sp.gb >= 4 ? [0, 1, 2, 3, 4] : [o % 2, (o + 1) % 2, 2 + (o % 2), 4, 3 - (o % 2)];
    for (let i = 0; i < Math.min(sp.gb, 5); i++) { const s = sl[order[i]], p = U(s[0], s[1]), d0 = U(s[0] + s[2], s[1] + s[3]); cluster(p.x, p.z, d0.x - p.x, d0.z - p.z); }
  }
  // keep bunkers out of putting surfaces
  for (const g of bunkers) for (const b of g) { const dx = b[0] - green.x, dz = b[1] - green.z, q = qAt(b[0], b[1]), need = 1 + (b[2] + 2.1) / (Math.hypot(dx, dz) / Math.max(q, 0.01) || 1); if (q < need) { const kq = need / Math.max(q, 0.01); b[0] = green.x + dx * kq; b[1] = green.z + dz * kq; } }
  // ---- land
  const dl = Math.hypot(end.x, end.z) || 1, Dx = end.x / dl, Dz = end.z / dl, ek = th.t.elevK;
  const grade = { f: -0.004, d: -0.013, u: 0.011, D: -0.03 }[sp.elev] * (sp.elev === 'f' ? 1 : ek), cross = (r() - 0.5) * 2 * th.t.cross;
  const terrain = { wave: th.t.wave, amp: th.t.amp * (0.95 + r() * 0.5), ripple: th.t.ripple * 1.2, hum: th.t.hum != null ? th.t.hum : (th.t.ripple > 2 ? 1.0 : 0.55), sx: r() * 60, sz: r() * 60, gx: Dx * grade, gz: Dz * grade, cx: -Dz * cross, cz: Dx * cross,
    m0: th.t.m0 - 3, m1: th.t.m1 - 4, mf: th.t.mf, mound: th.t.mound * 1.2, teeLift: { f: 1.6, d: 3.4, u: 1.3, D: 6 }[sp.elev], bank: th.bank, roughW: th.roughW, deepSurf: th.deep.surf };
  // ---- cart path down the dry side (links courses walk)
  const pside = W[1] === 'l' ? 1 : W[1] === 'r' ? -1 : (r() < 0.5 ? -1 : 1);
  const path = th.paths === false ? null : { off: pside * (wEst + 11.5), s0: 14, s1: Math.min(fw.end - 4, L - gb - 15) };
  // ---- words
  const shapeW = { S: 'Straightaway', L: 'Dogleg left', R: 'Dogleg right', LL: 'Sharp dogleg left', RR: 'Sharp dogleg right', Z: 'Double dogleg, left then right', W: 'Double dogleg, right then left' }[sp.shape];
  const yd = th.yardsList[hi], kind = par === 3 ? (yd >= 225 ? 'Long championship par 3' : yd <= 150 ? 'Short par 3' : 'Par 3') : par === 4 && yd <= 335 ? 'Drivable par 4' : par === 4 && yd <= 365 ? 'Short par 4' : par === 5 && yd <= 535 ? 'Reachable par 5' : par === 4 && yd >= 480 ? 'Brute of a par 4' : par === 5 && yd >= 610 ? 'Three-shot par 5' : `Par ${par}`;
  const lr = side < 0 ? 'left' : 'right', wtr = th.carryAs === 'sand' ? 'desert wash' : 'water';
  const waterW = { '-': '', pl: `A pond guards the ${lr} side of the landing zone.`, pr: `A pond guards the ${lr} side of the landing zone.`, gl: `Water tight to the ${lr} of the green.`, gr: `Water tight to the ${lr} of the green.`, gf: 'The approach is all carry over water fronting the green.', c: par === 3 ? `All carry over the ${wtr}.` : `Forced carry over the ${wtr} off the tee.`, i: 'Island green: hit it or reload.', ol: `The shoreline runs the whole ${lr} side.`, or: `The shoreline runs the whole ${lr} side.` }[W];
  const greenW = { T: 'Two-tier green: be on the right level.', F: 'False front sheds anything short.', C: 'Crowned green falls away on every side.', B: 'Bowl green gathers a good shot.', R: 'Redan green runs away to the side and back.', P: 'Subtle green, honest reads.' }[sp.green];
  const elevW = { f: '', d: ' Plays downhill.', u: ' Plays uphill.', D: ' A dramatic drop from tee to green.' }[sp.elev];
  const bw = par > 3 && sp.fb ? ` ${sp.fb === 1 ? 'A bunker pinches' : sp.fb + ' bunker complexes squeeze'} the drive.` : '';
  const blurb = `${kind}${par > 3 ? ', ' + shapeW.toLowerCase() : ''}.${elevW}${bw} ${waterW} ${greenW}`.replace(/\s+/g, ' ').trim();
  return { ci, hi, number: hi + 1, name: sp.name, par, yards: th.yardsList[hi], handicap: th.hcp[hi], course: th.name, blurb, control, tees, green, fw, water, sea, bunkers, bunkerDepth: th.bunker.depth, path, terrain, deepLabel: th.deep.label, margin: 92 };
}
