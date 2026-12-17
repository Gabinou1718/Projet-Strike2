// Joueur local (physique, collisions), modèle 3D de l'adversaire, arme en vue subjective.
import * as THREE from 'three';

export const R = 0.35;          // rayon de collision
export const H_STAND = 1.8, H_CROUCH = 1.2;
export const EYE_STAND = 1.6, EYE_CROUCH = 1.1;
const STEP = 0.45;              // hauteur max franchie automatiquement (escaliers)
const EPS = 1e-3, GRAV = 20, JUMP = 6.4;
const SPEED = { walk: 4.8, run: 7.0, crouch: 2.5 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const overlap = (b, x, y, z, h) =>
  x + R > b.min[0] + EPS && x - R < b.max[0] - EPS &&
  z + R > b.min[2] + EPS && z - R < b.max[2] - EPS &&
  y + h > b.min[1] + EPS && y < b.max[1] - EPS;
const hit = (boxes, x, y, z, h) => { for (const b of boxes) if (overlap(b, x, y, z, h)) return b; return null; };

export class LocalPlayer {
  constructor() {
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0; this.recoil = 0;
    this.crouch = false; this.onGround = true; this.eye = EYE_STAND; this.alive = true;
    this.stepDist = 0; this.speed = 0;
    this.slowUntil = 0; this.slowMult = 1; this.buffUntil = 0; this.buffMult = 1;
    this.jumpMult = 1; // modifié par les debug
  }

  spawn(s) {
    this.pos.set(s[0], s[1], s[2]); this.vel.set(0, 0, 0);
    this.yaw = s[3] || 0; this.pitch = 0; this.recoil = 0;
    this.crouch = false; this.eye = EYE_STAND; this.alive = true; this.onGround = true;
    this.slowUntil = 0; this.buffUntil = 0;
  }

  // inp = { fx, fz, run, crouch, jump } · scale = multiplicateur de vitesse (arme, visée…) · now = ms
  update(dt, inp, boxes, half, scale, now) {
    const ev = { jump: false, land: false, step: false };
    if (inp.crouch) this.crouch = true;
    else if (this.crouch && !hit(boxes, this.pos.x, this.pos.y, this.pos.z, H_STAND)) this.crouch = false;
    const h = this.crouch ? H_CROUCH : H_STAND;

    // direction souhaitée (avant = (-sin, -cos), droite = (cos, -sin))
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    let wx = inp.fx * cos - inp.fz * sin, wz = -inp.fx * sin - inp.fz * cos;
    const len = Math.hypot(wx, wz);
    if (len > 0) { wx /= len; wz /= len; }
    let sp = this.crouch ? SPEED.crouch : inp.run ? SPEED.run : SPEED.walk;
    sp *= scale;
    if (now < this.slowUntil) sp *= this.slowMult;
    if (now < this.buffUntil) sp *= this.buffMult;
    const k = Math.min(1, (this.onGround ? 14 : 3.5) * dt);
    this.vel.x += (wx * sp - this.vel.x) * k;
    this.vel.z += (wz * sp - this.vel.z) * k;

    if (inp.jump && this.onGround && !this.crouch) { this.vel.y = JUMP * this.jumpMult; this.onGround = false; ev.jump = true; }
    const vyBefore = this.vel.y;
    this.vel.y -= GRAV * dt;

    this.moveAxis(0, this.vel.x * dt, boxes, h);
    this.moveAxis(2, this.vel.z * dt, boxes, h);

    // axe vertical : sol, dessus des boîtes, plafonds
    const prevY = this.pos.y;
    this.pos.y += this.vel.y * dt;
    let grounded = false;
    if (this.pos.y <= 0) { this.pos.y = 0; this.vel.y = 0; grounded = true; }
    for (const b of boxes) {
      if (!overlap(b, this.pos.x, this.pos.y, this.pos.z, h)) continue;
      if (this.vel.y <= 0 && prevY >= b.max[1] - EPS - 0.02) { this.pos.y = b.max[1]; this.vel.y = 0; grounded = true; }
      else if (this.vel.y > 0 && prevY + h <= b.min[1] + EPS + 0.02) { this.pos.y = b.min[1] - h; this.vel.y = 0; }
    }
    if (grounded && !this.onGround && vyBefore < -4) ev.land = true;
    this.onGround = grounded;

    const lim = half - R; // limites de la carte
    this.pos.x = clamp(this.pos.x, -lim, lim);
    this.pos.z = clamp(this.pos.z, -lim, lim);

    this.speed = Math.hypot(this.vel.x, this.vel.z);
    if (grounded && this.speed > 2.8 && !this.crouch) {
      this.stepDist += this.speed * dt;
      if (this.stepDist > 2.3) { this.stepDist = 0; ev.step = true; }
    }
    const target = !this.alive ? 0.35 : this.crouch ? EYE_CROUCH : EYE_STAND;
    this.eye += (target - this.eye) * Math.min(1, 14 * dt);
    return ev;
  }

  moveAxis(ax, d, boxes, h) {
    if (d === 0) return;
    const p = this.pos;
    p.setComponent(ax, p.getComponent(ax) + d);
    for (const b of boxes) {
      if (!overlap(b, p.x, p.y, p.z, h)) continue;
      const rise = b.max[1] - p.y;
      if (this.onGround && rise > 0 && rise <= STEP && !hit(boxes, p.x, b.max[1], p.z, h)) { p.y = b.max[1]; continue; } // marche d'escalier
      if (d > 0) p.setComponent(ax, b.min[ax] - R - 2 * EPS);
      else p.setComponent(ax, b.max[ax] + R + 2 * EPS);
      this.vel.setComponent(ax, 0);
    }
  }
}

// ---------- Modèle 3D de l'adversaire (mêmes proportions que les boîtes de touche du serveur) ----------
export class RemotePlayer {
  constructor(color) {
    const g = (this.group = new THREE.Group());
    g.rotation.order = 'YXZ';
    this.bodyMat = new THREE.MeshStandardMaterial({ color: 0x2a2e3a, roughness: 0.8 });
    const accent = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7 });
    const skin = new THREE.MeshStandardMaterial({ color: 0x3a3f4e, roughness: 0.7 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x101218, roughness: 0.4, metalness: 0.6 });
    const add = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    add(0.2, 0.85, 0.26, this.bodyMat, -0.13, 0.425, 0);
    add(0.2, 0.85, 0.26, this.bodyMat, 0.13, 0.425, 0);
    add(0.5, 0.55, 0.3, this.bodyMat, 0, 1.125, 0);
    add(0.5, 0.08, 0.31, accent, 0, 1.3, 0);
    add(0.14, 0.55, 0.16, this.bodyMat, -0.35, 1.12, 0);
    add(0.14, 0.55, 0.16, this.bodyMat, 0.35, 1.12, 0);
    add(0.3, 0.3, 0.3, skin, 0, 1.58, 0);
    add(0.26, 0.07, 0.05, accent, 0, 1.6, -0.16);
    add(0.07, 0.1, 0.5, dark, 0.22, 1.15, -0.35);
    this.alive = true; this.flashT = 0; this.fall = 0; this.stepDist = 0; this.lastPos = null; this.stepped = false;
  }

  setState(s, dt) {
    const p = this.group.position;
    this.stepped = false;
    if (this.lastPos && s.al) {
      const sp = Math.hypot(s.p[0] - this.lastPos[0], s.p[2] - this.lastPos[2]) / Math.max(dt, 1e-3);
      if (sp > 3 && !s.c && s.p[1] < 0.05) { this.stepDist += sp * dt; if (this.stepDist > 2.4) { this.stepDist = 0; this.stepped = true; } }
    }
    this.lastPos = s.p;
    p.set(s.p[0], s.p[1], s.p[2]);
    this.group.rotation.y = s.yaw;
    this.group.scale.y = s.c ? 1.2 / 1.8 : 1;
  }

  setAlive(a) { this.alive = a; if (a) { this.fall = 0; this.group.rotation.x = 0; this.lastPos = null; } }
  flash() { this.flashT = 0.12; }

  update(dt) {
    this.flashT = Math.max(0, this.flashT - dt);
    this.bodyMat.emissive.setHex(this.flashT > 0 ? 0xff2020 : 0x000000);
    if (!this.alive) { this.fall = Math.min(1, this.fall + dt * 2.5); this.group.rotation.x = -this.fall * Math.PI / 2; }
  }
}

