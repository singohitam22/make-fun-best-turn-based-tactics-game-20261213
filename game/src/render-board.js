// render-board.js — draws the battlefield: terrain with readable icons
// (charwood trees, cinder hills, the fog river and its bridge, ember
// vents, wayshrines), movement and attack overlays that never hide the
// board, intent arrows, and each class's distinct silhouette.

import { COLS, ROWS, tileChar } from './terrain.js';
import { key, living } from './board.js';

export const TILE = 72;
export const BOARD_X = 24;
export const BOARD_Y = 112;
export const VIEW_W = 1280;
export const VIEW_H = 800;

export const tileCenter = (x, y) => ({
  px: BOARD_X + x * TILE + TILE / 2,
  py: BOARD_Y + y * TILE + TILE / 2,
});

// Deterministic per-tile decoration so the board never shimmers.
function tileSeed(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

const TILE_FILL = {
  '.': ['#3a3f4a', '#343945'], 'f': ['#274435', '#223c2f'],
  'h': ['#5a4a38', '#53422f'], 'w': ['#274b63', '#22445c'],
  'b': ['#6e5636', '#654e2f'], 'e': ['#4a2c22', '#43261d'],
  'r': ['#3d3d46', '#36363f'], 'l': ['#4a4430', '#423d2a'],
};

function drawTree(ctx, px, py, s, tone) {
  ctx.fillStyle = tone;
  for (let i = 0; i < 3; i++) {
    const w = s * (1 - i * 0.24), yy = py - i * s * 0.42;
    ctx.beginPath();
    ctx.moveTo(px, yy - s * 0.62);
    ctx.lineTo(px - w / 2, yy);
    ctx.lineTo(px + w / 2, yy);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#2c1f14';
  ctx.fillRect(px - 2, py, 4, s * 0.3);
}

function drawTerrainTile(ctx, battle, x, y, time) {
  const ch = tileChar(battle.map, x, y);
  const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
  const fills = TILE_FILL[ch] || TILE_FILL['.'];
  ctx.fillStyle = fills[(x + y) % 2];
  ctx.fillRect(px, py, TILE, TILE);
  const r = tileSeed(x, y);

  if (ch === '.') {
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.ellipse(px + 14 + r * 44, py + 16 + r * 40, 7, 3, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (ch === 'f') {
    drawTree(ctx, px + 22, py + 46, 30, '#1d5c3a');
    drawTree(ctx, px + 48, py + 52, 36, '#256f45');
    drawTree(ctx, px + 36, py + 34, 24, '#2c8452');
  } else if (ch === 'h') {
    ctx.strokeStyle = 'rgba(255,214,150,0.5)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(px + TILE / 2, py + TILE + 6, 16 + i * 13, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd696';
    ctx.beginPath();
    ctx.moveTo(px + 36, py + 12); ctx.lineTo(px + 44, py + 24); ctx.lineTo(px + 28, py + 24);
    ctx.closePath(); ctx.fill();
  } else if (ch === 'w') {
    ctx.strokeStyle = 'rgba(160,220,255,0.55)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 20 + Math.sin(time / 700 + x + i) * 2;
      ctx.beginPath();
      for (let wx = 0; wx <= TILE; wx += 8) {
        const yy = wy + Math.sin((wx + x * TILE) / 14) * 2.5;
        if (wx === 0) ctx.moveTo(px + wx, yy); else ctx.lineTo(px + wx, yy);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(220,235,255,0.10)';
    ctx.fillRect(px, py, TILE, 12);
  } else if (ch === 'b') {
    ctx.fillStyle = '#7d6238';
    ctx.fillRect(px, py + 8, TILE, TILE - 16);
    ctx.strokeStyle = 'rgba(40,26,12,0.65)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath(); ctx.moveTo(px + i * (TILE / 5), py + 8);
      ctx.lineTo(px + i * (TILE / 5), py + TILE - 8); ctx.stroke();
    }
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(px + 8, py + 10, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + TILE - 8, py + TILE - 10, 4, 0, Math.PI * 2); ctx.fill();
  } else if (ch === 'e') {
    const glow = 0.55 + Math.sin(time / 260 + x * 2 + y) * 0.25;
    ctx.strokeStyle = 'rgba(255,110,50,' + glow + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px + 10, py + 52); ctx.lineTo(px + 28, py + 34);
    ctx.lineTo(px + 40, py + 44); ctx.lineTo(px + 60, py + 20);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,160,60,' + glow + ')';
    ctx.beginPath(); ctx.arc(px + 40, py + 44, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 24, py + 24, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (ch === 'r') {
    ctx.fillStyle = '#55555f';
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 58); ctx.lineTo(px + 24, py + 22);
    ctx.lineTo(px + 44, py + 12); ctx.lineTo(px + 60, py + 34);
    ctx.lineTo(px + 62, py + 58); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6a6a76';
    ctx.beginPath();
    ctx.moveTo(px + 24, py + 22); ctx.lineTo(px + 44, py + 12);
    ctx.lineTo(px + 48, py + 34); ctx.lineTo(px + 30, py + 40);
    ctx.closePath(); ctx.fill();
  } else if (ch === 'l') {
    ctx.strokeStyle = 'rgba(255,217,122,0.8)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(px + 36, py + 38, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(px + 36, py + 32, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(px + 34, py + 38, 4, 14);
  }
}

export function drawTerrain(ctx, battle, time) {
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, battle, x, y, time);
  ctx.strokeStyle = 'rgba(10,12,18,0.55)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X + x * TILE, BOARD_Y);
    ctx.lineTo(BOARD_X + x * TILE, BOARD_Y + ROWS * TILE);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(BOARD_X, BOARD_Y + y * TILE);
    ctx.lineTo(BOARD_X + COLS * TILE, BOARD_Y + y * TILE);
    ctx.stroke();
  }
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 3;
  ctx.strokeRect(BOARD_X - 1.5, BOARD_Y - 1.5, COLS * TILE + 3, ROWS * TILE + 3);
}

// ---- overlays: movement, attack range, ability area, intent arrows ----

export function drawOverlays(ctx, battle, view, time) {
  const pulse = 0.16 + Math.sin(time / 300) * 0.05;
  if (view.moveTiles) {
    for (const node of view.moveTiles.values()) {
      const px = BOARD_X + node.x * TILE, py = BOARD_Y + node.y * TILE;
      ctx.fillStyle = 'rgba(80,160,255,' + pulse + ')';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(120,190,255,0.75)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
    }
  }
  if (view.attackSet) {
    for (const k of view.attackSet) {
      const [x, y] = k.split(',').map(Number);
      const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
      ctx.strokeStyle = 'rgba(255,84,84,0.95)';
      ctx.lineWidth = 3;
      const c = 14; // corner brackets: range reads without hiding the tile
      ctx.beginPath();
      ctx.moveTo(px + 3, py + 3 + c); ctx.lineTo(px + 3, py + 3); ctx.lineTo(px + 3 + c, py + 3);
      ctx.moveTo(px + TILE - 3 - c, py + 3); ctx.lineTo(px + TILE - 3, py + 3); ctx.lineTo(px + TILE - 3, py + 3 + c);
      ctx.moveTo(px + TILE - 3, py + TILE - 3 - c); ctx.lineTo(px + TILE - 3, py + TILE - 3); ctx.lineTo(px + TILE - 3 - c, py + TILE - 3);
      ctx.moveTo(px + 3 + c, py + TILE - 3); ctx.lineTo(px + 3, py + TILE - 3); ctx.lineTo(px + 3, py + TILE - 3 - c);
      ctx.stroke();
    }
  }
  if (view.abilitySet) {
    for (const k of view.abilitySet) {
      const [x, y] = k.split(',').map(Number);
      const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
      ctx.fillStyle = 'rgba(255,150,50,0.34)';
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = '#ffb347';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 2.5, py + 2.5, TILE - 5, TILE - 5);
    }
  }
  if (view.path && view.path.length > 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 4;
    ctx.setLineDash([2, 9]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    view.path.forEach(([x, y], i) => {
      const c = tileCenter(x, y);
      if (i === 0) ctx.moveTo(c.px, c.py); else ctx.lineTo(c.px, c.py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (view.showIntents) {
    for (const enemy of living(battle, 'enemy')) {
      if (!enemy.intent) continue;
      const target = battle.units.find(u => u.id === enemy.intent && u.alive);
      if (!target) continue;
      const a = tileCenter(enemy.x, enemy.y), b = tileCenter(target.x, target.y);
      ctx.strokeStyle = 'rgba(255,90,90,0.5)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
      ctx.setLineDash([]);
      const ang = Math.atan2(b.py - a.py, b.px - a.px);
      ctx.fillStyle = 'rgba(255,90,90,0.8)';
      ctx.beginPath();
      ctx.moveTo(b.px - Math.cos(ang) * 26, b.py - Math.sin(ang) * 26);
      ctx.lineTo(b.px - Math.cos(ang - 0.45) * 40, b.py - Math.sin(ang - 0.45) * 40);
      ctx.lineTo(b.px - Math.cos(ang + 0.45) * 40, b.py - Math.sin(ang + 0.45) * 40);
      ctx.closePath(); ctx.fill();
    }
  }
  if (view.hover) {
    const px = BOARD_X + view.hover.x * TILE, py = BOARD_Y + view.hover.y * TILE;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(px + 1.5, py + 1.5, TILE - 3, TILE - 3);
  }
  if (view.cursor) {
    const px = BOARD_X + view.cursor.x * TILE, py = BOARD_Y + view.cursor.y * TILE;
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 6]);
    ctx.strokeRect(px + 4.5, py + 4.5, TILE - 9, TILE - 9);
    ctx.setLineDash([]);
  }
}

// ---- unit silhouettes: each class reads at a glance, even shrunk ----

function bodyBase(ctx, u, cx, cy, s) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.52, s * 0.42, s * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = u.team === 'player' ? '#8fd0ff' : '#ff7a7a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.52, s * 0.44, s * 0.15, 0, 0, Math.PI * 2); ctx.stroke();
}

function head(ctx, cx, cy, r, skin) {
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
}

const SILHOUETTES = {
  vanguard(ctx, u, cx, cy, s) {
    ctx.fillStyle = '#8a6a2f';
    ctx.beginPath(); // tower shield
    ctx.moveTo(cx - s * 0.34, cy - s * 0.28); ctx.lineTo(cx + s * 0.05, cy - s * 0.28);
    ctx.lineTo(cx + s * 0.05, cy + s * 0.22); ctx.lineTo(cx - s * 0.15, cy + s * 0.46);
    ctx.lineTo(cx - s * 0.34, cy + s * 0.22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 3; ctx.stroke();
    head(ctx, cx + s * 0.08, cy - s * 0.42, s * 0.17, '#e8c39a');
    ctx.fillStyle = '#c9ccd6'; // helm crest
    ctx.fillRect(cx - s * 0.02, cy - s * 0.66, s * 0.2, s * 0.12);
    ctx.strokeStyle = '#e8ecf4'; ctx.lineWidth = 4; // sword
    ctx.beginPath(); ctx.moveTo(cx + s * 0.22, cy + s * 0.1);
    ctx.lineTo(cx + s * 0.46, cy - s * 0.34); ctx.stroke();
  },
  archer(ctx, u, cx, cy, s) {
    ctx.fillStyle = '#2f6b3a';
    ctx.beginPath(); // cloak
    ctx.moveTo(cx, cy - s * 0.3); ctx.lineTo(cx + s * 0.3, cy + s * 0.48);
    ctx.lineTo(cx - s * 0.3, cy + s * 0.48); ctx.closePath(); ctx.fill();
    head(ctx, cx, cy - s * 0.42, s * 0.16, '#e8c39a');
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4; // bow arc
    ctx.beginPath(); ctx.arc(cx + s * 0.3, cy - s * 0.05, s * 0.4, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#f2ead8'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.3 + Math.cos(-1.25) * s * 0.4, cy - s * 0.05 + Math.sin(-1.25) * s * 0.4);
    ctx.lineTo(cx + s * 0.3 + Math.cos(1.25) * s * 0.4, cy - s * 0.05 + Math.sin(1.25) * s * 0.4);
    ctx.stroke();
  },
  mage(ctx, u, cx, cy, s) {
    ctx.fillStyle = '#7a3324';
    ctx.beginPath(); // robe
    ctx.moveTo(cx, cy - s * 0.26); ctx.lineTo(cx + s * 0.34, cy + s * 0.48);
    ctx.lineTo(cx - s * 0.34, cy + s * 0.48); ctx.closePath(); ctx.fill();
    head(ctx, cx, cy - s * 0.38, s * 0.15, '#d9a877');
    ctx.fillStyle = '#4a2c5a'; // pointed hat
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.3, cy - s * 0.44); ctx.lineTo(cx + s * 0.08, cy - s * 0.86);
    ctx.lineTo(cx + s * 0.3, cy - s * 0.44); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 4; // staff
    ctx.beginPath(); ctx.moveTo(cx + s * 0.34, cy + s * 0.46);
    ctx.lineTo(cx + s * 0.4, cy - s * 0.4); ctx.stroke();
    ctx.fillStyle = '#ffb347';
    ctx.beginPath(); ctx.arc(cx + s * 0.4, cy - s * 0.48, s * 0.13, 0, Math.PI * 2); ctx.fill();
  },
  cleric(ctx, u, cx, cy, s) {
    ctx.fillStyle = '#e8e0c8';
    ctx.beginPath(); // white robe
    ctx.moveTo(cx, cy - s * 0.28); ctx.lineTo(cx + s * 0.3, cy + s * 0.48);
    ctx.lineTo(cx - s * 0.3, cy + s * 0.48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9a45c';
    ctx.fillRect(cx - s * 0.3, cy + s * 0.3, s * 0.6, s * 0.08);
    head(ctx, cx, cy - s * 0.42, s * 0.16, '#f0cfa8');
    ctx.strokeStyle = '#8a6a2f'; ctx.lineWidth = 3; // lantern pole
    ctx.beginPath(); ctx.moveTo(cx + s * 0.3, cy + s * 0.4);
    ctx.lineTo(cx + s * 0.34, cy - s * 0.52); ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(cx + s * 0.34, cy - s * 0.6, s * 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,122,0.55)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx + s * 0.34, cy - s * 0.6, s * 0.24, 0, Math.PI * 2); ctx.stroke();
  },
  scout(ctx, u, cx, cy, s) {
    ctx.fillStyle = '#24566b';
    ctx.beginPath(); // hooded cloak, leaning forward
    ctx.moveTo(cx + s * 0.12, cy - s * 0.34); ctx.lineTo(cx + s * 0.36, cy + s * 0.46);
    ctx.lineTo(cx - s * 0.34, cy + s * 0.46); ctx.lineTo(cx - s * 0.2, cy - s * 0.1);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#173c4c'; // hood
    ctx.beginPath(); ctx.arc(cx + s * 0.1, cy - s * 0.4, s * 0.21, 0, Math.PI * 2); ctx.fill();
    head(ctx, cx + s * 0.14, cy - s * 0.38, s * 0.12, '#e8c39a');
    ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 3.5; // dagger
    ctx.beginPath(); ctx.moveTo(cx + s * 0.3, cy + s * 0.16);
    ctx.lineTo(cx + s * 0.52, cy - s * 0.02); ctx.stroke();
  },
  husk(ctx, u, cx, cy, s) {
    ctx.fillStyle = 'rgba(120,105,180,0.92)';
    ctx.beginPath(); // hunched blob with claw arms
    ctx.ellipse(cx, cy + s * 0.05, s * 0.34, s * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,75,150,0.95)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - s * 0.3, cy); ctx.lineTo(cx - s * 0.52, cy + s * 0.34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + s * 0.3, cy); ctx.lineTo(cx + s * 0.52, cy + s * 0.34); ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(cx - s * 0.12, cy - s * 0.18, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.12, cy - s * 0.18, 3.4, 0, Math.PI * 2); ctx.fill();
  },
  spitter(ctx, u, cx, cy, s) {
    ctx.fillStyle = 'rgba(150,80,170,0.92)';
    ctx.beginPath(); // round body, big throat sac
    ctx.ellipse(cx, cy + s * 0.14, s * 0.3, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(220,140,235,0.95)';
    ctx.beginPath(); ctx.arc(cx - s * 0.05, cy - s * 0.28, s * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2c1430';
    ctx.beginPath(); ctx.ellipse(cx - s * 0.2, cy - s * 0.3, s * 0.09, s * 0.06, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(cx + s * 0.14, cy - s * 0.38, 3.2, 0, Math.PI * 2); ctx.fill();
  },
  wraith(ctx, u, cx, cy, s) {
    ctx.fillStyle = 'rgba(205,216,255,0.88)';
    ctx.beginPath(); // wispy sheet, tattered hem
    ctx.moveTo(cx, cy - s * 0.62);
    ctx.quadraticCurveTo(cx + s * 0.36, cy - s * 0.3, cx + s * 0.3, cy + s * 0.2);
    ctx.lineTo(cx + s * 0.16, cy + s * 0.44); ctx.lineTo(cx + s * 0.04, cy + s * 0.26);
    ctx.lineTo(cx - s * 0.08, cy + s * 0.48); ctx.lineTo(cx - s * 0.2, cy + s * 0.28);
    ctx.lineTo(cx - s * 0.32, cy + s * 0.42);
    ctx.quadraticCurveTo(cx - s * 0.36, cy - s * 0.3, cx, cy - s * 0.62);
    ctx.fill();
    ctx.fillStyle = '#1c2340';
    ctx.beginPath(); ctx.ellipse(cx - s * 0.11, cy - s * 0.34, 3.6, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + s * 0.11, cy - s * 0.34, 3.6, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.14, 4, 7, 0, 0, Math.PI * 2); ctx.fill();
  },
  brute(ctx, u, cx, cy, s) {
    ctx.fillStyle = 'rgba(105,80,190,0.96)';
    ctx.beginPath(); // huge shoulders
    ctx.ellipse(cx, cy + s * 0.08, s * 0.46, s * 0.44, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(80,58,150,0.96)';
    ctx.beginPath(); ctx.arc(cx - s * 0.42, cy + s * 0.3, s * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.42, cy + s * 0.3, s * 0.18, 0, Math.PI * 2); ctx.fill();
    head(ctx, cx, cy - s * 0.34, s * 0.17, '#7a63c8');
    ctx.fillStyle = '#ffd97a'; // horns
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.16, cy - s * 0.44); ctx.lineTo(cx - s * 0.34, cy - s * 0.66);
    ctx.lineTo(cx - s * 0.06, cy - s * 0.5); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + s * 0.16, cy - s * 0.44); ctx.lineTo(cx + s * 0.34, cy - s * 0.66);
    ctx.lineTo(cx + s * 0.06, cy - s * 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffdf6b';
    ctx.beginPath(); ctx.arc(cx - s * 0.07, cy - s * 0.36, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.07, cy - s * 0.36, 3, 0, Math.PI * 2); ctx.fill();
  },
};

export function drawUnits(ctx, battle, view, time) {
  const sorted = battle.units.filter(u => u.alive).sort((a, b) => a.y - b.y);
  for (const u of sorted) {
    const { px, py } = tileCenter(u.x, u.y);
    const bob = Math.sin(time / 480 + u.id * 1.7) * 1.6;
    const cx = px, cy = py + 4 + bob;
    if (view.active && u.id === view.active.id) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, py + TILE * 0.34, 30, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd94d'; // bouncing marker over the active unit
      const my = py - TILE / 2 + 6 + Math.sin(time / 220) * 3;
      ctx.beginPath();
      ctx.moveTo(cx - 9, my); ctx.lineTo(cx + 9, my); ctx.lineTo(cx, my + 12);
      ctx.closePath(); ctx.fill();
    }
    bodyBase(ctx, u, cx, py + 2, TILE * 0.86);
    (SILHOUETTES[u.kind] || SILHOUETTES.husk)(ctx, u, cx, cy, TILE * 0.86);
    if (u.flash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + (u.flash * 0.55) + ')';
      ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fill();
      u.flash = Math.max(0, u.flash - 0.06);
    }
    // status pips
    const pips = [];
    if (u.marked > 0) pips.push(['◎', '#ff5e5e']);
    if (u.burn > 0) pips.push(['♨', '#ffb347']);
    if (u.bless > 0) pips.push(['✦', '#ffd97a']);
    pips.forEach(([glyph, color], i) => {
      ctx.fillStyle = 'rgba(16,18,26,0.9)';
      ctx.beginPath(); ctx.arc(px - 26 + i * 18, py - 26, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color;
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(glyph, px - 26 + i * 18, py - 21.5);
    });
    if (u.team === 'enemy' && u.intent && view.showIntents) {
      ctx.fillStyle = '#ff5e5e';
      ctx.font = 'bold 19px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', px + 27, py - 18);
    }
    // HP bar + number
    const bw = 52, bx = px - bw / 2, by = py + TILE / 2 - 13;
    ctx.fillStyle = 'rgba(10,12,18,0.85)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 9);
    ctx.fillStyle = u.team === 'player' ? '#7fd069' : '#ff6b5e';
    if (u.hp / u.maxHp <= 0.35) ctx.fillStyle = '#ffb347';
    ctx.fillRect(bx, by, bw * Math.max(0, u.hp / u.maxHp), 7);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(u.hp + '', px, by + 7);
    ctx.textAlign = 'left';
  }
}

export function drawFloaters(ctx, battle, time) {
  battle.floaters = battle.floaters.filter(f => time - f.born < f.life);
  for (const f of battle.floaters) {
    const t = (time - f.born) / f.life;
    const { px, py } = tileCenter(f.x, f.y);
    ctx.globalAlpha = 1 - t * t;
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10,12,18,0.9)';
    const yy = py - 30 - t * 34;
    ctx.strokeText(f.text, px, yy);
    ctx.fillStyle = f.tone === 'heal' ? '#8dff9a'
      : f.tone === 'miss' ? '#cfd8ff'
      : f.tone === 'hurt-player' ? '#ff8a7a' : '#ffd94d';
    ctx.fillText(f.text, px, yy);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
}

export { key };
