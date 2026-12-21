// REDLIGHT hud: objective banner, inventory bar, light/hint controls and close-up panels.
// Panels sit over the room (edges stay visible) so context is never lost. Buttons are data:
// panelButtons() is the single source both the drawing and the click handling read.

import { BATHS, CHAIN_SYMBOLS, F_STOPS, ITEMS, LIGHT_MODES, NEGATIVES, SUBTITLE, TITLE, lockCombinations } from './data.js';
import { endingGrade, hintAvailable, objective } from './engine.js';
import { W } from './render.js';

function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function box(c, x, y, w, h, fill, stroke) { rect(c, x, y, w, h, fill); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.strokeRect(x, y, w, h); } }
function text(c, s, x, y, size, color, align = 'left', weight = '700') {
  c.fillStyle = color; c.font = `${weight} ${size}px system-ui, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}

export function hudButtons(state, now) {
  const buttons = [];
  LIGHT_MODES.forEach((mode, i) => {
    const locked = (mode.id === 'uv' && !state.unlockedLights.includes('uv')) || (mode.id === 'dark' && state.panel !== 'develop');
    buttons.push({ id: `light:${mode.id}`, x: 856 + i * 104, y: 8, w: 98, h: 34, label: `${mode.id.toUpperCase()}${locked ? ' 🔒' : ''}`, active: state.light === mode.id });
  });
  buttons.push({ id: 'hint', x: 756, y: 8, w: 94, h: 34, label: hintAvailable(state, now) ? 'HINT ●' : 'HINT …', active: hintAvailable(state, now) });
  return buttons;
}

export function panelButtons(state) {
  const b = [];
  const add = (id, x, y, w, h, label, active = false) => b.push({ id, x, y, w, h, label, active });
  if (!state.panel) return b;
  add('close', 968, 118, 92, 36, 'CLOSE ✕');
  if (state.panel === 'aperture') {
    F_STOPS.forEach((s, i) => add(`fstop:${s}`, 330 + (i % 4) * 150, 300 + Math.floor(i / 4) * 84, 134, 68, `f/${s}`, state.dialStop === s));
    add('aperture-set', 480, 500, 320, 62, `SET f/${state.dialStop ?? '2.8'}  (${state.apertureSet.length}/3)`);
  }
  if (state.panel === 'negatives') {
    NEGATIVES.forEach((n, i) => add(`negative:${n.id}`, 268 + (i % 4) * 196, 196 + Math.floor(i / 4) * 62, 186, 52,
      `${n.frame}. ${n.id} · ${n.edge}`, state.negative === n.id));
  }
  if (state.panel === 'develop') {
    BATHS.forEach((bath, i) => add(`bath:${bath.id}`, 300 + i * 240, 300, 220, 96,
      `${bath.name}${state.bathOrder.includes(bath.id) ? ' · step ' + (state.bathOrder.indexOf(bath.id) + 1) : ''}`));
    add('bath-clear', 300, 416, 220, 52, 'RESET ORDER');
    add('timer-cycle', 540, 416, 220, 52, `TIMER: ${state.timer}s ↻`);
    add('lights-out', 780, 416, 220, 52, state.light === 'dark' ? 'SAFELIGHT ON' : 'LIGHTS OUT (dark)');
    add('develop-go', 420, 500, 440, 68, `DEVELOP PRINT  (paper: ${state.paper})`);
  }
  if (state.panel === 'keypad') {
    for (let i = 1; i <= 9; i++) add(`digit:${i}`, 500 + ((i - 1) % 3) * 104, 300 + Math.floor((i - 1) / 3) * 84, 92, 72, String(i));
    add('digit:0', 604, 552, 92, 60, '0');
    add('keypad-clear', 500, 552, 92, 60, 'CLR');
    add('keypad-enter', 708, 552, 92, 60, 'ENTER');
  }
  if (state.panel === 'chain') {
    state.chainDials.forEach((sym, i) => add(`chain:${i}`, 380 + i * 190, 320, 170, 110, `${sym} ↻`));
    add('door-try', 440, 500, 400, 68, state.inventory.includes('brassKey') ? '⚿ TURN BRASS KEY' : 'NO KEY YET');
  }
  if (state.panel === 'ending') add('restart', 520, 520, 240, 60, 'PLAY AGAIN');
  return b;
}

export function inventorySlots(state) {
  return state.inventory.map((item, i) => ({ item, x: 24 + i * 196, y: 716, w: 186, h: 68 }));
}

export function drawHud(c, state, now) {
  // Top banner: title, counts, objective, message.
  box(c, 0, 0, W, 78, 'rgba(10,8,6,.92)', '#ff5a36');
  text(c, TITLE, 18, 22, 21, '#ffd9c4', 'left', '900');
  text(c, `${SUBTITLE} · ${lockCombinations().toLocaleString('en-US')} lock combinations`, 18, 48, 13, '#e0a184');
  text(c, objective(state), 18, 68, 14, '#fff', 'left', '900');
  for (const btn of hudButtons(state, now)) {
    box(c, btn.x, btn.y, btn.w, btn.h, btn.active ? '#ff5a36' : '#241c16', '#e0a184');
    text(c, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2, 13, btn.active ? '#140c08' : '#ffd9c4', 'center', '900');
  }
  const elapsed = Math.floor((((state.finishedAt ?? now) - state.startedAt)) / 1000);
  text(c, `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`, 1216, 60, 16, '#ffd9c4', 'center', '900');
  // Message strip above the inventory.
  box(c, 0, 688, W, 24, 'rgba(10,8,6,.88)');
  text(c, state.message, 640, 700, 15, '#ffe9d8', 'center', '800');
  // Inventory bar.
  box(c, 0, 712, W, 88, 'rgba(12,9,7,.95)', '#5c3a2c');
  text(c, 'INVENTORY', 24, 726, 11, '#e0a184', 'left', '900');
  if (!state.inventory.length) text(c, 'empty — click the room: contact sheet, cabinet, trays, safe, door', 24, 758, 15, '#cbbfa4');
  for (const slot of inventorySlots(state)) {
    const item = ITEMS[slot.item];
    box(c, slot.x, slot.y + 18, slot.w, slot.h - 22, state.selectedItem === slot.item ? '#5c2418' : '#241c16', '#ff5a36');
    text(c, item.glyph, slot.x + 26, slot.y + 42, 24, '#ffb59a', 'center', '900');
    text(c, slot.item === 'paper' ? `${item.name} ×${state.paper}` : item.name, slot.x + 48, slot.y + 42, 12.5, '#ffe9d8', 'left', '800');
  }
  text(c, 'click room · L light · H hint (after 45s stall) · Esc close', 1256, 726, 12, '#e0a184', 'right');
}

const PANEL_TITLES = {
  aperture: 'LOCK 1 · APERTURE DIAL CABINET — set the circled f-stops in order',
  negatives: 'CONTACT SHEET · 24 NEGATIVES — load the frame that shows the safe',
  develop: 'DEVELOP · chart bath order, timer from the negative edge',
  keypad: 'LOCK 2 · SAFE KEYPAD — the print is mirrored; un-flip it',
  chain: 'LOCK 3 · CHAIN DIALS — UV ink beside the door gives the order',
  ending: 'ESCAPED — the print developed, the door opened',
};

export function drawPanel(c, state) {
  if (!state.panel) return;
  rect(c, 0, 78, W, 610, 'rgba(5,4,3,.55)'); // room still visible at the edges
  const age = state.panelOpenedAt ? Math.min(1, (state.tick - state.panelOpenedAt) / 220) : 1;
  c.save(); c.globalAlpha = 0.35 + age * 0.65; c.translate(0, (1 - age) * 16); // panel rises into place
  const panelGrad = c.createLinearGradient(0, 104, 0, 624);
  panelGrad.addColorStop(0, 'rgba(38,26,18,.98)'); panelGrad.addColorStop(1, 'rgba(18,12,9,.98)');
  box(c, 240, 104, 800, 520, panelGrad, '#ff5a36');
  text(c, PANEL_TITLES[state.panel], 600, 140, 17.5, '#ffd9c4', 'center', '900');
  if (state.panel === 'negatives') text(c, 'Match the contact sheet: one thumbnail shows a heavy steel door with a round dial.', 640, 172, 15, '#ffe9d8', 'center');
  if (state.panel === 'aperture') text(c, `Set so far: ${state.apertureSet.map((s) => 'f/' + s).join(' → ') || 'nothing'}   ·   contact sheet circles f/2.8, f/8, f/16`, 640, 182, 16, '#ffe9d8', 'center');
  if (state.panel === 'develop') {
    text(c, `Negative: ${state.negative ?? 'none loaded'} · order: ${state.bathOrder.join(' → ') || 'pick baths'} · paper ${state.paper} · ruined ${state.printsRuined}`, 640, 190, 16, '#ffe9d8', 'center');
    text(c, 'Wrong order, timer or frame ruins the print — the paper drawer always refills you.', 640, 222, 14, '#e0a184', 'center');
    text(c, 'torn chart:  1 DEVELOPER  →  2 STOP  →  3 FIXER        timer: frame edge print', 640, 258, 16, '#ffb59a', 'center', '900');
    if (state.printsDeveloped) { box(c, 856, 232, 160, 52, '#f3ead8', '#ff5a36'); text(c, '9137 mirrored', 936, 258, 19, '#14100c', 'center', '900'); }
  }
  if (state.panel === 'keypad') {
    const flashAge = state.keypadFlashAt ? state.tick - state.keypadFlashAt : 9999;
    const flash = flashAge < 400 ? (state.keypadFlashOk === true ? '#7CFC9A' : state.keypadFlashOk === false ? '#ff3b1f' : '#e8b34b') : '#7CFC9A';
    box(c, 540, 196, 200, 64, '#0c0e12', flash);
    text(c, state.keypadEntry.padEnd(4, '·'), 640, 228, 34, '#7CFC9A', 'center', '900');
    text(c, state.inventory.includes('print') ? 'Your print reads 9137 — mirrored.' : 'No print yet: the code does not exist until you develop it.', 640, 282, 15, '#e0a184', 'center');
  }
  if (state.panel === 'chain') {
    // The symbol order exists only in UV ink: outside UV light the slots stay blank
    // placeholders, so opening this panel early teaches nothing about the sequence.
    const ink = state.light === 'uv' ? ['☾ MOON', '⚿ KEY', '◉ EYE'] : ['· ? ·', '· ? ·', '· ? ·'];
    ink.forEach((s, i) => text(c, s, 465 + i * 190, 272, 24, state.light === 'uv' ? '#7CFC9A' : '#8a7a66', 'center', '900'));
    text(c, state.light === 'uv' ? 'UV ink: MOON → KEY → EYE' : 'Switch to UV light (top right) to read the ink beside the door.', 640, 220, 17, state.light === 'uv' ? '#7CFC9A' : '#e0a184', 'center', '900');
  }
  if (state.panel === 'ending') {
    const g = endingGrade(state);
    text(c, g.grade, 640, 250, 44, '#ffd9c4', 'center', '900');
    text(c, `score ${g.score} · time ${g.seconds}s · hints ${g.hints} · prints developed ${g.prints} · ruined ${g.ruined}`, 640, 320, 19, '#ffe9d8', 'center');
    text(c, 'Fewer hints and ruined prints earn a better grade. The clue only existed once you developed it.', 640, 370, 16, '#e0a184', 'center');
    box(c, 440, 410, 150, 84, '#f3ead8', '#ff5a36'); text(c, '9137', 515, 442, 28, '#14100c', 'center', '900'); text(c, 'mirrored print', 515, 472, 12, '#a01808', 'center');
    text(c, '→ un-flip →', 640, 452, 17, '#ffb59a', 'center', '900');
    box(c, 690, 410, 150, 84, '#17301e', '#7CFC9A'); text(c, '7319', 765, 442, 28, '#7CFC9A', 'center', '900'); text(c, 'safe code', 765, 472, 12, '#cbbfa4', 'center');
  }
  for (const btn of panelButtons(state)) {
    box(c, btn.x, btn.y, btn.w, btn.h, btn.active ? '#ff5a36' : '#33241a', '#e0a184');
    drawButtonFace(c, state, btn);
    text(c, btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2, btn.w < 120 ? 15 : 17, btn.active ? '#140c08' : '#ffe9d8', 'center', '900');
  }
  c.restore();
}

// Close-up faces so panels read as objects, not empty boxes: liquid in the bath trays,
// a brass ring on each chain dial, tick marks on the aperture stops, film sprockets.
function drawButtonFace(c, state, btn) {
  const [kind, arg] = btn.id.split(':');
  if (kind === 'bath') {
    const bath = BATHS.find((b) => b.id === arg);
    const liq = c.createLinearGradient(0, btn.y + 34, 0, btn.y + btn.h - 6);
    liq.addColorStop(0, bath.tint); liq.addColorStop(1, '#241a12');
    rect(c, btn.x + 8, btn.y + 34, btn.w - 16, btn.h - 42, liq);
    c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.6;
    for (let r = 0; r < 2; r++) {
      c.beginPath();
      c.ellipse(btn.x + btn.w / 2 + Math.sin(state.tick / 600 + r) * 5, btn.y + 56 + r * 16, 52 - r * 16, 5, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    }
  }
  if (kind === 'chain') {
    c.beginPath(); c.arc(btn.x + btn.w / 2, btn.y + btn.h / 2, 44, 0, Math.PI * 2);
    c.strokeStyle = '#c8a13a'; c.lineWidth = 5; c.stroke();
    c.strokeStyle = '#e0a184'; c.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      c.beginPath();
      c.moveTo(btn.x + btn.w / 2 + Math.cos(a) * 38, btn.y + btn.h / 2 + Math.sin(a) * 38);
      c.lineTo(btn.x + btn.w / 2 + Math.cos(a) * 44, btn.y + btn.h / 2 + Math.sin(a) * 44);
      c.stroke();
    }
  }
  if (kind === 'fstop') {
    c.beginPath(); c.arc(btn.x + btn.w / 2, btn.y + btn.h / 2, 27, 0, Math.PI * 2);
    c.strokeStyle = btn.active ? '#140c08' : '#e0a184'; c.lineWidth = 3; c.stroke();
  }
  if (kind === 'negative') {
    c.fillStyle = 'rgba(255,240,220,.35)';
    for (let i = 0; i < 6; i++) c.fillRect(btn.x + 10 + i * 30, btn.y + 5, 12, 5);
  }
}