// ---------- Arme en vue subjective ----------
const ACCENT = { pistol: 0x00f0ff, rifle: 0xff3d6e, sniper: 0xffd23d, melee: 0xc9d1ff };
export function buildViewModel(w) {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1d24, roughness: 0.5, metalness: 0.6 });
  const col = ACCENT[w.cat] || 0x00f0ff;
  const acc = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.8 });
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  let len = 0.3;
  if (w.cat === 'melee') {
    add(new THREE.BoxGeometry(0.03, 0.06, 0.34), acc, 0, 0.02, -0.2);
    add(new THREE.BoxGeometry(0.045, 0.05, 0.13), dark, 0, 0, 0.02);
    len = 0.4;
  } else {
    len = w.cat === 'sniper' ? 0.95 : w.cat === 'rifle' ? 0.62 : 0.3;
    add(new THREE.BoxGeometry(0.06, 0.1, len), dark, 0, 0, -len / 2);
    add(new THREE.BoxGeometry(0.03, 0.03, len * 0.45), dark, 0, 0.015, -len - len * 0.22);
    add(new THREE.BoxGeometry(0.05, 0.12, 0.06), dark, 0, -0.1, -0.05);
    add(new THREE.BoxGeometry(0.064, 0.012, len * 0.6), acc, 0, 0.056, -len * 0.5);
    if (w.cat === 'sniper') add(new THREE.BoxGeometry(0.05, 0.05, 0.3), dark, 0, 0.09, -len * 0.5);
  }
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.02, -len - len * 0.45);
  g.add(muzzle);
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a0 }));
  flash.visible = false;
  muzzle.add(flash);
  g.userData = { muzzle, flash };
  return g;
}
