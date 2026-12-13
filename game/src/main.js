// main.js — Ashen Banner: five lantern-keepers hold the bridges and
// shrines of a fog-drowned road against the creatures that pour out of
// it. This file glues the parts together: battle state, the activation
// loop (your keepers and the fog interleaved by initiative), abilities,
// previews, and the render loop. Rules live in board/combat/turn-order/
// enemy-ai; drawing lives in render-board/render-hud.

import { MAPS, terrainAt } from './terrain.js';
import {
  createBattle, moveRange, attackTiles, canAttack, unitAt, living,
  checkEnd, logLine, key, dist, rangeBand,
} from './board.js';
import { previewAttack, resolveAttack, applyDamage, healUnit } from './combat.js';
import { buildOrder, activeUnit, startActivation, endRound } from './turn-order.js';
import { chooseEnemyAction, computeIntents } from './enemy-ai.js';
import { drawTerrain, drawOverlays, drawUnits, drawFloaters, VIEW_W, VIEW_H } from './render-board.js';
import { drawTopBar, drawPanel, drawHelpStrip, drawBanner, drawEndOverlay } from './render-hud.js';
import { attachInput, KEY_DIRS } from './input.js';
import { setupShot } from './shots.js';
import { sfx, toggleMute, isMuted } from './audio.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(location.search);
const rng = mulberry32(Number(params.get('seed')) || (Date.now() % 100000));
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  battle: null, hover: null, cursor: null, abilityMode: false,
  busy: false, endState: null, showIntents: true, phaseLabel: '',
  phaseLabelTone: null, carryScore: 0, shotMode: false,
};

function startMap(mapIndex, carryHp) {
  state.battle = createBattle(mapIndex, carryHp);
  state.battle.score = state.carryScore;
  state.endState = null;
  state.abilityMode = false;
  state.busy = false;
  buildOrder(state.battle, rng);
  logLine(state.battle, state.battle.map.name + ' — ' + state.battle.map.sub, 'info');
  logLine(state.battle, 'Defeat every fog creature. Blue = move, red = attack range.', 'info');
  showBanner(state.battle.map.name, state.battle.map.sub);
  beginActivation();
}

function showBanner(text, sub) {
  state.battle.banner = text;
  state.battle.bannerSub = sub || '';
  state.battle.bannerUntil = performance.now() + 2100;
}

function active() { return activeUnit(state.battle); }

// Tiles the active unit's ability can be aimed at right now.
function abilityTargets(unit) {
  const battle = state.battle;
  const tiles = [];
  if (unit.ability.target === 'adjacent-enemy') {
    for (const e of living(battle, 'enemy')) if (dist(unit, e) === 1) tiles.push({ x: e.x, y: e.y });
  } else if (unit.ability.target === 'tile') {
    for (const t of attackTiles(battle, unit)) tiles.push(t);
  } else if (unit.ability.target === 'ally') {
    for (const a of living(battle, 'player')) if (dist(unit, a) <= 3) tiles.push({ x: a.x, y: a.y });
  } else if (unit.ability.target === 'enemy-far') {
    for (const e of living(battle, 'enemy')) if (dist(unit, e) <= 4) tiles.push({ x: e.x, y: e.y });
  }
  return tiles;
}

