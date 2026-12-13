// board.js — battle state, movement ranges (Dijkstra over terrain costs),
// attack ranges, line of sight, and the win/lose check. Pure logic:
// no DOM, no canvas, so the same code can be unit-tested headlessly.

import { COLS, ROWS, MAPS, terrainAt, tileChar } from './terrain.js';
import { PLAYER_CLASSES, ENEMY_KINDS, makeUnit, resetUnitIds } from './units.js';

export function createBattle(mapIndex, carryHp) {
  resetUnitIds();
  const map = MAPS[mapIndex];
  const units = [];
  PLAYER_CLASSES.forEach((spec, i) => {
    const [x, y] = map.playerSpawns[i];
    const u = makeUnit(spec, 'player', x, y);
    if (carryHp && carryHp[i] != null) u.hp = Math.max(1, Math.min(u.maxHp, carryHp[i]));
    units.push(u);
  });
  for (const [kind, x, y] of map.enemySpawns) {
    units.push(makeUnit(ENEMY_KINDS[kind], 'enemy', x, y));
  }
  return {
    mapIndex, map, units, round: 1, order: [], turnIdx: 0,
    phase: 'player', log: [], floaters: [], projectiles: [],
    score: 0, kills: 0, banner: null, bannerUntil: 0, shake: 0,
  };
}

export const key = (x, y) => x + ',' + y;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function unitAt(battle, x, y) {
  return battle.units.find(u => u.alive && u.x === x && u.y === y) || null;
}

export function living(battle, team) {
  return battle.units.filter(u => u.alive && u.team === team);
}

// Effective weapon reach: a ranged unit on a hill shoots one tile farther.
export function rangeBand(battle, unit) {
  const hill = terrainAt(battle.map, unit.x, unit.y).highGround;
  const bonus = hill && unit.maxRange > 1 ? 1 : 0;
  return { min: unit.minRange, max: unit.maxRange + bonus, hillBonus: bonus };
}

// Dijkstra from the unit's tile. Occupied tiles block passage entirely —
// holding the bridge with one body really does stop the fog.
export function moveRange(battle, unit) {
  const best = new Map();
  const start = key(unit.x, unit.y);
  best.set(start, { x: unit.x, y: unit.y, cost: 0, path: [[unit.x, unit.y]] });
  const queue = [best.get(start)];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBounds(nx, ny)) continue;
      const step = terrainAt(battle.map, nx, ny).moveCost;
      if (!isFinite(step)) continue;
      const occ = unitAt(battle, nx, ny);
      if (occ && occ !== unit) continue;
      const cost = cur.cost + step;
      if (cost > unit.move) continue;
      const k = key(nx, ny);
      if (!best.has(k) || cost < best.get(k).cost) {
        const node = { x: nx, y: ny, cost, path: cur.path.concat([[nx, ny]]) };
        best.set(k, node);
        queue.push(node);
      }
    }
  }
  best.delete(start);
  return best;
}

// Tiles the unit could attack from where it stands (range band + sight).
export function attackTiles(battle, unit) {
  const band = rangeBand(battle, unit);
  const tiles = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
    if (d < band.min || d > band.max) continue;
    if (d > 1 && !hasLineOfSight(battle, unit.x, unit.y, x, y)) continue;
    tiles.push({ x, y });
  }
  return tiles;
}

export function canAttack(battle, attacker, defender) {
  const band = rangeBand(battle, attacker);
  const d = dist(attacker, defender);
  if (d < band.min || d > band.max) return false;
  if (d > 1 && !hasLineOfSight(battle, attacker.x, attacker.y, defender.x, defender.y)) return false;
  return true;
}

// Bresenham line; forest and rock block sight, but the target's own tile
// never blocks (standing in a forest gives cover, not invisibility).
export function hasLineOfSight(battle, x0, y0, x1, y1) {
  let dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (let guard = 0; guard < 64; guard++) {
    if (x === x1 && y === y1) return true;
    if (!(x === x0 && y === y0) && terrainAt(battle.map, x, y).blocksSight) return false;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
  return true;
}

export function checkEnd(battle) {
  if (living(battle, 'enemy').length === 0) return 'won';
  if (living(battle, 'player').length === 0) return 'lost';
  return null;
}

export function logLine(battle, text, tone) {
  battle.log.push({ text, tone: tone || 'info' });
  if (battle.log.length > 40) battle.log.shift();
}

export { tileChar };

// Threat summary for the panel: how many fog creatures can reach a tile
// next activation. Positioning is a decision, so the cost is visible.
export function threatCount(battle, x, y) {
  let count = 0;
  for (const enemy of living(battle, 'enemy')) {
    const reach = moveRange(battle, enemy);
    const spots = [{ x: enemy.x, y: enemy.y }, ...reach.values()];
    const canHit = spots.some(spot => {
      const d = Math.abs(spot.x - x) + Math.abs(spot.y - y);
      return d >= enemy.minRange && d <= enemy.maxRange;
    });
    if (canHit) count++;
  }
  return count;
}
