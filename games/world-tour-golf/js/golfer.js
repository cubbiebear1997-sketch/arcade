// golfer.js — jointed golfer. Body space: faces +x, target is -z, ball sits at (0.86, 0, 0).
// Hips, spine, shoulders, arms, knees and feet are solved every frame from one swing parameter.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
function bone(rTop, rBot, mat, seg = 12) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, 1, seg, 1), mat); m.castShadow = true; return m; }
const _d = V(0, 0, 0);
function between(m, a, b) { _d.subVectors(b, a); const l = _d.length() || 1e-4; m.position.copy(a).addScaledVector(_d, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UP, _d.multiplyScalar(1 / l)); }
function ball(r, mat, sx = 1, sy = 1, sz = 1) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat); m.scale.set(sx, sy, sz); m.castShadow = true; return m; }

export function createGolfer() {
  const root = new THREE.Group(), body = new THREE.Group(); body.position.x = -0.86; root.add(body);
  const M = (c, rough = 0.78) => new THREE.MeshStandardMaterial({ color: c, roughness: rough });
  const mat = { skin: M(0xd9a47e, 0.62), shirt: M(0xf2f1ec, 0.85), pants: M(0x1c2740, 0.9), cap: M(0x1c2740, 0.8), shoes: M(0xf2f2ee, 0.5), glove: M(0xffffff, 0.7), hair: M(0x3a2a1e, 0.9), dark: M(0x15171a, 0.45), sole: M(0x2a2b2e, 0.9) };
  const steel = new THREE.MeshStandardMaterial({ color: 0xcfd4da, roughness: 0.22, metalness: 0.95 }), headM = new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.3, metalness: 0.6 });

  // ---- feet (pivot at the toes so the trail heel can lift)
  const foot = z => {
    const g = new THREE.Group(); g.position.set(0.16, 0, z); g.rotation.order = 'YZX';
    const up = new THREE.Mesh(new THREE.CapsuleGeometry(0.047, 0.17, 6, 12), mat.shoes); up.rotation.z = Math.PI / 2; up.position.set(-0.1, 0.05, 0); up.scale.set(0.85, 1, 1.05); up.castShadow = true;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.022, 0.1), mat.sole); sole.position.set(-0.1, 0.011, 0);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.052, 0.05, 12), mat.shoes); cuff.position.set(-0.17, 0.09, 0);
    g.add(up, sole, cuff); body.add(g); return g;
  };
  const footL = foot(-0.24), footR = foot(0.24);
  // ---- pelvis
  const pelvis = new THREE.Group(); body.add(pelvis);
  const hips = ball(0.135, mat.pants, 0.92, 0.78, 1.32); hips.position.y = -0.01; pelvis.add(hips);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.122, 0.036, 20), mat.dark); belt.position.y = 0.075; belt.scale.set(0.9, 1, 1.3); pelvis.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.04), steel); buckle.position.set(0.108, 0.075, 0); pelvis.add(buckle);
  // ---- spine / chest
  const torso = new THREE.Group(); torso.position.y = 0.06; torso.rotation.order = 'ZYX'; pelvis.add(torso);
  const prof = [[0.1, 0], [0.118, 0.08], [0.132, 0.2], [0.15, 0.32], [0.158, 0.4], [0.14, 0.47], [0.09, 0.515], [0.05, 0.53]].map(p => new THREE.Vector2(p[0], p[1]));
  const chest = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), mat.shirt); chest.scale.set(0.82, 1, 1.24); chest.castShadow = true; torso.add(chest);
  for (const s of [-1, 1]) { const sh = ball(0.062, mat.shirt, 1, 0.9, 1); sh.position.set(0, 0.455, s * 0.185); torso.add(sh); }
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 8, 20), mat.shirt); collar.rotation.x = Math.PI / 2; collar.position.set(0.005, 0.525, 0); torso.add(collar);
  const neck = bone(0.04, 0.045, mat.skin); between(neck, V(0, 0.5, 0), V(0.012, 0.61, 0)); torso.add(neck);
  // ---- head
  const head = new THREE.Group(); head.position.set(0.016, 0.69, 0); torso.add(head);
  head.add(ball(0.098, mat.skin, 1, 1.13, 0.9));
  const jaw = ball(0.07, mat.skin, 1, 0.8, 0.95); jaw.position.set(0.022, -0.062, 0); head.add(jaw);
  const nose = ball(0.016, mat.skin, 1.3, 1, 0.9); nose.position.set(0.098, -0.012, 0); head.add(nose);
  for (const s of [-1, 1]) {
    const ear = ball(0.022, mat.skin, 0.6, 1, 0.5); ear.position.set(-0.005, -0.008, s * 0.088); head.add(ear);
    const eye = ball(0.0095, mat.dark); eye.position.set(0.087, 0.018, s * 0.034); eye.castShadow = false; head.add(eye);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.007, 0.032), mat.hair); brow.position.set(0.09, 0.038, s * 0.034); head.add(brow);
  }
  const hair = ball(0.101, mat.hair, 1, 1.08, 0.92); hair.position.set(-0.014, 0.004, 0); head.add(hair);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.106, 22, 12, 0, 6.2832, 0, 1.5), mat.cap); crown.position.set(0.002, 0.03, 0); crown.scale.set(1, 0.92, 0.94); crown.castShadow = true; head.add(crown);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.01, 20, 1, false, 0, Math.PI), mat.cap); brim.position.set(0.075, 0.045, 0); brim.scale.set(1.25, 1, 1); brim.rotation.z = -0.12; brim.castShadow = true; head.add(brim);
  const button = ball(0.012, mat.cap); button.position.set(0.002, 0.128, 0); head.add(button);
  // ---- limbs (re-solved each pose)
  const L = { thighL: bone(0.066, 0.086, mat.pants), thighR: bone(0.066, 0.086, mat.pants), shinL: bone(0.047, 0.064, mat.pants), shinR: bone(0.047, 0.064, mat.pants),
    upL: bone(0.04, 0.05, mat.shirt), upR: bone(0.04, 0.05, mat.shirt), foreL: bone(0.03, 0.038, mat.skin), foreR: bone(0.03, 0.038, mat.skin) };
  const kneeL = ball(0.066, mat.pants), kneeR = ball(0.066, mat.pants), elbL = ball(0.04, mat.skin), elbR = ball(0.04, mat.skin), handL = ball(0.043, mat.glove, 1, 1.15, 0.9), handR = ball(0.043, mat.skin, 1, 1.15, 0.9);
  for (const k in L) body.add(L[k]); body.add(kneeL, kneeR, elbL, elbR, handL, handR);
  // ---- club: grip at the origin, head at -y
  const club = new THREE.Group(); body.add(club); const CL = 0.93;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0065, CL + 0.1, 8), steel); shaft.position.y = -(CL - 0.1) / 2; shaft.castShadow = true;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0105, 0.27, 10), mat.dark); grip.position.y = -0.02;
  const wood = ball(0.05, headM, 1.3, 0.72, 1.12); wood.position.set(0.03, -CL + 0.02, 0);
  const iron = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.046, 0.018), steel); iron.position.set(0.034, -CL + 0.018, 0); iron.rotation.x = 0.35; iron.castShadow = true;
  const putter = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.026, 0.11), steel); putter.position.set(0.006, -CL + 0.012, 0); putter.castShadow = true;
  club.add(shaft, grip, wood, iron, putter);

  // ---- solve
  const LEAN = -0.56, S0 = V(0.194, 1.42, 0), H0 = V(0.46, 0.84, 0), B0 = V(0.86, 0.0, 0);
  const arm0 = H0.clone().sub(S0), dir0 = B0.clone().sub(H0).normalize(), axis = B0.clone().sub(S0).cross(V(0, 0, 1)).normalize();
  const q = new THREE.Quaternion(), sL = V(0, 0, 0), sR = V(0, 0, 0), S = V(0, 0, 0), hL = V(0, 0, 0), hR = V(0, 0, 0), dir = V(0, 0, 0), e = V(0, 0, 0), hip = V(0, 0, 0), ank = V(0, 0, 0), knee = V(0, 0, 0), DOWN = V(0, -1, 0);
  let emote = null, emoteT = 0;
  root.setEmote = kind => { emote = kind; emoteT = performance.now(); };
  // t: -1 top of backswing, 0 address/impact, +1 finish. amp scales the arc (putts and chips are small).
  root.setPose = (t, amp = 1) => {
    const back = (t < 0 ? -t : 0) * amp, thru = (t > 0 ? t : 0) * amp, full = amp > 0.5 ? 1 : amp * 1.6;
    let lean = LEAN + thru * 0.44 * full, hipYaw = (t < 0 ? t * 0.45 : t * 0.95) * amp * full, twist = (t < 0 ? t * 0.8 : t * 0.5) * amp * full, zs = (0.03 * back - 0.09 * thru) * full, sink = 0;
    const em = emote ? Math.min(1, (performance.now() - emoteT) / 350) : 0;
    if (emote === 'fist') { lean = LEAN + (0.44 - LEAN * 0 + 0.0) * em; hipYaw = 0.5 * em; twist = 0.2 * em; }
    else if (emote === 'slump') { lean = LEAN - 0.2 * em; sink = 0.03 * em; }
    footR.rotation.set(0, 0.85 * thru * full, -0.95 * thru * full); footR.updateMatrix(); footL.rotation.set(0, 0.12 * thru * full, 0); footL.updateMatrix();
    pelvis.position.set(-0.05, 0.955 - sink + 0.02 * thru, zs); pelvis.rotation.y = hipYaw; pelvis.updateMatrix();
    torso.rotation.set(0, twist, lean); torso.updateMatrix();
    head.rotation.set(0, -(hipYaw + twist) * 0.85 * (1 - Math.min(1, thru * 1.3)) + (emote === 'fist' ? -0.3 * em : 0), -0.3 * (1 - Math.min(1, thru * 1.4)) - (emote === 'slump' ? 0.45 * em : 0) + (emote === 'fist' ? 0.35 * em : 0));
    sL.set(0, 0.455, -0.2).applyMatrix4(torso.matrix).applyMatrix4(pelvis.matrix); sR.set(0, 0.455, 0.2).applyMatrix4(torso.matrix).applyMatrix4(pelvis.matrix); S.addVectors(sL, sR).multiplyScalar(0.5);
    // hands and club travel on the swing plane about the shoulder centre
    const th = back * 2.25 - thru * 2.5, hinge = (back * 1.3 - thru * 1.05) * (amp > 0.5 ? 1 : 0);
    q.setFromAxisAngle(axis, th); hL.copy(arm0).applyQuaternion(q).add(S);
    q.setFromAxisAngle(axis, th + hinge); dir.copy(dir0).applyQuaternion(q);
    hR.copy(hL).addScaledVector(dir, 0.075);
    if (emote === 'fist') {      // club dropped to the side, trail fist pumps
      const pump = 0.07 * Math.sin((performance.now() - emoteT) * 0.018) * (performance.now() - emoteT < 1400 ? 1 : 0);
      e.set(0.12, 0.88, -0.3); hL.lerp(e, em); dir.lerp(e.set(0.12, -0.99, -0.05), em).normalize(); e.set(0.3, 1.58 + pump, 0.26); hR.lerp(e, em);
    } else if (emote === 'slump') { e.set(0.4, 0.9, 0); hL.lerp(e, em); dir.lerp(e.set(0.15, -0.98, 0), em).normalize(); hR.copy(hL).addScaledVector(dir, 0.075); }
    club.position.copy(hL); club.quaternion.setFromUnitVectors(DOWN, dir);
    // arms: lead arm stays long, trail arm folds
    e.addVectors(sL, hL).multiplyScalar(0.5); e.y -= 0.03; e.x -= 0.02; between(L.upL, sL, e); between(L.foreL, e, hL); elbL.position.copy(e);
    e.addVectors(sR, hR).multiplyScalar(0.5); e.y -= 0.09 + 0.07 * back; e.z += 0.07; e.x -= 0.04 + (emote === 'fist' ? -0.12 * em : 0); between(L.upR, sR, e); between(L.foreR, e, hR); elbR.position.copy(e);
    handL.position.copy(hL); handR.position.copy(hR);
    // legs: feet planted, knees flexed, trail knee drives at the target through impact
    hip.set(0, -0.05, -0.1).applyMatrix4(pelvis.matrix); ank.set(-0.17, 0.1, 0).applyMatrix4(footL.matrix);
    knee.addVectors(hip, ank).multiplyScalar(0.5); knee.x += 0.1 + sink * 2; knee.z += 0.05 * back; between(L.thighL, knee, hip); between(L.shinL, ank, knee); kneeL.position.copy(knee);
    hip.set(0, -0.05, 0.1).applyMatrix4(pelvis.matrix); ank.set(-0.17, 0.1, 0).applyMatrix4(footR.matrix);
    knee.addVectors(hip, ank).multiplyScalar(0.5); knee.x += 0.1 + sink * 2; knee.z -= 0.1 * thru * full; between(L.thighR, knee, hip); between(L.shinR, ank, knee); kneeR.position.copy(knee);
  };
  // left-handers are the mirror image across the target line: stance side, lead arm, glove hand and club face all swap
  root.setHand = h => { root.scale.x = h === 'L' ? -1 : 1; };
  root.setClub = kind => { wood.visible = kind === 'wood'; iron.visible = kind === 'iron'; putter.visible = kind === 'putter'; };
  root.setOutfit = o => { for (const k of ['shirt', 'pants', 'cap', 'shoes', 'glove']) if (o[k] != null) mat[k].color.setHex(o[k]); };
  root.setClub('wood'); root.setPose(0);
  return root;
}