// Area an area-ability would cover, centred on a tile.
function abilityArea(unit, cx, cy) {
  const cells = [];
  if (unit.kind === 'mage') {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) cells.push([cx + dx, cy + dy]);
  } else { // archer volley: a cross
    cells.push([cx, cy], [cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
  return cells.filter(([x, y]) => x >= 0 && y >= 0 && x < 12 && y < 9);
}

function buildView() {
  const battle = state.battle;
  const unit = active();
  const view = {
    active: unit, hover: state.hover, cursor: state.cursor,
    moveTiles: null, attackSet: null, abilitySet: null, path: null,
    showIntents: state.showIntents, phaseLabel: state.phaseLabel,
    phaseLabelTone: state.phaseLabelTone, preview: null, abilityPreview: null,
    previewTitle: 'ATTACK PREVIEW', hint: null, terrainTitle: 'TERRAIN',
    terrainNote: null, buttonsEnabled: false, abilityReady: false,
    abilityMode: state.abilityMode, muted: isMuted(),
  };
  const focus = state.hover || state.cursor;
  if (focus) {
    const tile = terrainAt(battle.map, focus.x, focus.y);
    const occ = unitAt(battle, focus.x, focus.y);
    view.terrainTitle = tile.name.toUpperCase();
    view.terrainNote = occ
      ? (occ.name === occ.title ? occ.name : occ.name + ' · ' + occ.title) + ' — HP ' + occ.hp + '/' + occ.maxHp +
        ', move ' + occ.move + ', dmg ' + occ.dmg[0] + '–' + occ.dmg[1] + '. ' + tile.note
      : tile.note;
  }
  if (!unit || state.endState) return view;
  const playerTurn = unit.team === 'player' && !state.busy;
  view.buttonsEnabled = playerTurn;
  view.abilityReady = playerTurn && unit.ability.cd === 0 && unit.ability.target !== 'none';

  if (unit.team === 'player' && !unit.moved && !state.abilityMode) {
    view.moveTiles = moveRange(battle, unit);
    if (focus && view.moveTiles.has(key(focus.x, focus.y))) {
      view.path = view.moveTiles.get(key(focus.x, focus.y)).path;
    }
  }
  if (state.abilityMode && unit.team === 'player') {
    const targets = abilityTargets(unit);
    view.abilitySet = new Set(targets.map(t => key(t.x, t.y)));
    view.previewTitle = 'ABILITY — ' + unit.ability.name.toUpperCase();
    if (focus && view.abilitySet.has(key(focus.x, focus.y))) {
      view.abilityPreview = describeAbility(unit, focus);
      if (unit.ability.target === 'tile') {
        view.abilitySet = new Set(abilityArea(unit, focus.x, focus.y).map(([x, y]) => key(x, y)));
      }
    } else {
      view.hint = unit.ability.desc + ' Click a highlighted target, Esc to cancel.';
    }
    return view;
  }
  if (unit.team === 'player') {
    view.attackSet = new Set(attackTiles(battle, unit).map(t => key(t.x, t.y)));
    const target = focus ? unitAt(battle, focus.x, focus.y) : null;
    if (target && target.team === 'enemy') {
      if (canAttack(battle, unit, target)) {
        const p = previewAttack(battle, unit, target);
        view.preview = {
          headline: unit.name + ' → ' + target.name + '  (HP ' + target.hp + ')',
          dmgLo: p.dmgLo, dmgHi: p.dmgHi, hit: p.hit, crit: p.crit,
          reasons: p.reasons, counter: p.counter, lethal: p.lethal,
          noCounter: !p.counter,
        };
      } else {
        const band = rangeBand(battle, unit);
        view.hint = target.name + ' is ' + dist(unit, target) + ' tiles away; ' + unit.name +
          ' strikes at range ' + band.min + '–' + band.max +
          (band.hillBonus ? ' (hill +1)' : '') + '. Move into the red brackets first.';
      }
    } else if (unit.moved) {
      view.hint = unit.name + ' has moved. Click a foe in the red brackets to attack, ' +
        'press Q for ' + unit.ability.name + ', or Space to end the turn.';
    }
  } else {
    view.hint = unit.name + ' is hunting. Red arrows show who each fog creature ' +
      'will strike — break line of sight, take forest cover, or kill it first.';
  }
  return view;
}

function describeAbility(unit, focus) {
  const battle = state.battle;
  const occ = unitAt(battle, focus.x, focus.y);
  if (unit.kind === 'mage' || unit.kind === 'archer') {
    const cells = abilityArea(unit, focus.x, focus.y);
    const foes = cells.map(([x, y]) => unitAt(battle, x, y))
      .filter(u => u && u.team === 'enemy');
    const dmg = unit.kind === 'mage' ? 8 : 7;
    return {
      headline: unit.ability.name + ' → ' + foes.length + (foes.length === 1 ? ' foe' : ' foes'),
      body: foes.length
        ? foes.map(f => f.name + ' (HP ' + f.hp + ')').join(', ') + ' — each takes ' + dmg +
          ' damage' + (unit.kind === 'mage' ? ' and Burn 3/turn for 2 rounds.' : '. No hit roll.')
        : 'No foe in the blast. Aim where the fog bunches up — a bridge, a doorway, a shrine.',
      footer: 'Click to unleash · Esc to cancel',
    };
  }
  if (unit.kind === 'cleric' && occ) {
    return {
      headline: 'Kindle → ' + occ.name + '  (HP ' + occ.hp + '/' + occ.maxHp + ')',
      body: 'Heal 11 HP and Bless: +15% hit for 2 rounds. Bless the Archer before ' +
        'a covered shot, or the Mage before a Nova turn.',
      footer: 'Click to kindle · Esc to cancel',
    };
  }
  if (unit.kind === 'scout' && occ) {
    return {
      headline: 'Mark Prey → ' + occ.name + '  (HP ' + occ.hp + ')',
      body: 'Every ally gets +15% hit and +35% damage against ' + occ.name +
        ' for 2 rounds. Mark first, then let Sella and Ivo cash it in.',
      footer: 'Click to mark · Esc to cancel',
    };
  }
  if (unit.kind === 'vanguard' && occ) {
    return {
      headline: 'Shield Push → ' + occ.name + '  (HP ' + occ.hp + ')',
      body: 'Shove ' + occ.name + ' one tile away — off the bridge, into an ember vent, ' +
        'or into a wall for +4 slam damage. 5 damage either way.',
      footer: 'Click to shove · Esc to cancel',
    };
  }
  return { headline: unit.ability.name, body: unit.ability.desc, footer: 'Esc to cancel' };
}

// ---- actions ----

function afterAction() {
  computeIntents(state.battle);
  const end = checkEnd(state.battle);
  if (end) { finishMap(end); return true; }
  return false;
}

function finishMap(end) {
  const battle = state.battle;
  if (end === 'won') {
    const hpBonus = living(battle, 'player').reduce((s, u) => s + u.hp, 0) * 5;
    const roundBonus = Math.max(0, 400 - battle.round * 25);
    battle.score += 250 + hpBonus + roundBonus;
    state.carryScore = battle.score;
    state.endState = battle.mapIndex >= MAPS.length - 1 ? 'won' : 'mapclear';
    logLine(battle, 'Map cleared! +250, +' + hpBonus + ' for standing keepers, +' + roundBonus + ' for speed', 'good');
    sfx.win();
  } else {
    state.endState = 'lost';
    sfx.lose();
  }
  state.busy = false;
}

function doMove(unit, node) {
  unit.x = node.x; unit.y = node.y;
  unit.moved = true;
  sfx.move();
  const tile = terrainAt(state.battle.map, node.x, node.y);
  logLine(state.battle, unit.name + ' moves to ' + tile.name.toLowerCase() +
    ' (' + node.cost + ' movement)', 'info');
  afterAction();
}

function doAttack(unit, target) {
  unit.acted = true;
  sfx[unit.maxRange > 1 ? 'bow' : 'hit']();
  const events = resolveAttack(state.battle, unit, target, rng);
  if (events.some(e => e.type === 'crit')) sfx.crit();
  if (events.some(e => e.type === 'miss')) sfx.miss();
  if (events.some(e => e.killed)) sfx.death();
  state.battle.shake = events.some(e => e.type === 'crit') ? 5 : 2;
  if (!afterAction()) setTimeout(endActivation, 520);
}

function doAbility(unit, focus) {
  const battle = state.battle;
  const occ = unitAt(battle, focus.x, focus.y);
  unit.acted = true;
  unit.ability.cd = unit.ability.maxCd;
  state.abilityMode = false;
  if (unit.kind === 'mage' || unit.kind === 'archer') {
    const dmg = unit.kind === 'mage' ? 8 : 7;
    sfx.nova();
    battle.shake = 6;
    const foes = abilityArea(unit, focus.x, focus.y)
      .map(([x, y]) => unitAt(battle, x, y))
      .filter(u => u && u.team === 'enemy');
    logLine(battle, unit.name + ' unleashes ' + unit.ability.name + ' on ' + foes.length + ' foe(s)', 'good');
    for (const foe of foes) {
      if (unit.kind === 'mage') foe.burn = Math.max(foe.burn, 2);
      applyDamage(battle, foe, dmg, unit.ability.name);
    }
  } else if (unit.kind === 'cleric' && occ) {
    sfx.heal();
    const healed = healUnit(battle, occ, 11);
    occ.bless = 2;
    logLine(battle, 'Mira kindles ' + occ.name + ': +' + healed + ' HP, Blessed +15% hit', 'good');
  } else if (unit.kind === 'scout' && occ) {
    sfx.mark();
    occ.marked = 2;
    battle.floaters.push({ x: occ.x, y: occ.y, text: 'MARKED', tone: 'miss', born: performance.now(), life: 1200 });
    logLine(battle, 'Fen marks ' + occ.name + ' — allies +15% hit, +35% damage', 'good');
  } else if (unit.kind === 'vanguard' && occ) {
    sfx.push();
    const dx = Math.sign(occ.x - unit.x), dy = Math.sign(occ.y - unit.y);
    const nx = occ.x + dx, ny = occ.y + dy;
    const dest = terrainAt(battle.map, nx, ny);
    applyDamage(battle, occ, 5, 'Shield Push');
    if (occ.alive) {
      if (isFinite(dest.moveCost) && !unitAt(battle, nx, ny)) {
        occ.x = nx; occ.y = ny;
        logLine(battle, 'Bram shoves ' + occ.name + ' onto ' + dest.name.toLowerCase(), 'good');
      } else {
        applyDamage(battle, occ, 4, 'the wall slam');
        logLine(battle, occ.name + ' slams into the obstacle: +4 damage', 'good');
      }
    }
  }
  if (!afterAction()) setTimeout(endActivation, 520);
}

function endActivation() {
  if (state.endState) return;
  state.battle.turnIdx++;
  state.abilityMode = false;
  if (!active()) {
    endRound(state.battle, rng);
    showBanner('ROUND ' + state.battle.round, 'Initiative rolled anew — check the turn order');
  }
  beginActivation();
}

function beginActivation() {
  if (state.endState) return;
  const unit = active();
  if (!unit) { endRound(state.battle, rng); beginActivation(); return; }
  computeIntents(state.battle);
  const died = startActivation(state.battle, unit);
  if (afterAction()) return;
  if (died) { setTimeout(endActivation, 420); return; }
  if (unit.team === 'player') {
    state.busy = false;
    state.phaseLabel = 'YOUR MOVE — ' + unit.name;
    state.phaseLabelTone = null;
    state.cursor = { x: unit.x, y: unit.y };
    sfx.turn();
  } else {
    state.busy = true;
    state.phaseLabel = 'ENEMY TURN — ' + unit.name;
    state.phaseLabelTone = '#ff8a7a';
    sfx.enemyTurn();
    setTimeout(() => enemyAct(unit), state.shotMode ? 60000 : 780);
  }
}

function enemyAct(unit) {
  if (state.endState || !unit.alive) { endActivation(); return; }
  const { moveTo, target } = chooseEnemyAction(state.battle, unit);
  if (moveTo) {
    unit.x = moveTo.x; unit.y = moveTo.y; unit.moved = true;
    sfx.move();
  }
  computeIntents(state.battle);
  if (target && target.alive && canAttack(state.battle, unit, target)) {
    setTimeout(() => {
      const events = resolveAttack(state.battle, unit, target, rng);
      if (events.some(e => e.type === 'miss')) sfx.miss(); else sfx.hit();
      state.battle.shake = 3;
      if (!afterAction()) setTimeout(endActivation, 560);
    }, 420);
  } else {
    logLine(state.battle, unit.name + ' prowls closer, seeking a keeper', 'info');
    setTimeout(endActivation, 420);
  }
}

// ---- input handling ----

function onTileClick(tile) {
  if (state.endState) { advanceFromEnd(); return; }
  const unit = active();
  if (!unit || unit.team !== 'player' || state.busy) return;
  state.cursor = tile;
  const occ = unitAt(state.battle, tile.x, tile.y);
  if (state.abilityMode) {
    const targets = abilityTargets(unit);
    if (targets.some(t => t.x === tile.x && t.y === tile.y)) { doAbility(unit, tile); return; }
    state.abilityMode = false;
    return;
  }
  if (occ && occ.team === 'enemy' && canAttack(state.battle, unit, occ)) {
    doAttack(unit, occ);
    return;
  }
  if (!unit.moved) {
    const reach = moveRange(state.battle, unit);
    const node = reach.get(key(tile.x, tile.y));
    if (node) { doMove(unit, node); return; }
  }
  sfx.select();
}

function onButton(id) {
  if (state.endState) { advanceFromEnd(); return; }
  const unit = active();
  if (!unit || unit.team !== 'player' || state.busy) return;
  if (id === 'end') { logLine(state.battle, unit.name + ' holds position', 'info'); endActivation(); }
  if (id === 'ability' && unit.ability.cd === 0) {
    state.abilityMode = !state.abilityMode;
    sfx.select();
  }
}

function advanceFromEnd() {
  if (state.endState === 'mapclear') {
    const carry = state.battle.units.filter(u => u.team === 'player')
      .map(u => u.alive ? Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.3)) : Math.round(u.maxHp / 2));
    startMap(state.battle.mapIndex + 1, carry);
  } else {
    state.carryScore = 0;
    startMap(0);
  }
}

