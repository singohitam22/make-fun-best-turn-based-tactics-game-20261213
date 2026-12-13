// enemy-ai.js — how the fog hunts. Each creature scores every tile it can
// reach by the best attack available from there (expected damage, a bonus
// for a kill, a preference for wounded lantern-keepers and for cover),
// then moves and strikes. Its chosen victim is shown as an intent arrow
// during your activations, so the threat is always readable.

import { terrainAt } from './terrain.js';
import { canAttack, dist, living, moveRange, key } from './board.js';
import { previewAttack } from './combat.js';

function attackScore(battle, enemy, defender) {
  const p = previewAttack(battle, enemy, defender);
  const expected = ((p.dmgLo + p.dmgHi) / 2) * (p.hit / 100);
  let score = expected * 10;
  if (p.dmgHi >= defender.hp) score += 60;          // smells a kill
  score += (1 - defender.hp / defender.maxHp) * 25;  // finish the wounded
  if (defender.kind === 'cleric') score += 12;       // silence the healer
  if (defender.kind === 'mage') score += 8;
  return score;
}

export function chooseEnemyAction(battle, enemy) {
  const foes = living(battle, 'player');
  if (!foes.length) return { moveTo: null, target: null };
  const reach = moveRange(battle, enemy);
  const spots = [{ x: enemy.x, y: enemy.y, path: [[enemy.x, enemy.y]] }, ...reach.values()];
  const home = { x: enemy.x, y: enemy.y };
  let best = null;

  for (const spot of spots) {
    enemy.x = spot.x; enemy.y = spot.y; // score as if standing there
    const tile = terrainAt(battle.map, spot.x, spot.y);
    let spotScore = tile.cover > 0 ? 6 : 0;                 // prefer cover
    if (tile.hazard) spotScore -= 30;                        // avoid embers
    if (tile.highGround && enemy.maxRange > 1) spotScore += 8;
    let target = null, targetScore = -Infinity;
    for (const foe of foes) {
      if (!canAttack(battle, enemy, foe)) continue;
      const s = attackScore(battle, enemy, foe);
      if (s > targetScore) { targetScore = s; target = foe; }
    }
    if (target) {
      spotScore += 1000 + targetScore;
      // Ranged fog keeps its distance instead of hugging the Vanguard.
      if (enemy.maxRange > 1 && dist(spot, target) === 1) spotScore -= 40;
    } else {
      const nearest = Math.min(...foes.map(f => dist(spot, f)));
      spotScore += -nearest * 10;
    }
    if (!best || spotScore > best.score) {
      best = { score: spotScore, moveTo: spot, target };
    }
  }
  enemy.x = home.x; enemy.y = home.y;
  const moveTo = best.moveTo && (best.moveTo.x !== home.x || best.moveTo.y !== home.y)
    ? best.moveTo : null;
  return { moveTo, target: best.target };
}

// Intent: who each enemy would strike right now, drawn as a dashed arrow
// and a "!" marker so positioning decisions are informed, never blind.
export function computeIntents(battle) {
  for (const enemy of living(battle, 'enemy')) {
    const { target } = chooseEnemyAction(battle, enemy);
    enemy.intent = target ? target.id : null;
  }
}

export { key };

// A plain-language read of an enemy's intent, for the battle log.
export function describeIntent(battle, enemy) {
  if (!enemy.intent) return enemy.name + ' is prowling';
  const target = battle.units.find(u => u.id === enemy.intent);
  return target ? enemy.name + ' hunts ' + target.name : enemy.name + ' is prowling';
}
