// main.js — game loop, shot input, cameras, HUD, rounds, scoring and saves.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as C from './course.js';
import { COURSES, genHole } from './courses.js';
import { BallSim, BALL_R, G as GRAV, stimpToRoll, airDensity, flatCarry, solveSpeed } from './physics.js';
import { createWorld, QUALITY, CONDITIONS } from './world.js';
import { createGolfer } from './golfer.js';
import { Sfx } from './audio.js';
import { TIERS, SHOP, evKind, newPro, makeEvent, leaderboard, payout, points, gearMods, outfit, itemOf, simRival, ATTRS, attrCost, nextRound, CADDIES, SPONSORS, sponsorOf, TIER_W, worldRank, teamMods, seasonField, profile, CUPS, cupResult } from './career.js';

const $ = id => document.getElementById(id);
const YD = C.YD, MPH = 0.44704, clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable: play on without saves */ } },
};
// Entitlements: flip PAYWALL on and list the free course keys to gate the rest behind a purchase check.
const PAYWALL = false, FREE_COURSES = ['north-shore'];
const owns = c => !PAYWALL || FREE_COURSES.includes(c.key) || !!store.get('wtg.pass', false);

const settings = Object.assign({ format: 'stroke', players: 1, tee: 1, pinSet: 0, hand: 'R', hand2: 'R', cond: 'midday', wind: 'normal', stimp: 10, diff: 'pro', assist: true, quality: 'high', muted: false, course: 0, holes: 18, startHole: 1 }, store.get('wtg.settings', {}));
settings.course = clamp(settings.course | 0, 0, COURSES.length - 1); settings.startHole = clamp(settings.startHole | 0, 1, 18);
const newCareer = () => ({ ach: {}, skills: {}, rounds: [], longest: 0, closest: null, fw: 0, fwN: 0, gir: 0, putts: 0, holes: 0, strokes: 0, parSum: 0, birdies: 0, eagles: 0, aces: 0, courses: {} });
let career = Object.assign(newCareer(), store.get('wtg.career2', {}));
const saveSettings = () => store.set('wtg.settings', settings);
// career save: ladder position, money, gear
let pro = store.get('wtg.pro', null); if (pro) pro = Object.assign(newPro(pro.tier), pro);
const eqNow = () => (pro || newPro()).eq;
const calcGM = () => teamMods(pro, gearMods(eqNow(), pro ? pro.attr : null));
let GM = calcGM();
const RS = { tee: settings.tee, cond: settings.cond, stimp: settings.stimp, wind: settings.wind };   // settings of the round in play
const money = n => '$' + Math.round(n).toLocaleString();

// ------------------------------------------------------------ clubs
const CLUBS = [
  { id: 'DR', loft: 10.5, name: 'Driver', kind: 'wood', carry: 275, launch: 11.5, spin: 2550, curve: 1.0 },
  { id: '3W', loft: 15, name: '3 Wood', kind: 'wood', carry: 245, launch: 12.5, spin: 3400, curve: 0.9 },
  { id: '5W', loft: 18, name: '5 Wood', kind: 'wood', carry: 228, launch: 13.5, spin: 4100, curve: 0.85 },
  { id: '4H', loft: 22, name: '4 Hybrid', kind: 'wood', carry: 212, launch: 14.5, spin: 4500, curve: 0.8 },
  { id: '5I', loft: 26, name: '5 Iron', kind: 'iron', carry: 198, launch: 15, spin: 5200, curve: 0.75 },
  { id: '6I', loft: 30, name: '6 Iron', kind: 'iron', carry: 186, launch: 16.5, spin: 5900, curve: 0.7 },
  { id: '7I', loft: 34, name: '7 Iron', kind: 'iron', carry: 174, launch: 18, spin: 6700, curve: 0.65 },
  { id: '8I', loft: 38, name: '8 Iron', kind: 'iron', carry: 161, launch: 20, spin: 7500, curve: 0.6 },
  { id: '9I', loft: 42, name: '9 Iron', kind: 'iron', carry: 148, launch: 22.5, spin: 8300, curve: 0.55 },
  { id: 'PW', loft: 46, name: 'Pitching Wedge', kind: 'iron', carry: 135, launch: 25, spin: 9000, curve: 0.5 },
  { id: 'GW', loft: 51, name: 'Gap Wedge', kind: 'iron', carry: 120, launch: 27.5, spin: 9500, curve: 0.45, wedge: true },
  { id: 'SW', loft: 56, name: 'Sand Wedge', kind: 'iron', carry: 104, launch: 30.5, spin: 10000, curve: 0.4, wedge: true },
  { id: 'LW', loft: 60, name: 'Lob Wedge', kind: 'iron', carry: 88, launch: 33, spin: 10300, curve: 0.4, wedge: true },
  { id: 'PT', name: 'Putter', kind: 'putter' },
];
const PT = CLUBS.length - 1;
for (const c of CLUBS) if (c.carry) c.v = solveSpeed(c.carry * YD, c.launch, c.spin);
const TYPES = {
  full:  { label: 'Full',  sp: 1,    lm: 1,    la: 0,  spn: 1 },
  punch: { label: 'Punch', sp: 0.86, lm: 0.56, la: 0,  spn: 0.7 },
  pitch: { label: 'Pitch', sp: 0.62, lm: 1,    la: 3,  spn: 0.82 },
  chip:  { label: 'Chip',  sp: 0.36, lm: 0.55, la: 0,  spn: 0.45 },
  flop:  { label: 'Flop',  sp: 0.6,  lm: 1,    la: 15, spn: 0.9 },
};
const TYPE_KEYS = Object.keys(TYPES), SHORT = { chip: 1, pitch: 1, flop: 1 };
const PUTT_LEN = [2, 4, 7, 11, 16, 24, 36];
const DIFF = { amateur: { label: 'Amateur', rate: 0.5, zone: 0.078, note: 'Slow meter, wide strike zone' }, pro: { label: 'Pro', rate: 0.72, zone: 0.06, note: 'Standard meter' }, tour: { label: 'Tour', rate: 1.0, zone: 0.045, note: 'Fast meter, narrow strike zone' } };
const WINDS = { calm: { label: 'Calm', k: 0.25 }, normal: { label: 'As forecast', k: 1 }, blustery: { label: 'Blustery', k: 1.6 } };
const STIMPS = [{ v: 8, label: 'Slow 8' }, { v: 10, label: 'Club 10' }, { v: 12.5, label: 'Tournament 12.5' }];
const FORMATS = [{ v: 'stroke', label: 'Stroke play' }, { v: 'stable', label: 'Stableford' }, { v: 'match', label: 'Match play' }];
const ACH = [['par', 'On the card', 'Make a par'], ['birdie', 'Red number', 'Make a birdie'], ['eagle', 'Eagle', 'Make an eagle'], ['ace', 'Ace', 'Hole in one'], ['chipin', 'Chip-in', 'Hole out from off the green'], ['bomb', 'From downtown', 'Hole a putt of 30 feet or more'],
  ['sandy', 'Sandy', 'Par or better after finding a bunker'], ['drive300', 'Three hundred', 'A 300-yard drive that finds the short grass'], ['stiff', 'Dart', 'Inside 3 feet from 150 yards or more'], ['aquaman', 'Aquaman', 'Three balls in the water on one hole'],
  ['under', 'In the red', 'Break par over 18 holes'], ['bogeyfree', 'Clean card', '18 holes without a bogey'], ['no3', 'Silky', '18 holes without a three-putt'], ['win', 'Winner', 'Win a career event'], ['major', 'Major champion', 'Win a major'], ['card', 'Tour card', 'Reach the World Tour'],
  ['champ', 'World Champion', 'Top the World Tour points list'], ['match', 'Closer', 'Win a match'], ['shopper', 'Gearhead', 'Buy something in the pro shop'], ['sniper', 'Sniper', 'Average inside 12 feet in Closest to the Pin'], ['gauntlet', 'Automatic', 'Score 20 or more in the Putting Gauntlet']];
const LINES = {
  flush: ['Striped it.', 'That is right out of the middle.', 'He could not hit it any better.'], water: ['That is wet.', 'Reload.', 'It never had a chance.'], sand: ['Found the beach.', 'That will be a test from there.'], stiff: ['That is all over the flag.', 'A kick-in.', 'Throwing darts.'],
  green: ['Safely aboard.', 'That will do.'], rough: ['Into the cabbage.', 'He will have to hack that out.'], tree: ['Timber.', 'That found some lumber.'], lip: ['How did that stay out?', 'Robbed.'], holed: ['Never in doubt.', 'Centre cut.', 'Bottom of the cup.'], bomb: ['From another postcode!', 'You are kidding.'], path: ['Off the cart path. Anything can happen.'], fairway: ['Fairway. Position A.', 'Right down Broadway.'] };
const ROUNDS = [{ v: 18, label: '18 holes' }, { v: 9, label: 'Front 9' }, { v: -9, label: 'Back 9' }, { v: 3, label: '3 holes' }, { v: 1, label: 'Single hole' }];
const M0 = 0.14, M100 = 0.9;   // meter geometry: strike line, 100 % power