function onKey(k) {
  if (k === 'm' || k === 'M') { toggleMute(); return; }
  if (state.endState) {
    if (k === 'Enter' || k === ' ') advanceFromEnd();
    return;
  }
  const unit = active();
  if (KEY_DIRS[k]) {
    const [dx, dy] = KEY_DIRS[k];
    const c = state.cursor || { x: unit ? unit.x : 0, y: unit ? unit.y : 0 };
    state.cursor = {
      x: Math.max(0, Math.min(11, c.x + dx)),
      y: Math.max(0, Math.min(8, c.y + dy)),
    };
    state.hover = state.cursor;
    return;
  }
  if (!unit || unit.team !== 'player' || state.busy) return;
  if (k === 'Enter' && state.cursor) onTileClick(state.cursor);
  else if (k === ' ') { logLine(state.battle, unit.name + ' holds position', 'info'); endActivation(); }
  else if ((k === 'q' || k === 'Q') && unit.ability.cd === 0) {
    state.abilityMode = !state.abilityMode;
    sfx.select();
  } else if (k === 'Escape') state.abilityMode = false;
  else if (k === 'Tab') {
    const keepers = living(state.battle, 'player');
    const cur = state.cursor ? keepers.findIndex(u => u.x === state.cursor.x && u.y === state.cursor.y) : -1;
    const next = keepers[(cur + 1) % keepers.length];
    state.cursor = { x: next.x, y: next.y };
    state.hover = state.cursor;
  } else if (k >= '1' && k <= '5') {
    const keepers = state.battle.units.filter(u => u.team === 'player');
    const u = keepers[Number(k) - 1];
    if (u && u.alive) { state.cursor = { x: u.x, y: u.y }; state.hover = state.cursor; }
  } else if (k === 'r' || k === 'R') {
    state.carryScore = state.battle.mapIndex === 0 ? 0 : state.carryScore;
    startMap(state.battle.mapIndex);
  }
}

