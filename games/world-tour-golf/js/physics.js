// physics.js — continuous ball simulation. No canned trajectories: every shot is
// integrated from launch conditions through drag, Magnus lift, wind shear,
// turf impact (Penner-style), rolling resistance, slopes, trees and the cup.

export const BALL_R = 0.02135, G = 9.81, CUP_R = 0.054;
const AREA = Math.PI * BALL_R * BALL_R, MASS = 0.04593;
const DT = 1 / 240;

// rolling deceleration (m/s^2) = roll * G ; e scales turf rebound; mu = sliding friction at impact
export const SURF = {
  tee:      { e: 1.00, mu: 0.40, roll: 0.105, soft: 1.0 },
  fairway:  { e: 1.00, mu: 0.40, roll: 0.105, soft: 1.0 },
  firstcut: { e: 0.80, mu: 0.45, roll: 0.22, soft: 1.1 },
  rough:    { e: 0.55, mu: 0.50, roll: 0.48, soft: 1.25 },
  deep:     { e: 0.35, mu: 0.55, roll: 0.9, soft: 1.4 },
  fringe:   { e: 0.95, mu: 0.42, roll: 0.085, soft: 1.0 },
  green:    { e: 0.92, mu: 0.42, roll: 0.056, soft: 1.0 },
  sand:     { e: 0.12, mu: 0.75, roll: 1.6, soft: 2.0 },
  desert:   { e: 1.2, mu: 0.5, roll: 0.3, soft: 0.6 },
  path:     { e: 1.9, mu: 0.35, roll: 0.085, soft: 0.25 },
  water:    { e: 0, mu: 1, roll: 5, soft: 2 },
};
export const stimpToRoll = st => (1.83 * 1.83) / (2 * st * 0.3048) / G;

export function airDensity(tempC, altM) { return 1.225 * (288.15 / (tempC + 273.15)) * Math.exp(-altM / 8400); }

const v3 = () => ({ x: 0, y: 0, z: 0 });
const _n = v3(), _t = v3();

export class BallSim {
  constructor(env) {
    this.env = env;              // {heightAt, normalAt, surfaceAt, trees, wind:{x,z}, rho, firm, wet, stimp, cup:{x,z}|null, inBounds}
    this.p = v3(); this.v = v3(); this.w = v3();
    this.state = 'rest';         // rest | air | roll | holed | water | oob
    this.t = 0; this.acc = 0; this.events = [];
    this.carry = null; this.apex = 0; this.lip = false; this.bounces = 0; this.startY = 0;
  }
  place(x, z) { this.p.x = x; this.p.z = z; this.p.y = this.env.heightAt(x, z) + BALL_R; this.v.x = this.v.y = this.v.z = 0; this.w.x = this.w.y = this.w.z = 0; this.state = 'rest'; }

  // heading: unit {x,z}; speed m/s; launch & side & axisTilt in degrees; spin rpm. tilt > 0 curves left.
  launch(dir, speed, launchDeg, spinRpm, sideDeg = 0, tiltDeg = 0) {
    const a = sideDeg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    // right = dir x up = (-dz, 0, dx) ; rotate heading toward the right by sideDeg
    const rx = -dir.z, rz = dir.x;
    const hx = dir.x * ca + rx * sa, hz = dir.z * ca + rz * sa;
    const L = launchDeg * Math.PI / 180;
    this.v.x = hx * Math.cos(L) * speed; this.v.z = hz * Math.cos(L) * speed; this.v.y = Math.sin(L) * speed;
    const om = spinRpm * 2 * Math.PI / 60, T = tiltDeg * Math.PI / 180;
    const Rx = -hz, Rz = hx;
    this.w.x = Rx * Math.cos(T) * om; this.w.z = Rz * Math.cos(T) * om; this.w.y = Math.sin(T) * om;
    this.state = 'air'; this.t = 0; this.carry = null; this.apex = this.p.y; this.startY = this.p.y;
    this.lip = false; this.bounces = 0; this.events.length = 0; this.inCanopy = 0;
    this.p.y += 0.01;
  }
  putt(dir, speed) {
    this.v.x = dir.x * speed; this.v.z = dir.z * speed; this.v.y = 0;
    this.w.x = this.w.y = this.w.z = 0;
    this.state = 'roll'; this.t = 0; this.carry = null; this.lip = false; this.events.length = 0; this.startY = this.p.y;
  }
  get moving() { return this.state === 'air' || this.state === 'roll'; }
  speed() { return Math.hypot(this.v.x, this.v.y, this.v.z); }

