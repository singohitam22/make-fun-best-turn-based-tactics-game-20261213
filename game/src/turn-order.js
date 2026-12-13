// turn-order.js — initiative: every living unit acts once per round in
// speed order (Scout and Wraith first, Brute last). The order bar at the
// top of the screen is this list, so you can plan combos around who
// moves next — mark before the Archer shoots, bless before the Mage.

import { terrainAt } from './terrain.js';
import { applyDamage, healUnit } from './combat.js';
import { logLine } from './board.js';

export function buildOrder(battle, rng) {
  const alive = battle.units.filter(u => u.alive);
  for (const u of alive) u._init = u.speed * 10 + Math.floor(rng() * 6);
  alive.sort((a, b) => b._init - a._init || a.id - b.id);
  battle.order = alive.map(u => u.id);
  battle.turnIdx = 0;
  return battle.order;
}

export function activeUnit(battle) {
  while (battle.turnIdx < battle.order.length) {
    const u = battle.units.find(x => x.id === battle.order[battle.turnIdx]);
    if (u && u.alive) return u;
    battle.turnIdx++;
  }
  return null;
}

export function upcoming(battle, count) {
  const out = [];
  for (let i = battle.turnIdx; i < battle.order.length && out.length < count; i++) {
    const u = battle.units.find(x => x.id === battle.order[i]);
    if (u && u.alive) out.push(u);
  }
  return out;
}

// Start-of-activation effects: cooldowns tick, burn and ember vents hurt,
// wayshrines heal. Returns true if the unit died to its own tile.
export function startActivation(battle, unit) {
  unit.moved = false;
  unit.acted = false;
  if (unit.ability.cd > 0) unit.ability.cd--;
  const tile = terrainAt(battle.map, unit.x, unit.y);
  if (unit.burn > 0) {
    unit.burn--;
    logLine(battle, unit.name + ' burns for 3', unit.team === 'enemy' ? 'good' : 'bad');
    if (applyDamage(battle, unit, 3, 'burning embers')) return true;
  }
  if (tile.hazard) {
    logLine(battle, unit.name + ' stands on an ember vent: ' + tile.hazard + ' damage',
      unit.team === 'enemy' ? 'good' : 'bad');
    if (applyDamage(battle, unit, tile.hazard, 'the ember vent')) return true;
  }
  if (tile.shrine && unit.hp < unit.maxHp) {
    const healed = healUnit(battle, unit, 4);
    if (healed > 0) logLine(battle, unit.name + ' rests at the wayshrine: +' + healed + ' HP', 'good');
  }
  return false;
}

// End-of-round bookkeeping: statuses fade, then a fresh initiative roll.
export function endRound(battle, rng) {
  for (const u of battle.units) {
    if (u.bless > 0) u.bless--;
    if (u.marked > 0) u.marked--;
  }
  battle.round++;
  buildOrder(battle, rng);
  logLine(battle, '— Round ' + battle.round + ' —', 'info');
}

// Who acts after the current unit — used to warn about an imminent
// wraith strike while you are still deciding where to stand.
export function nextUnit(battle) {
  const list = upcoming(battle, 2);
  return list.length > 1 ? list[1] : null;
}
