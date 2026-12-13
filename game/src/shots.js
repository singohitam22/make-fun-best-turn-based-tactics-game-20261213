// shots.js — deterministic mid-battle scenes for screenshots, reached
// with ?shot=cover|ability|enemy|win&seed=1. Each scene is a real battle
// state (same units, terrain and rules), posed at the moment that best
// shows the game: a previewed shot from high ground into forest cover,
// an area ability about to land, the fog's telegraphed intents, and the
// victory screen after the last lantern holds.

import { createBattle, logLine } from './board.js';
import { computeIntents } from './enemy-ai.js';

function place(battle, name, x, y, hp) {
  const u = battle.units.find(unit => unit.name === name);
  u.x = x; u.y = y;
  if (hp != null) u.hp = hp;
  return u;
}

function setOrder(battle, names) {
  const ids = names.map(name => battle.units.find(u => u.name === name).id);
  const rest = battle.units.filter(u => u.alive && !ids.includes(u.id)).map(u => u.id);
  battle.order = ids.concat(rest);
  battle.turnIdx = 0;
}

function midBattle() {
  const battle = createBattle(0);
  battle.round = 4;
  battle.score = 350;
  battle.kills = 2;
  // Keepers: Sella on the cinder hill, Bram holding the bridge mouth.
  place(battle, 'Sella', 2, 3, 19);
  place(battle, 'Bram', 6, 4, 27);
  place(battle, 'Fen', 5, 5, 18).bless = 2;
  place(battle, 'Mira', 3, 5, 25);
  place(battle, 'Ivo', 4, 6, 16);
  // Fog: a husk in the charwood, the marked brute at the bridge's far end.
  const husks = battle.units.filter(u => u.kind === 'husk');
  const spitters = battle.units.filter(u => u.kind === 'spitter');
  husks[0].x = 4; husks[0].y = 2; husks[0].hp = 15; husks[0].name = 'Fog Husk';
  husks[1].x = 9; husks[1].y = 3; husks[1].hp = 24;
  husks[2].x = 9; husks[2].y = 7; husks[2].hp = 11;
  const brute = place(battle, 'Fog Brute', 8, 4, 31);
  brute.marked = 2;
  spitters[0].x = 9; spitters[0].y = 6; spitters[0].hp = 18;
  spitters[1].x = 10; spitters[1].y = 2; spitters[1].hp = 13;
  place(battle, 'Pale Wraith', 8, 1, 17);
  logLine(battle, 'Fen marks the Fog Brute — +35% damage on it', 'good');
  logLine(battle, 'Mira blesses Fen: +15% hit for 2 rounds', 'good');
  logLine(battle, 'Sella MISSes Fog Husk — forest cover -30%', 'bad');
  logLine(battle, 'Bram holds the bridge: Fog Brute cannot pass', 'info');
  logLine(battle, 'Round 4 — Sella shoots from high ground', 'info');
  return battle;
}

export function setupShot(name) {
  if (name === 'cover') {
    const battle = midBattle();
    setOrder(battle, ['Sella', 'Pale Wraith', 'Fen', 'Mira', 'Fog Husk',
      'Bram', 'Gloam Spitter', 'Ivo', 'Fog Brute']);
    const husk = battle.units.find(u => u.x === 4 && u.y === 2);
    battle.floaters.push({ x: 4, y: 2, text: 'MISS', tone: 'miss', born: performance.now() - 150, life: 60000 });
    return { battle, hover: { x: husk.x, y: husk.y }, abilityMode: false,
             showIntents: false, endState: null, phaseLabel: 'YOUR MOVE — Sella' };
  }
  if (name === 'ability') {
    const battle = midBattle();
    place(battle, 'Ivo', 5, 4, 16);
    place(battle, 'Fen', 5, 6, 18);
    const husks = battle.units.filter(u => u.kind === 'husk');
    husks[1].x = 9; husks[1].y = 5; husks[1].hp = 20;
    battle.round = 5;
    battle.score = 550;
    setOrder(battle, ['Ivo', 'Fog Brute', 'Sella', 'Fen', 'Mira', 'Bram']);
    logLine(battle, 'The fog bunches at the bridge — Ivo smiles', 'good');
    return { battle, hover: { x: 8, y: 4 }, abilityMode: true,
             showIntents: false, endState: null, phaseLabel: 'YOUR MOVE — Ivo' };
  }
  if (name === 'enemy') {
    const battle = midBattle();
    setOrder(battle, ['Fog Brute', 'Sella', 'Pale Wraith', 'Fen', 'Bram', 'Mira', 'Ivo']);
    computeIntents(battle);
    battle.banner = 'THE FOG MOVES';
    battle.bannerSub = 'Red arrows show who each creature will strike';
    battle.bannerUntil = performance.now() + 60000;
    logLine(battle, 'Fog Brute lumbers toward Bram on the bridge', 'bad');
    return { battle, hover: { x: 6, y: 4 }, abilityMode: false,
             showIntents: true, endState: null, phaseLabel: 'ENEMY TURN — Fog Brute',
             phaseLabelTone: '#ff8a7a' };
  }
  if (name === 'win') {
    const battle = createBattle(2);
    battle.round = 7;
    battle.score = 1850;
    battle.kills = 8;
    for (const u of battle.units) if (u.team === 'enemy') { u.alive = false; u.hp = 0; }
    place(battle, 'Bram', 6, 4, 22);
    place(battle, 'Sella', 5, 3, 14);
    place(battle, 'Ivo', 5, 5, 9);
    place(battle, 'Mira', 4, 4, 18);
    place(battle, 'Fen', 7, 4, 12);
    setOrder(battle, ['Fen', 'Sella', 'Mira', 'Bram', 'Ivo']);
    logLine(battle, 'The last brute dissolves into morning mist', 'good');
    return { battle, hover: null, abilityMode: false, showIntents: false,
             endState: 'won', phaseLabel: 'VICTORY' };
  }
  return null;
}

export const SHOT_NAMES = ['cover', 'ability', 'enemy', 'win'];
