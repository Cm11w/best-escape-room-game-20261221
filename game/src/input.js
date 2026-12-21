// REDLIGHT input: hit-testing and keyboard mapping. Mouse clicks hotspots/buttons,
// keyboard drives the keypad, light modes, hint and panel close.

import { HOTSPOTS } from './data.js';

export function hotspotAt(x, y) {
  // Smallest matching hotspot wins, so the UV wall strip beats the door behind it.
  const hits = HOTSPOTS.filter((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h);
  hits.sort((a, b) => a.w * a.h - b.w * b.h);
  return hits[0] ?? null;
}
export function buttonAt(buttons, x, y) {
  return buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) ?? null;
}
export function canvasPoint(event, canvas, logicalW, logicalH) {
  const r = canvas.getBoundingClientRect();
  return { x: (event.clientX - r.left) * (logicalW / r.width), y: (event.clientY - r.top) * (logicalH / r.height) };
}
// Returns an intent string the main loop executes: digit:N, light, hint, close, enter, clear.
export function keyboardIntent(key, panel) {
  if (key === 'Escape') return 'close';
  if (key === 'l' || key === 'L') return 'light';
  if (key === 'h' || key === 'H') return 'hint';
  if (panel === 'keypad') {
    if (/^[0-9]$/.test(key)) return `digit:${key}`;
    if (key === 'Enter') return 'enter';
    if (key === 'Backspace') return 'clear';
  }
  return null;
}