// ------------------------------------------------------------ renderer + post
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const cam = new THREE.PerspectiveCamera(50, 1, 0.3, 7000);
const camLook = new THREE.Vector3(), camWant = new THREE.Vector3(), lookWant = new THREE.Vector3();
let composer = null, renderPass = null;
const GradeShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb *= pow(max(l, 0.0001) / 0.22, 0.17);                        // contrast about mid-grey (safe on HDR values): deeper shadows, brighter lights
      l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)); c.rgb = mix(vec3(l), c.rgb, 1.04);
      c.rgb = mix(c.rgb, c.rgb * vec3(0.93, 0.98, 1.08), (1.0 - smoothstep(0.0, 0.35, l)) * 0.5);   // cool shadows against the warm sun
      c.rgb *= vec3(1.02, 1.0, 0.975);                                  // warm the mids
      vec2 d = vUv - 0.5; c.rgb *= 1.0 - 0.34 * dot(d, d);              // gentle vignette
      gl_FragColor = c; }`,
};
function setupPost() {
  const Q = QUALITY[settings.quality] || QUALITY.high;
  if (!Q.post) { composer = null; return; }
  if (!composer) {
    try {
      composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
      renderPass = new RenderPass(world.scene, cam); composer.addPass(renderPass);
      // scrub any NaN or runaway-bright pixel before the bloom blur can smear it across the frame
      composer.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: GradeShader.vertexShader, fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 v = c.rgb; if (!(v.r >= 0.0)) v.r = 0.0; if (!(v.g >= 0.0)) v.g = 0.0; if (!(v.b >= 0.0)) v.b = 0.0; gl_FragColor = vec4(min(v, vec3(60.0)), 1.0); }' }));
      composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.16, 0.65, 1.7));
      composer.addPass(new ShaderPass(GradeShader)); composer.addPass(new OutputPass());
    } catch (e) { composer = null; return; }
  }
  renderPass.scene = world.scene;
}
let dprScale = 1;      // dynamic resolution: drops when frames run long so the game stays playable
function resize() {
  const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, (QUALITY[settings.quality] || QUALITY.high).dpr) * dprScale;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  if (composer) { composer.setPixelRatio(dpr); composer.setSize(w, h); }
}
window.addEventListener('resize', resize);
const draw = () => { if (composer) composer.render(); else renderer.render(world.scene, cam); };

const sfx = new Sfx(); sfx.muted = settings.muted;
let world = null, builtKey = '';
const env = { heightAt: C.heightAt, normalAt: C.normalAt, surfaceAt: C.surfaceAt, inBounds: C.inBounds, wind: { x: 0, z: 0 }, rho: 1.2, trees: null, cup: null, stimp: 10, wet: false, firm: 1 };
const ball = new BallSim(env);
const ghost = new BallSim(Object.assign(Object.create(env), { trees: null, cup: null }));

// scene props that survive world rebuilds
const props = new THREE.Group();
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 24, 18), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); ballMesh.castShadow = true;
const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false })); blob.rotation.x = -Math.PI / 2;
const aimRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.9, 48), new THREE.MeshBasicMaterial({ color: 0xd8ff3d, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); aimRing.rotation.x = -Math.PI / 2;
const aimDot = new THREE.Mesh(new THREE.CircleGeometry(0.35, 20), aimRing.material); aimDot.rotation.x = -Math.PI / 2;
const aimBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 26, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xd8ff3d, transparent: true, opacity: 0.28, depthWrite: false, fog: false })); aimBeam.geometry.translate(0, 13, 0);
const mkLine = (n, color, opacity) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setDrawRange(0, 0); const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); l.frustumCulled = false; return l; };
const tracer = mkLine(1400, 0xffffff, 0.85), puttLine = mkLine(80, 0xd8ff3d, 0.9), assistLine = mkLine(500, 0xffffff, 0.75), aimLine = mkLine(60, 0xd8ff3d, 0.5);
const golfer = createGolfer();
const ball2Mesh = new THREE.Mesh(ballMesh.geometry, new THREE.MeshStandardMaterial({ color: 0xffb02e, roughness: 0.3 })); ball2Mesh.visible = false;
props.add(ballMesh, ball2Mesh, blob, aimRing, aimDot, aimBeam, tracer, puttLine, assistLine, aimLine, golfer);
const P2_OUTFIT = { shirt: 0xb8232a, pants: 0x17181b, cap: 0x17181b, shoes: 0x1b1c1f, glove: 0x1b1c1f };
golfer.setOutfit(outfit(eqNow()));
function savePro() { store.set('wtg.pro', pro); GM = calcGM(); carryCache.clear(); golfer.setOutfit(outfit(eqNow())); }
const hideAim = () => { aimRing.visible = aimDot.visible = aimBeam.visible = aimLine.visible = puttLine.visible = assistLine.visible = false; };

// ------------------------------------------------------------ game state
const S = {
  phase: 'boot', paused: false, strokes: 0, penalties: 0, putts: 0, shots: [], club: 0, type: 'full', aim: 0, puttLen: 3,
  shape: 0, traj: 0, spinSet: 0, meter: M0, power: 0, err: 0, swingT: 0,
  pin: null, tee: null, camMode: 'menu', aerial: false, grid: 0, t: 0, flyT: 0, windDir: 0, windMph: 0, gust: 1,
  from: null, lie: 'tee', rec: [], lastRec: null, replayT: 0, settleT: 0, isPutt: false, fairwayHit: null, gir: false, drive: 0, closest: null,
  holedAt: 0, followDir: new THREE.Vector3(0, 0, 1), sugg: null, heroCam: false, toastT: 0, lipped: false,
};
// the round in progress
const R = { active: false, ci: 0, list: [], idx: 0, res: [], res2: [], np: 1, event: null, pinSet: 0, windDir: 0, windMph: 0 };
// two-player hot seat: each player's hole state is parked here while the other plays
const PL = [{}, {}]; let cur = 0;
const handOf = () => (cur === 1 ? settings.hand2 : settings.hand) === 'L' ? 'L' : 'R', HS = () => handOf() === 'L' ? -1 : 1;
const PKEYS = ['strokes', 'penalties', 'putts', 'shots', 'fairwayHit', 'gir', 'drive', 'closest', 'lastRec'];
const pName = i => R.np === 2 ? `Player ${i + 1}` : 'You';
const keys = new Set();
const dirOf = a => ({ x: Math.sin(a), z: Math.cos(a) });
const aimDir = () => dirOf(S.aim);
const distToPin = () => Math.hypot(S.pin.x - ball.p.x, S.pin.z - ball.p.z);
const toPar = d => d === 0 ? 'E' : d > 0 ? '+' + d : '' + d;
const roundToPar = () => R.res.reduce((a, r) => a + r.s - r.par, 0);
function roundList() {
  const n = settings.holes;
  if (n === 18) return [...Array(18).keys()]; if (n === 9) return [...Array(9).keys()]; if (n === -9) return [...Array(9).keys()].map(i => i + 9);
  return Array.from({ length: n }, (_, i) => (settings.startHole - 1 + i) % 18);
}

// ------------------------------------------------------------ shot model
function launchParams(ci, type, power) {
  const c = CLUBS[ci], T = TYPES[type], wd = c.kind === 'wood';
  if (SHORT[type]) {
    // Short game: the swing is sized so distance is linear in meter power, and the club's loft sets how much is carry and how much is roll.
    //   chip  - hands ahead, de-lofted: low launch, little spin, lands just on and runs like a putt
    //   pitch - near true loft: flies most of the way, checks and releases
    //   flop  - face laid open: nearly straight up, lands soft, barely moves
    const k = Math.sqrt(0.03 + 0.97 * clamp(power, 0, 1.15)), sg = (c.wedge ? GM.wgSpin : GM.irSpin) * GM.ballSpin * (1 + 0.3 * S.spinSet), tj = 1 + 0.16 * S.traj;
    if (type === 'chip') return { speed: 15.5 * k, launch: clamp(c.loft * 0.46 * tj, 6, 34), spin: c.loft * 44 * (0.45 + 0.55 * k) * sg };
    if (type === 'pitch') return { speed: 26.5 * k, launch: clamp((c.loft * 0.7 + 3) * tj, 12, 52), spin: c.loft * 118 * (0.4 + 0.6 * k) * sg };
    return { speed: 21.5 * k, launch: clamp((c.loft * 0.92 + 8) * tj, 40, 68), spin: c.loft * 80 * (0.5 + 0.5 * k) * sg };
  }
  return {
    speed: c.v * T.sp * (0.25 + 0.75 * power) * (wd ? GM.drSpeed : 1) * GM.ballSpeed,
    launch: (c.launch * T.lm + T.la) * (1 + 0.2 * S.traj) * GM.ballLaunch,
    spin: c.spin * T.spn * (0.4 + 0.6 * Math.min(1, power)) * (1 + 0.08 * S.traj) * (1 + 0.25 * S.spinSet) * (wd ? GM.drSpin : c.wedge ? GM.wgSpin : GM.irSpin) * GM.ballSpin,
  };
}
const carryCache = new Map();
const zoneNow = () => { const c = CLUBS[S.club]; return DIFF[settings.diff].zone * GM.zone * (S.club !== PT && SHORT[S.type] ? 1.6 : 1) * (c.kind === 'wood' ? GM.drZone : c.kind === 'iron' && !c.wedge ? GM.irZone : 1); };
function carryFor(ci, type, power) {
  const key = `${ci}|${type}|${power.toFixed(3)}|${S.traj}|${S.spinSet}|${env.rho.toFixed(3)}`;
  let v = carryCache.get(key);
  if (v === undefined) { const p = launchParams(ci, type, power); v = flatCarry(p.speed, p.launch, p.spin, env.rho).carry; if (carryCache.size > 4000) carryCache.clear(); carryCache.set(key, v); }
  return v;
}
function powerFor(ci, type, dist) {
  if (carryFor(ci, type, 1) < dist) return null;
  let lo = 0.1, hi = 1; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (carryFor(ci, type, Math.round(m * 200) / 200) < dist) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
// ---- short game: what the lie does to the strike, the expected shot, and a solver that runs the real physics over the real ground
function lieShort(lie, c, type) {
  if (lie === 'firstcut') return { sp: 0.96, spn: 0.8, la: 0 };
  if (lie === 'rough') return { sp: 0.86, spn: 0.5, la: 2 };            // grass between face and ball: comes out dead with no spin, so it runs
  if (lie === 'deep') return { sp: 0.68, spn: 0.35, la: 3 };
  if (lie === 'sand') return c.wedge ? { sp: 0.62, spn: 0.8, la: type === 'chip' ? 4 : 7 } : { sp: 0.45, spn: 0.5, la: -3 };   // explosion: the sand carries the ball out
  if (lie === 'desert') return { sp: 0.88, spn: 0.6, la: 0 };
  if (lie === 'path') return { sp: 0.95, spn: 0.7, la: -2 };
  return { sp: 1, spn: 1, la: 0 };
}
function shortShot(ci, type, power) {
  const p = launchParams(ci, type, power), f = lieShort(S.lie, CLUBS[ci], type), li = lieInfo();
  return { speed: p.speed * f.sp, launch: clamp(p.launch + f.la + (S.lie !== 'tee' ? Math.atan(li.gA) * 57.3 * 0.7 : 0), 4, 72), spin: p.spin * f.spn, side: S.lie !== 'tee' ? clamp(-li.gS * 32, -7, 7) : 0 };
}
const _sim = { ex: 0, ez: 0, lx: 0, lz: 0, land: '', state: '', prog: 0, carry: 0, path: new Float32Array(180), n: 0 };
function simShort(ci, type, power, d, keepPath) {
  const s = shortShot(ci, type, power), p = ball.p;
  ghost.env.wet = env.wet; ghost.env.stimp = env.stimp; ghost.place(p.x, p.z); ghost.launch(d, s.speed, s.launch, s.spin, s.side, 0);
  let steps = 0, k = 0; const P = _sim.path;
  while (ghost.moving && steps < 7200) { ghost.step(1 / 240); if (keepPath && ghost.carry && steps % 12 === 0 && k < 60) { P[k * 3] = ghost.p.x; P[k * 3 + 1] = ghost.p.y + 0.03; P[k * 3 + 2] = ghost.p.z; k++; } steps++; }
  const c = ghost.carry || { x: ghost.p.x, z: ghost.p.z, surf: 'rough' };
  _sim.ex = ghost.p.x; _sim.ez = ghost.p.z; _sim.lx = c.x; _sim.lz = c.z; _sim.land = c.surf; _sim.state = ghost.state; _sim.n = k;
  _sim.prog = (ghost.p.x - p.x) * d.x + (ghost.p.z - p.z) * d.z; _sim.carry = Math.hypot(c.x - p.x, c.z - p.z);
  return _sim;
}
const shortCache = new Map();
// Meter power that finishes this club and shot type pin-high, or null when it cannot get there.
function solveShort(ci, type) {
  const p = ball.p, key = `${ci}|${type}|${p.x.toFixed(2)}|${p.z.toFixed(2)}|${S.pin.x.toFixed(2)}|${S.pin.z.toFixed(2)}|${S.traj}|${S.spinSet}|${S.lie}|${S.aim.toFixed(2)}|${R.ci}|${R.idx}`;
  let r = shortCache.get(key); if (r !== undefined) return r;
  const dx = S.pin.x - p.x, dz = S.pin.z - p.z, D = Math.hypot(dx, dz) || 1, d = { x: dx / D, z: dz / D };
  const full = simShort(ci, type, 1, d).prog;
  if (full < D * 0.9) r = null;
  else if (full < D) r = { power: 1, miss: D - full, land: _sim.land, state: _sim.state, carry: _sim.carry, roll: Math.max(0, full - _sim.carry) };
  else {
    let lo = 0.02, hi = 1; for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; if (simShort(ci, type, mid, d).prog < D) lo = mid; else hi = mid; }
    const pw = (lo + hi) / 2, s = simShort(ci, type, pw, d);
    r = { power: pw, miss: Math.hypot(s.ex - S.pin.x, s.ez - S.pin.z), land: s.land, state: s.state, carry: s.carry, roll: Math.max(0, D - s.carry) };
  }
  if (shortCache.size > 300) shortCache.clear(); shortCache.set(key, r); return r;
}
// Around the green, pick the shot a caddie would: land it on the putting surface when there is room and let it run; fly it when there is not.
function autoShort(d) {
  const lie = S.lie, opts = lie === 'sand' ? [['pitch', 11], ['pitch', 12], ['flop', 12], ['pitch', 10], ['pitch', 9]]
    : d < 42 ? [['chip', 7], ['chip', 9], ['chip', 11], ['pitch', 10], ['pitch', 11], ['pitch', 12], ['flop', 12]] : [['pitch', 9], ['pitch', 10], ['pitch', 11], ['pitch', 12]];
  let best = null, bs = 1e9;
  for (const [type, ci] of opts) {
    const r = solveShort(ci, type); if (!r) continue;
    let sc = r.miss + (r.land === 'green' ? 0 : r.land === 'fringe' ? 0.8 : r.land === 'fairway' ? 2.5 : r.land === 'firstcut' ? 5 : 10) + (r.state !== 'rest' ? 40 : 0) + (type === 'pitch' ? 0.9 : type === 'flop' ? 2 : 0);
    if (type === 'chip' && (lie === 'deep' || lie === 'rough') && ci < 9) sc += 1.5;
    if (r.power > 0.93) sc += 1.5;
    if (sc < bs) { bs = sc; best = [type, ci]; }
  }
  if (best) { S.type = best[0]; S.club = best[1]; }
  return !!best;
}
function playsDist() { return distToPin() + (S.pin.y - (ball.p.y - BALL_R)) * 1.0; }
function autoClub(noShort) {
  const lie = S.lie, d = playsDist();
  if (lie === 'green' || (lie === 'fringe' && distToPin() < 14)) { S.club = PT; S.type = 'full'; return; }
  const first = S.strokes === 0 ? 0 : (lie === 'fairway' || lie === 'tee') ? 1 : lie === 'firstcut' ? 2 : lie === 'rough' || lie === 'desert' || lie === 'path' ? 4 : lie === 'sand' ? 5 : 6;
  if (!noShort && distToPin() < 62 && autoShort(distToPin())) return;
  S.type = 'full';
  for (let i = 12; i >= first; i--) if (carryFor(i, 'full', 1) >= d * 0.99) { S.club = i; return; }
  S.club = first;
}
function defaultAim() {
  const reach = S.club === PT ? 1e9 : carryFor(S.club, S.type, 1) + 12;
  let tx = S.pin.x, tz = S.pin.z;
  if (distToPin() > reach) {            // lay up along the centre line, on grass
    const cl = C.nearCL(ball.p.x, ball.p.z), s0 = cl.s; let best = null;
    for (let s = s0 + 20; s < C.CL.length; s += 4) { const p = C.pointAtDist(s), d = Math.hypot(p.x - ball.p.x, p.z - ball.p.z); if (d <= reach - 10) { if (C.surfaceAt(p.x, p.z) !== 'water') best = p; } else if (best) break; }
    if (best) { tx = best.x; tz = best.z; }
  }
  S.aim = Math.atan2(tx - ball.p.x, tz - ball.p.z);
  if (settings.assist && S.club !== PT && SHORT[S.type]) {      // assisted read: allow for the kick off a sidehill lie and the first break
    const r = solveShort(S.club, S.type);
    if (r) { const s = simShort(S.club, S.type, r.power, dirOf(S.aim)); let da = S.aim - Math.atan2(s.ex - ball.p.x, s.ez - ball.p.z); da = Math.atan2(Math.sin(da), Math.cos(da)); S.aim += clamp(da, -0.22, 0.22); }
  }
}

// ------------------------------------------------------------ world + round
function buildWorld(ci, hi, cond = settings.cond, gallery = null) {
  const key = [cond, settings.quality, ci, hi, gallery ? gallery.n : 0].join('|');
  if (world && key === builtKey) return;
  if (world) {
    world.scene.remove(props);
    world.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) v.dispose(); } m.dispose(); } } });
    if (world.scene.environment) world.scene.environment.dispose();
    renderer.renderLists.dispose();
  }
  C.setHole(genHole(ci, hi));
  world = createWorld(renderer, { quality: settings.quality, conditions: cond, theme: COURSES[ci], gallery }); builtKey = key;
  world.scene.add(props); env.trees = world.trees; setupPost(); resize();
  mapSize = null; const B = C.BOUNDS, cv = $('miniCv'), k = Math.min(150 / (B.maxX - B.minX), 280 / (B.maxZ - B.minZ)); cv.width = Math.round((B.maxX - B.minX) * k); cv.height = Math.round((B.maxZ - B.minZ) * k);
}
function newWind() {
  const c = CONDITIONS[RS.cond], k = WINDS[RS.wind].k * COURSES[R.ci].windK;
  R.windMph = (c.wind[0] + Math.random() * (c.wind[1] - c.wind[0])) * k; R.windDir = Math.random() * Math.PI * 2;
}
let cupCfg = null, dailyCfg = null, shareCard = null;
// ---- daily 3: the same three holes, pins and wind for everyone today
function dailyOf() {
  const td = window.CBShare ? window.CBShare.today() : null; if (!td) return null;
  const r = window.CBShare.rng(td.seed * 31 + 7), ci = Math.floor(r() * Math.min(12, COURSES.length)), h0 = Math.floor(r() * 18), c = CONDITIONS.midday;
  return { key: td.key, label: td.label, ci, list: [h0, (h0 + 1) % 18, (h0 + 2) % 18], pin: Math.floor(r() * 6), mph: (c.wind[0] + r() * (c.wind[1] - c.wind[0])) * COURSES[ci].windK, dir: r() * Math.PI * 2 };
}
function startDaily() { const D = dailyOf(); if (!D) return; sfx.init(); store.set('wtg.round', null); dailyCfg = D; window.CBShare.hit('daily-start'); withLoad("Walking to today's first tee…", () => beginRound()); }
function beginRound(resume, event) {
  if (resume) { Object.assign(RS, resume.rs || {}); Object.assign(R, resume, { res2: resume.res2 || [], np: resume.np || 1, event: resume.event || null, daily: resume.daily || null }); delete R.rs; }
  else {
    R.cup = cupCfg; cupCfg = null; R.daily = event || R.cup ? null : dailyCfg; dailyCfg = null;
    R.ch = null; R.practice = false; R.format = event ? 'stroke' : settings.format; R.event = event || null; R.np = event ? 1 : settings.players; R.ci = event ? event.course : settings.course; R.list = event ? event.list : roundList(); R.idx = 0; R.res = []; R.res2 = []; R.pinSet = event ? event.seed % 6 : settings.pinSet;
    Object.assign(RS, event ? { tee: event.tee, cond: event.cond, stimp: event.stimp, wind: 'normal' } : { tee: settings.tee, cond: settings.cond, stimp: settings.stimp, wind: settings.wind }); newWind();
    if (R.cup) { const K = CUPS[R.cup.type]; R.format = 'match'; R.np = 1; R.ci = K.course; R.list = Array.from({ length: 18 }, (_, i) => i); R.pinSet = R.cup.seed % 6; Object.assign(RS, { tee: K.tee, cond: 'midday', stimp: K.stimp, wind: 'normal' }); newWind(); }
    if (R.daily) { const D = R.daily; R.format = 'stroke'; R.np = 1; R.ci = D.ci; R.list = D.list.slice(); R.pinSet = D.pin; Object.assign(RS, { tee: 1, cond: 'midday', stimp: 10, wind: 'normal' }); R.windMph = D.mph; R.windDir = D.dir; }
  }
  if (R.cup && !resume) { R.rival = simRival(COURSES[R.ci], R.list, CUPS[R.cup.type].per18, R.cup.seed); R.rival.name = R.cup.opp; }
  else R.rival = R.rival && resume ? R.rival : (R.format === 'match' && R.np === 1 ? simRival(COURSES[R.ci], R.list, { amateur: 10, pro: 3, tour: -3 }[settings.diff], (Math.random() * 1e6) | 0) : null);
  R.active = true; R.afterEvent = false; playHole();
}
// ---- formats
const stablePts = r => Math.max(0, 2 + r.par - r.s);
const oppScore = i => R.np === 2 ? (R.res2[i] ? R.res2[i].s : null) : R.rival ? R.res[i].par + R.rival.holes[i] : null;
function matchUp() { let up = 0, n = 0; R.res.forEach((r, i) => { const o = oppScore(i); if (o === null) return; n++; up += r.s < o ? 1 : r.s > o ? -1 : 0; }); return { up, n, left: R.list.length - n }; }
const matchText = m => m.up === 0 ? 'All square' : `${Math.abs(m.up)} ${m.up > 0 ? 'UP' : 'DOWN'}`;
const matchOver = () => { if (R.format !== 'match') return false; const m = matchUp(); return Math.abs(m.up) > m.left; };
// ---- achievements, captions
function award(id) { if (career.ach[id] || R.np === 2 || R.practice) return; career.ach[id] = new Date().toISOString().slice(0, 10); store.set('wtg.career2', career); const a = ACH.find(x => x[0] === id); caption(`Achievement: ${a[1]}. ${a[2]}.`, 4.5); if (pro) { pro.xp += 60; savePro(); } }
let capT = 0;
function caption(text, dur = 3) { const el = $('cap'); el.textContent = text; el.style.opacity = 1; capT = dur; }
const crowd = lv => { sfx.applause(lv); if (world && world.cheer) world.cheer(Math.min(1, lv)); };
const BOOTH = ['Graham Tully', 'Nick Farrow', 'Dottie Vance'];
const say = k => { if (capT <= 0.5) caption('“' + LINES[k][(Math.random() * LINES[k].length) | 0] + '”' + (R.event && R.event.tier >= 2 ? ' — ' + BOOTH[(S.strokes + R.idx) % 3] + ', in the booth' : '')); };
// ---- skills challenges
const SKILLS = { ctp: { name: 'Closest to the Pin', n: 5, d: 'Five balls at a par 3. Score is your average distance; a missed green counts as 60 feet.', unit: 'ft', low: true }, drive: { name: 'Long Drive', n: 5, d: 'Five drives on a par 5. Only balls that finish on the fairway or first cut count. Longest wins.', unit: 'yd' }, putt: { name: 'Putting Gauntlet', n: 9, d: 'Nine putts from 6 to 50 feet, one stroke each. Three points for holing it, one for leaving it inside two feet.', unit: 'pts' } };
function startSkill(type) {
  const th = COURSES[settings.course], hi = type === 'ctp' ? th.pars.indexOf(3) : type === 'drive' ? (th.pars.indexOf(5) < 0 ? th.yardsList.indexOf(Math.max(...th.yardsList)) : th.pars.indexOf(5)) : th.sig;
  sfx.init(); withLoad(`${SKILLS[type].name}…`, () => {
    Object.assign(R, { ch: { type, i: 0, res: [] }, daily: null, practice: false, format: 'stroke', event: null, np: 1, ci: settings.course, list: [hi], idx: 0, res: [], res2: [], pinSet: settings.pinSet, rival: null, active: true, afterEvent: false });
    Object.assign(RS, { tee: settings.tee, cond: settings.cond, stimp: settings.stimp, wind: settings.wind }); newWind(); playHole(); chPlace(); prepShot(true); endFlyover(); $('toast').style.opacity = 0;
  });
}
function chPlace() {
  const ch = R.ch; S.strokes = 0; S.penalties = 0; S.shots = []; S.lastRec = null;
  if (ch.type === 'putt') {
    const ft = [6, 10, 15, 20, 25, 30, 35, 40, 50][ch.i], d = ft * 0.3048; let best = null;
    for (let k = 0; k < 60; k++) { const a = Math.random() * 6.2832, x = S.pin.x + Math.cos(a) * d, z = S.pin.z + Math.sin(a) * d; if (C.greenLocal(x, z).q < 0.96) { best = { x, z }; break; } }
    if (!best) { const g = C.HOLE.green, l = Math.hypot(g.x - S.pin.x, g.z - S.pin.z) || 1, dd = Math.min(d, l + 3); best = { x: S.pin.x + (g.x - S.pin.x) / l * dd, z: S.pin.z + (g.z - S.pin.z) / l * dd }; }
    ball.place(best.x, best.z);
  } else ball.place(S.tee.x, S.tee.z);
  $('hName').textContent = `${SKILLS[ch.type].name} · ${ch.i + 1} of ${SKILLS[ch.type].n}`; $('hRound').textContent = ch.res.length ? ch.res.map(v => v === null ? '✕' : Math.round(v)).join(' ') : '—';
}
function chEnd(st) {
  const ch = R.ch, sk = SKILLS[ch.type], p = ball.p, from = S.shotStart, surf = st === 'rest' ? C.surfaceAt(p.x, p.z) : st, dpin = distToPin(); let v = null, msg;
  if (ch.type === 'ctp') { if (st === 'holed') v = 0; else if (surf === 'green') v = dpin / 0.3048; msg = v === null ? 'Missed the green' : v === 0 ? 'ACE' : `${v.toFixed(1)} ft`; }
  else if (ch.type === 'drive') { if (surf === 'fairway' || surf === 'firstcut') v = Math.hypot(p.x - from.x, p.z - from.z) / YD; msg = v === null ? `Not in play (${C.surfaceLabel(surf) || surf})` : `${v.toFixed(0)} yd`; }
  else { v = st === 'holed' ? 3 : dpin < 0.61 ? 1 : 0; msg = v === 3 ? 'Holed: 3 points' : v === 1 ? 'Stone dead: 1 point' : `${(dpin / 0.3048).toFixed(1)} ft away: nothing`; if (st === 'holed') sfx.cup(); }
  if (st === 'water') sfx.splash();
  (ch.log = ch.log || []).push(`${st}/${surf}/${dpin.toFixed(1)}`);
  ch.res.push(v); ch.i++; toast(msg.toUpperCase(), '', 1.5);
  if (ch.i < sk.n) { ball.state = 'rest'; chPlace(); S.phase = 'settle'; S.settleT = 1.5; return; }
  // score it
  const vals = ch.res, score = ch.type === 'ctp' ? vals.reduce((a, x) => a + (x === null ? 60 : x), 0) / vals.length : ch.type === 'drive' ? Math.max(0, ...vals.map(x => x || 0)) : vals.reduce((a, x) => a + x, 0);
  const key = ch.type + '|' + COURSES[R.ci].key, prev = career.skills[key], best = prev == null || (sk.low ? score < prev : score > prev);
  if (best) career.skills[key] = Math.round(score * 10) / 10; store.set('wtg.career2', career);
  if (ch.type === 'ctp' && score < 12) award('sniper'); if (ch.type === 'putt' && score >= 20) award('gauntlet');
  if (pro) { pro.xp += 25; savePro(); }
  S.phase = 'card'; R.active = false; hudVisible(false);
  $('cHole').textContent = `${sk.name} · ${COURSES[R.ci].name} · No. ${C.HOLE.number}`; const r = $('cResult'); r.textContent = `${ch.type === 'drive' ? score.toFixed(0) : score.toFixed(ch.type === 'putt' ? 0 : 1)} ${sk.unit}`; r.className = best ? 'good' : '';
  $('cSub').textContent = prev == null ? 'First score on the board here.' : best ? `New best. Previous: ${prev} ${sk.unit}.` : `Your best here is ${prev} ${sk.unit}.`; $('cBadges').innerHTML = best && prev != null ? '<span class="badge">PERSONAL BEST</span>' : '';
  $('cStats').style.display = 'none'; $('cShots').parentElement.querySelector('.lab').style.display = 'none'; $('cShots').style.display = 'none';
  $('cTable').innerHTML = `<table class="lb">${vals.map((x, i) => `<tr><td>${i + 1}</td><td>${ch.type === 'putt' ? [6, 10, 15, 20, 25, 30, 35, 40, 50][i] + ' ft putt' : 'Ball ' + (i + 1)}</td><td>${x === null ? 'miss' : ch.type === 'ctp' ? x.toFixed(1) + ' ft' : ch.type === 'drive' ? x.toFixed(0) + ' yd' : x + ' pts'}</td></tr>`).join('')}</table>`;
  $('againBtn').textContent = 'GO AGAIN'; $('newPinBtn').classList.add('hide'); $('menuBtn').textContent = 'Clubhouse'; $('card').classList.remove('hide'); $('hud').classList.add('hide');
}
// ---- two-player turn handling
function parkPlayer() { const p = PL[cur]; for (const k of PKEYS) p[k] = S[k]; p.x = ball.p.x; p.z = ball.p.z; }
function loadPlayer(i) {
  cur = i; const p = PL[i]; for (const k of PKEYS) S[k] = p[k]; ball.place(p.x, p.z);
  golfer.setHand(handOf()); golfer.setOutfit(i === 1 ? P2_OUTFIT : outfit(eqNow())); ballMesh.material.color.setHex(i === 1 ? 0xffb02e : 0xffffff);
}
function nextTurn() {           // honours on the tee, then whoever is away
  if (R.np !== 2) return; parkPlayer();
  const a = PL[0], b = PL[1]; let nx;
  if (a.done) nx = 1; else if (b.done) nx = 0; else if (!a.strokes) nx = 0; else if (!b.strokes) nx = 1;
  else nx = Math.hypot(a.x - S.pin.x, a.z - S.pin.z) >= Math.hypot(b.x - S.pin.x, b.z - S.pin.z) ? 0 : 1;
  if (nx !== cur) { loadPlayer(nx); toast(`PLAYER ${nx + 1}`, 'Pass the keyboard.', 1.6); } else ball.place(ball.p.x, ball.p.z);
}
function roundChip() {
  const tp = roundToPar();
  if (R.event) { const lb = leaderboard(R.event, tp, R.res.length), me = lb.find(r => r.me); return `${me.tie ? 'T' : ''}${me.pos} · ${toPar(tp)}`; }
  if (R.format === 'match') return matchText(matchUp());
  if (R.format === 'stable') return `${R.res.reduce((a, r) => a + stablePts(r), 0)} pts`;
  if (R.np === 2) return `${toPar(tp)} / ${toPar(R.res2.reduce((a, r) => a + r.s - r.par, 0))}`;
  return R.list.length > 1 ? `${toPar(tp)}${R.res.length ? ' thru ' + R.res.length : ''}` : '—';
}
function playHole() {
  const hi = R.list[R.idx], th = COURSES[R.ci];
  buildWorld(R.ci, hi, RS.cond, R.event ? { n: Math.round([50, 160, 480, 1200][R.event.tier] * (R.event.major ? 1.7 : 1)), stand: R.event.tier >= 2 } : R.cup ? { n: R.cup.type === 'amateur' ? 300 : 1700, stand: R.cup.type !== 'amateur' } : null);
  const c = CONDITIONS[RS.cond];
  env.rho = airDensity(c.temp, th.alt); env.wet = !!c.wet; env.firm = c.firm * (th.firmK || 1);
  env.stimp = (RS.stimp + th.stimpAdj) * (c.wet ? 0.92 : 1) * (RS.cond === 'golden' ? 1.05 : 1);
  carryCache.clear();
  // each hole points a different way, so the same wind arrives from a different quarter
  S.windDir = R.windDir + hi * 2.39996; S.windMph = R.windMph * (0.85 + 0.3 * (((hi * 7) % 10) / 10));
  S.pin = C.pinWorld((R.pinSet + hi) % 6); env.cup = { x: S.pin.x, z: S.pin.z }; world.setPin(S.pin); world.setTee(RS.tee);
  S.tee = C.TEE_POS[RS.tee];
  Object.assign(S, { strokes: 0, penalties: 0, putts: 0, shots: [], fairwayHit: null, gir: false, drive: 0, closest: null, lastRec: null, grid: 0, aerial: false, shape: 0, traj: 0, spinSet: 0, paused: false });
  $('shape').value = $('traj').value = $('spin').value = 0;
  ball.place(S.tee.x, S.tee.z); golfer.setEmote(null);
  for (const p of PL) { for (const k of PKEYS) p[k] = S[k]; p.shots = []; p.x = S.tee.x; p.z = S.tee.z; p.done = false; }
  cur = 0; golfer.setHand(handOf()); golfer.setOutfit(outfit(eqNow())); ballMesh.material.color.setHex(0xffffff); ball2Mesh.visible = false;
  $('menu').classList.add('hide'); $('card').classList.add('hide'); $('shareBtn').classList.add('hide'); $('pause').classList.add('hide'); $('hud').classList.remove('hide');
  const H = C.HOLE, t = H.tees[RS.tee], yds = Math.round(H.yards - t.dist / YD);
  $('hNo').textContent = H.number; $('hName').textContent = `${H.name} · Par ${H.par}`; $('hMeta').textContent = `${yds} yds · ${th.name}`;
  $('hRound').textContent = roundChip(); $('pauseTitle').textContent = `No. ${H.number} · ${H.name}`;
  sfx.init(); sfx.stopAmbience(); sfx.ambience(c, S.windMph * MPH);
  S.phase = 'flyover'; S.flyT = 0; S.camMode = 'flyover'; hudVisible(false); setHint('<kbd>Space</kbd> skip flyover');
  toast(`No. ${H.number} · ${H.name}`, `${R.event ? R.event.name + (R.idx === 0 && R.event.group ? ` · ${R.event.rounds > 1 ? `round ${R.event.rd} · ` : ''}${R.event.teeTime}, ${R.event.wave}, with ${R.event.group.join(' and ')}` : '') + ' · ' : R.cup ? `${R.cup.name} · singles v ${R.cup.opp} · ` : ''}${yds} yards · ${H.blurb} Green ${Math.round(Math.PI * H.green.a * H.green.b * 10.764 / 100) * 100} sq ft.`, 6);
  flyPose(0, camWant, lookWant); cam.position.copy(camWant); camLook.copy(lookWant);
  prepShot(true);
  setHint('<kbd>Space</kbd> skip flyover');
}
function hudVisible(v) { for (const id of ['clubCard', 'meterWrap', 'mini', 'aimPad', 'camBtns', 'topRight']) $(id).style.visibility = v ? 'visible' : 'hidden'; }
function setHint(h) { $('hint').innerHTML = h; $('hint').style.display = h ? '' : 'none'; }

function prepShot(first) {
  if (!first) nextTurn();
  golfer.setEmote(null);
  if (R.np === 2) { const o = PL[1 - cur]; ball2Mesh.visible = o.strokes > 0 && !o.done; if (ball2Mesh.visible) { ball2Mesh.position.set(o.x, C.heightAt(o.x, o.z) + BALL_R, o.z); ball2Mesh.material.color.setHex(cur === 0 ? 0xffb02e : 0xffffff); } $('hName').textContent = `P${cur + 1} · ${C.HOLE.name} · Par ${C.HOLE.par}`; }
  const p = ball.p; S.lie = C.surfaceAt(p.x, p.z); S.from = { x: p.x, z: p.z };
  S.isPutt = false; S.heroCam = false; S.shape = 0; $('shape').value = 0;
  S.aim = Math.atan2(S.pin.x - p.x, S.pin.z - p.z); autoClub(); defaultAim();
  if (S.club !== PT && SHORT[S.type] && !solveShort(S.club, S.type)) { autoClub(true); defaultAim(); }   // the lie will not let the short shot get there: take a fuller swing
  if (S.club === PT) pickPuttLen();
  S.meter = M0; S.power = 0; S.swingT = 0; golfer.setPose(0);
  world.placeGrass(p.x, p.z);
  tracer.geometry.setDrawRange(0, 0);
  S.grid = S.lie === 'green' ? 1 : 0; S.aerial = false;
  if (!first) { S.phase = 'aim'; S.camMode = 'behind'; hudVisible(true); snapCam(); }
  refreshShotUI();
}
function pickPuttLen() { const d = distToPin(); S.puttLen = PUTT_LEN.findIndex(l => l >= d * 1.3 + 0.4); if (S.puttLen < 0) S.puttLen = PUTT_LEN.length - 1; }

function lieInfo() {
  const n = new THREE.Vector3(); C.normalAt(ball.p.x, ball.p.z, n);
  const d = aimDir(), rx = -d.z, rz = d.x;
  const gA = -(n.x * d.x + n.z * d.z) / n.y, gS = -(n.x * rx + n.z * rz) / n.y;
  const notes = { tee: 'Teed up', fairway: 'Clean lie', firstcut: 'A touch less spin', rough: 'Less distance, less spin', deep: 'Heavy. Take your medicine', desert: 'Hardpan and rock. Anything can happen', path: 'On the cart path. Play it as it lies', sand: 'Strike it clean or it stays in', fringe: 'Putt it or chip it', green: 'On the dance floor', water: '' };
  let slope = '';
  if (S.lie !== 'tee' && S.lie !== 'green') {
    if (Math.abs(gS) > 0.035) slope = gS > 0 ? 'ball above feet (goes left)' : 'ball below feet (goes right)';
    else if (Math.abs(gA) > 0.035) slope = gA > 0 ? 'uphill lie (flies higher)' : 'downhill lie (flies lower)';
  }
  return { gA, gS, note: notes[S.lie] + (slope ? ' · ' + slope : ''), bad: S.lie === 'rough' || S.lie === 'deep' || S.lie === 'sand' || S.lie === 'desert' || S.lie === 'path' };
}

function fire() {
  const d = aimDir(), li = lieInfo(), e = S.err * (1 + Math.max(0, S.power - 1) * 5), lie = S.lie, c = CLUBS[S.club];
  S.prev = { x: ball.p.x, z: ball.p.z, strokes: S.strokes, penalties: S.penalties, putts: S.putts, n: S.shots.length };
  S.strokes++; S.lipped = false; S.rec = []; S.shotStart = { x: ball.p.x, y: ball.p.y, z: ball.p.z };
  let info;
  if (S.club === PT) {
    S.isPutt = true; if (lie === 'green') S.putts++;
    const D = S.power * PUTT_LEN[S.puttLen], roll = stimpToRoll(env.stimp) * (env.wet ? 1.18 : 1) * (lie === 'fringe' ? 1.6 : 1);
    const v = Math.sqrt(2 * roll * GRAV * D) * (1 + (Math.random() - 0.5) * 0.028 * GM.puttPace), a = S.aim - (e * 0.02 * HS() + (Math.random() - 0.5) * 0.006) * GM.puttDir;
    ball.putt(dirOf(a), v); sfx.impact('putter', S.power, lie);
    info = { club: 'Putter', type: `${(D / 0.3048).toFixed(0)} ft pace`, speed: v };
  } else {
    const rnd = () => Math.random() * 2 - 1; let speed, launch, spin, side, tilt;
    if (SHORT[S.type]) {
      // short game: timing shows up as contact, not curve. Early = heavy (fat), late = thin and hot.
      const s = shortShot(S.club, S.type, S.power * (S.sscale || 1)), mm = clamp((Math.abs(e) - 0.32) / 1.0, 0, 1), shp = S.shape;   // small timing errors cost nothing around the green
      speed = s.speed; launch = s.launch; spin = s.spin;
      if (e > 0) { speed *= 1 - (lie === 'sand' ? 0.3 : 0.2) * mm; spin *= 1 - 0.3 * mm; }
      else { speed *= 1 + 0.12 * mm; launch *= 1 - 0.3 * mm; spin *= 1 - 0.4 * mm; }
      side = s.side + (-shp * 1.2 + e * 0.45) * HS(); tilt = (-shp * 5 - e * 3) * HS();
      const wob = lie === 'rough' || lie === 'desert' ? 1 : lie === 'deep' ? 2 : lie === 'sand' ? 0.5 : lie === 'firstcut' ? 0.4 : 0.15;
      speed *= 1 + rnd() * 0.02 * wob * (2 - GM.recov); side += rnd() * 0.5 * wob; spin *= 1 + rnd() * 0.08 * wob;
    } else {
      const p = launchParams(S.club, S.type, S.power);
    speed = p.speed; launch = p.launch; spin = p.spin;
    const shp = S.shape * (c.kind === 'iron' ? GM.shape : 1); side = -shp * 2.2 + e * 2.6, tilt = -shp * 9.5 - e * 15 * c.curve * GM.curve * (c.kind === 'wood' ? GM.drCurve : 1); side *= HS(); tilt *= HS(); const pen = f => 1 - (1 - f) * GM.recov;   // a left-hander's draw, fade, push and pull are all mirrored
    if (Math.abs(e) > 0.55) { const m = Math.min(1, (Math.abs(e) - 0.55) / 0.95); speed *= 1 - 0.38 * m; launch *= e > 0 ? 1 - 0.35 * m : 1 + 0.25 * m; spin *= 1 - 0.3 * m; }
    if (lie === 'firstcut') { speed *= 0.975; spin *= 0.85; }
    else if (lie === 'rough') { speed *= pen(0.86 + Math.random() * 0.09); spin *= 0.6; side += rnd() * 1.6; tilt += rnd() * 4; }
    else if (lie === 'deep') { speed *= pen(0.66 + Math.random() * 0.18); spin *= 0.45; side += rnd() * 3.2; tilt += rnd() * 6; launch *= 0.95; }
    else if (lie === 'desert') { speed *= pen(0.84 + Math.random() * 0.12); spin *= 0.65; side += rnd() * 2.2; tilt += rnd() * 5; }
    else if (lie === 'path') { speed *= 0.93 + Math.random() * 0.06; spin *= 0.75; side += rnd() * 1.8; launch *= 0.92; }
    else if (lie === 'sand') { const clean = Math.abs(S.err) < (c.wedge ? 0.6 * GM.sand : 0.3); speed *= clean ? pen(c.wedge ? 0.9 : 0.84) : 0.45; spin *= 0.8; if (!clean) launch *= 0.7; }
    if (lie !== 'tee') { launch += Math.atan(li.gA) * 57.3 * 0.7; side += clamp(-li.gS * 32, -7, 7); }
    launch = clamp(launch, 2, 62);
    }
    ball.launch(d, speed, launch, spin, side, tilt);
    sfx.impact(c.kind, S.power, lie);
    info = { club: c.name, type: TYPES[S.type].label, speed, launch, spin };
  }
  S.shotInfo = info; S.phase = 'flight'; S.camMode = 'follow'; S.followDir.set(d.x, 0, d.z); S.settleT = 0;
  hideAim(); showShotData(null); setHint(''); $('meterLabel').textContent = strikeWord(S.err, S.club !== PT && SHORT[S.type]);
}
const shotAmp = () => clamp((S.phase === 'aim' ? (S.sugg || 0.5) : (S.power || S.sugg || 0.5)) * (S.sscale || 1), 0.1, 1);
function strikeWord(e, short) { const a = Math.abs(e); if (short) return a < 0.32 ? 'Nipped it' : a < 0.6 ? (e > 0 ? 'A touch heavy' : 'A touch thin') : a < 0.9 ? (e > 0 ? 'Early: fat' : 'Late: thin') : (e > 0 ? 'Chunked' : 'Bladed'); return a < 0.12 ? 'Flushed' : a < 0.4 ? (e > 0 ? 'Slightly early' : 'Slightly late') : a < 0.9 ? (e > 0 ? 'Early: pushed' : 'Late: pulled') : 'Mishit'; }

function toast(h, p, dur = 2.2) { $('toastH').textContent = h; $('toastP').textContent = p || ''; $('toast').style.opacity = 1; S.toastT = dur; }
function showShotData(rows) {
  const el = $('shotData'); if (!rows) { el.style.opacity = 0; return; }
  el.innerHTML = '<h5>Last shot</h5>' + rows.map(r => `<span>${r[0]}</span><b>${r[1]}</b>`).join(''); el.style.opacity = 1;
}

function shotEnded() {
  if (R.ch) return chEnd(ball.state);
  const p = ball.p, st = ball.state, sh = S.shotInfo, from = S.shotStart;
  const total = Math.hypot(p.x - from.x, p.z - from.z), carry = ball.carry ? Math.hypot(ball.carry.x - from.x, ball.carry.z - from.z) : 0;
  const rec = { n: S.strokes, club: sh.club, type: sh.type, lie: C.surfaceLabel(S.lie), total: total / YD, carry: carry / YD, end: '' };
  S.lastRec = { pts: S.rec, carry: ball.carry, from, isPutt: S.isPutt };
  if (st === 'holed') { rec.end = 'In the hole'; S.shots.push(rec); return holeOut(); }
  if (st === 'water') {
    S.penalties++; S.strokes++; rec.end = 'Water · 1 stroke penalty'; S.shots.push(rec); sfx.splash(); sfx.groan(); golfer.setEmote('slump'); say('water'); if (S.penalties >= 3) award('aquaman');
    const ev = ball.events.find(e => e.type === 'water') || { x: p.x, z: p.z }; let x = ev.x, z = ev.z; const dx = from.x - x, dz = from.z - z, l = Math.hypot(dx, dz) || 1; let ok = false;
    for (let i = 0; i < 400; i++) { const sf = C.surfaceAt(x, z); if (C.waterSD(x, z) > 2.5 && sf !== 'sand' && sf !== 'water') { ok = true; break; } x += dx / l * 0.5; z += dz / l * 0.5; if (Math.hypot(x - from.x, z - from.z) < 1) break; }
    if (!ok || !C.inBounds(x, z, 6)) { x = from.x; z = from.z; }
    ball.place(x, z); toast('WATER', ok ? 'One-stroke penalty. Dropping at the point of entry.' : 'One-stroke penalty. Replaying from the same spot.', 2.6);
  } else if (st === 'oob') {
    S.penalties++; S.strokes++; rec.end = 'Out of bounds · stroke and distance'; S.shots.push(rec); sfx.groan();
    ball.place(from.x, from.z); toast('OUT OF BOUNDS', 'Stroke and distance. Replaying from the same spot.', 2.6);
  } else {
    const surf = C.surfaceAt(p.x, p.z), dpin = distToPin();
    rec.end = `${C.surfaceLabel(surf)} · ${fmtDist(dpin)} to pin`; S.shots.push(rec);
    if (rec.n === 1 && !S.isPutt && C.HOLE.par > 3) { S.drive = total / YD; S.fairwayHit = surf === 'fairway' || surf === 'green' || surf === 'fringe'; if (S.fairwayHit && S.drive > career.longest) career.longest = Math.round(S.drive); if (S.fairwayHit && S.drive >= 300) award('drive300'); }
    if (!S.isPutt) say(surf === 'green' && dpin < 2.5 ? 'stiff' : surf === 'green' ? 'green' : surf === 'sand' ? 'sand' : surf === 'path' ? 'path' : surf === 'fairway' && Math.abs(S.err) < 0.15 ? 'flush' : surf === 'fairway' ? 'fairway' : surf === 'rough' || surf === 'deep' || surf === 'desert' ? 'rough' : 'green'); else if (S.lipped) say('lip');
    if (!S.isPutt && surf === 'green' && dpin < 0.915 && total > 137) award('stiff');
    if (surf === 'green' && S.strokes <= C.HOLE.par - 2) S.gir = true;
    if (!S.isPutt && surf === 'green' && total > 40) { const ft = dpin / 0.3048; if (S.closest === null || ft < S.closest) S.closest = ft; if (ft < 10) { toast(ft < 4 ? 'STIFF!' : 'GREAT SHOT', `${ft.toFixed(1)} ft from the hole`); crowd(ft < 4 ? 1.6 : 1); } else if (ft < 30) crowd(0.5); }
    else if (!S.isPutt && surf === 'sand') toast('BUNKER', '', 1.4);
    else if (S.isPutt && S.lipped) { toast('LIPPED OUT', '', 1.6); sfx.groan(); golfer.setEmote('slump'); }
    if (!S.isPutt) showShotData([['Club', `${sh.club}${sh.type !== 'Full' ? ' · ' + sh.type : ''}`], ['Carry', `${rec.carry.toFixed(0)} yd`], ['Total', `${rec.total.toFixed(0)} yd`], ['Ball speed', `${(sh.speed / MPH).toFixed(0)} mph`], ['Launch', `${sh.launch.toFixed(1)}°`], ['Spin', `${Math.round(sh.spin / 10) * 10} rpm`], ['Apex', `${((ball.apex - from.y) / 0.3048).toFixed(0)} ft`], ['Hang time', `${(ball.carry ? ball.carry.t : 0).toFixed(1)} s`]]);
  }
  if (S.strokes >= C.HOLE.par + 6) { toast('PICK UP', `${C.HOLE.par + 6} is the maximum on this hole.`, 2); return holeOut(true); }
  S.phase = 'settle'; S.settleT = st === 'rest' ? 1.3 : 2.4;
}
const fmtDist = m => m < 27.4 ? `${(m / 0.3048).toFixed(m < 3 ? 1 : 0)} ft` : `${(m / YD).toFixed(0)} yd`;

function scoreName(strokes, par = C.HOLE.par) {
  if (strokes === 1) return 'HOLE IN ONE';
  const d = strokes - par; return d <= -3 ? 'ALBATROSS' : d === -2 ? 'EAGLE' : d === -1 ? 'BIRDIE' : d === 0 ? 'PAR' : d === 1 ? 'BOGEY' : d === 2 ? 'DOUBLE BOGEY' : d === 3 ? 'TRIPLE BOGEY' : `+${d}`;
}
function holeOut(pickedUp) {
  const H = C.HOLE, d = S.strokes - H.par;
  if (!pickedUp) { sfx.cup(); crowd(d <= -1 ? 2 : d === 0 ? 1 : 0.5); toast(`${R.np === 2 ? 'P' + (cur + 1) + ': ' : ''}${scoreName(S.strokes)}`, d < 0 ? 'Take a bow.' : d === 0 ? 'Solid.' : 'On to the next.', 3); S.swingT = 0; }
  golfer.setEmote(d <= 0 && !pickedUp ? 'fist' : 'slump');
  if (!pickedUp && !R.ch) {
    const lastShot = S.shots[S.shots.length - 1]; say(S.isPutt && lastShot.total * 3 > 30 ? 'bomb' : 'holed');
    if (S.strokes === 1) award('ace'); else if (d <= -2) award('eagle'); else if (d === -1) award('birdie'); else if (d === 0) award('par');
    if (!S.isPutt) award('chipin'); else if (lastShot.total * 3 >= 30) award('bomb');
    if (d <= 0 && S.shots.some(x => x.lie === 'Bunker')) award('sandy');
  }
  const res = { h: R.list[R.idx], s: S.strokes, par: H.par, putts: S.putts, fw: S.fairwayHit, gir: S.gir, drive: Math.round(S.drive) };
  (cur === 0 ? R.res : R.res2)[R.idx] = res; S.counted = false;
  if (R.np === 2) { parkPlayer(); PL[cur].done = true; if (!PL[1 - cur].done) { S.phase = 'settle'; S.settleT = 2.6; return; } }
  S.phase = 'holed'; S.holedAt = S.t; S.camMode = 'celebrate'; hudVisible(false); world.slopeGrid.visible = false;
}
// a hole only goes in the career book once you move on from it (so a replayed hole is not counted twice)
function commitHole() {
  if (S.counted || R.np === 2 || R.practice || R.ch) return; S.counted = true; const r = R.res[R.idx], d = r.s - r.par;
  if (pro) { pro.xp += Math.max(3, 12 - d * 18); store.set('wtg.pro', pro); }
  career.holes++; career.strokes += r.s; career.parSum += r.par; career.putts += r.putts; if (r.fw !== null) { career.fwN++; if (r.fw) career.fw++; } if (r.gir) career.gir++;
  if (r.s === 1) career.aces++; else if (d <= -2) career.eagles++; else if (d === -1) career.birdies++;
  if (S.closest !== null && (career.closest === null || S.closest < career.closest)) career.closest = Math.round(S.closest * 10) / 10;
  store.set('wtg.career2', career);
}
function saveRound() { if (R.np === 2 || R.practice || R.ch) return; const key = R.event ? 'wtg.event' : 'wtg.round'; if (R.idx + 1 < R.list.length) store.set(key, { ci: R.ci, list: R.list, idx: R.idx + 1, res: R.res, pinSet: R.pinSet, windDir: R.windDir, windMph: R.windMph, rs: Object.assign({}, RS), event: R.event, format: R.format, rival: R.rival, cup: R.cup || null, daily: R.daily || null }); else store.set(key, null); }
function scoreTable() {
  const th = COURSES[R.ci], row = (lab, f, cls) => `<tr><th>${lab}</th>${R.list.map((h, i) => `<td class="${cls ? cls(i) : ''}">${f(h, i)}</td>`).join('')}<td class="t">${R.list.reduce((a, h, i) => a + (+f(h, i) || 0), 0)}</td></tr>`;
  if (R.list.length < 2) return '';
  const sr = (lab, A) => row(lab, (h, i) => A[i] ? A[i].s : '', i => A[i] ? (A[i].s < A[i].par ? 'u' : A[i].s > A[i].par ? 'o' : '') : '');
  return `<table class="sc">${row('Hole', h => h + 1).replace(/<td class="t">\d+<\/td>/, '<td class="t">Tot</td>')}${row('Par', h => th.pars[h])}${R.np === 2 ? sr('P1', R.res) + sr('P2', R.res2) : sr('Score', R.res)}</table>`;
}
function lbTable(rows, top = 6) {
  const me = rows.findIndex(r => r.me), show = rows.slice(0, top), line = r => `<tr class="${r.me ? 'me' : ''}"><td>${r.tie ? 'T' : ''}${r.pos}</td><td>${r.name}</td><td>${toPar(r.tp)}</td></tr>`;
  return `<table class="lb">${show.map(line).join('')}${me >= top ? '<tr class="gap"><td colspan="3"></td></tr>' + rows.slice(Math.max(top, me - 1), me + 2).map(line).join('') : ''}</table>`;
}
function showCard() {
  S.phase = 'card'; const H = C.HOLE, d = S.strokes - H.par, last = R.idx + 1 >= R.list.length, multi = R.list.length > 1;
  $('cHole').textContent = `${H.course} · No. ${H.number} “${H.name}” · Par ${H.par}`;
  const r = $('cResult'); r.textContent = scoreName(S.strokes); r.className = d < 0 ? 'good' : d > 1 ? 'bad' : '';
  $('cSub').textContent = `${S.strokes} strokes${S.penalties ? ` (${S.penalties} penalty)` : ''}${multi ? ` · Round ${toPar(roundToPar())} thru ${R.res.length} of ${R.list.length}` : ''} · wind ${Math.round(S.windMph)} mph`;
  $('cBadges').innerHTML = S.drive && Math.round(S.drive) === career.longest && S.fairwayHit ? '<span class="badge">LONGEST DRIVE IN PLAY</span>' : '';
  const stat = (l, v) => `<div class="stat"><span class="lab">${l}</span><b>${v}</b></div>`;
  $('cStats').innerHTML = stat('Drive', S.drive ? `${S.drive.toFixed(0)} yd` : '—') + stat('Fairway', S.fairwayHit === null ? '—' : S.fairwayHit ? 'Hit' : 'Missed') + stat('Green in reg', S.gir ? 'Yes' : 'No') + stat('Putts', S.putts);
  $('cShots').innerHTML = S.shots.map(s => `<div><i>${s.n}</i><b>${s.club}</b><span>${s.end}</span><i>${s.total >= 30 ? s.total.toFixed(0) + ' yd' : (s.total * 3).toFixed(0) + ' ft'}</i></div>`).join('');
  $('cShots').parentElement.querySelector('.lab').style.display = ''; $('cShots').style.display = ''; $('cStats').style.display = '';
  $('cTable').innerHTML = (R.event ? `<div class="lab" style="margin-top:8px">${R.event.name}${R.event.rounds > 1 ? ` · round ${R.event.rd} of ${R.event.rounds}` : ''} · thru ${R.res.length}</div>` + (R.event.group ? `<p class="sub" style="margin:2px 0 6px">Your group (${R.event.teeTime}): ${R.event.group.map(nm => { const p = R.event.field.find(x => x.name === nm); return p ? `${nm} ${toPar((R.event.base[nm] || 0) + p.holes.slice(0, R.res.length).reduce((a, b) => a + b, 0))}` : nm; }).join(' · ')}</p>` : '') + lbTable(leaderboard(R.event, roundToPar(), R.res.length)) : '') + scoreTable();
  if (R.np === 2) {
    const a = R.res[R.idx], b = R.res2[R.idx], t2 = R.res2.reduce((x, y) => x + y.s - y.par, 0);
    r.textContent = `${a.s} · ${b.s}`; r.className = ''; $('cSub').textContent = `Player 1: ${scoreName(a.s).toLowerCase()} · Player 2: ${scoreName(b.s).toLowerCase()} · Round ${toPar(roundToPar())} / ${toPar(t2)}`;
    $('cStats').innerHTML = stat('P1 strokes', a.s) + stat('P1 putts', a.putts) + stat('P2 strokes', b.s) + stat('P2 putts', b.putts); $('cShots').parentElement.querySelector('.lab').style.display = 'none'; $('cShots').style.display = 'none'; $('cBadges').innerHTML = '';
  }
  if (R.format === 'stable' && R.np === 1) $('cSub').textContent = `${stablePts(R.res[R.idx])} points on this hole · ${R.res.reduce((a, x) => a + stablePts(x), 0)} for the round`;
  if (R.format === 'match') { const my = R.res[R.idx].s, o = oppScore(R.idx), m = matchUp(), who = R.np === 2 ? 'Player 2' : R.rival.name; if (R.np === 1) { r.textContent = my < o ? 'HOLE WON' : my > o ? 'HOLE LOST' : 'HALVED'; r.className = my < o ? 'good' : my > o ? 'bad' : ''; } $('cSub').textContent = `${R.np === 2 ? 'Player 1' : 'You'} ${my}, ${who} ${o} · ${R.np === 2 && m.up ? 'Player ' + (m.up > 0 ? 1 : 2) + ' ' + Math.abs(m.up) + ' up' : matchText(m)} with ${m.left} to play`; }
  if (R.practice) $('cSub').textContent += ' · practice (mulligan used)';
  const over = matchOver();
  $('againBtn').textContent = over ? 'FINISH MATCH' : last ? (multi ? 'FINISH ROUND' : 'PLAY IT AGAIN') : 'NEXT HOLE'; $('newPinBtn').classList.toggle('hide', !!R.event || R.format === 'match'); $('newPinBtn').textContent = 'Replay hole'; $('menuBtn').textContent = last || R.np === 2 ? 'Clubhouse' : 'Save & clubhouse';
  $('card').classList.remove('hide'); $('hud').classList.add('hide');
}
// The season rolls over: promotion, relegation, awards and the Tour Cup bonus. Returns the line shown on the result card.
function seasonEnd(T, rank, missed) {
  let season = ''; const top = TIERS.length - 1, rookie = !(pro.seen || {})[pro.tier];
  const cup = pro.tier >= 2 && rank <= 10 ? Math.round(T.purse * 6 / Math.pow(rank, 1.15) / 1000) * 1000 : 0;
  if (cup) { pro.money += cup; pro.earned += cup; }
  if (rank === 1) pro.titles.unshift(`${T.short} Player of the Year · Season ${pro.season}`);
  if (rookie && rank <= 10 && pro.tier >= 1) pro.titles.unshift(`${T.short} Rookie of the Year · Season ${pro.season}`);
  pro.seen = Object.assign({}, pro.seen, { [pro.tier]: true });
  if (pro.tier === 0 && rank <= 6) pro.cupInvite = { type: 'amateur', season: pro.season };
  pro.years = (pro.years || []).concat([{ s: pro.season, t: pro.tier, rank, wins: pro.hist.filter(h => h.s === pro.season && h.t === pro.tier && h.pos === 1).length, earned: pro.hist.filter(h => h.s === pro.season && h.t === pro.tier).reduce((a, h) => a + h.win, 0) + cup }]).slice(-30);
  if (pro.tier < top && rank <= T.promote) { season = `Season over: you finished ${ordinal(rank)} on the points list and earned your ${TIERS[pro.tier + 1].name} card.`; pro.tier++; if (pro.tier === top) award('card'); pro.sponsor = null; }
  else if (pro.tier === top && rank === 1) { award('champ'); season = 'Season over: you topped the points list and lifted the Tour Cup. World Champion.'; pro.titles.unshift(`World Champion · Season ${pro.season}`); }
  else if (pro.tier === top && rank > 36) { season = `Season over: ${ordinal(rank)} on the points list. Only the top 36 keep their cards, so it is back to the ${TIERS[top - 1].name} to earn it again.`; pro.tier--; pro.sponsor = null; }
  else season = `Season over: ${ordinal(rank)} on the points list. ${pro.tier < top ? `The top ${T.promote} move up, so you go again.` : 'Card kept. A new season starts.'}`;
  if (cup) season += ` Season bonus: ${money(cup)}.`;
  pro.season++; pro.ev = 0; pro.me = 0; pro.table = {}; pro.spProg = 0; pro.spPaid = false; pro.rival = null; pro.energy = 100;
  return missed + season;
}
// Sit a week out: the field plays on without you and you get your legs back.
function restWeek() {
  const T = TIERS[pro.tier], evd = T.events[pro.ev], K = evKind(evd), names = seasonField(pro.tier, pro.season).map(p => p).sort((a, b) => a.z - b.z + (Math.random() - 0.5) * 2.2);
  names.forEach((p, i) => { pro.table[p.name] = (pro.table[p.name] || 0) + points(i + 1, K.pts); });
  pro.hist.unshift({ s: pro.season, t: pro.tier, name: evd.name, pos: 0, tie: false, tp: 0, win: 0, rest: true }); pro.energy = Math.min(100, (pro.energy == null ? 100 : pro.energy) + 38); pro.pending = null;
  pro.ev++; const rankNow = 1 + Object.values(pro.table).filter(v => v > pro.me).length, nxt = T.events[pro.ev]; let missed = '';
  if (nxt && nxt.cut && rankNow > nxt.cut) { missed = `You are ${ordinal(rankNow)} on the points list and only the top ${nxt.cut} play ${nxt.name}. `; pro.ev = T.events.length; }
  const msg = pro.ev >= T.events.length ? seasonEnd(T, rankNow, missed) : ''; GM = calcGM(); savePro(); return msg;
}
function finishEvent() {
  const ev = R.event, T = TIERS[ev.tier], myRd = roundToPar();
  pro.stats = pro.stats || { rounds: 0, toPar: 0, low: null, cuts: 0, missed: 0 }; pro.stats.rounds++; pro.stats.toPar += myRd * (18 / R.list.length); if (R.list.length === 18 && (pro.stats.low == null || myRd < pro.stats.low)) pro.stats.low = myRd;
  let missedCut = false;
  if ((ev.rounds || 1) > (ev.rd || 1)) {
    const was = ev.rd, o = nextRound(ev, myRd, COURSES);
    if (o.cut) { if (o.missed) { missedCut = true; pro.stats.missed++; } else pro.stats.cuts++; }
    if (!missedCut) {                                                      // more golf to play: show where things stand and send them back out
      pro.pending = ev; pro.energy = Math.max(0, (pro.energy == null ? 100 : pro.energy) - 3); savePro(); store.set('wtg.event', null); R.active = false; R.afterEvent = true; S.phase = 'card';
      const lb2 = leaderboard(ev, 0, 0), me2 = lb2.find(r => r.me);
      $('cHole').textContent = `${ev.name} · ${COURSES[ev.course].name}`; const r2 = $('cResult'); r2.textContent = `${me2.tie ? 'T' : ''}${me2.pos} AFTER ROUND ${was}`; r2.className = me2.pos <= 5 ? 'good' : '';
      $('cSub').textContent = `Round ${was}: ${toPar(myRd)} · total ${toPar(ev.myBase)}${o.cut ? ` · cut made (the line fell at ${toPar(o.line)})` : ''} · ${ev.rounds - was} round${ev.rounds - was > 1 ? 's' : ''} to play`;
      $('cBadges').innerHTML = o.cut ? '<span class="badge">MADE THE CUT</span>' : ''; $('cStats').style.display = 'none'; $('cShots').parentElement.querySelector('.lab').style.display = 'none'; $('cShots').style.display = 'none';
      $('cTable').innerHTML = lbTable(lb2, 10) + scoreTable(); $('againBtn').textContent = 'CONTINUE'; $('newPinBtn').classList.add('hide'); $('menuBtn').textContent = 'Clubhouse'; $('card').classList.remove('hide'); $('hud').classList.add('hide');
      return;
    }
  }
  const lb = missedCut ? leaderboard(ev, 0, 0) : leaderboard(ev, myRd, R.list.length), me = lb.find(r => r.me), my = me.tp;
  const pos = missedCut ? lb.length : me.pos;
  let win = missedCut ? 0 : payout(ev.purse, pos); if (ev.staked) win = Math.round(win / 2);
  const cd = CADDIES[pro.caddie || 0] || CADDIES[0], cfee = Math.round(win * cd.cut); win -= cfee;
  const ptk = ev.ptk || (ev.major ? 2 : 1), pts = missedCut ? 0 : points(pos, ptk);
  for (const r of lb) if (!r.me) pro.table[r.name] = (pro.table[r.name] || 0) + points(r.pos, ptk);
  pro.me += pts; pro.money += win; pro.earned += win; pro.events++; if (pos <= 10 && !missedCut) pro.top10++;
  if (pos === 1) { pro.wins++; if (ev.major) pro.majors++; pro.titles.unshift(`${ev.name} · Season ${pro.season}`); }
  pro.xp += Math.round(150 / Math.sqrt(pos)) + (ev.rounds > 1 ? 25 * (ev.rd - 1) : 0); if (pos === 1) { award('win'); if (ev.major) award('major'); }
  pro.hist.unshift({ s: pro.season, t: ev.tier, name: ev.name, pos, tie: me.tie, tp: my, win, mc: missedCut }); pro.hist.length = Math.min(pro.hist.length, 120);
  pro.pending = null; pro.energy = Math.max(0, (pro.energy == null ? 100 : pro.energy) - (ev.major ? 16 : 11));
  pro.rankPts = (pro.rankPts || 0) * 0.985 + pts * TIER_W[ev.tier];
  let extra = '';
  const sp = sponsorOf(pro.sponsor);                                         // sponsor: weekly retainer and the season clause
  if (sp) { pro.money += sp.per; pro.earned += sp.per; const [g, n] = sp.goal; if ((g === 'top10' && pos <= 10 && !missedCut) || (g === 'wins' && pos === 1) || (g === 'majors' && pos === 1 && ev.major)) pro.spProg = (pro.spProg || 0) + 1;
    extra += ` ${sp.name} paid ${money(sp.per)}.`; if (!pro.spPaid && (pro.spProg || 0) >= n) { pro.spPaid = true; pro.money += sp.bonus; pro.earned += sp.bonus; extra += ` Clause met: ${money(sp.bonus)} bonus.`; } }
  if (cfee) extra += ` ${cd.name} took ${money(cfee)}.`;
  { const fld = seasonField(pro.tier, pro.season); if (!pro.rival || !fld.some(p => p.name === pro.rival.name)) { const best = fld.slice().sort((a, b) => a.z - b.z)[(pro.season + pro.tier * 2) % 6]; pro.rival = { name: best.name, w: 0, l: 0 }; }
    const rv = lb.find(r => r.name === pro.rival.name); if (rv && !missedCut) { if (pos < rv.pos) pro.rival.w++; else if (pos > rv.pos) pro.rival.l++; } else if (missedCut) pro.rival.l++; }
  pro.ev++; let season = '', missed = '';
  const rankNow = 1 + Object.values(pro.table).filter(v => v > pro.me).length, nxt = T.events[pro.ev];
  if (nxt && nxt.cut && rankNow > nxt.cut) { missed = `You are ${ordinal(rankNow)} on the points list and only the top ${nxt.cut} play ${nxt.name}. `; pro.ev = T.events.length; }   // missed the playoffs: your season is over
  if (pro.tier === 3 && pro.ev === 31 && rankNow <= 12 && !pro.cupInvite) { pro.cupInvite = { type: pro.season % 2 ? 'atlantic' : 'global', season: pro.season }; extra += ` You have qualified for ${CUPS[pro.cupInvite.type].name}.`; }
  if (pro.ev >= T.events.length) season = seasonEnd(T, rankNow, missed);
  GM = calcGM();
  savePro(); store.set('wtg.event', null); R.active = false; R.afterEvent = true; S.phase = 'card';
  $('cHole').textContent = `${ev.name} · ${COURSES[ev.course].name}`;
  const r = $('cResult'); r.textContent = missedCut ? 'MISSED THE CUT' : pos === 1 ? 'WINNER' : `${me.tie ? 'T' : ''}${pos}${pos === 1 ? '' : ' of ' + lb.length}`; r.className = pos <= 3 ? 'good' : pos > lb.length * 0.6 ? 'bad' : '';
  $('cSub').textContent = `${toPar(my)}${ev.rounds > 1 ? ` over ${missedCut ? 2 : ev.rounds} rounds` : ''} · ${money(win)}${ev.staked ? ' (your backer took half)' : ''} · ${pts} points.${extra}`;
  $('cBadges').innerHTML = (pos === 1 && ev.major ? '<span class="badge">MAJOR CHAMPION</span> ' : pos === 1 && ev.tag ? `<span class="badge">${ev.tag} WINNER</span> ` : '') + (season ? `<p class="sub" style="margin-top:10px">${season}</p>` : '');
  $('cStats').style.display = 'none'; $('cShots').parentElement.querySelector('.lab').style.display = 'none'; $('cShots').style.display = 'none';
  $('cTable').innerHTML = lbTable(lb, 10) + scoreTable();
  $('againBtn').textContent = 'CONTINUE'; $('newPinBtn').classList.add('hide'); $('menuBtn').textContent = 'Clubhouse';
  $('card').classList.remove('hide'); $('hud').classList.add('hide');
}
function finishCup() {
  const K = CUPS[R.cup.type], mm = matchUp(), pt = mm.up > 0 ? 1 : mm.up === 0 ? 0.5 : 0, res = cupResult(R.cup.type, pt, R.cup.seed), won = res.us >= res.need, tied = res.us === res.them;
  pro.cups = (pro.cups || []).concat([{ type: R.cup.type, s: R.cup.season, pt, us: res.us, them: res.them }]); pro.cupInvite = null; pro.xp += 120 + pt * 160; if (won) pro.titles.unshift(`${K.name} winner · Season ${R.cup.season}`);
  pro.energy = Math.max(0, (pro.energy == null ? 100 : pro.energy) - 8); savePro(); store.set('wtg.round', null); R.active = false; R.afterEvent = true; S.phase = 'card';
  $('cHole').textContent = `${K.name} · ${COURSES[K.course].name}`; const r = $('cResult'); r.textContent = `${K.us.toUpperCase()} ${res.us} – ${res.them} ${K.them.toUpperCase()}`; r.className = won ? 'good' : tied ? '' : 'bad';
  $('cSub').textContent = `Your singles match against ${R.cup.opp}: ${mm.up === 0 ? 'halved' : mm.up > 0 ? `won ${Math.abs(mm.up)}${mm.left ? ' & ' + mm.left : ' up'}` : `lost ${Math.abs(mm.up)}${mm.left ? ' & ' + mm.left : ' down'}`} (${pt} point). ${K.us} led ${res.before}–${K.total - 12 - res.before} going into the singles. ${won ? 'The cup is yours.' : tied ? 'A tie: the holders keep it.' : 'The cup goes the other way.'}`;
  $('cBadges').innerHTML = won ? '<span class="badge">CUP WINNERS</span>' : ''; $('cStats').style.display = 'none'; $('cShots').parentElement.querySelector('.lab').style.display = 'none'; $('cShots').style.display = 'none'; $('cTable').innerHTML = scoreTable();
  $('againBtn').textContent = 'CONTINUE'; $('newPinBtn').classList.add('hide'); $('menuBtn').textContent = 'Clubhouse'; $('card').classList.remove('hide'); $('hud').classList.add('hide');
}
function finishRound() {
  if (R.event) return finishEvent();
  if (R.cup) return finishCup();
  if (R.np === 2) {
    const a = R.res.reduce((x, y) => x + y.s, 0), b = R.res2.reduce((x, y) => x + y.s, 0), par = R.res.reduce((x, y) => x + y.par, 0); R.active = false; S.phase = 'card';
    $('cHole').textContent = `${COURSES[R.ci].name} · ${R.list.length} holes · Par ${par}`; const r = $('cResult'); const mm = matchUp(); r.textContent = R.format === 'match' ? (mm.up === 0 ? 'MATCH HALVED' : `PLAYER ${mm.up > 0 ? 1 : 2} WINS ${Math.abs(mm.up)}${mm.left ? ' & ' + mm.left : ' UP'}`) : a === b ? 'ALL SQUARE' : `PLAYER ${a < b ? 1 : 2} WINS`; r.className = 'good';
    $('cSub').textContent = `Player 1: ${a} (${toPar(a - par)}) · Player 2: ${b} (${toPar(b - par)})`; $('cBadges').innerHTML = ''; $('cStats').style.display = 'none'; $('cShots').parentElement.querySelector('.lab').style.display = 'none'; $('cShots').style.display = 'none'; $('cTable').innerHTML = scoreTable();
    $('againBtn').textContent = 'PLAY AGAIN'; $('newPinBtn').classList.add('hide'); $('menuBtn').textContent = 'Clubhouse'; $('card').classList.remove('hide'); $('hud').classList.add('hide'); return;
  }
  const th = COURSES[R.ci], total = R.res.reduce((a, r) => a + r.s, 0), par = R.res.reduce((a, r) => a + r.par, 0), d = total - par, n = R.res.length === R.list.length && !R.practice ? R.list.length : 0;
  const rec = career.courses[th.key] || (career.courses[th.key] = { rounds: 0, best18: null, best9: null });
  let badge = '';
  if (n === 18) { rec.rounds++; if (rec.best18 === null || total < rec.best18) { badge = rec.best18 === null ? 'FIRST ROUND IN THE BOOK' : 'NEW COURSE RECORD'; rec.best18 = total; } }
  else if (n === 9) { if (rec.best9 === null || total < rec.best9) rec.best9 = total; }
  if (n === 18) { if (d < 0) award('under'); if (R.res.every(x => x.s <= x.par)) award('bogeyfree'); if (R.res.every(x => x.putts < 3)) award('no3'); }
  if (n) career.rounds.unshift({ d: new Date().toISOString().slice(0, 10), c: th.name, n, s: total, par, putts: R.res.reduce((a, r) => a + r.putts, 0), tee: C.HOLE.tees[RS.tee].name, cond: CONDITIONS[RS.cond].label });
  career.rounds.length = Math.min(career.rounds.length, 60); store.set('wtg.career2', career); store.set('wtg.round', null); R.active = false;
  S.phase = 'card';
  $('cHole').textContent = `${th.name} · ${R.res.length} holes · Par ${par}`;
  const r = $('cResult'); r.textContent = `${total} (${toPar(d)})`; r.className = d < 0 ? 'good' : d > R.res.length ? 'bad' : '';
  if (R.format === 'stable') { r.textContent = `${R.res.reduce((a, x) => a + stablePts(x), 0)} points`; r.className = 'good'; }
  if (R.format === 'match') { const m = matchUp(); r.textContent = m.up === 0 ? 'MATCH HALVED' : `${m.up > 0 ? 'WON' : 'LOST'} ${Math.abs(m.up)}${m.left ? ' & ' + m.left : m.up > 0 ? ' UP' : ' DOWN'}`; r.className = m.up > 0 ? 'good' : m.up < 0 ? 'bad' : ''; if (m.up > 0) award('match'); }
  const fwN = R.res.filter(x => x.fw !== null).length;
  $('cSub').textContent = `${R.format === 'match' ? 'vs ' + R.rival.name + ' · ' : ''}${R.practice ? 'Practice round, not recorded · ' : ''}${CONDITIONS[RS.cond].label} · ${C.HOLE.tees[RS.tee].name} tees`;
  $('cBadges').innerHTML = badge ? `<span class="badge">${badge}</span>` : '';
  const stat = (l, v) => `<div class="stat"><span class="lab">${l}</span><b>${v}</b></div>`;
  $('cStats').style.display = ''; $('cStats').innerHTML = stat('Birdies', R.res.filter(x => x.s < x.par).length) + stat('Fairways', fwN ? `${R.res.filter(x => x.fw).length}/${fwN}` : '—') + stat('Greens', `${R.res.filter(x => x.gir).length}/${R.res.length}`) + stat('Putts', R.res.reduce((a, x) => a + x.putts, 0));
  $('cShots').parentElement.querySelector('.lab').style.display = 'none'; $('cShots').style.display = 'none'; $('cTable').innerHTML = scoreTable();
  $('againBtn').textContent = 'PLAY AGAIN'; $('newPinBtn').classList.add('hide'); $('menuBtn').textContent = 'Clubhouse';
  const full = R.res.length === R.list.length, D = R.daily && full ? R.daily : null;
  if (D) {
    const old = store.get('wtg.daily', null), rec2 = old && old.key === D.key ? old : { key: D.key, best: null, tries: 0 };
    rec2.tries++; if (rec2.best === null || d < rec2.best) rec2.best = d; store.set('wtg.daily', rec2);
    window.CBShare.daily.record('world-tour-golf', d, false, toPar(d));
    $('cHole').textContent = `Daily 3 · ${D.label} · ${th.name}`;
    $('cBadges').innerHTML = `<span class="badge">DAILY 3 · ${rec2.tries === 1 ? 'FIRST TRY' : 'TRY ' + rec2.tries + ' · BEST ' + toPar(rec2.best)}</span>`;
    $('againBtn').textContent = 'TRY AGAIN';
  }
  shareCard = !window.CBShare || R.practice || !full ? null : {
    id: 'world-tour-golf', game: 'World Tour Golf', daily: D ? D.label : null,
    headline: D ? `${toPar(d)} on today's three at ${th.name}` : R.format === 'stroke' ? `${total} (${toPar(d)}) at ${th.name}` : `${r.textContent.toLowerCase().replace(/^./, x => x.toUpperCase())} at ${th.name}`,
    sub: `${D ? 'Holes ' + R.list.map(h => h + 1).join(', ') : R.res.length + ' holes'} · par ${par} · ${C.HOLE.tees[RS.tee].name} tees · wind ${Math.round(R.windMph)} mph`,
    big: toPar(d), bigLabel: D ? 'Daily 3' : 'To par', bigNote: `${total} strokes`, bigColor: d < 0 ? '#d8ff3d' : d > R.res.length ? '#ff7245' : '#f3f6f1',
    stats: [['Birdies', R.res.filter(x => x.s < x.par).length], ['Fairways', fwN ? `${R.res.filter(x => x.fw).length}/${fwN}` : '—'], ['Greens', `${R.res.filter(x => x.gir).length}/${R.res.length}`], ['Putts', R.res.reduce((a, x) => a + x.putts, 0)]],
    dare: D ? 'Same three holes for everyone today.' : 'Tee it up free in your browser.',
    text: D ? `World Tour Golf daily 3, ${D.label}: ${toPar(d)} at ${th.name}. Same holes, pins and wind for everyone today.` : `${total} (${toPar(d)}) at ${th.name} in World Tour Golf. Can you beat it?`,
    theme: { bg: '#0b0f11', bg2: '#17241c', ink: '#f3f6f1', dim: '#9da8a3', accent: '#d8ff3d' } };
  $('shareBtn').classList.toggle('hide', !shareCard);
  $('card').classList.remove('hide'); $('hud').classList.add('hide');
}