  update(dt) {
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= DT && this.moving) { this.step(DT); this.acc -= DT; }
    if (!this.moving) this.acc = 0;
  }

  step(dt) {
    this.t += dt;
    if (this.state === 'air') this.stepAir(dt); else if (this.state === 'roll') this.stepRoll(dt);
    if (this.moving && this.env.inBounds && !this.env.inBounds(this.p.x, this.p.z)) { this.state = 'oob'; this.events.push({ type: 'oob' }); }
    if (this.t > 45 && this.moving) { this.state = 'rest'; }
  }

  stepAir(dt) {
    const e = this.env, p = this.p, v = this.v, w = this.w;
    const hGround = e.heightAt(p.x, p.z), alt = Math.max(0.05, p.y - hGround);
    // wind shear: log profile referenced to 10 m
    const shear = Math.min(1.35, Math.log(alt / 0.03 + 1) / Math.log(10 / 0.03 + 1));
    const rvx = v.x - e.wind.x * shear, rvy = v.y, rvz = v.z - e.wind.z * shear;
    const vr = Math.hypot(rvx, rvy, rvz) || 1e-6, om = Math.hypot(w.x, w.y, w.z);
    const S = Math.min(0.5, om * BALL_R / vr);
    const Cd = 0.222 + 0.36 * S * S + 0.12 * S, Cl = 0.50 * Math.pow(S, 0.42) * (S < 0.02 ? S / 0.02 : 1);
    const k = 0.5 * e.rho * AREA / MASS;
    let ax = -k * Cd * vr * rvx, ay = -G - k * Cd * vr * rvy, az = -k * Cd * vr * rvz;
    if (om > 1) { // Magnus: direction (w x v_rel)
      const cx = w.y * rvz - w.z * rvy, cy = w.z * rvx - w.x * rvz, cz = w.x * rvy - w.y * rvx, cl = Math.hypot(cx, cy, cz) || 1;
      const f = k * Cl * vr * vr / cl; ax += cx * f; ay += cy * f; az += cz * f;
    }
    v.x += ax * dt; v.y += ay * dt; v.z += az * dt;
    p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    const decay = Math.exp(-dt / 24); w.x *= decay; w.y *= decay; w.z *= decay;
    if (p.y > this.apex) this.apex = p.y;
    if (e.trees) this.treeCollide(dt);
    const h = e.heightAt(p.x, p.z);
    if (p.y - BALL_R <= h) { p.y = h + BALL_R; this.impact(); }
  }

  treeCollide(dt) {
    const p = this.p, v = this.v, trees = this.env.trees;
    for (let i = 0; i < trees.length; i++) {
      const tr = trees[i], dx = p.x - tr.x, dz = p.z - tr.z, d2 = dx * dx + dz * dz;
      if (d2 > tr.R * tr.R) continue;
      const d = Math.sqrt(d2);
      if (p.y < tr.cy && d < tr.tr + BALL_R) {           // trunk, cactus or rock
        const nx = dx / (d || 1), nz = dz / (d || 1), vn = v.x * nx + v.z * nz;
        if (vn < 0) { v.x -= 1.55 * vn * nx; v.z -= 1.55 * vn * nz; v.x *= 0.8; v.z *= 0.8; this.events.push({ type: 'tree', hard: true }); }
        p.x = tr.x + nx * (tr.tr + BALL_R); p.z = tr.z + nz * (tr.tr + BALL_R);
        continue;
      }
      const dy = p.y - tr.cy;
      if (!tr.solid && d2 + dy * dy * 1.4 < tr.R * tr.R) {            // canopy: leaf drag + occasional limb
        const sp = this.speed(), drag = Math.exp(-2.6 * dt);
        v.x *= drag; v.y *= drag; v.z *= drag;
        if (Math.random() < 5.5 * dt && sp > 4) {
          const k = 0.35 + Math.random() * 0.3, a = Math.random() * 6.283;
          v.x = v.x * k + Math.cos(a) * sp * 0.22; v.z = v.z * k + Math.sin(a) * sp * 0.22; v.y = v.y * k - sp * 0.1;
          this.w.x *= 0.3; this.w.y *= 0.3; this.w.z *= 0.3;
          this.events.push({ type: 'tree', hard: true });
        } else if (!this.inCanopy) this.events.push({ type: 'tree', hard: false });
        this.inCanopy = 2;
      }
    }
    if (this.inCanopy) this.inCanopy--;
  }

  impact() {
    const e = this.env, p = this.p, v = this.v, w = this.w;
    const surf = e.surfaceAt(p.x, p.z);
    if (this.carry === null) this.carry = { x: p.x, z: p.z, t: this.t, surf };
    if (surf === 'water') { this.state = 'water'; this.events.push({ type: 'water', x: p.x, z: p.z }); return; }
    const S = SURF[surf];
    e.normalAt(p.x, p.z, _n);
    let vn = v.x * _n.x + v.y * _n.y + v.z * _n.z;
    if (vn >= 0) return;
    const sp = this.speed();
    // dunk straight into the cup
    if (e.cup && Math.hypot(p.x - e.cup.x, p.z - e.cup.z) < CUP_R * 0.85 && sp < 14) { this.hole(); return; }
    if (surf === 'sand') {              // plugs and dies; a little splash forward
      const keep = sp > 12 ? 0.06 : 0.22;
      v.x *= keep; v.z *= keep; v.y = 0; w.x = w.y = w.z = 0;
      this.events.push({ type: 'bounce', surf, speed: sp }); this.state = 'roll'; return;
    }
    // tangential direction
    let tx = v.x - vn * _n.x, ty = v.y - vn * _n.y, tz = v.z - vn * _n.z, tl = Math.hypot(tx, ty, tz);
    let nx = _n.x, ny = _n.y, nz = _n.z;
    if (tl > 1e-4) {
      tx /= tl; ty /= tl; tz /= tl;
      // Penner: the ball digs in, so it effectively strikes a face tilted back toward it
      const phi = Math.atan2(tl, -vn) * 180 / Math.PI;
      let th = 15.4 * (sp / 18.6) * (phi / 44.4) * S.soft * (e.wet ? 1.25 : 1) / (e.firm || 1);
      th = Math.min(th, phi * 0.85, 38) * Math.PI / 180;
      const c = Math.cos(th), s = Math.sin(th);
      const nnx = nx * c - tx * s, nny = ny * c - ty * s, nnz = nz * c - tz * s;
      const ttx = tx * c + nx * s, tty = ty * c + ny * s, ttz = tz * c + nz * s;
      nx = nnx; ny = nny; nz = nnz; tx = ttx; ty = tty; tz = ttz;
    }
    vn = v.x * nx + v.y * ny + v.z * nz;
    const an = -vn;
    let rest = an < 20 ? 0.510 - 0.0375 * an + 0.000903 * an * an : 0.120;
    rest = Math.min(0.8, rest * S.e * (e.firm || 1) * (e.wet ? 0.8 : 1));
    if (surf === 'path') { v.x += (Math.random() - 0.5) * 0.12 * sp; v.z += (Math.random() - 0.5) * 0.12 * sp; }    // concrete is not flat
    // slip velocity of the contact patch: v_t + w x (-r n)
    let ux = v.x - vn * nx, uy = v.y - vn * ny, uz = v.z - vn * nz;
    ux += -BALL_R * (w.y * nz - w.z * ny); uy += -BALL_R * (w.z * nx - w.x * nz); uz += -BALL_R * (w.x * ny - w.y * nx);
    const ul = Math.hypot(ux, uy, uz);
    let jx = 0, jy = 0, jz = 0;
    if (ul > 1e-5) {
      const J = Math.min(S.mu * (e.wet ? 0.9 : 1) * (1 + rest) * an, (2 / 7) * ul);
      jx = -ux / ul * J; jy = -uy / ul * J; jz = -uz / ul * J;
    }
    v.x += jx - (1 + rest) * vn * nx; v.y += jy - (1 + rest) * vn * ny; v.z += jz - (1 + rest) * vn * nz;
    // spin change: dW = (-r n x J) / (2/5 r^2)
    const kf = -5 / (2 * BALL_R);
    w.x += kf * (ny * jz - nz * jy); w.y += kf * (nz * jx - nx * jz); w.z += kf * (nx * jy - ny * jx);
    this.bounces++;
    this.events.push({ type: 'bounce', surf, speed: sp });
    const out = v.x * _n.x + v.y * _n.y + v.z * _n.z;
    if (out < 0.55 || this.bounces > 14) {
      v.x -= out * _n.x; v.y -= out * _n.y; v.z -= out * _n.z;
      this.state = 'roll';
    }
  }

  stepRoll(dt) {
    const e = this.env, p = this.p, v = this.v;
    const surf = e.surfaceAt(p.x, p.z);
    if (surf === 'water') { this.state = 'water'; this.events.push({ type: 'water', x: p.x, z: p.z }); return; }
    const S = SURF[surf];
    let roll = surf === 'green' ? stimpToRoll(e.stimp || 10) : S.roll;
    if (e.wet) roll *= surf === 'green' ? 1.18 : 1.35;
    if (e.firm && surf !== 'green' && surf !== 'sand') roll /= (0.6 + 0.4 * e.firm);
    e.normalAt(p.x, p.z, _n);
    // gravity along the slope (rolling sphere: 5/7 g sin)
    const gx = G * _n.y * _n.x * (5 / 7), gz = G * _n.y * _n.z * (5 / 7);
    let sp = Math.hypot(v.x, v.z);
    const dec = roll * G, slope = Math.hypot(gx, gz);
    if (sp < 0.045 && slope < dec * 1.02) {
      if (e.cup && Math.hypot(p.x - e.cup.x, p.z - e.cup.z) < CUP_R) { this.hole(); return; }
      v.x = v.y = v.z = 0; this.state = 'rest'; return;
    }
    v.x += gx * dt; v.z += gz * dt;
    sp = Math.hypot(v.x, v.z);
    if (sp > 1e-6) { const ns = Math.max(0, sp - dec * dt); v.x *= ns / sp; v.z *= ns / sp; sp = ns; }
    p.x += v.x * dt; p.z += v.z * dt;
    const h = e.heightAt(p.x, p.z) + BALL_R;
    // went over a lip fast enough to get airborne
    if (p.y - h > 0.06 && sp > 2) { v.y = 0; this.state = 'air'; return; }
    p.y = h; v.y = 0;
    // the cup
    if (e.cup) {
      const cx = e.cup.x - p.x, cz = e.cup.z - p.z, d = Math.hypot(cx, cz);
      if (d < CUP_R) {
        if (!this.lip && sp > 1e-4) {
          const off = Math.abs(cx * v.z - cz * v.x) / sp / CUP_R;          // 0 centre .. 1 edge
          const vcap = 1.63 * (1 - off * off * 0.85);
          if (sp <= vcap) { this.hole(); return; }
          // lip-out: the rim throws the ball sideways and scrubs speed
          const side = (cx * v.z - cz * v.x) > 0 ? 1 : -1, ang = side * (0.25 + 0.75 * off) * 0.75 * Math.min(1, vcap / sp + 0.35);
          const c = Math.cos(ang), s = Math.sin(ang), k = 0.55 + 0.3 * off;
          const nxv = (v.x * c - v.z * s) * k, nzv = (v.x * s + v.z * c) * k;
          v.x = nxv; v.z = nzv; this.lip = true; this.events.push({ type: 'lip' });
        }
      } else if (d > CUP_R * 1.6) this.lip = false;
    }
  }
  hole() { this.state = 'holed'; this.v.x = this.v.y = this.v.z = 0; this.events.push({ type: 'holed' }); }
}

// Flat, calm reference range used for club calibration and carry tables.
const FLAT = {
  heightAt: () => 0, normalAt: (x, z, o) => { o.x = 0; o.y = 1; o.z = 0; return o; }, surfaceAt: () => 'fairway',
  wind: { x: 0, z: 0 }, rho: airDensity(20, 0), trees: null, cup: null,
};
const _ref = new BallSim(FLAT);
export function flatCarry(speed, launchDeg, spinRpm, rho) {
  FLAT.rho = rho || airDensity(20, 0);
  _ref.place(0, 0); _ref.launch({ x: 0, z: 1 }, speed, launchDeg, spinRpm);
  let n = 0; while (_ref.state === "air" && _ref.carry === null && n++ < 4000) { _ref.stepAir(DT); _ref.t += DT; }
  return { carry: _ref.carry ? _ref.carry.z : _ref.p.z, apex: _ref.apex, time: _ref.t };
}
export function solveSpeed(carryM, launchDeg, spinRpm) {
  let lo = 10, hi = 95;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (flatCarry(m, launchDeg, spinRpm).carry < carryM) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
