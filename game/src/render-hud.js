// render-hud.js — everything around the board: the title and score, the
// turn-order bar (who acts next, friend or fog), the right-hand panel
// with the active unit card, the big attack preview, terrain notes, the
// battle log, and the win/lose overlays.

import { TILE, BOARD_X, BOARD_Y, VIEW_W } from './render-board.js';
import { upcoming } from './turn-order.js';
import { living } from './board.js';

export const PANEL_X = 904;
export const PANEL_W = VIEW_W - PANEL_X - 24;
export const BUTTONS = [
  { id: 'ability', x: PANEL_X, y: 668, w: 168, h: 42, label: 'ABILITY  [Q]' },
  { id: 'end', x: PANEL_X + 180, y: 668, w: 172, h: 42, label: 'END TURN  [Space]' },
];

const INK = '#f2ead8';
const DIM = '#b8b2a4';
const GOLD = '#e8b34b';

export function panelBox(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(22,24,34,0.94)';
  ctx.strokeStyle = 'rgba(201,164,92,0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 14, y + 22);
  }
}

export function drawTopBar(ctx, battle, view) {
  ctx.fillStyle = '#14161f';
  ctx.fillRect(0, 0, VIEW_W, 104);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('ASHEN BANNER', 24, 38);
  ctx.fillStyle = INK;
  ctx.font = '15px Georgia, serif';
  ctx.fillText(battle.map.name + ' — ' + battle.map.sub, 24, 62);
  ctx.fillStyle = DIM;
  ctx.font = '14px Georgia, serif';
  const foes = living(battle, 'enemy').length;
  ctx.fillText('Round ' + battle.round + '   ·   Score ' + battle.score +
    '   ·   Fog left: ' + foes + '   ·   Keepers standing: ' +
    living(battle, 'player').length + '/5', 24, 86);

  // Turn order: next activations left to right, active one ringed in gold.
  const chips = upcoming(battle, 13);
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('TURN ORDER →', VIEW_W - 24, 26);
  const chipW = 52, startX = VIEW_W - 24 - chips.length * (chipW + 6) + 6;
  chips.forEach((u, i) => {
    const x = startX + i * (chipW + 6), y = 36;
    ctx.fillStyle = u.team === 'player' ? '#26344a' : '#3a2b4d';
    ctx.strokeStyle = i === 0 ? GOLD : (u.team === 'player' ? '#6fa8dc' : '#9b8fd4');
    ctx.lineWidth = i === 0 ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, chipW, 56, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = u.color;
    ctx.beginPath(); ctx.arc(x + chipW / 2, y + 20, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14161f';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(u.glyph, x + chipW / 2, y + 26);
    ctx.fillStyle = INK;
    ctx.font = '11px Georgia, serif';
    ctx.fillText(u.name.split(' ').pop().slice(0, 8), x + chipW / 2, y + 46);
    ctx.fillStyle = '#10131c';
    ctx.fillRect(x + 6, y + 50, chipW - 12, 4);
    ctx.fillStyle = u.hp / u.maxHp > 0.35 ? '#7fd069' : '#ff6b5e';
    ctx.fillRect(x + 6, y + 50, (chipW - 12) * Math.max(0, u.hp / u.maxHp), 4);
  });
  ctx.textAlign = 'left';
  if (view.phaseLabel) {
    ctx.fillStyle = view.phaseLabelTone || GOLD;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(view.phaseLabel, 288, 38);
  }
}

// ---- right-hand panel ----

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy + lineH;
}