// ---- render loop ----

function endOverlayView() {
  const battle = state.battle;
  if (state.endState === 'won') {
    return {
      endTitle: 'THE LANTERN HOLDS', endTone: '#ffd94d',
      endSub: 'Dawn breaks over the spire road. The fog is gone — for now.',
      endLines: living(battle, 'player').map(u => u.name + ' the ' + u.title + ' stands at ' + u.hp + ' HP'),
      endPrompt: 'Press Enter to play the campaign again',
    };
  }
  if (state.endState === 'mapclear') {
    return {
      endTitle: 'MAP CLEARED', endTone: '#8dff9a',
      endSub: battle.map.name + ' is safe. The keepers rest (+30% HP) and walk on.',
      endLines: ['Next: ' + MAPS[battle.mapIndex + 1].name + ' — ' + MAPS[battle.mapIndex + 1].sub],
      endPrompt: 'Press Enter for the next map',
    };
  }
  return {
    endTitle: 'THE LANTERN FALLS', endTone: '#ff8a7a',
    endSub: 'The fog takes ' + battle.map.name + '. The road goes dark.',
    endLines: ['Tip: forest cover cuts ranged hit by 30%. Mark the brute, bless the archer, hold the bridge.'],
    endPrompt: 'Press Enter to try the campaign again',
  };
}

