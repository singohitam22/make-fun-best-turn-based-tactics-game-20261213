// terrain.js — the three maps of Ashen Banner and what each tile does.
// Terrain is the plan-changer: forest cover hides you, hills extend a
// ranged unit's reach, the river forces everyone over one bridge, and
// ember tiles burn whoever ends a turn standing on them.

export const COLS = 12;
export const ROWS = 9;

// One entry per tile character used in the map rows below.
//   moveCost  movement points to enter (Infinity = impassable)
//   cover     hit-chance penalty for ranged attacks against a unit here
//   blocksSight  ranged line of sight cannot pass through this tile
export const TERRAIN = {
  '.': { name: 'Ashen plain', moveCost: 1, cover: 0, blocksSight: false,
         note: 'Open ground. No cover, no bonus.' },
  'f': { name: 'Charwood forest', moveCost: 2, cover: 30, blocksSight: true,
         note: 'Cover: ranged attacks against you suffer -30% hit. Costs 2 to enter.' },
  'h': { name: 'Cinder hill', moveCost: 2, cover: 0, blocksSight: false, highGround: true,
         note: 'High ground: +1 range, +10% hit, +2 damage. Costs 2 to enter.' },
  'w': { name: 'Fog river', moveCost: Infinity, cover: 0, blocksSight: false,
         note: 'Impassable. The bridge is the only way across.' },
  'b': { name: 'Lantern bridge', moveCost: 1, cover: 0, blocksSight: false,
         note: 'The chokepoint. Whoever holds the bridge holds the map.' },
  'e': { name: 'Ember vent', moveCost: 1, cover: 0, blocksSight: false, hazard: 4,
         note: 'Hazard: 4 damage at the start of your activation.' },
  'r': { name: 'Basalt rock', moveCost: Infinity, cover: 0, blocksSight: true,
         note: 'Impassable and blocks ranged line of sight.' },
  'l': { name: 'Wayshrine', moveCost: 1, cover: 0, blocksSight: false, shrine: true,
         note: 'Restores 4 HP and +10% hit while you stand here.' },
};

// Maps are read row by row; spawns are [x, y] grid coordinates.
export const MAPS = [
  {
    name: 'Map 1 · Ember Ford',
    sub: 'Hold the lantern bridge against the fog',
    rows: [
      '..f...ww..f.',
      '.f..h.ww.h..',
      '....f.ww..f.',
      '..h...ww....',
      '......bb..e.',
      '.f....ww..h.',
      '...e..ww.f..',
      '..h.f.ww....',
      '.l....ww..f.',
    ],
    playerSpawns: [[1, 4], [2, 2], [1, 6], [0, 3], [3, 5]],
    enemySpawns: [
      ['husk', 9, 4], ['husk', 10, 3], ['spitter', 10, 6],
      ['wraith', 8, 1], ['husk', 9, 7], ['brute', 11, 4],
      ['spitter', 11, 2],
    ],
  },
  {
    name: 'Map 2 · Fog Hollow',
    sub: 'Ember vents and charwood — cover or burn',
    rows: [
      '.f...r....f.',
      '...ff...e...',
      '.h..f..r..h.',
      '....ee......',
      '..f..ll..f..',
      '......ee....',
      '.r..f....r..',
      '...e...ff...',
      '.f....h...l.',
    ],
    playerSpawns: [[1, 4], [2, 6], [1, 2], [0, 5], [3, 4]],
    enemySpawns: [
      ['husk', 9, 4], ['wraith', 10, 2], ['spitter', 11, 5],
      ['brute', 10, 4], ['husk', 8, 7], ['wraith', 9, 1],
      ['spitter', 11, 7],
    ],
  },
  {
    name: 'Map 3 · The Last Lantern',
    sub: 'The fog takes the spire road — make it pay',
    rows: [
      '..h..ww..h..',
      '.f...ww...f.',
      '....rwwr....',
      '..e..ww..e..',
      '.f...bb...f.',
      '....rwwr....',
      '.h...ww...h.',
      '..f..ww..f..',
      '.l...ww...l.',
    ],
    playerSpawns: [[1, 4], [2, 2], [1, 6], [0, 4], [3, 3]],
    enemySpawns: [
      ['brute', 9, 4], ['husk', 10, 3], ['husk', 10, 5],
      ['spitter', 11, 2], ['spitter', 11, 6], ['wraith', 8, 1],
      ['wraith', 8, 7], ['brute', 11, 4],
    ],
  },
];

export function tileChar(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return 'r';
  return map.rows[y][x];
}

export function terrainAt(map, x, y) {
  return TERRAIN[tileChar(map, x, y)];
}

// Legend rows for the help panel, in the order a new player meets them.
export const TERRAIN_LEGEND = [
  ['f', 'Charwood forest — cover, -30% ranged hit'],
  ['h', 'Cinder hill — high ground, +1 range'],
  ['b', 'Lantern bridge — the chokepoint'],
  ['e', 'Ember vent — hazard, 4 damage a turn'],
  ['l', 'Wayshrine — heals 4 HP a turn'],
  ['w', 'Fog river — impassable'],
  ['r', 'Basalt rock — blocks sight'],
];