// ------------------------------------------------------------ HUD
function refreshShotUI() {
  const c = CLUBS[S.club], putt = S.club === PT, li = lieInfo();
  $('clubName').textContent = c.name; $('hStroke').textContent = S.strokes + 1; $('hPin').textContent = fmtDist(distToPin());
  $('lieName').textContent = C.surfaceLabel(S.lie); $('lieName').className = li.bad ? 'bad' : ''; $('lieNote').textContent = li.note;
  $('shotCtl').classList.toggle('hide', putt); $('puttCard').classList.toggle('hide', !putt);
  golfer.setClub(c.kind);
  const dp = distToPin(), elev = S.pin.y - (ball.p.y - BALL_R);
  if (putt) {
    const L = PUTT_LEN[S.puttLen];
    $('clubCarry').textContent = `${(L / 0.3048).toFixed(0)} ft`; $('clubSub').textContent = 'max pace';
    const roll = stimpToRoll(env.stimp) * (env.wet ? 1.18 : 1), eff = dp + (settings.assist ? (5 / 7) * elev / roll : 0) + (settings.assist ? 0.3 : 0);
    S.sugg = clamp(eff / L, 0.03, 1.1);
    $('puttCard').innerHTML = `<b>${fmtDist(dp)}</b> to the hole, ${Math.abs(elev) < 0.03 ? 'level' : `<b>${(Math.abs(elev) * 39.37).toFixed(0)} in</b> ${elev > 0 ? 'uphill' : 'downhill'}`}. Greens running <b>${env.stimp.toFixed(1)}</b>.<br>${settings.assist ? 'Assist on: the white line shows the roll at the blue-tick pace.' : 'Assist off: the blue tick is flat-ground pace only. Read the grid.'}`;
    $('meterInfo').textContent = `Putt · ${fmtDist(dp)}`;
  } else {
    const cy = carryFor(S.club, S.type, 1), plays = playsDist();
    $('clubCarry').textContent = `${(cy / YD).toFixed(0)} yd`; $('clubSub').textContent = `${TYPES[S.type].label.toLowerCase()} carry`;
    if (SHORT[S.type]) {
      const r = solveShort(S.club, S.type);
      S.sscale = r ? clamp(r.power / 0.62, 0.06, 1) : 1; S.sugg = r ? r.power / S.sscale : null;      // size the swing to the shot: the right power always sits near 60% of the meter
      const top = simShort(S.club, S.type, S.sscale, aimDir()); $('clubCarry').textContent = `${(top.prog / YD).toFixed(0)} yd`; $('clubSub').textContent = `${TYPES[S.type].label.toLowerCase()} at 100%`;
      $('meterInfo').textContent = r ? `Pin ${(dp / YD).toFixed(0)} yd · fly ${(r.carry / YD).toFixed(0)} · roll ${(r.roll / YD).toFixed(0)}` : `Pin ${(dp / YD).toFixed(0)} yd · out of range for this shot`;
    } else {
    S.sugg = powerFor(S.club, S.type, plays);
    $('meterInfo').textContent = `Pin ${(dp / YD).toFixed(0)} yd · plays ${(plays / YD).toFixed(0)}${Math.abs(elev) > 0.6 ? ` (${elev > 0 ? '↑' : '↓'}${Math.abs(elev * 3.28).toFixed(0)} ft)` : ''}`;
    }
    for (const b of $('types').children) { b.classList.toggle('on', b.dataset.t === S.type); b.disabled = b.dataset.t === 'flop' && !c.wedge; }
  }
  $('mSug').style.display = S.sugg === null ? 'none' : 'block';
  if (S.sugg !== null) $('mSug').style.left = (M0 + S.sugg * (M100 - M0)) * 100 + '%';
  $('meterLabel').textContent = 'Ready';
  $('bGrid').style.display = (S.lie === 'green' || S.lie === 'fringe') ? '' : 'none'; $('bReplay').style.display = S.lastRec ? '' : 'none';
  setHint(putt ? '<kbd>Space</kbd> stroke · <kbd>← →</kbd> aim · <kbd>↑ ↓</kbd> pace · <kbd>G</kbd> read' : '<kbd>Space</kbd> swing · <kbd>← →</kbd> aim · <kbd>↑ ↓</kbd> club · <kbd>Q</kbd> shot · <kbd>C</kbd> aerial');
  updateAimProps();
}
let aimKey = '';
function updateAimProps() {
  const d = aimDir(), p = ball.p, putt = S.club === PT, aiming = S.phase === 'aim' || S.phase === 'power' || S.phase === 'accuracy';
  aimRing.visible = aimDot.visible = aimBeam.visible = aimLine.visible = aiming && !putt; puttLine.visible = aiming && putt; assistLine.visible = aiming && putt && settings.assist;
  if (!aiming) return;
  if (!putt && SHORT[S.type]) {
    // landing spot ring, then the predicted run-out to where it stops
    const pw = (S.phase === 'aim' ? (S.sugg || 1) : S.power > 0.02 ? S.power : (S.sugg || 1)) * (S.sscale || 1), key = `${S.club}|${S.type}|${pw.toFixed(2)}|${S.aim.toFixed(3)}|${p.x.toFixed(2)}|${p.z.toFixed(2)}|${S.traj}|${S.spinSet}`;
    if (key !== aimKey) {
      aimKey = key; const s = simShort(S.club, S.type, pw, d, true), ly = C.heightAt(s.lx, s.lz), ey = C.heightAt(s.ex, s.ez);
      S.apPrev = { lx: s.lx, lz: s.lz, ex: s.ex, ez: s.ez, carry: s.carry, run: Math.hypot(s.ex - s.lx, s.ez - s.lz), land: s.land, n: s.n, path: Array.from(s.path.subarray(0, s.n * 3)) };
      aimRing.position.set(s.lx, ly + 0.06, s.lz); aimRing.scale.setScalar(0.3); aimBeam.position.set(s.lx, ly, s.lz); aimBeam.scale.set(0.5, 0.35, 0.5); aimDot.position.set(s.ex, ey + 0.06, s.ez); aimDot.scale.setScalar(0.45);
      const a = aimLine.geometry.attributes.position.array, n = Math.max(2, s.n); for (let i = 0; i < n; i++) { const j = Math.min(i, Math.max(0, s.n - 1)) * 3; a[i * 3] = s.n ? s.path[j] : s.lx; a[i * 3 + 1] = s.n ? s.path[j + 1] : ly; a[i * 3 + 2] = s.n ? s.path[j + 2] : s.lz; }
      aimLine.geometry.attributes.position.needsUpdate = true; aimLine.geometry.setDrawRange(0, n);
    }
  } else if (!putt) {
    aimKey = '';
    const cy = carryFor(S.club, S.type, 1), x = p.x + d.x * cy, z = p.z + d.z * cy, y = C.heightAt(x, z);
    const sc = clamp(cy / 60, 0.35, 4.5); aimRing.position.set(x, y + 0.1, z); aimRing.scale.setScalar(sc); aimDot.position.set(x, y + 0.11, z); aimDot.scale.setScalar(sc); aimBeam.position.set(x, y, z); aimBeam.scale.set(sc * 1.6, 1 + sc * 0.25, sc * 1.6);
    const a = aimLine.geometry.attributes.position.array, n = 60, len = Math.min(cy, 45);
    for (let i = 0; i < n; i++) { const t = 1.2 + (len - 1.2) * i / (n - 1), xx = p.x + d.x * t, zz = p.z + d.z * t; a[i * 3] = xx; a[i * 3 + 1] = C.heightAt(xx, zz) + 0.05; a[i * 3 + 2] = zz; }
    aimLine.geometry.attributes.position.needsUpdate = true; aimLine.geometry.setDrawRange(0, n);
  } else {
    const L = PUTT_LEN[S.puttLen], a = puttLine.geometry.attributes.position.array, n = 80;
    for (let i = 0; i < n; i++) { const t = L * i / (n - 1), xx = p.x + d.x * t, zz = p.z + d.z * t; a[i * 3] = xx; a[i * 3 + 1] = C.heightAt(xx, zz) + 0.03; a[i * 3 + 2] = zz; }
    puttLine.geometry.attributes.position.needsUpdate = true; puttLine.geometry.setDrawRange(0, n);
    if (settings.assist && S.sugg !== null) {
      const roll = stimpToRoll(env.stimp) * (env.wet ? 1.18 : 1) * (S.lie === 'fringe' ? 1.6 : 1), v = Math.sqrt(2 * roll * GRAV * S.sugg * L);
      ghost.env.wet = env.wet; ghost.env.stimp = env.stimp; ghost.place(p.x, p.z); ghost.putt(d, v);
      const b = assistLine.geometry.attributes.position.array; let k = 0, steps = 0;
      while (ghost.state === 'roll' && steps < 4800 && k < 500) { ghost.step(1 / 240); if (steps++ % 10 === 0) { b[k * 3] = ghost.p.x; b[k * 3 + 1] = ghost.p.y + 0.02; b[k * 3 + 2] = ghost.p.z; k++; } }
      assistLine.geometry.attributes.position.needsUpdate = true; assistLine.geometry.setDrawRange(0, k);
    }
  }
}
function drawMeter() {
  const zone = zoneNow();
  $('mMk').style.left = S.meter * 100 + '%';
  $('mFill').style.left = M0 * 100 + '%'; $('mFill').style.width = Math.max(0, (S.phase === 'power' ? S.meter : S.phase === 'aim' ? M0 : M0 + S.power * (M100 - M0)) - M0) * 100 + '%';
  $('mZone').style.left = (M0 - zone) * 100 + '%'; $('mZone').style.width = zone * 200 + '%';
  $('mSweet').style.left = (M0 - zone * 0.14) * 100 + '%'; $('mSweet').style.width = zone * 28 + '%';
  $('mOver').style.width = (1 - M100) * 100 + '%';
}
function buildMeterScale() {
  const el = $('meterScale'); el.innerHTML = '';
  for (const p of [0, 25, 50, 75, 100]) { const s = document.createElement('span'); s.textContent = p ? p + '%' : 'Strike'; s.style.left = (M0 + p / 100 * (M100 - M0)) * 100 + '%'; el.appendChild(s); }
}
let miniT = 0, bookKey = '', bookCv = null, mapSize = null;
// green book: height map of the putting surface with 10 cm contour lines, back of the green at the top
function drawBook() {
  const cv = $('miniCv'), g = cv.getContext('2d'), G = C.HOLE.green, n = 150, E = Math.max(G.a, G.b) * 1.5;
  if (cv.width !== n || cv.height !== n) { mapSize = mapSize || [cv.width, cv.height]; cv.width = cv.height = n; }
  if (bookKey !== builtKey) {
    bookKey = builtKey; bookCv = document.createElement('canvas'); bookCv.width = bookCv.height = n; const bg = bookCv.getContext('2d'), id = bg.createImageData(n, n), H = new Float32Array(n * n), Q = new Float32Array(n * n); let lo = 1e9, hi = -1e9;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const w = C.greenWorld((i / n - 0.5) * 2 * E, (0.5 - j / n) * 2 * E), q = C.greenLocal(w.x, w.z).q, h = C.heightAt(w.x, w.z); H[j * n + i] = h; Q[j * n + i] = q; if (q <= 1) { lo = Math.min(lo, h); hi = Math.max(hi, h); } }
    const ramp = [[38, 92, 168], [46, 150, 120], [96, 176, 72], [226, 196, 60], [214, 78, 58]];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, q = Q[k], h = H[k], o = k * 4; let c;
      if (q <= 1) { const t = Math.min(0.999, Math.max(0, (h - lo) / (hi - lo || 1))) * 4, a = ramp[t | 0], b = ramp[(t | 0) + 1], f = t - (t | 0); c = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
      else { const w = C.greenWorld((i / n - 0.5) * 2 * E, (0.5 - j / n) * 2 * E), sf = C.surfaceAt(w.x, w.z); c = sf === 'sand' ? [226, 212, 170] : sf === 'water' ? [50, 110, 150] : q < 1.157 ? [52, 96, 50] : [28, 44, 30]; }
      const line = i > 0 && j > 0 && q < 1.6 && (Math.floor(h / 0.1) !== Math.floor(H[k - 1] / 0.1) || Math.floor(h / 0.1) !== Math.floor(H[k - n] / 0.1)) ? 0.55 : 1;
      id.data[o] = c[0] * line; id.data[o + 1] = c[1] * line; id.data[o + 2] = c[2] * line; id.data[o + 3] = 255;
    }
    bg.putImageData(id, 0, 0); bg.fillStyle = 'rgba(255,255,255,0.85)'; bg.font = '600 9px Outfit, sans-serif'; bg.fillText(`10 cm contours · ${((hi - lo) * 39.37).toFixed(0)} in of fall`, 5, n - 5);
  }
  g.drawImage(bookCv, 0, 0);
  const P = (x, z) => { const l = C.greenLocal(x, z); return [(l.u / (2 * E) + 0.5) * n, (0.5 - l.v / (2 * E)) * n]; }, b = P(ball.p.x, ball.p.z), p = P(S.pin.x, S.pin.z), d = aimDir(), L = PUTT_LEN[S.puttLen], e = P(ball.p.x + d.x * L, ball.p.z + d.z * L);
  g.strokeStyle = '#d8ff3d'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(e[0], e[1]); g.stroke();
  g.fillStyle = '#111'; g.beginPath(); g.arc(p[0], p[1], 3.2, 0, 6.3); g.fill(); g.fillStyle = '#ffd23a'; g.fillRect(p[0] - 0.5, p[1] - 10, 1.5, 10); g.beginPath(); g.moveTo(p[0] + 1, p[1] - 10); g.lineTo(p[0] + 7, p[1] - 7.5); g.lineTo(p[0] + 1, p[1] - 5); g.fill();
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); g.arc(b[0], b[1], 3, 0, 6.3); g.fill(); g.stroke();
}
// Approach map for chips, pitches and flops: a top-down view from the ball to the hole, drawn to scale, with the ball where it really lies,
// what is between it and the green, where this swing lands and how far it runs.
let apKey = '', apCv = null, apF = null;
function drawApproach() {
  const cv = $('miniCv'), W = 176, Hh = 236, g = cv.getContext('2d'), p = ball.p, G = C.HOLE.green;
  if (cv.width !== W || cv.height !== Hh) { mapSize = mapSize || [cv.width, cv.height]; cv.width = W; cv.height = Hh; }
  const key = `${builtKey}|${p.x.toFixed(1)}|${p.z.toFixed(1)}|${S.pin.x.toFixed(1)}|${S.pin.z.toFixed(1)}`;
  if (key !== apKey) {
    apKey = key; const dx = S.pin.x - p.x, dz = S.pin.z - p.z, D = Math.hypot(dx, dz) || 1, fx = dx / D, fz = dz / D, rx = -fz, rz = fx, ahead = Math.max(G.a, G.b) * 1.25 + 4, back = 2 + 0.13 * (D + ahead), sc = Hh / (D + back + ahead);
    apF = { fx, fz, rx, rz, sc, back, D }; apCv = document.createElement('canvas'); apCv.width = W; apCv.height = Hh; const bg = apCv.getContext('2d'), id = bg.createImageData(W, Hh);
    const col = { water: [52, 112, 150], sand: [228, 214, 172], green: [98, 186, 92], fringe: [70, 150, 70], tee: [70, 150, 70], fairway: [62, 132, 58], path: [176, 170, 156], firstcut: [52, 110, 50], rough: [40, 86, 40], deep: [30, 62, 32], desert: [196, 160, 110] };
    let lo = 1e9, hi = -1e9; const HH = new Float32Array((W / 2) * (Hh / 2)), SS = [];
    for (let j = 0; j < Hh / 2; j++) for (let i = 0; i < W / 2; i++) { const a = (Hh - j * 2) / sc - back, l = (i * 2 - W / 2) / sc, x = p.x + fx * a + rx * l, z = p.z + fz * a + rz * l, sf = C.surfaceAt(x, z), h = C.heightAt(x, z); HH[j * (W / 2) + i] = h; SS.push(sf); if (sf === 'green') { lo = Math.min(lo, h); hi = Math.max(hi, h); } }
    for (let j = 0; j < Hh / 2; j++) for (let i = 0; i < W / 2; i++) {
      const k = j * (W / 2) + i, sf = SS[k], h = HH[k]; let c = col[sf] || col.rough, sh = 1;
      if (i > 0 && j > 0) { const sl = (HH[k - 1] - h) * 0.9 + (h - HH[k - W / 2]) * 0.9; sh = clamp(1 + sl * sc * 0.35, 0.62, 1.3); }                       // hill-shade so banks, hollows and tiers read
      if (sf === 'green') { const t = (h - lo) / (hi - lo || 1); c = [70 + 150 * t, 150 + 60 * t, 96 - 30 * t]; if (i > 0 && Math.floor(h / 0.1) !== Math.floor(HH[k - 1] / 0.1) || j > 0 && Math.floor(h / 0.1) !== Math.floor(HH[k - W / 2] / 0.1)) sh *= 0.72; }
      for (let b = 0; b < 4; b++) { const o = ((j * 2 + (b >> 1)) * W + i * 2 + (b & 1)) * 4; id.data[o] = c[0] * sh; id.data[o + 1] = c[1] * sh; id.data[o + 2] = c[2] * sh; id.data[o + 3] = 255; }
    }
    bg.putImageData(id, 0, 0);
    bg.strokeStyle = 'rgba(255,255,255,0.22)'; bg.fillStyle = 'rgba(255,255,255,0.7)'; bg.font = '600 9px Outfit, sans-serif'; bg.lineWidth = 1;      // distance rings from the ball, in yards
    const step = D > 55 ? 20 : D > 22 ? 10 : 5; for (let yd = step; yd * YD < D + ahead; yd += step) { const r = yd * YD * sc; bg.beginPath(); bg.arc(W / 2, Hh - back * sc, r, Math.PI * 1.15, Math.PI * 1.85); bg.stroke(); bg.fillText(`${yd}`, W / 2 + Math.cos(Math.PI * 1.85) * r + 2, Hh - back * sc + Math.sin(Math.PI * 1.85) * r + 3); }
  }
  g.drawImage(apCv, 0, 0);
  const F = apF, P = (x, z) => { const ax = x - p.x, az = z - p.z; return [W / 2 + (ax * F.rx + az * F.rz) * F.sc, Hh - (ax * F.fx + az * F.fz + F.back) * F.sc]; }, b = P(p.x, p.z), pin = P(S.pin.x, S.pin.z), d = aimDir();
  const far = P(p.x + d.x * (F.D + 6), p.z + d.z * (F.D + 6)); g.strokeStyle = 'rgba(216,255,61,0.45)'; g.setLineDash([3, 3]); g.lineWidth = 1; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(far[0], far[1]); g.stroke(); g.setLineDash([]);
  const v = S.apPrev;
  if (v && v.path && SHORT[S.type]) {
    const l = P(v.lx, v.lz), e = P(v.ex, v.ez);
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1.3; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(b[0], b[1]); g.quadraticCurveTo((b[0] + l[0]) / 2 + 10, (b[1] + l[1]) / 2, l[0], l[1]); g.stroke(); g.setLineDash([]);   // flight
    g.strokeStyle = '#d8ff3d'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 0; i < v.n; i++) { const q = P(v.path[i * 3], v.path[i * 3 + 2]); g.lineTo(q[0], q[1]); } g.lineTo(e[0], e[1]); g.stroke();              // run-out
    g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.beginPath(); g.arc(l[0], l[1], 4.5, 0, 6.3); g.stroke(); g.fillStyle = '#d8ff3d'; g.beginPath(); g.arc(e[0], e[1], 3, 0, 6.3); g.fill();
    g.fillStyle = 'rgba(8,14,10,0.72)'; g.fillRect(0, 0, W, 17); g.fillStyle = '#fff'; g.font = '600 10px Outfit, sans-serif'; g.fillText(`Fly ${(v.carry / YD).toFixed(0)} · run ${(v.run / YD).toFixed(0)} yd · lands ${C.surfaceLabel(v.land).toLowerCase()}`, 5, 12);
  }
  g.fillStyle = '#111'; g.beginPath(); g.arc(pin[0], pin[1], 3, 0, 6.3); g.fill(); g.fillStyle = '#ffd23a'; g.fillRect(pin[0] - 0.5, pin[1] - 11, 1.5, 11); g.beginPath(); g.moveTo(pin[0] + 1, pin[1] - 11); g.lineTo(pin[0] + 8, pin[1] - 8); g.lineTo(pin[0] + 1, pin[1] - 5); g.fill();
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1.2; g.beginPath(); g.arc(b[0], b[1], 3.6, 0, 6.3); g.fill(); g.stroke();
  g.fillStyle = 'rgba(8,14,10,0.72)'; g.fillRect(0, Hh - 16, W, 16); g.fillStyle = '#fff'; g.font = '600 10px Outfit, sans-serif'; g.fillText(`Ball: ${C.surfaceLabel(S.lie)} · ${(F.D / YD).toFixed(F.D < 20 ? 1 : 0)} yd to the hole`, 5, Hh - 5);
}
function drawMini() {
  if (S.club !== PT && SHORT[S.type] && S.phase !== 'flyover' && S.phase !== 'flight' && S.pin && distToPin() < 75) return drawApproach();
  if (S.club === PT && (S.lie === 'green' || S.lie === 'fringe') && S.phase !== 'flyover') return drawBook();
  if (mapSize) { $('miniCv').width = mapSize[0]; $('miniCv').height = mapSize[1]; mapSize = null; }
  const cv = $('miniCv'), g = cv.getContext('2d'), B = C.BOUNDS, W = cv.width, H = cv.height, sx = W / (B.maxX - B.minX), sz = H / (B.maxZ - B.minZ);
  const X = x => (B.maxX - x) * sx, Z = z => (B.maxZ - z) * sz;
  g.save(); g.translate(W, H); g.rotate(Math.PI); g.drawImage(world.terrainCanvas, 0, 0, W, H); g.restore();
  g.fillStyle = 'rgba(58,118,150,0.95)'; for (const c of C.HOLE.water) { g.beginPath(); g.arc(X(c[0]), Z(c[1]), c[2] * sx, 0, 6.3); g.fill(); }
  const p = ball.p, d = aimDir();
  if ((S.phase === 'aim' || S.phase === 'power' || S.phase === 'accuracy') && S.club !== PT) {
    const cy = carryFor(S.club, S.type, 1); g.strokeStyle = '#d8ff3d'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(p.x), Z(p.z)); g.lineTo(X(p.x + d.x * cy), Z(p.z + d.z * cy)); g.stroke();
    g.beginPath(); g.arc(X(p.x + d.x * cy), Z(p.z + d.z * cy), 4, 0, 6.3); g.stroke();
  }
  g.fillStyle = '#ffd23a'; g.fillRect(X(S.pin.x) - 0.5, Z(S.pin.z) - 9, 1.5, 9); g.beginPath(); g.moveTo(X(S.pin.x) + 1, Z(S.pin.z) - 9); g.lineTo(X(S.pin.x) + 7, Z(S.pin.z) - 6.5); g.lineTo(X(S.pin.x) + 1, Z(S.pin.z) - 4); g.fill();
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1; g.beginPath(); g.arc(X(p.x), Z(p.z), 3, 0, 6.3); g.fill(); g.stroke();
}

