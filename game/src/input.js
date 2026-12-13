// input.js — mouse and keyboard, translated into game intents.
// Mouse: hover previews, click commits. Keyboard: arrows move a grid
// cursor, Enter commits, Tab cycles to the next keeper who can still
// act, Q arms the ability, Space ends the activation, Esc cancels.

import { TILE, BOARD_X, BOARD_Y, VIEW_W, VIEW_H } from './render-board.js';
import { BUTTONS } from './render-hud.js';
import { COLS, ROWS } from './terrain.js';

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    px: (event.clientX - rect.left) * (VIEW_W / rect.width),
    py: (event.clientY - rect.top) * (VIEW_H / rect.height),
  };
}

export function tileAtPoint(px, py) {
  const x = Math.floor((px - BOARD_X) / TILE);
  const y = Math.floor((py - BOARD_Y) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

export function buttonAtPoint(px, py) {
  return BUTTONS.find(b => px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) || null;
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('mousemove', (event) => {
    const { px, py } = canvasPoint(canvas, event);
    handlers.onHover(tileAtPoint(px, py), buttonAtPoint(px, py));
  });
  canvas.addEventListener('click', (event) => {
    const { px, py } = canvasPoint(canvas, event);
    const button = buttonAtPoint(px, py);
    if (button) { handlers.onButton(button.id); return; }
    const tile = tileAtPoint(px, py);
    if (tile) handlers.onTileClick(tile);
    else handlers.onOutsideClick();
  });
  window.addEventListener('keydown', (event) => {
    const k = event.key;
    if ([' ', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) {
      event.preventDefault();
    }
    handlers.onKey(k);
  });
}

export const KEY_DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
};

// Clamp a keyboard cursor inside the board.
export function clampCursor(cursor) {
  return {
    x: Math.max(0, Math.min(COLS - 1, cursor.x)),
    y: Math.max(0, Math.min(ROWS - 1, cursor.y)),
  };
}