export function drawPanel(ctx, battle, view) {
  const x = PANEL_X, w = PANEL_W;
  const active = view.active;

  // Active unit card
  panelBox(ctx, x, BOARD_Y, w, 118, active && active.team === 'player' ? 'YOUR MOVE' : 'FOG MOVES');
  if (active) {
    ctx.fillStyle = active.color;
    ctx.beginPath(); ctx.arc(x + 36, BOARD_Y + 58, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14161f';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(active.glyph, x + 36, BOARD_Y + 66);
    ctx.textAlign = 'left';
    ctx.fillStyle = INK;
    ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(active.name === active.title ? active.name : active.name + ' · ' + active.title, x + 68, BOARD_Y + 50);
    ctx.font = '14px Georgia, serif';
    ctx.fillStyle = DIM;
    const range = active.minRange === active.maxRange
      ? 'rng ' + active.maxRange
      : 'rng ' + active.minRange + '–' + active.maxRange;
    ctx.fillText('HP ' + active.hp + '/' + active.maxHp + '  mv ' + active.move +
      '  ' + range + '  dmg ' + active.dmg[0] + '–' + active.dmg[1] +
      '  hit ' + active.hit + '%', x + 68, BOARD_Y + 74);
    ctx.fillStyle = active.ability.cd > 0 ? DIM : GOLD;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText('✦ ' + active.ability.name +
      (active.ability.cd > 0 ? '  (ready in ' + active.ability.cd + ')' : '  [Q] ready'),
      x + 16, BOARD_Y + 100);
  }

  // Attack / ability preview — the commit decision, big and readable
  const py = BOARD_Y + 128;
  panelBox(ctx, x, py, w, 196, view.previewTitle || 'ATTACK PREVIEW');
  if (view.preview) {
    const p = view.preview;
    ctx.fillStyle = INK;
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(p.headline, x + 16, py + 50);
    ctx.font = 'bold 30px Georgia, serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('DMG ' + p.dmgLo + '–' + p.dmgHi, x + 16, py + 90);
    ctx.fillStyle = p.hit >= 75 ? '#8dff9a' : p.hit >= 55 ? '#ffd94d' : '#ff8a7a';
    ctx.fillText('HIT ' + p.hit + '%', x + 196, py + 90);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = DIM;
    ctx.fillText('crit ' + p.crit + '% (×1.5)' + (p.lethal ? '   ☠ LETHAL' : ''), x + 16, py + 116);
    let ry = py + 140;
    ctx.font = '15px Georgia, serif';
    for (const r of p.reasons.slice(0, 3)) {
      ctx.fillStyle = r.good ? '#8dff9a' : '#ff8a7a';
      ctx.fillText((r.good ? '▲ ' : '▼ ') + r.text, x + 16, ry);
      ry += 20;
    }
    if (p.counter) {
      ctx.fillStyle = '#ffb347';
      ctx.fillText('⚔ Counter: ' + p.counter.dmgLo + '–' + p.counter.dmgHi +
        ' dmg at ' + p.counter.hit + '%', x + 16, py + 182);
    } else if (p.noCounter) {
      ctx.fillStyle = '#8dff9a';
      ctx.fillText('✓ No counterattack possible', x + 16, py + 182);
    }
  } else if (view.abilityPreview) {
    const a = view.abilityPreview;
    ctx.fillStyle = INK;
    ctx.font = 'bold 19px Georgia, serif';
    ctx.fillText(a.headline, x + 16, py + 50);
    ctx.font = '16px Georgia, serif';
    ctx.fillStyle = DIM;
    wrapText(ctx, a.body, x + 16, py + 82, w - 32, 22);
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(a.footer, x + 16, py + 182);
  } else {
    ctx.fillStyle = DIM;
    ctx.font = '16px Georgia, serif';
    wrapText(ctx, view.hint || 'Blue tiles: move. Red brackets: attack range. Hover a foe to preview damage and hit chance before you commit.',
      x + 16, py + 56, w - 32, 23);
  }

  // Terrain / hovered unit note
  const ty = py + 206;
  panelBox(ctx, x, ty, w, 90, view.terrainTitle || 'TERRAIN');
  ctx.fillStyle = DIM;
  ctx.font = '14px Georgia, serif';
  wrapText(ctx, view.terrainNote || 'Forest = cover. Hill = high ground. Bridge = chokepoint. Ember vent = hazard. Wayshrine = heal.',
    x + 16, ty + 44, w - 32, 18);

  // Battle log: every hit and every explained miss
  const ly = ty + 98;
  panelBox(ctx, x, ly, w, 116, 'BATTLE LOG');
  ctx.font = '14px Georgia, serif';
  const lines = battle.log.slice(-5);
  lines.forEach((line, i) => {
    ctx.fillStyle = line.tone === 'good' ? '#8dff9a'
      : line.tone === 'bad' ? '#ff8a7a' : DIM;
    const text = line.text.length > 46 ? line.text.slice(0, 45) + '…' : line.text;
    ctx.fillText(text, x + 16, ly + 42 + i * 17);
  });

  // Buttons
  for (const b of BUTTONS) {
    const enabled = view.buttonsEnabled && (b.id === 'end' || view.abilityReady);
    const armed = b.id === 'ability' && view.abilityMode;
    ctx.fillStyle = armed ? '#8a5a1d' : enabled ? '#2c3550' : '#1d2029';
    ctx.strokeStyle = enabled ? GOLD : 'rgba(201,164,92,0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = enabled ? INK : DIM;
    ctx.font = 'bold 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 27);
    ctx.textAlign = 'left';
  }
}

export function drawHelpStrip(ctx, view) {
  ctx.fillStyle = '#14161f';
  ctx.fillRect(0, 768, VIEW_W, 32);
  ctx.fillStyle = DIM;
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Click a blue tile to move · click a foe in red brackets to attack · Q ability · Space end turn · ' +
    'Arrows + Enter keyboard cursor · Tab next keeper · Esc cancel · M mute · R restart map', 24, 789);
  if (view.muted) {
    ctx.fillStyle = '#ff8a7a';
    ctx.textAlign = 'right';
    ctx.fillText('MUTED', VIEW_W - 24, 789);
    ctx.textAlign = 'left';
  }
}