function frame(time) {
  const battle = state.battle;
  ctx.fillStyle = '#14161f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  if (battle.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * battle.shake, (Math.random() - 0.5) * battle.shake);
    battle.shake *= 0.82;
  }
  const view = buildView();
  drawTerrain(ctx, battle, time);
  drawOverlays(ctx, battle, view, time);
  drawUnits(ctx, battle, view, time);
  drawFloaters(ctx, battle, time);
  ctx.restore();
  drawTopBar(ctx, battle, view);
  drawPanel(ctx, battle, view);
  drawHelpStrip(ctx, view);
  drawBanner(ctx, battle, time);
  if (state.endState) drawEndOverlay(ctx, battle, endOverlayView());
  requestAnimationFrame(frame);
}

// ---- boot ----

attachInput(canvas, {
  onHover(tile) { state.hover = tile; },
  onTileClick,
  onButton,
  onOutsideClick() { if (state.endState) advanceFromEnd(); },
  onKey,
});

const shot = params.get('shot') ? setupShot(params.get('shot')) : null;
if (shot) {
  document.body.classList.add('shot');
  state.shotMode = true;
  state.battle = shot.battle;
  state.hover = shot.hover;
  state.cursor = shot.hover;
  state.abilityMode = shot.abilityMode;
  state.showIntents = shot.showIntents;
  state.endState = shot.endState;
  state.phaseLabel = shot.phaseLabel;
  state.phaseLabelTone = shot.phaseLabelTone || null;
  state.busy = shot.phaseLabel.startsWith('ENEMY');
  computeIntents(state.battle);
} else {
  startMap(0);
}
requestAnimationFrame(frame);
