// units.js — the five lantern-keepers and the fog creatures they fight.
// Every class has its own silhouette, range band and one cooldown ability
// designed to combine: the Scout marks, the Cleric blesses, then the
// Archer or Mage cashes the bonus in.

export const PLAYER_CLASSES = [
  {
    kind: 'vanguard', name: 'Bram', title: 'Vanguard', glyph: 'V',
    hp: 42, move: 4, minRange: 1, maxRange: 1, dmg: [9, 13], hit: 88,
    crit: 10, speed: 6, color: '#e8b34b',
    ability: { name: 'Shield Push', maxCd: 2, target: 'adjacent-enemy',
      desc: 'Shove an adjacent foe 1 tile (into a wall: +4 slam damage).' },
  },
  {
    kind: 'archer', name: 'Sella', title: 'Archer', glyph: 'A',
    hp: 27, move: 4, minRange: 2, maxRange: 3, dmg: [8, 11], hit: 82,
    crit: 15, speed: 9, color: '#7fd069',
    ability: { name: 'Ember Volley', maxCd: 3, target: 'tile',
      desc: 'Rain arrows on a cross of tiles: 7 damage to every foe there.' },
  },
  {
    kind: 'mage', name: 'Ivo', title: 'Pyre Mage', glyph: 'M',
    hp: 25, move: 3, minRange: 2, maxRange: 3, dmg: [9, 12], hit: 80,
    crit: 12, speed: 7, color: '#ff7a59',
    ability: { name: 'Ember Nova', maxCd: 3, target: 'tile',
      desc: 'Explode a 3x3 area: 8 damage and Burn (3/turn) to every foe.' },
  },
  {
    kind: 'cleric', name: 'Mira', title: 'Lantern Cleric', glyph: 'C',
    hp: 29, move: 4, minRange: 1, maxRange: 2, dmg: [5, 8], hit: 85,
    crit: 5, speed: 8, color: '#ffd97a',
    ability: { name: 'Kindle', maxCd: 2, target: 'ally',
      desc: 'Heal an ally 11 HP and Bless them: +15% hit for 2 rounds.' },
  },
  {
    kind: 'scout', name: 'Fen', title: 'Scout', glyph: 'S',
    hp: 29, move: 6, minRange: 1, maxRange: 2, dmg: [6, 10], hit: 90,
    crit: 18, speed: 12, color: '#6fd3e7',
    ability: { name: 'Mark Prey', maxCd: 2, target: 'enemy-far',
      desc: 'Mark a foe within 4: allies get +15% hit and +35% damage on it.' },
  },
];

export const ENEMY_KINDS = {
  husk: {
    kind: 'husk', name: 'Fog Husk', glyph: 'H',
    hp: 22, move: 4, minRange: 1, maxRange: 1, dmg: [6, 9], hit: 80,
    crit: 8, speed: 6, color: '#9b8fd4',
    ability: { name: 'Claw', maxCd: 0, target: 'none', desc: 'It only claws.' },
  },
  spitter: {
    kind: 'spitter', name: 'Gloam Spitter', glyph: 'G',
    hp: 18, move: 3, minRange: 2, maxRange: 3, dmg: [6, 9], hit: 78,
    crit: 10, speed: 7, color: '#c86dd7',
    ability: { name: 'Spit', maxCd: 0, target: 'none', desc: 'Lobs gloam from range.' },
  },
  wraith: {
    kind: 'wraith', name: 'Pale Wraith', glyph: 'W',
    hp: 17, move: 6, minRange: 1, maxRange: 1, dmg: [8, 12], hit: 85,
    crit: 20, speed: 13, color: '#cfd8ff',
    ability: { name: 'Rend', maxCd: 0, target: 'none', desc: 'Fast and fragile.' },
  },
  brute: {
    kind: 'brute', name: 'Fog Brute', glyph: 'B',
    hp: 42, move: 3, minRange: 1, maxRange: 1, dmg: [10, 14], hit: 75,
    crit: 10, speed: 4, color: '#8a6ff0',
    ability: { name: 'Slam', maxCd: 0, target: 'none', desc: 'A wall of fog and fists.' },
  },
};

let nextId = 1;

export function makeUnit(spec, team, x, y) {
  return {
    id: nextId++, kind: spec.kind, name: spec.name, title: spec.title || spec.name,
    glyph: spec.glyph, team, x, y,
    hp: spec.hp, maxHp: spec.hp, move: spec.move,
    minRange: spec.minRange, maxRange: spec.maxRange,
    dmg: spec.dmg.slice(), hit: spec.hit, crit: spec.crit, speed: spec.speed,
    color: spec.color,
    ability: { name: spec.ability.name, maxCd: spec.ability.maxCd,
               target: spec.ability.target, desc: spec.ability.desc, cd: 0 },
    moved: false, acted: false, alive: true,
    burn: 0, bless: 0, marked: 0, intent: null, flash: 0,
  };
}

export function resetUnitIds() { nextId = 1; }

// One-line roster summary used by the victory screen and the README.
export function rosterSummary() {
  return PLAYER_CLASSES.map(c => c.name + ' the ' + c.title).join(', ');
}
