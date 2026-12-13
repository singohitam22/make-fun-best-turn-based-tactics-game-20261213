// combat.js — attack previews and resolution. The preview is the heart
// of the game feel: before you commit you see the damage band, the hit
// chance, the crit chance, every modifier that produced those numbers,
// and whether the defender will counterattack. A miss always explains
// itself in the log ("MISS — forest cover -30%").

import { terrainAt } from './terrain.js';
import { canAttack, dist, logLine } from './board.js';

export function previewAttack(battle, attacker, defender) {
  const atkTile = terrainAt(battle.map, attacker.x, attacker.y);
  const defTile = terrainAt(battle.map, defender.x, defender.y);
  const ranged = dist(attacker, defender) > 1;
  const reasons = [];
  let hit = attacker.hit;
  let dmgBonus = 0;
  let dmgScale = 1;

  if (atkTile.highGround) {
    hit += 10; dmgBonus += 2;
    reasons.push({ text: 'High ground +10% hit, +2 dmg', good: true });
  }
  if (atkTile.shrine) {
    hit += 10;
    reasons.push({ text: 'Wayshrine blessing +10% hit', good: true });
  }
  if (attacker.bless > 0) {
    hit += 15;
    reasons.push({ text: 'Blessed by Mira +15% hit', good: true });
  }
  if (defender.marked > 0 && attacker.team === 'player') {
    hit += 15; dmgScale *= 1.35;
    reasons.push({ text: 'Marked prey +15% hit, +35% dmg', good: true });
  }
  let coverPenalty = 0;
  if (defTile.cover > 0) {
    coverPenalty = ranged ? defTile.cover : 15;
    hit -= coverPenalty;
    reasons.push({ text: 'Forest cover -' + coverPenalty + '% hit', good: false });
  }
  hit = Math.max(5, Math.min(100, hit));
  const dmgLo = Math.round((attacker.dmg[0] + dmgBonus) * dmgScale);
  const dmgHi = Math.round((attacker.dmg[1] + dmgBonus) * dmgScale);

  let counter = null;
  if (defender.alive && canAttack(battle, defender, attacker)) {
    counter = {
      dmgLo: Math.round(defender.dmg[0] * 0.7),
      dmgHi: Math.round(defender.dmg[1] * 0.7),
      hit: Math.max(5, Math.min(100, defender.hit - (atkTile.cover && ranged ? atkTile.cover : 0))),
    };
  }
  return {
    dmgLo, dmgHi, hit, crit: attacker.crit, reasons, counter,
    coverPenalty, lethal: dmgLo >= defender.hp, ranged,
  };
}

export function applyDamage(battle, unit, amount, sourceName) {
  unit.hp -= amount;
  unit.flash = 1;
  battle.floaters.push({
    x: unit.x, y: unit.y, text: '-' + amount, tone: unit.team === 'enemy' ? 'hurt-enemy' : 'hurt-player',
    born: performance.now(), life: 1100,
  });
  if (unit.hp <= 0 && unit.alive) {
    unit.hp = 0;
    unit.alive = false;
    logLine(battle, unit.name + ' is snuffed out by ' + sourceName + '!', unit.team === 'enemy' ? 'good' : 'bad');
    if (unit.team === 'enemy') { battle.kills++; battle.score += 100; }
    return true;
  }
  return false;
}

export function healUnit(battle, unit, amount) {
  const healed = Math.min(amount, unit.maxHp - unit.hp);
  unit.hp += healed;
  battle.floaters.push({
    x: unit.x, y: unit.y, text: '+' + healed, tone: 'heal',
    born: performance.now(), life: 1100,
  });
  return healed;
}

// Resolve one attack (and a possible counter). rng is injected so the
// screenshot scenes and the headless tests are deterministic.
export function resolveAttack(battle, attacker, defender, rng) {
  const p = previewAttack(battle, attacker, defender);
  const roll = Math.floor(rng() * 100);
  const events = [];
  if (roll < p.hit) {
    const crit = rng() * 100 < p.crit;
    let dmg = p.dmgLo + Math.floor(rng() * (p.dmgHi - p.dmgLo + 1));
    if (crit) dmg = Math.round(dmg * 1.5);
    const killed = applyDamage(battle, defender, dmg, attacker.name);
    logLine(battle,
      attacker.name + ' hits ' + defender.name + ' for ' + dmg + (crit ? ' CRIT!' : '') +
      ' (' + p.hit + '% hit)', attacker.team === 'player' ? 'good' : 'bad');
    events.push({ type: crit ? 'crit' : 'hit', dmg, killed });
    if (!killed && p.counter) {
      const cRoll = Math.floor(rng() * 100);
      if (cRoll < p.counter.hit) {
        const cDmg = p.counter.dmgLo + Math.floor(rng() * (p.counter.dmgHi - p.counter.dmgLo + 1));
        applyDamage(battle, attacker, cDmg, defender.name + "'s counter");
        logLine(battle, defender.name + ' counters ' + attacker.name + ' for ' + cDmg, 'info');
        events.push({ type: 'counter', dmg: cDmg });
      } else {
        battle.floaters.push({ x: attacker.x, y: attacker.y, text: 'COUNTER MISS', tone: 'miss', born: performance.now(), life: 1100 });
        logLine(battle, defender.name + "'s counterattack misses " + attacker.name, 'info');
        events.push({ type: 'counter-miss' });
      }
    }
  } else {
    const why = p.coverPenalty > 0
      ? 'forest cover -' + p.coverPenalty + '%'
      : (p.hit < 60 ? 'a hard shot at ' + p.hit + '%' : 'the fog shifted (' + p.hit + '% hit)');
    battle.floaters.push({ x: defender.x, y: defender.y, text: 'MISS', tone: 'miss', born: performance.now(), life: 1200 });
    logLine(battle, attacker.name + ' MISSes ' + defender.name + ' — ' + why,
      attacker.team === 'player' ? 'bad' : 'good');
    events.push({ type: 'miss', why });
  }
  return events;
}

// Expected damage of a preview, for AI scoring and balance tests.
export function expectedDamage(preview) {
  const base = ((preview.dmgLo + preview.dmgHi) / 2) * (preview.hit / 100);
  const critBonus = base * (preview.crit / 100) * 0.5;
  return base + critBonus;
}