export function drawBanner(ctx, battle, time) {
  if (!battle.banner || time > battle.bannerUntil) return;
  const remain = battle.bannerUntil - time;
  ctx.globalAlpha = Math.min(1, remain / 350);
  ctx.fillStyle = 'rgba(12,13,20,0.78)';
  const bw = 560, bx = BOARD_X + (12 * TILE - bw) / 2, by = BOARD_Y + 250;
  ctx.beginPath(); ctx.roundRect(bx, by, bw, 92, 14); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(battle.banner, bx + bw / 2, by + 44);
  if (battle.bannerSub) {
    ctx.fillStyle = INK;
    ctx.font = '17px Georgia, serif';
    ctx.fillText(battle.bannerSub, bx + bw / 2, by + 72);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

export function drawEndOverlay(ctx, battle, view) {
  ctx.fillStyle = 'rgba(10,11,17,0.56)';
  ctx.fillRect(BOARD_X, BOARD_Y, 12 * TILE, 9 * TILE);
  const cx = BOARD_X + 6 * TILE, cy = BOARD_Y + 4.5 * TILE;
  ctx.textAlign = 'center';
  ctx.fillStyle = view.endTone || GOLD;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText(view.endTitle, cx, cy - 70);
  ctx.fillStyle = INK;
  ctx.font = '20px Georgia, serif';
  ctx.fillText(view.endSub, cx, cy - 30);
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('Score ' + battle.score + '   ·   Kills ' + battle.kills +
    '   ·   Rounds ' + battle.round, cx, cy + 16);
  ctx.fillStyle = DIM;
  ctx.font = '17px Georgia, serif';
  view.endLines.forEach((line, i) => ctx.fillText(line, cx, cy + 56 + i * 26));
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(view.endPrompt, cx, cy + 56 + view.endLines.length * 26 + 18);
  ctx.textAlign = 'left';
}

export { INK, DIM, GOLD };
