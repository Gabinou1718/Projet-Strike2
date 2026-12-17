// Debug de développement côté serveur. DÉSACTIVÉS par défaut :
// à activer uniquement avec la variable d'environnement ALLOW_DEBUG=1 (voir LANCER-LE-JEU-DEBUG.bat).
// Ne jamais l'activer sur un serveur public (Render, etc.).
import { WEAPONS } from '../client/js/weapons.js';

export const DEBUG_ALLOWED = process.env.ALLOW_DEBUG === '1';
export const DEBUG_FLAGS = ['god', 'ammo', 'rapid', 'one', 'nospread', 'speed', 'jump'];

const anyOn = (c) => DEBUG_FLAGS.some((f) => c[f]);

export function handleDebug(room, p, d) {
  if (!DEBUG_ALLOWED) return { ok: false, enabled: false };
  if (!d || typeof d !== 'object') return { ok: false, enabled: true };

  if (d.flags && typeof d.flags === 'object') {
    const was = anyOn(p.debug);
    for (const f of DEBUG_FLAGS) p.debug[f] = d.flags[f] === true;
    const now = anyOn(p.debug);
    if (was !== now) room.emit('debug:notice', { pid: p.pid, on: now }); // l'adversaire est prévenu
  }

  const live = room.status === 'live' && p.alive;
  const l = p.loadout;
  switch (d.action) {
    case 'heal':
      if (!live) break;
      p.hp = p.maxHp;
      room.emit('hp', { pid: p.pid, hp: p.hp });
      break;
    case 'refill':
      l.refill();
      room.emitTo(p, 'ammo', { slot: l.slot, mag: l.mag, reserve: l.reserve });
      break;
    case 'weapon':
      if (typeof d.id === 'string' && Object.hasOwn(WEAPONS, d.id) && !WEAPONS[d.id].melee) {
        l.give(d.id);
        room.emitTo(p, 'ammo', { slot: l.slot, mag: l.mag, reserve: l.reserve });
      }
      break;
  }
  return { ok: true, enabled: true };
}