// ------------------------------------------------------------ input
function press() {
  sfx.init();
  if (S.paused) return;
  if (S.phase === 'flyover') { endFlyover(); return; }
  if (S.phase === 'replay') { endReplay(); return; }
  if (S.phase === 'settle') { S.settleT = 0; return; }
  if (S.phase === 'holed') { if (S.t - S.holedAt > 1) showCard(); return; }
  if (S.phase === 'aim') { S.phase = 'power'; S.meter = M0; S.aerial = false; S.camMode = 'behind'; $('meterLabel').textContent = 'Set power'; sfx.tick(); $('mSet').classList.add('hide'); }
  else if (S.phase === 'power') { setPower(clamp((S.meter - M0) / (M100 - M0), 0.03, 1.1)); }
  else if (S.phase === 'accuracy') { strike((S.meter - M0) / zoneNow()); }
}
function setPower(p) { S.power = p; S.phase = 'accuracy'; S.meter = Math.max(S.meter, M0 + p * (M100 - M0)); $('mSet').classList.remove('hide'); $('mSet').style.left = S.meter * 100 + '%'; $('meterLabel').textContent = `${Math.round(p * 100)}% · strike`; sfx.tick(); }
function strike(e) { S.err = clamp(e, -1.6, 1.6); S.phase = 'strike'; S.swingT = Math.min(S.swingT, -0.2); }
function endFlyover() { S.phase = 'aim'; S.camMode = 'behind'; S.toastT = Math.min(S.toastT, 0.01); hudVisible(true); snapCam(); refreshShotUI(); }
function changeClub(dir) {
  if (S.phase !== 'aim') return;
  if (S.lie === 'green') { S.puttLen = clamp(S.puttLen - dir, 0, PUTT_LEN.length - 1); }
  else {
    const max = S.lie === 'fringe' ? PT : PT - 1; S.club = clamp(S.club + dir, 0, max);
    if (S.club === PT) pickPuttLen(); else if (S.type === 'flop' && !CLUBS[S.club].wedge) S.type = 'full';
  }
  sfx.ui(); refreshShotUI();
}
function setType(t) { if (S.phase !== 'aim' || S.club === PT) return; if (t === 'flop' && !CLUBS[S.club].wedge) return; S.type = t; sfx.ui(); refreshShotUI(); }
function toggleAerial() { if (S.phase !== 'aim' || S.club === PT) return; S.aerial = !S.aerial; S.camMode = S.aerial ? 'aerial' : 'behind'; $('bAerial').classList.toggle('on', S.aerial); }
function toggleGrid() { if (S.lie !== 'green' && S.lie !== 'fringe') return; S.grid = (S.grid + 1) % 3; }
function startReplay() { if (!S.lastRec || S.lastRec.pts.length < 5 || S.phase !== 'aim') return; S.phase = 'replay'; S.replayT = 0; S.camMode = 'replay'; hudVisible(false); tracer.geometry.setDrawRange(0, 0); setHint('Replay · <kbd>Space</kbd> to skip'); }
function endReplay() { S.phase = 'aim'; S.camMode = 'behind'; cam.fov = 50; cam.updateProjectionMatrix(); hudVisible(true); ballMesh.position.set(ball.p.x, ball.p.y, ball.p.z); tracer.geometry.setDrawRange(0, 0); snapCam(); refreshShotUI(); }
function pause(v) { if (S.phase === 'menu' || S.phase === 'card' || S.phase === 'boot') return; S.paused = v; $('pause').classList.toggle('hide', !v); }
function toMenu() {
  S.paused = false; ball2Mesh.visible = false; for (const id of ['pause', 'card', 'hud']) $(id).classList.add('hide'); $('menu').classList.remove('hide');
  S.phase = 'menu'; S.camMode = 'menu'; if (world) world.slopeGrid.visible = false; hideAim(); golfer.visible = false; R.active = false; sfx.stopAmbience(); renderMenu(); previewHole();
}
// loading veil around anything that rebuilds the course
function withLoad(msg, fn) { $('load').classList.remove('hide'); $('loadMsg').textContent = msg; setTimeout(() => { try { fn(); } catch (e) { console.error(e); } $('load').classList.add('hide'); }, 50); }

window.addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT' && e.code !== 'Space') return;
  const k = e.code;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
  if (e.repeat && k !== 'ArrowLeft' && k !== 'ArrowRight') return;
  keys.add(k);
  if (S.phase === 'menu' || S.phase === 'card' || S.phase === 'boot') return;
  if (k === 'Escape') return pause(!S.paused);
  if (S.paused) return;
  if (k === 'Space' || k === 'Enter') press();
  else if (k === 'ArrowUp' || k === 'KeyW') changeClub(-1);
  else if (k === 'ArrowDown' || k === 'KeyS') changeClub(1);
  else if (k === 'KeyQ') { let t = TYPE_KEYS[(TYPE_KEYS.indexOf(S.type) + 1) % TYPE_KEYS.length]; if (t === 'flop' && !CLUBS[S.club].wedge) t = 'full'; setType(t); }
  else if (k === 'KeyZ' || k === 'KeyX') { if (S.phase === 'aim') { S.shape = clamp(S.shape + (k === 'KeyZ' ? -0.2 : 0.2), -1, 1); $('shape').value = S.shape * 100; } }
  else if (k === 'KeyC') toggleAerial();
  else if (k === 'KeyG') toggleGrid();
  else if (k === 'KeyR') startReplay();
  else if (k === 'KeyF') { if (S.phase === 'aim') { S.phase = 'flyover'; S.flyT = 0; S.camMode = 'flyover'; hudVisible(false); setHint('<kbd>Space</kbd> skip flyover'); } }
  else if (k === 'KeyU') {
    if (S.phase === 'aim' && S.prev && !R.event && R.np === 1 && !R.ch) { const pv = S.prev; S.prev = null; S.strokes = pv.strokes; S.penalties = pv.penalties; S.putts = pv.putts; S.shots.length = pv.n; ball.place(pv.x, pv.z); R.practice = true; store.set('wtg.round', null); toast('MULLIGAN', 'Same spot, same stroke. This round is now practice and will not be recorded.', 2.4); prepShot(false); }
  }
  else if (k === 'KeyM') { settings.muted = !settings.muted; sfx.setMuted(settings.muted); saveSettings(); }
});
window.addEventListener('keyup', e => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
let drag = null;
canvas.addEventListener('pointerdown', e => { sfx.init(); if (S.phase === 'flyover' || S.phase === 'replay' || S.phase === 'holed' || S.phase === 'settle') { press(); return; } drag = { x: e.clientX }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag || S.phase !== 'aim') return; const dx = e.clientX - drag.x; drag.x = e.clientX; S.aim -= dx * (S.club === PT ? 0.0006 : 0.0022); aimDirty = true; });
canvas.addEventListener('pointerup', () => { drag = null; });
canvas.addEventListener('wheel', e => { if (S.phase === 'aim') changeClub(e.deltaY > 0 ? 1 : -1); }, { passive: true });
let aimDirty = false;
const hold = (el, fn) => { let t = null; const stop = () => { clearInterval(t); t = null; }; el.addEventListener('pointerdown', e => { e.preventDefault(); fn(); t = setInterval(fn, 40); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(ev, stop); };
hold($('aimL'), () => { if (S.phase === 'aim') { S.aim += S.club === PT ? 0.002 : 0.008; aimDirty = true; } });
hold($('aimR'), () => { if (S.phase === 'aim') { S.aim -= S.club === PT ? 0.002 : 0.008; aimDirty = true; } });
$('swingBtn').addEventListener('click', e => { e.currentTarget.blur(); press(); });
$('swingBtn').addEventListener('pointerdown', () => keys.add('FF')); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('swingBtn').addEventListener(ev, () => keys.delete('FF'));
$('clubUp').onclick = () => changeClub(-1); $('clubDn').onclick = () => changeClub(1);
$('bAerial').onclick = toggleAerial; $('bGrid').onclick = toggleGrid; $('bReplay').onclick = startReplay; $('bPause').onclick = () => pause(true);
$('shape').oninput = e => { S.shape = e.target.value / 100; }; $('traj').oninput = e => { S.traj = e.target.value / 100; refreshShotUI(); }; $('spin').oninput = e => { S.spinSet = e.target.value / 100; refreshShotUI(); };
for (const id of ['shape', 'traj', 'spin']) $(id).addEventListener('change', e => e.target.blur());
$('resumeBtn').onclick = () => pause(false); $('restartBtn').onclick = () => withLoad('Back to the tee…', playHole);
$('quitBtn').onclick = () => { if (R.res.length) { R.idx = R.res.length - 1; saveRound(); } withLoad('Back to the clubhouse…', toMenu); };
$('muteBtn').onclick = () => { settings.muted = !settings.muted; sfx.setMuted(settings.muted); $('muteBtn').textContent = settings.muted ? 'Unmute sound' : 'Mute sound'; saveSettings(); };
$('againBtn').onclick = () => {
  if (R.ch) return startSkill(R.ch.type);
  if (R.afterEvent) { R.afterEvent = false; return withLoad('Back to the clubhouse…', () => { toMenu(); showTab('pro'); }); }
  if (!R.active) { if (R.daily) dailyCfg = dailyOf(); return withLoad('Walking to the first tee…', () => beginRound()); }          // after a finished round
  commitHole();
  if (matchOver()) return finishRound();
  if (R.idx + 1 < R.list.length) { saveRound(); R.idx++; withLoad(`Walking to the ${ordinal(R.list[R.idx] + 1)} tee…`, playHole); }
  else if (R.list.length > 1) finishRound();
  else { R.res = []; R.res2 = []; withLoad('Back to the tee…', playHole); }
};
$('newPinBtn').onclick = () => withLoad('Back to the tee…', playHole);
$('shareBtn').onclick = () => { if (shareCard && window.CBShare) window.CBShare.open(shareCard); };
$('dailyBtn').onclick = startDaily;
$('menuBtn').onclick = () => { if (R.active && !R.ch) { commitHole(); if (R.idx + 1 >= R.list.length && R.list.length > 1) return finishRound(); saveRound(); } withLoad('Back to the clubhouse…', toMenu); };
$('playBtn').onclick = () => { sfx.init(); store.set('wtg.round', null); withLoad('Walking to the first tee…', () => beginRound()); };
const resumeSaved = key => { const sv = store.get(typeof key === 'string' ? key : 'wtg.round', null); if (!sv) return; sfx.init(); withLoad('Picking up where you left off…', () => beginRound(sv)); };
$('resumeRoundBtn').onclick = resumeSaved;
const ordinal = n => n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');

// ------------------------------------------------------------ menu
function seg(id, items, cur, on, rebuild) {
  const el = $(id); el.innerHTML = '';
  for (const it of items) { const b = document.createElement('button'); b.innerHTML = (it.dot ? `<i style="background:${it.dot}"></i>` : '') + it.label; if (it.v === cur) b.className = 'on'; b.onclick = () => { on(it.v); saveSettings(); sfx.init(); sfx.ui(); renderMenu(); if (rebuild) previewHole(); }; el.appendChild(b); }
}
let previewTimer = null;
function previewHole() {          // the menu backdrop is the first hole of the round you have set up
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    if (S.phase !== 'menu') return; golfer.setHand(handOf()); golfer.setOutfit(outfit(eqNow())); const hi = roundList()[0], key = [settings.cond, settings.quality, settings.course, hi, 0].join('|');
    if (key === builtKey) return;
    withLoad(`Dressing ${COURSES[settings.course].name}…`, () => { buildWorld(settings.course, hi); S.pin = C.pinWorld((settings.pinSet + hi) % 6); world.setPin(S.pin); world.setTee(settings.tee); env.cup = { x: S.pin.x, z: S.pin.z }; updateCamera(10); cam.position.copy(camWant); camLook.copy(lookWant); renderMenu(); });
  }, 60);
}
function renderMenu() {
  const th = COURSES[settings.course], list = roundList(), hi = list[0], sp = th.specs[hi], par = list.reduce((a, h) => a + th.pars[h], 0), yds = list.reduce((a, h) => a + th.yardsList[h], 0);
  $('mcCourse').textContent = `${th.tag}`; $('mcHole').innerHTML = `${th.name}`; $('mcPar').textContent = par; $('mcYds').textContent = yds.toLocaleString();
  $('mcBlurb').innerHTML = `${th.blurb}${th.card ? ` <b style="font-weight:600">Scorecard source: ${th.card}.</b>` : ''} <span style="color:var(--mute)">Starting on No. ${hi + 1}, “${sp.name}”, par ${sp.par}, ${th.yardsList[hi]} yards.</span>`;
  seg('oFormat', FORMATS, settings.format, v => settings.format = v);
  $('fmtNote').textContent = settings.format === 'stable' ? 'Points per hole: bogey 1, par 2, birdie 3, eagle 4.' : settings.format === 'match' ? (settings.players === 2 ? 'Hole by hole against each other.' : 'Hole by hole against a rival whose level follows your swing difficulty.') : '';
  seg('oPlayers', [{ v: 1, label: '1 player' }, { v: 2, label: '2 players · pass the keyboard' }], settings.players, v => settings.players = v);
  seg('oHand', [{ v: 'R', label: 'Right-handed' }, { v: 'L', label: 'Left-handed' }], settings.hand, v => { settings.hand = v; golfer.setHand(handOf()); });
  seg('oHand2', [{ v: 'R', label: 'Right-handed' }, { v: 'L', label: 'Left-handed' }], settings.hand2, v => settings.hand2 = v); $('hand2Row').classList.toggle('hide', settings.players !== 2);
  seg('oRound', ROUNDS, settings.holes, v => settings.holes = v, true);
  const pick = Math.abs(settings.holes) < 9; $('startRow').style.display = pick ? 'flex' : 'none'; $('startLbl').textContent = `Start: No. ${hi + 1} · ${sp.name} · Par ${sp.par}`;
  const frac = [0, 0.06, 0.13, 0.22];
  seg('oTee', [['Championship', '#16181b'], ['Member', '#2f6fd0'], ['Club', '#f1f1ec'], ['Forward', '#c9382f']].map((t, i) => ({ v: i, label: `${t[0]} ${Math.round(th.yards * (1 - frac[i])).toLocaleString()}`, dot: t[1] })), settings.tee, v => settings.tee = v);
  seg('oPin', ['A', 'B', 'C', 'D', 'E', 'F'].map((l, i) => ({ v: i, label: l })), settings.pinSet, v => settings.pinSet = v);
  seg('oCond', Object.entries(CONDITIONS).map(([k, c]) => ({ v: k, label: c.label })), settings.cond, v => settings.cond = v, true);
  $('condNote').textContent = CONDITIONS[settings.cond].note + (th.windK > 1.3 ? ' · this course is always windy' : '') + (th.alt > 1000 ? ' · thin air: the ball flies further' : '');
  seg('oWind', Object.entries(WINDS).map(([k, c]) => ({ v: k, label: c.label })), settings.wind, v => settings.wind = v);
  seg('oStimp', STIMPS, settings.stimp, v => settings.stimp = v);
  seg('oDiff', Object.entries(DIFF).map(([k, c]) => ({ v: k, label: c.label })), settings.diff, v => settings.diff = v); $('diffNote').textContent = DIFF[settings.diff].note;
  seg('oAssist', [{ v: true, label: 'Assisted read' }, { v: false, label: 'Unassisted' }], settings.assist, v => settings.assist = v);
  seg('oQual', Object.entries(QUALITY).map(([k, c]) => ({ v: k, label: c.label })), settings.quality, v => { settings.quality = v; settings.qSet = true; }, true);
  const rec = career.courses[th.key];
  $('bestLine').innerHTML = rec && rec.best18 !== null ? `Course record <b style="color:#fff">${rec.best18} (${toPar(rec.best18 - th.par)})</b> · ${rec.rounds} round${rec.rounds === 1 ? '' : 's'}` : `No round in the book here yet. Par is ${th.par}.`;
  const sv = store.get('wtg.round', null), rb = $('resumeRoundBtn');
  { const D = dailyOf(), box = $('dailyBox');
    if (!D) box.classList.add('hide'); else {
      const dc = COURSES[D.ci], dr = store.get('wtg.daily', null), mine = dr && dr.key === D.key ? dr : null;
      $('dailyLine').innerHTML = `<b>${dc.name}</b> · holes ${D.list.map(h => h + 1).join(', ')} · par ${D.list.reduce((a, h) => a + dc.pars[h], 0)} · wind ${Math.round(D.mph)} mph`;
      const sl = window.CBShare.daily.line('world-tour-golf');
      $('dailyMine').textContent = (mine ? `Your best today: ${toPar(mine.best)} in ${mine.tries} ${mine.tries === 1 ? 'try' : 'tries'}` : 'Same holes, pins and wind for everyone today.') + (sl ? ' · ' + sl : '');
      $('dailyDate').textContent = D.label; box.classList.remove('hide'); } }
  $('wallet').textContent = pro ? money(pro.money) : ''; renderPro(); renderShop();
  $('skillBody').innerHTML = `<p class="howp">Short games on <b>${th.name}</b> (change it on the COURSES tab). Bests are kept per course${pro ? ', and each one played earns 25 XP' : ''}.</p>` + Object.entries(SKILLS).map(([k, sk]) => { const b = career.skills[k + '|' + th.key]; return `<div class="item"><b>${sk.name}</b><p>${sk.d}${b != null ? ` Best here: <b style="color:var(--acc)">${b} ${sk.unit}</b>.` : ''}</p><button class="buy" data-skill="${k}">PLAY</button></div>`; }).join('');
  for (const b of $('skillBody').querySelectorAll('button[data-skill]')) b.onclick = () => startSkill(b.dataset.skill);
  $('achList').innerHTML = ACH.map(a => `<div class="course${career.ach[a[0]] ? ' live' : ' locked'}" style="cursor:default"><h4>${a[1]}<em>${career.ach[a[0]] || 'LOCKED'}</em></h4><p>${a[2]}</p></div>`).join('');
  if (sv && sv.list && sv.idx < sv.list.length && !sv.event) { rb.classList.remove('hide'); rb.textContent = `Resume: ${COURSES[sv.ci].name.split(' ').slice(0, 2).join(' ')}, hole ${sv.list[sv.idx] + 1}`; } else rb.classList.add('hide');
  // courses tab
  const cl = $('courseList'); cl.innerHTML = '';
  COURSES.map((c, i) => [c, i]).sort((x, y) => (y[0].tribute ? 1 : 0) - (x[0].tribute ? 1 : 0)).forEach(([c, i]) => {
    const r = career.courses[c.key], b = document.createElement('button'); b.className = 'course' + (i === settings.course ? ' live' : '');
    b.innerHTML = `<h4>${c.name}<em>${i === settings.course ? 'SELECTED' : owns(c) ? 'PLAY' : 'TOUR PASS'}</em></h4><p>${c.tag}</p><p>${'●'.repeat(c.diff)}${'○'.repeat(5 - c.diff)} · Par ${c.par} · ${c.yards.toLocaleString()} yds${r && r.best18 !== null ? ` · best ${r.best18}` : ''}</p>`;
    b.onclick = () => { if (!owns(c)) return; settings.course = i; saveSettings(); sfx.init(); sfx.ui(); showTab('play'); renderMenu(); previewHole(); };
    cl.appendChild(b);
  });
  // career tab
  const st = (l, v) => `<div class="stat"><span class="lab">${l}</span><b>${v}</b></div>`, h = career.holes || 0;
  $('statGrid').innerHTML = st('Holes played', h) + st('Rounds finished', career.rounds.length) + st('Avg to par / hole', h ? ((career.strokes - career.parSum) / h >= 0 ? '+' : '') + ((career.strokes - career.parSum) / h).toFixed(2) : '—')
    + st('Birdies', career.birdies) + st('Eagles · aces', `${career.eagles} · ${career.aces}`) + st('Fairways hit', career.fwN ? Math.round(career.fw / career.fwN * 100) + '%' : '—')
    + st('Greens in reg', h ? Math.round(career.gir / h * 100) + '%' : '—') + st('Putts per hole', h ? (career.putts / h).toFixed(2) : '—') + st('Longest drive', career.longest ? career.longest + ' yd' : '—');
  $('recTable').innerHTML = '<tr><th>Course</th><th>Par</th><th>Best 18</th><th>Best 9</th><th>Rounds</th></tr>' + COURSES.map(c => { const r = career.courses[c.key]; return `<tr><td>${c.name}</td><td>${c.par}</td><td>${r && r.best18 !== null ? `<b>${r.best18}</b> (${toPar(r.best18 - c.par)})` : '—'}</td><td>${r && r.best9 != null ? r.best9 : '—'}</td><td>${r ? r.rounds : 0}</td></tr>`; }).join('');
  $('histTable').innerHTML = '<tr><th>Date</th><th>Course</th><th>Holes</th><th>Score</th><th>Putts</th><th>Conditions</th></tr>' + (career.rounds.length ? career.rounds.map(r => `<tr><td>${r.d}</td><td>${r.c}</td><td>${r.n}</td><td><b>${r.s}</b> (${toPar(r.s - r.par)})</td><td>${r.putts}</td><td>${r.cond}</td></tr>`).join('') : '<tr><td colspan="6" style="color:var(--mute)">No finished rounds yet.</td></tr>');
}
// ---- career tab
function startEvent() {
  let ev = pro.pending;
  if (!ev) { ev = makeEvent(pro, COURSES); ev.staked = pro.money < ev.fee; if (!ev.staked) pro.money -= ev.fee; }
  pro.pending = null; GM = calcGM(); savePro(); store.set('wtg.event', null);
  sfx.init(); withLoad(`${ev.name}${ev.rounds > 1 ? ` · round ${ev.rd} of ${ev.rounds}` : ''}: walking to the first tee…`, () => beginRound(null, ev));
}
function renderPro() {
  const el = $('proBody');
  if (!pro) {
    el.innerHTML = `<div class="evcard glass"><span class="lab">Career</span><h2>Where do you start?</h2><p>Work your way from the bottom to World Champion. Every event is a tournament against a named field with a live leaderboard, and what you earn pays for better gear in the pro shop.</p>
      <div class="row"><button class="btn" id="proCollege">PLAY COLLEGE GOLF</button><button class="btn ghost" id="proMini">Turn pro on the mini tour</button></div>
      <p style="color:var(--mute)">College: nine-hole events and a small stipend, forgiving fields. Mini tour: 18 holes, $350 entry fees out of your own pocket, and ${money(2500)} to your name.</p></div>`
      + TIERS.map((t, i) => `<div class="course"><h4>${i + 1}. ${t.name}<em>${t.events.length} EVENTS</em></h4><p>${t.blurb}</p></div>`).join('');
    $('proCollege').onclick = () => { pro = newPro(0); savePro(); renderMenu(); }; $('proMini').onclick = () => { pro = newPro(1); savePro(); renderMenu(); };
    return;
  }
  const T = TIERS[pro.tier], evd = T.events[pro.ev], c = COURSES[evd.course], sv = store.get('wtg.event', null), live = sv && sv.event, n = pro.short ? 9 : T.holes;
  const K = evKind(evd), purse = Math.round(T.purse * K.purse * (n < T.holes ? 0.6 : 1)), table = Object.entries(pro.table).map(([name, p]) => ({ name, p })); table.push({ name: 'You', p: pro.me, me: true }); table.sort((a, b) => b.p - a.p);
  const legacy = pro.hist.reduce((a, h) => a + (h.rest || h.mc ? 0 : h.pos === 1 ? [2, 6, 15, 40][h.t] + (/Open|Invitational|Championship$/.test(h.name) && h.t === 3 && TIERS[3].events.find(e => e.name === h.name && e.major) ? 60 : 0) : h.pos <= 10 ? [0, 1, 3, 6][h.t] : 0), 0) + pro.titles.filter(t => t.startsWith('World Champion')).length * 80;
  const en = pro.energy == null ? 100 : pro.energy, sp = sponsorOf(pro.sponsor), stt = pro.stats || { rounds: 0, toPar: 0, low: null, cuts: 0, missed: 0 }, slam = TIERS[3].events.filter(e => e.major && pro.hist.some(h => h.t === 3 && h.name === e.name && h.pos === 1 && !h.rest)).length;
  const ovr = Math.min(99, Math.round(70 + (pro.attr.power + pro.attr.accuracy + pro.attr.control + pro.attr.recovery + pro.attr.touch) * 0.62 + (1 / GM.zone < 1 ? (GM.zone - 1) * 20 : 0)));
  const rank = table.findIndex(r => r.me) + 1, st = (l, v) => `<div class="stat"><span class="lab">${l}</span><b>${v}</b></div>`;
  const rows = table.slice(0, 8).map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${i + 1}</td><td>${r.name}</td><td>${r.p}</td></tr>`).join('') + (rank > 8 ? `<tr class="gap"><td colspan="3"></td></tr><tr class="me"><td>${rank}</td><td>You</td><td>${pro.me}</td></tr>` : '');
  el.innerHTML = `<div class="evcard glass"><span class="lab">${T.name} · Season ${pro.season} · Event ${pro.ev + 1} of ${T.events.length}</span><h2>${evd.name}${K.tag ? ` <span class="badge" style="margin:0 0 0 6px;vertical-align:middle">${K.tag}</span>` : ''}</h2>
      <p>${c.name} · ${n} holes · ${T.prize === 'stipend' ? 'stipend pool' : 'purse'} ${money(purse)}, ${money(payout(purse, 1))} to the winner${K.pts !== 1 ? `, ${Math.round(500 * K.pts)} points` : ''}${evd.cut ? ` · top ${evd.cut} on the points list only` : ''}${T.fee ? ` · entry ${money(T.fee)}${pro.money < T.fee ? ' (you are short: a backer will cover it for half your winnings)' : ''}` : ''}. ${T.blurb}</p>
      <div class="row"><button class="btn" id="proPlay">${live ? 'RESUME EVENT' : pro.pending ? `PLAY ROUND ${pro.pending.rd}` : 'PLAY EVENT'}</button><div class="seg" id="oShort"></div></div></div>
    ${pro.cupInvite ? `<div class="evcard glass"><span class="lab">Team selection</span><h2>${CUPS[pro.cupInvite.type].name}</h2><p>You made the ${CUPS[pro.cupInvite.type].us} team. ${CUPS[pro.cupInvite.type].d} Match play over 18 holes at ${COURSES[CUPS[pro.cupInvite.type].course].name} for one point.</p><div class="row"><button class="btn" id="cupPlay">PLAY THE CUP</button><button class="btn ghost" id="cupSkip">Withdraw</button></div></div>` : ''}
    ${pro.pending ? `<p class="howp">Round ${pro.pending.rd} of ${pro.pending.rounds}: you tee off at ${pro.pending.teeTime} in the ${pro.pending.wave} with ${pro.pending.group.join(' and ')}. You are ${toPar(pro.pending.myBase)} for the tournament.</p>` : ''}
    <div class="lab">The goal: build your game and win the four majors</div><div class="sched" style="height:auto">${TIERS[3].events.filter(e => e.major).map(e => { const hs = pro.hist.filter(h => h.t === 3 && h.name === e.name && !h.rest), best = hs.length ? Math.min(...hs.map(h => h.pos)) : 0, w = hs.filter(h => h.pos === 1).length; return `<div class="${w ? 'now' : ''}"><span>${e.mo}</span><b>${e.name}</b><em>${COURSES[e.course].name}</em><u>${w ? '🏆' + (w > 1 ? w : '') : best ? best : '—'}</u></div>`; }).join('')}</div>
    <p class="howp">${slam === 4 ? 'Career Grand Slam complete.' : `${slam} of 4 won. Skill rating ${ovr} overall: the tour average is 80 and major winners are usually 88 or better. Spend XP below to raise it.`}</p>
    <div class="lab">Your team</div>
    <div class="item"><b>Energy ${Math.round(en)}%<span class="pips">${Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.round(en / 10) ? 'f' : ''}"></i>`).join('')}</span></b><p>${en < 35 ? 'Exhausted: your strike zone is 16% smaller.' : en < 60 ? 'Tired: your strike zone is 7% smaller.' : 'Fresh.'} Every event costs about 11%, a major 16%. A week off gives back 38% but the field keeps scoring points.</p><button class="buy" id="proRest" ${pro.pending || live ? 'disabled' : ''}>Rest this week</button></div>
    ${T.holes === 18 ? `<div class="item"><b>Tournament length</b><p>One round, 36 holes, or the full 72 with a cut after two rounds. Longer events pay the same but give more XP.</p><div class="seg" id="oRounds"></div></div>` : ''}
    <div class="item" style="display:block"><b>Caddie: ${CADDIES[pro.caddie || 0].name}</b><p>${CADDIES[pro.caddie || 0].d}</p><div class="seg" id="oCaddie" style="margin-top:8px"></div></div>
    ${sp ? `<div class="item"><b>Sponsor: ${sp.name}</b><p>${money(sp.per)} every event you play. Clause: ${sp.goal[1]} ${{ top10: 'top-ten finishes', wins: 'wins', majors: 'major wins' }[sp.goal[0]]} this season for ${money(sp.bonus)} (${pro.spPaid ? 'paid' : `${pro.spProg || 0} of ${sp.goal[1]}`}).</p></div>`
      : `<div class="lab">Sponsor offers · pick one for the season</div>${SPONSORS.filter(s => s.tier === pro.tier).map(s => `<div class="item"><b>${s.name}</b><p>${s.d} ${money(s.per)} per event, plus ${money(s.bonus)} for ${s.goal[1]} ${{ top10: 'top-ten finishes', wins: 'wins', majors: 'major wins' }[s.goal[0]]}.</p><button class="buy" data-sp="${s.id}">Sign</button></div>`).join('')}`}
    <div class="stats">${st('World ranking', 'No. ' + worldRank(pro.rankPts || 0))}${st('Scoring avg', stt.rounds ? toPar(Math.round(stt.toPar / stt.rounds * 10) / 10) : '—')}${st('Low round', stt.low == null ? '—' : toPar(stt.low))}${st('Cuts made', `${stt.cuts}/${stt.cuts + stt.missed}`)}${st('Rival', pro.rival ? `${pro.rival.name.split(' ').pop()} ${pro.rival.w}–${pro.rival.l}` : '—')}${st('Cups played', (pro.cups || []).length)}</div>
    <div class="stats">${st('Bank', money(pro.money))}${st('Points rank', `${rank} of ${T.field}`)}${st('Wins', pro.wins)}${st('Majors', pro.majors)}${st('Top tens', `${pro.top10}/${pro.events}`)}${st('Career earnings', money(pro.earned))}${st('Legacy', `${legacy} / 300`)}${st('Hall of Fame', legacy >= 300 ? 'Inducted' : `${300 - legacy} to go`)}${st('XP', pro.xp)}</div>
    <div class="lab">Season standings ${pro.tier < TIERS.length - 1 ? `· top ${T.promote} move up` : '· top spot after the Tour Championship is World Champion'}</div><table class="lb">${rows}</table>
    ${T.events.length > 12 ? `<div class="lab">Season schedule</div><div class="sched">${T.events.map((e, i) => { const k = evKind(e), h = pro.hist.find(x => x.s === pro.season && x.t === pro.tier && x.name === e.name); return `<div class="${i === pro.ev ? 'now' : i < pro.ev ? 'done' : ''}"><span>${e.mo || ''}</span><b>${e.name}${k.tag ? ` <i>${k.tag}</i>` : ''}</b><em>${COURSES[e.course].name}</em><u>${h ? h.rest ? 'rest' : h.mc ? 'MC' : (h.tie ? 'T' : '') + h.pos : i < pro.ev ? '—' : ''}</u></div>`; }).join('')}</div>` : ''}
    <div class="lab">The field · who you are up against</div><table class="hist">${seasonField(pro.tier, pro.season).map(p => profile(p.name, p.z)).sort((a, b) => b.ovr - a.ovr).slice(0, 8).map(p => `<tr><td><b>${p.name}</b>${pro.rival && pro.rival.name === p.name ? ' · your rival' : ''}</td><td>${p.home}, ${p.age}</td><td>${p.style}</td><td>Drive ${p.drive} · Irons ${p.approach} · Short ${p.short} · Putt ${p.putt}</td><td><b>${p.ovr}</b></td></tr>`).join('')}</table>
    <div class="lab">Your game · ${pro.xp} XP to spend</div>${ATTRS.map(([k, name, d]) => { const lv = pro.attr[k], cost = attrCost(lv); return `<div class="item"><b>${name}<span class="pips">${Array.from({ length: 8 }, (_, i) => `<i class="${i < lv ? 'f' : ''}"></i>`).join('')}</span></b><p>${d}</p><button data-attr="${k}" class="buy" ${lv >= 8 || pro.xp < cost ? 'disabled' : ''}>${lv >= 8 ? 'Maxed' : cost + ' XP'}</button></div>`; }).join('')}
    ${pro.titles.length ? `<div class="lab">Trophy case</div><p class="howp">${pro.titles.slice(0, 12).join('<br>')}</p>` : ''}
    <div class="lab">Results</div><table class="hist">${pro.hist.length ? pro.hist.slice(0, 14).map(h => `<tr><td>S${h.s}</td><td>${h.name}</td><td><b>${h.rest ? 'Rested' : h.mc ? 'MC' : (h.tie ? 'T' : '') + h.pos}</b></td><td>${h.rest ? '' : toPar(h.tp)}</td><td>${h.rest ? '' : money(h.win)}</td></tr>`).join('') : '<tr><td style="color:var(--mute)">No events played yet.</td></tr>'}</table>
    <div><button class="btn ghost" id="proReset">Retire and start a new career</button></div>`;
  for (const b of el.querySelectorAll('button[data-attr]')) b.onclick = () => { const k = b.dataset.attr, cost = attrCost(pro.attr[k]); if (pro.xp < cost || pro.attr[k] >= 8) return; pro.xp -= cost; pro.attr[k]++; savePro(); sfx.init(); sfx.ui(); const sc = el.scrollTop; renderMenu(); $('proBody').scrollTop = sc; };
  $('proPlay').onclick = () => live ? resumeSaved('wtg.event') : startEvent();
  const keep = fn => () => { fn(); savePro(); GM = calcGM(); sfx.init(); sfx.ui(); const sc = el.scrollTop; renderMenu(); $('proBody').scrollTop = sc; };
  for (const b of el.querySelectorAll('button[data-sp]')) b.onclick = keep(() => { pro.sponsor = b.dataset.sp; pro.spProg = 0; pro.spPaid = false; });
  $('proRest').onclick = () => { const msg = restWeek(); sfx.init(); sfx.ui(); renderMenu(); if (msg) caption(msg, 7); };
  if ($('oRounds')) seg('oRounds', [{ v: 1, label: '1 round' }, { v: 2, label: '2 rounds' }, { v: 4, label: '4 rounds + cut' }], pro.rounds || 1, v => { pro.rounds = v; savePro(); });
  seg('oCaddie', CADDIES.map((c2, i) => ({ v: i, label: c2.name.split(' ').slice(0, 2).join(' ') })).filter((o, i) => CADDIES[i].tier <= pro.tier), pro.caddie || 0, v => keep(() => { pro.caddie = v; })());
  if ($('cupPlay')) { $('cupPlay').onclick = () => { const inv = pro.cupInvite, fld = seasonField(Math.min(3, pro.tier), inv.season + 7).sort((a, b) => a.z - b.z); cupCfg = { type: inv.type, season: inv.season, seed: inv.season * 7919 + 13, name: CUPS[inv.type].name, opp: fld[inv.season % 5].name }; sfx.init(); withLoad(`${CUPS[inv.type].name}: Sunday singles…`, () => beginRound(null, null)); };
    $('cupSkip').onclick = keep(() => { pro.cupInvite = null; }); }
  seg('oShort', [{ v: false, label: T.holes === 18 ? 'Full 18' : 'Nine holes' }, ...(T.holes === 18 ? [{ v: true, label: 'Short 9 · 60% purse' }] : [])], pro.short && T.holes === 18, v => { pro.short = v; savePro(); });
  let arm = 0; $('proReset').onclick = e => { if (Date.now() - arm < 4000) { pro = null; store.set('wtg.pro', null); store.set('wtg.event', null); GM = calcGM(); golfer.setOutfit(outfit(eqNow())); renderMenu(); } else { arm = Date.now(); e.target.textContent = 'Click again to confirm (gear and money are lost)'; } };
}
// ---- pro shop
function renderShop() {
  const el = $('shopBody');
  if (!pro) { el.innerHTML = '<p class="howp">The pro shop takes prize money. Start a career on the CAREER tab and come back with your first cheque.</p>'; return; }
  let h = `<p class="howp">Bank: <b style="color:var(--acc)">${money(pro.money)}</b>. Equipment changes how the ball behaves, and every upgrade gives something up. Clothes are for looking the part.</p>`;
  for (const slot in SHOP) {
    const sec = SHOP[slot]; h += `<div class="lab" style="margin-top:6px">${sec.title}</div>`;
    if (sec.cosmetic) h += '<div class="swatches">' + sec.items.map(it => { const own = pro.owned.includes(it.id), on = pro.eq[slot] === it.id; return `<button class="sw${on ? ' on' : ''}" data-slot="${slot}" data-id="${it.id}" ${!own && pro.money < it.price ? 'disabled style="opacity:.45"' : ''}><i style="background:#${it.c.toString(16).padStart(6, '0')}"></i>${it.name}${own ? '' : ` <small>${money(it.price)}</small>`}</button>`; }).join('') + '</div>';
    else h += sec.items.map(it => { const own = pro.owned.includes(it.id), on = pro.eq[slot] === it.id; return `<div class="item${on ? ' on' : ''}"><b>${it.name}</b><p>${it.d}</p><button data-slot="${slot}" data-id="${it.id}" class="${own ? '' : 'buy'}" ${on || (!own && pro.money < it.price) ? 'disabled' : ''}>${on ? 'In the bag' : own ? 'Equip' : money(it.price)}</button></div>`; }).join('');
  }
  el.innerHTML = h;
  for (const b of el.querySelectorAll('button[data-id]')) b.onclick = () => {
    const slot = b.dataset.slot, it = itemOf(slot, b.dataset.id);
    if (!pro.owned.includes(it.id)) { if (pro.money < it.price) return; pro.money -= it.price; pro.owned.push(it.id); award('shopper'); }
    pro.eq[slot] = it.id; savePro(); sfx.init(); sfx.ui(); const sc = el.scrollTop; renderMenu(); $('shopBody').scrollTop = sc;
  };
}
function showTab(name) { for (const o of $('tabs').children) { o.classList.toggle('on', o.dataset.tab === name); $('tab-' + o.dataset.tab).classList.toggle('hide', o.dataset.tab !== name); } }
for (const b of $('tabs').children) b.onclick = () => showTab(b.dataset.tab);
$('startDn').onclick = () => { settings.startHole = (settings.startHole + 16) % 18 + 1; saveSettings(); renderMenu(); previewHole(); };
$('startUp').onclick = () => { settings.startHole = settings.startHole % 18 + 1; saveSettings(); renderMenu(); previewHole(); };
let clearArm = 0; $('clearBtn').onclick = () => { if (Date.now() - clearArm < 4000) { career = newCareer(); store.set('wtg.career2', career); $('clearBtn').textContent = 'Clear career book'; renderMenu(); } else { clearArm = Date.now(); $('clearBtn').textContent = 'Click again to confirm'; } };
for (const t of TYPE_KEYS) { const b = document.createElement('button'); b.textContent = TYPES[t].label; b.dataset.t = t; b.onclick = () => { setType(t); b.blur(); }; $('types').appendChild(b); }

// ------------------------------------------------------------ cameras
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3();
function behindPose(pos, look) {
  const d = aimDir(), p = ball.p, putt = S.club === PT;
  if (S.grid === 2 && putt) {          // reverse read: from behind the hole
    const dx = p.x - S.pin.x, dz = p.z - S.pin.z, l = Math.hypot(dx, dz) || 1; pos.set(S.pin.x - dx / l * 3.2, 0, S.pin.z - dz / l * 3.2); pos.y = C.heightAt(pos.x, pos.z) + 1.5; look.set(p.x, p.y, p.z); return;
  }
  const back = putt ? 4.4 : 5.6, up = putt ? 2.0 : 2.15, rx = -d.z, rz = d.x, lat = (putt ? 0.95 : 0.35) * HS();
  pos.set(p.x - d.x * back + rx * lat, 0, p.z - d.z * back + rz * lat); pos.y = Math.max(p.y + up, C.heightAt(pos.x, pos.z) + 1.2);
  const ahead = putt ? Math.min(8, distToPin() + 2) : 42; look.set(p.x + d.x * ahead, 0, p.z + d.z * ahead); look.y = putt ? C.heightAt(look.x, look.z) : p.y + 1.2 + (C.heightAt(look.x, look.z) - p.y) * 0.5;
}
function snapCam() { behindPose(camWant, lookWant); cam.position.copy(camWant); camLook.copy(lookWant); cam.lookAt(camLook); }
function flyPose(u, pos, look) {
  const s = -30 + u * (C.CL.length + 10), p = C.pointAtDist(Math.max(0, s)), q = C.pointAtDist(Math.min(C.CL.length, Math.max(0, s) + 80)), g = C.HOLE.green;
  const first = C.pointAtDist(6), l0 = Math.hypot(first.dx, first.dz), ex = s < 0 ? first.dx / l0 * s : 0, ez = s < 0 ? first.dz / l0 * s : 0;
  pos.set(p.x + ex + 10, 0, p.z + ez); pos.y = Math.max(C.heightAt(p.x, p.z), C.heightAt(pos.x, pos.z)) + lerp(30, 13, u * u);
  const k = clamp((u - 0.7) / 0.3, 0, 1); look.set(lerp(q.x, g.x, k), C.heightAt(q.x, q.z), lerp(q.z, g.z, k));
}
function updateCamera(dt) {
  const p = ball.p; let rate = 6, lrate = 8;
  if (S.camMode === 'menu') {
    const a = S.t * 0.05 + 2.4, g = C.HOLE.green, e = C.pointAtDist(C.CL.length - 70), rad = 88;
    camWant.set(e.x + Math.cos(a) * rad, 0, e.z + Math.sin(a) * rad); camWant.y = Math.max(C.heightAt(camWant.x, camWant.z) + 12, C.heightAt(g.x, g.z) + 24); lookWant.set((g.x + e.x) / 2, C.heightAt(g.x, g.z), (g.z + e.z) / 2); rate = 1.5; lrate = 2;
  }
  else if (S.camMode === 'flyover') { flyPose(clamp(S.flyT / (7 + C.CL.length / 90), 0, 1), camWant, lookWant); rate = 3; lrate = 3; }
  else if (S.camMode === 'behind') { behindPose(camWant, lookWant); rate = 7; lrate = 9; }
  else if (S.camMode === 'aerial') { const d = aimDir(), cy = carryFor(S.club, S.type, 1), x = p.x + d.x * cy, z = p.z + d.z * cy; camWant.set(x - d.x * 48, C.heightAt(x, z) + 78, z - d.z * 48); lookWant.set(x + d.x * 4, C.heightAt(x, z), z + d.z * 4); rate = 4; lrate = 6; }
  else if (S.camMode === 'follow') {
    const hv = Math.hypot(ball.v.x, ball.v.z); if (hv > 0.8) { _v.set(ball.v.x / hv, 0, ball.v.z / hv); S.followDir.lerp(_v, 1 - Math.exp(-dt * 3)).normalize(); }
    const f = S.followDir, alt = p.y - C.heightAt(p.x, p.z);
    if (S.heroCam) { const dx = p.x - S.pin.x, dz = p.z - S.pin.z, l = Math.hypot(dx, dz) || 1; camWant.set(S.pin.x - dx / l * 4.2 + dz / l * 1.5, 0, S.pin.z - dz / l * 4.2 - dx / l * 1.5); camWant.y = C.heightAt(camWant.x, camWant.z) + 1.5; rate = 2.2; }
    else if (S.isPutt) { camWant.set(p.x - f.x * 3.6, 0, p.z - f.z * 3.6); camWant.y = Math.max(p.y + 1.7, C.heightAt(camWant.x, camWant.z) + 1.2); rate = 2.2; }
    else { const dist = clamp(7 + hv * 0.22, 7, 20), hgt = 2.6 + Math.min(alt * 0.22, 9); camWant.set(p.x - f.x * dist, 0, p.z - f.z * dist); camWant.y = Math.max(p.y + hgt, C.heightAt(camWant.x, camWant.z) + 1.4); rate = ball.t < 0.45 ? 0.5 : 3.2; }
    lookWant.set(p.x + f.x * 4, p.y - Math.min(alt * 0.12, 4), p.z + f.z * 4); lrate = 12;
  }
  else if (S.camMode === 'celebrate') { const a = (S.t - S.holedAt) * 0.35 + 1, r = 6.5; camWant.set(S.pin.x + Math.cos(a) * r, 0, S.pin.z + Math.sin(a) * r); camWant.y = C.heightAt(camWant.x, camWant.z) + 2.2; lookWant.set(S.pin.x, S.pin.y + 0.9, S.pin.z); rate = 2; lrate = 4; }
  else if (S.camMode === 'replay') {
    const r = S.lastRec, c = r.carry || p, dx = c.x - r.from.x, dz = c.z - r.from.z, l = Math.hypot(dx, dz) || 1, side = Math.min(26, 8 + l * 0.12);
    camWant.set(c.x - dz / l * side + dx / l * 6, 0, c.z + dx / l * side + dz / l * 6); camWant.y = C.heightAt(camWant.x, camWant.z) + 5; lookWant.copy(ballMesh.position); rate = 50; lrate = 14;
  }
  cam.position.lerp(camWant, 1 - Math.exp(-dt * rate)); camLook.lerp(lookWant, 1 - Math.exp(-dt * lrate));
  const floor = Math.max(C.heightAt(cam.position.x, cam.position.z), C.WATER_Y) + 0.6; if (cam.position.y < floor) cam.position.y = floor;
  cam.lookAt(camLook);
}

// ------------------------------------------------------------ frame
let pinOut = 0;
let ffT = 0;          // simulated time gained by fast-forwarding, so replays still run at true speed
function update(dt) {
  S.t += dt;
  S.gust = 1 + 0.16 * Math.sin(S.t * 0.31) + 0.09 * Math.sin(S.t * 0.83 + 1.3) + (RS.wind === 'blustery' ? 0.12 * Math.sin(S.t * 1.7) : 0);
  const ws = S.windMph * MPH * S.gust; env.wind.x = Math.sin(S.windDir) * ws; env.wind.z = Math.cos(S.windDir) * ws;

  if (S.phase === 'flyover') { S.flyT += dt; if (S.flyT > 8 + C.CL.length / 90) endFlyover(); }
  else if (S.phase === 'aim') {
    const fine = keys.has('ShiftLeft') || keys.has('ShiftRight'), r = (S.club === PT ? 0.05 : 0.38) * (fine ? 0.2 : 1) * dt;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) { S.aim += r; aimDirty = true; }
    if (keys.has('ArrowRight') || keys.has('KeyD')) { S.aim -= r; aimDirty = true; }
    if (aimDirty) { aimDirty = false; updateAimProps(); const li = lieInfo(); $('lieNote').textContent = li.note; }
  }
  else if (S.phase === 'power') {
    S.meter += DIFF[settings.diff].rate * (S.club === PT ? 0.75 : SHORT[S.type] ? 0.7 : 1) * dt; S.swingT = -clamp((S.meter - M0) / (1 - M0), 0, 1);
    if (S.meter >= 1) { S.meter = 1; setPower(1.1); }
  }
  else if (S.phase === 'accuracy') {
    S.meter -= DIFF[settings.diff].rate * 1.15 * (S.club === PT ? 0.75 : 1) * dt; S.swingT = Math.min(S.swingT, -clamp(S.power, 0.2, 1));
    if (S.meter <= 0) strike(-1.6);
  }
  else if (S.phase === 'strike') {
    const before = S.swingT; S.swingT = Math.min(1, S.swingT + dt * (S.swingT < 0 ? 7.5 : 2.6));
    if (before < 0 && S.swingT >= 0) { ffT = 0; fire(); }
  }
  else if (S.phase === 'flight') {
    S.swingT = Math.min(1, S.swingT + dt * 2.6);
    const ff = keys.has('Space') || keys.has('FF') ? 3 : 1; for (let i = 0; i < ff && ball.moving; i++) ball.update(dt); ffT += dt * (ff - 1);     // hold Space (or SWING) to fast-forward
    for (const ev of ball.events) { if (ev.type === 'bounce') sfx.bounce(ev.surf, ev.speed); else if (ev.type === 'tree') sfx.tree(ev.hard); else if (ev.type === 'lip') { sfx.lip(); S.lipped = true; } }
    if (ball.events.length && ball.moving) ball.events.length = 0;
    S.rec.push(S.t + ffT, ball.p.x, ball.p.y, ball.p.z);
    if (!S.isPutt && ball.state === 'roll' && !S.heroCam && C.surfaceAt(ball.p.x, ball.p.z) === 'green' && distToPin() < 7 && Math.hypot(ball.p.x - S.shotStart.x, ball.p.z - S.shotStart.z) > 35) S.heroCam = true;
    if (!ball.moving) shotEnded();
  }
  else if (S.phase === 'settle') { S.settleT -= dt; if (S.settleT <= 0) prepShot(false); }
  else if (S.phase === 'holed') { if (S.t - S.holedAt > 4.5) showCard(); }
  else if (S.phase === 'replay') {
    S.replayT += dt; const r = S.lastRec.pts, t0 = r[0], t = t0 + S.replayT; let i = 0; while (i < r.length - 4 && r[i + 4] < t) i += 4;
    const k = i < r.length - 4 ? clamp((t - r[i]) / (r[i + 4] - r[i] || 1), 0, 1) : 1, j = Math.min(i + 4, r.length - 4);
    ballMesh.position.set(lerp(r[i + 1], r[j + 1], k), lerp(r[i + 2], r[j + 2], k), lerp(r[i + 3], r[j + 3], k));
    if (S.replayT < 0.05) { cam.fov = 30; cam.updateProjectionMatrix(); }
    if (t > r[r.length - 4] + 1.2) endReplay();
  }

  const showGolfer = S.phase !== 'menu' && S.phase !== 'flyover' && S.phase !== 'card' && S.phase !== 'boot' && !(S.grid === 2 && S.club === PT && S.phase === 'aim');
  golfer.visible = showGolfer;
  if (S.phase === 'aim' || S.phase === 'power' || S.phase === 'accuracy' || S.phase === 'strike') {
    const d = aimDir(); golfer.position.set(ball.p.x, ball.p.y - BALL_R, ball.p.z); _v.set(ball.p.x - d.x, ball.p.y - BALL_R, ball.p.z - d.z); golfer.lookAt(_v);
  }
  golfer.setPose(S.swingT, S.club === PT ? 0.14 : S.type === 'chip' ? 0.2 + 0.3 * shotAmp() : S.type === 'pitch' ? 0.36 + 0.5 * shotAmp() : S.type === 'flop' ? 0.85 : 1);

  if (S.phase !== 'replay') ballMesh.position.set(ball.p.x, ball.p.y, ball.p.z);
  ballMesh.visible = ball.state !== 'holed' && ball.state !== 'water' && S.phase !== 'menu';
  const bp = ballMesh.position, dc = cam.position.distanceTo(bp), sc = clamp(dc / 5.5, 1, 40); ballMesh.scale.setScalar(sc);
  if (ball2Mesh.visible) ball2Mesh.scale.setScalar(clamp(cam.position.distanceTo(ball2Mesh.position) / 5.5, 1, 40));
  const gy = C.heightAt(bp.x, bp.z), alt = Math.max(0, bp.y - gy - BALL_R);
  blob.visible = ballMesh.visible; blob.position.set(bp.x, gy + 0.012, bp.z); blob.scale.setScalar(BALL_R * sc * (1.1 + Math.min(alt * 0.03, 1.5))); blob.material.opacity = 0.42 / (1 + alt * 0.05);
  if ((S.phase === 'flight' && !S.isPutt) || S.phase === 'replay') {
    const g = tracer.geometry, a = g.attributes.position.array, n = g.drawRange.count;
    if (n < 1400 && (n === 0 || Math.hypot(a[(n - 1) * 3] - bp.x, a[(n - 1) * 3 + 1] - bp.y, a[(n - 1) * 3 + 2] - bp.z) > 0.6)) { a[n * 3] = bp.x; a[n * 3 + 1] = bp.y; a[n * 3 + 2] = bp.z; g.setDrawRange(0, n + 1); g.attributes.position.needsUpdate = true; }
  }
  tracer.visible = (S.phase === 'flight' && !S.isPutt && ball.state === 'air') || S.phase === 'replay' || (S.phase === 'settle' && !S.isPutt);

  { // tend the pin: out for putts from inside 50 feet, and pulled as any rolling ball gets close
    const d = distToPin(), live = ['aim', 'power', 'accuracy', 'strike', 'flight', 'settle'].includes(S.phase), onGreen = C.surfaceAt(ball.p.x, ball.p.z) === 'green';
    const want = live && onGreen && ((S.club === PT && d < 15 && S.phase !== 'settle') || (ball.state === 'roll' && d < 4.5) || (S.phase === 'settle' && d < 1.2)) ? 1 : 0;
    pinOut += (want - pinOut) * Math.min(1, dt * (want ? 4 : 2.2)); world.setPinOut(pinOut < 0.002 ? 0 : pinOut);
  }
  world.slopeGrid.visible = S.grid > 0 && (S.phase === 'aim' || S.phase === 'power' || S.phase === 'accuracy' || (S.phase === 'flight' && S.isPutt));
  $('bGrid').classList.toggle('on', S.grid > 0);
  aimBeam.material.opacity = 0.2 + 0.1 * Math.sin(S.t * 3);
  updateCamera(dt);
  world.update(dt, env.wind, cam.position);
  _v.copy(camLook).sub(cam.position).setLength(Math.min(90, cam.position.distanceTo(camLook))).add(cam.position); world.focusShadow(_v);

  if (S.phase !== 'menu') {
    drawMeter();
    cam.getWorldDirection(_v2); const fx = _v2.x, fz = _v2.z, fl = Math.hypot(fx, fz) || 1, cf = (env.wind.x * fx + env.wind.z * fz) / fl, cr = (env.wind.x * -fz + env.wind.z * fx) / fl;
    $('windArrow').style.transform = `rotate(${Math.atan2(cr, cf) * 57.3}deg)`; $('windMph').textContent = Math.round(ws / MPH);
    if (S.phase === 'flight' || S.phase === 'settle') $('hPin').textContent = fmtDist(distToPin());
    miniT -= dt; if (miniT <= 0) { miniT = 0.12; drawMini(); }
    if (S.toastT > 0) { S.toastT -= dt; if (S.toastT <= 0) $('toast').style.opacity = 0; }
    if (capT > 0) { capT -= dt; if (capT <= 0) $('cap').style.opacity = 0; }
  }
}
let frameEma = 0.016, frameN = 0;
let last = performance.now(), running = true, perfN = 0, perfSum = 0;
function frame(now) {
  if (!running) return;
  const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now;
  if (S.phase !== 'menu' && S.phase !== 'boot' && raw < 0.5) { frameEma = frameEma * 0.95 + raw * 0.05; if (++frameN > 100) { frameN = 0; if (frameEma > 0.036 && dprScale > 0.56) { dprScale -= 0.12; resize(); } else if (frameEma < 0.0135 && dprScale < 1) { dprScale = Math.min(1, dprScale + 0.08); resize(); } } }
  if (!S.paused) update(dt);
  draw();
  // first-run safety net: if this machine can't hold ~25 fps on the menu, step the preset down once
  if (perfN >= 0 && S.phase === 'menu' && !settings.qSet && document.visibilityState === 'visible') {
    if (++perfN > 20) perfSum += dt;
    if (perfN === 110) { perfN = -1; const order = ['low', 'medium', 'high', 'ultra'], i = order.indexOf(settings.quality); if (perfSum / 90 > 0.04 && i > 0) { settings.quality = perfSum / 90 > 0.07 ? 'low' : order[i - 1]; saveSettings(); builtKey = ''; previewHole(); setTimeout(() => { $('condNote').textContent = 'Graphics stepped down to ' + QUALITY[settings.quality].label + ' to keep the frame rate up.'; }, 400); } }
  }
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------ boot
function boot() {
  buildMeterScale();
  const hi = roundList()[0]; buildWorld(settings.course, hi);
  S.pin = C.pinWorld((settings.pinSet + hi) % 6); world.setPin(S.pin); world.setTee(settings.tee); env.cup = { x: S.pin.x, z: S.pin.z };
  ball.place(C.TEE_POS[settings.tee].x, C.TEE_POS[settings.tee].z); golfer.visible = false; ballMesh.visible = false; hideAim();
  R.ci = settings.course; S.phase = 'menu'; S.camMode = 'menu'; renderMenu();
  updateCamera(10); cam.position.copy(camWant); camLook.copy(lookWant);
  $('menu').classList.remove('hide'); $('load').classList.add('hide');
  requestAnimationFrame(frame);
}
window.__wtg = { get pro() { return pro; }, simShort, shortShot, solveShort, ghost, startEvent, startSkill, award, PL, S, R, ball, settings, press, beginRound, playHole, endFlyover, update, render: draw, stop: () => { running = false; }, cam, get world() { return world; }, C, COURSES, CLUBS, snapCam, prepShot, setPower, strike, refreshShotUI, showCard, buildWorld, renderMenu, updateCamera, camWant, lookWant, camLook };
setTimeout(() => { try { boot(); } catch (e) { console.error(e); $('loadMsg').textContent = 'Could not start the 3D renderer: ' + e.message; } }, 30);
