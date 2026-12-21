// REDLIGHT render: the whole darkroom in one 1280x800 frame, redrawn by light mode.
// A real room, not a diagram: perspective floorboards, a bench the trays sit on, a bellows
// enlarger, liquid that ripples, a riveted safe, a plank door with a link chain. Every label
// stays big enough to read at contact-sheet size; light mode re-tints every material.

import { BATHS, HOTSPOTS } from './data.js';

export const W = 1280, H = 800;
const PALETTES = {
  white: { wall: '#4a4238', wallHi: '#6b5f4c', floor: '#2e2a24', ink: '#f3ead8', dim: '#cbbfa4', accent: '#e8b34b', panel: '#241f18', paper: '#e9e1cd', wood: '#4a3421', woodHi: '#65482c', metal: '#2c3038', metalHi: '#4a505c', bench: '#3a3128' },
  red: { wall: '#3d1410', wallHi: '#5c1d14', floor: '#200c0a', ink: '#ffd9c4', dim: '#e0a184', accent: '#ff5a36', panel: '#2a0f0c', paper: '#e8d9c2', wood: '#3d2317', woodHi: '#57331f', metal: '#33262a', metalHi: '#54404a', bench: '#331a12' },
  uv: { wall: '#171233', wallHi: '#251a52', floor: '#0d0a22', ink: '#d9d2ff', dim: '#9d8fe8', accent: '#7CFC9A', panel: '#150f33', paper: '#cfc8ee', wood: '#241a3d', woodHi: '#35265c', metal: '#1d1a38', metalHi: '#37315e', bench: '#1c1538' },
  dark: { wall: '#060505', wallHi: '#0d0b0a', floor: '#030303', ink: '#8a7a66', dim: '#5c5042', accent: '#ff5a36', panel: '#0a0908', paper: '#4a4238', wood: '#171008', woodHi: '#241a10', metal: '#101014', metalHi: '#1e1e26', bench: '#120d0a' },
};

export function paletteFor(light) { return PALETTES[light] ?? PALETTES.red; }
function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function box(c, x, y, w, h, fill, stroke) {
  rect(c, x, y, w, h, fill);
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.strokeRect(x, y, w, h); }
}
function text(c, s, x, y, size, color, align = 'left', weight = '700') {
  c.fillStyle = color; c.font = `${weight} ${size}px system-ui, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y);
}
function circle(c, x, y, r, fill, stroke) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.stroke(); }
}
function poly(c, pts, fill, stroke) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
}
function vgrad(c, x, y, w, h, top, bottom) {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, top); g.addColorStop(1, bottom);
  rect(c, x, y, w, h, g);
}
function shadow(c, x, y, w, h) { // soft drop shadow so objects sit IN the room
  c.save(); c.fillStyle = 'rgba(0,0,0,.38)';
  c.beginPath(); c.ellipse(x + w / 2, y + h + 4, w / 2, 7, 0, 0, Math.PI * 2); c.fill(); c.restore();
}
function ticks(c, cx, cy, r, n, color, len = 6) {
  c.strokeStyle = color; c.lineWidth = 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * (r - len), cy + Math.sin(a) * (r - len));
    c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    c.stroke();
  }
}
// One sagging run of real chain links along a quadratic curve.
function chainRun(c, x0, y0, cx, cy, x1, y1) {
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    const dx = 2 * u * (cx - x0) + 2 * t * (x1 - cx), dy = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
    c.save(); c.translate(x, y); c.rotate(Math.atan2(dy, dx) + (i % 2 ? Math.PI / 2 : 0));
    c.strokeStyle = i % 2 ? '#7d838c' : '#aab0b8'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(0, 0, 8, 4.5, 0, 0, Math.PI * 2); c.stroke(); c.restore();
  }
}

function drawRoomShell(c, p, state) {
  const grad = c.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, p.wallHi); grad.addColorStop(0.72, p.wall); grad.addColorStop(0.72, p.floor); grad.addColorStop(1, p.floor);
  rect(c, 0, 0, W, H, grad);
  // Wall panel seams + picture rail, faint: the wall is built, not flat colour.
  c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 2;
  for (let x = 160; x < W; x += 160) { c.beginPath(); c.moveTo(x, 78); c.lineTo(x, 576); c.stroke(); }
  c.beginPath(); c.moveTo(0, 84); c.lineTo(W, 84); c.stroke();
  // Deterministic plaster speckle (sparse, so JPEG stays small).
  c.fillStyle = 'rgba(255,235,210,.05)';
  for (let i = 0; i < 220; i++) c.fillRect((i * 613) % W, 84 + ((i * 389) % 480), 2, 2);
  // Perspective floorboards converging on the room's vanishing point.
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2;
  for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(640 + i * 46, 576); c.lineTo(640 + i * 190, 712); c.stroke(); }
  for (const y of [596, 626, 664]) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  rect(c, 0, 664, W, 24, 'rgba(0,0,0,.35)'); // skirting shadow where wall meets floor
  if (state.light === 'red') { // safelight glow
    const g = c.createRadialGradient(995, 126, 10, 995, 126, 620);
    g.addColorStop(0, 'rgba(255,70,40,.5)'); g.addColorStop(1, 'rgba(255,70,40,0)');
    rect(c, 0, 0, W, H, g);
  }
  if (state.light === 'uv') {
    const g = c.createRadialGradient(1120, 400, 10, 1120, 400, 700);
    g.addColorStop(0, 'rgba(90,60,255,.45)'); g.addColorStop(1, 'rgba(90,60,255,0)');
    rect(c, 0, 0, W, H, g);
  }
}

const PRINT_SCENES = ['HARBOUR', 'SISTER', 'PIGEONS', 'MARKET', 'TRAIN', 'CAT', 'WEDDING'];
function drawHangingPrints(c, p, state) {
  c.strokeStyle = p.dim; c.lineWidth = 2;
  c.beginPath(); c.moveTo(284, 92); c.quadraticCurveTo(548, 100, 812, 92); c.stroke(); // the line sags
  PRINT_SCENES.forEach((name, i) => {
    const x = 292 + i * 74, sway = Math.sin(state.tick / 900 + i) * 2;
    c.save(); c.translate(x + 32, 100 + sway); c.rotate(Math.sin(i * 2.3) * 0.03); c.translate(-32, 0);
    shadow(c, 4, 0, 64, 62);
    box(c, 0, 0, 64, 62, p.paper, p.dim);
    const px = 6, py = 6, ink = '#33291c', mid = i % 2 ? '#5a4a3a' : '#7a6a52';
    vgrad(c, px, py, 52, 38, '#b8a888', mid);
    c.save(); c.beginPath(); c.rect(px, py, 52, 38); c.clip(); c.fillStyle = ink; c.strokeStyle = ink; c.lineWidth = 2;
    if (i === 0) { poly(c, [[px + 8, py + 28], [px + 44, py + 28], [px + 38, py + 34], [px + 14, py + 34]], ink); c.beginPath(); c.moveTo(px + 26, py + 28); c.lineTo(px + 26, py + 10); c.lineTo(px + 38, py + 26); c.closePath(); c.stroke(); }
    if (i === 1) { circle(c, px + 26, py + 16, 8, '#d8c9a8'); poly(c, [[px + 12, py + 38], [px + 18, py + 26], [px + 34, py + 26], [px + 40, py + 38]], ink); }
    if (i === 2) for (let b = 0; b < 4; b++) { c.beginPath(); c.arc(px + 10 + b * 11, py + 12 + (b % 2) * 9, 5, Math.PI, 0); c.stroke(); }
    if (i === 3) for (let sIdx = 0; sIdx < 4; sIdx++) poly(c, [[px + sIdx * 13, py + 8], [px + 13 + sIdx * 13, py + 8], [px + 10 + sIdx * 13, py + 18], [px + 3 + sIdx * 13, py + 18]], sIdx % 2 ? ink : '#d8c9a8');
    if (i === 4) { box(c, px + 4, py + 14, 44, 14, ink); for (let wn = 0; wn < 4; wn++) rect(c, px + 8 + wn * 11, py + 17, 7, 6, '#e8dcc0'); }
    if (i === 5) { circle(c, px + 26, py + 22, 10, ink); poly(c, [[px + 17, py + 16], [px + 19, py + 6], [px + 24, py + 13]], ink); poly(c, [[px + 35, py + 16], [px + 33, py + 6], [px + 28, py + 13]], ink); circle(c, px + 22, py + 21, 1.8, '#e8dcc0'); circle(c, px + 30, py + 21, 1.8, '#e8dcc0'); }
    if (i === 6) { circle(c, px + 18, py + 15, 6, '#d8c9a8'); circle(c, px + 34, py + 15, 6, '#d8c9a8'); poly(c, [[px + 10, py + 38], [px + 18, py + 22], [px + 26, py + 38]], ink); poly(c, [[px + 26, py + 38], [px + 34, py + 22], [px + 42, py + 38]], '#e8dcc0'); }
    c.restore();
    text(c, name, 32, 54, 9, '#3a3128', 'center');
    rect(c, 28, -6, 8, 10, p.accent); // clothes peg
    c.restore();
  });
}

function drawContactSheet(c, p) {
  shadow(c, 330, 196, 300, 150);
  box(c, 330, 196, 300, 150, p.paper, p.accent);
  rect(c, 322, 188, 34, 14, 'rgba(232,220,190,.75)'); rect(c, 604, 188, 34, 14, 'rgba(232,220,190,.75)'); // tape
  text(c, 'CONTACT SHEET — 24 FRAMES', 480, 214, 15, '#33291c', 'center');
  for (let i = 0; i < 24; i++) {
    const x = 344 + (i % 8) * 35, y = 228 + Math.floor(i / 8) * 34;
    const tone = ['#6a5a44', '#57462f', '#7d6a4e', '#4c3d2a'][i % 4];
    vgrad(c, x, y, 30, 28, tone, '#2a2118');
    if (i === 10) { rect(c, x + 7, y + 3, 16, 20, '#14181e'); c.strokeStyle = '#e8b34b'; c.lineWidth = 1.4; c.strokeRect(x + 7, y + 3, 16, 20); circle(c, x + 15, y + 12, 4, '#0f0c08', '#e8b34b'); rect(c, x + 18, y + 16, 3, 5, '#e8b34b'); } // one thumbnail: heavy steel door, round dial
    else circle(c, x + 15, y + 11, 4, 'rgba(232,220,190,.55)');
    text(c, String(i + 1), x + 15, y + 21, 10, '#f3ead8', 'center');
  }
  // The clue hidden in plain sight: three circled f-stops, huge.
  ['f/2.8', 'f/8', 'f/16'].forEach((s, i) => {
    const x = 392 + i * 92;
    circle(c, x, 332, 26, 'rgba(243,234,216,.55)', '#c22e1f');
    text(c, s, x, 332, 19, '#a01808', 'center', '900');
  });
}

function drawEnlargerAndCabinet(c, p, state) {
  shadow(c, 60, 150, 220, 78);
  vgrad(c, 60, 150, 220, 78, p.panel, '#120d0a'); c.strokeStyle = p.dim; c.strokeRect(60, 150, 220, 78);
  rect(c, 60, 220, 220, 8, p.woodHi); // shelf plank the bottles stand on
  ['DEV', 'STOP', 'FIX', 'WASH'].forEach((s, i) => {
    const x = 78 + i * 52, tint = ['#c98a3d', '#7fa6a0', '#8d9bb5', '#5a7a8a'][i];
    rect(c, x + 11, 160, 14, 8, '#1c1814'); // cap
    poly(c, [[x + 8, 168], [x + 28, 168], [x + 36, 180], [x + 36, 220], [x, 220], [x, 180]], tint, p.ink); // shouldered bottle
    rect(c, x + 3, 196, 30, 20, 'rgba(243,234,216,.9)');
    text(c, s, x + 18, 206, 11, '#14100c', 'center', '900');
  });
  text(c, 'CHEMICALS', 170, 160, 11, p.dim, 'center');
  // Enlarger as a machine: baseboard in perspective, column + crank, bellows head, lens.
  poly(c, [[46, 468], [262, 468], [252, 452], [56, 452]], p.wood, p.dim);
  rect(c, 96, 250, 16, 210, p.metalHi); rect(c, 96, 250, 5, 210, 'rgba(255,255,255,.18)');
  circle(c, 128, 268, 11, '#14100c', p.accent); text(c, '↻', 128, 268, 13, p.accent, 'center', '900'); // focus crank
  poly(c, [[70, 262], [190, 262], [178, 336], [82, 336]], '#1c1814', p.dim); // tapered head
  for (let b = 0; b < 4; b++) { c.strokeStyle = 'rgba(255,220,190,.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(76 + b * 2, 316 + b * 6); c.lineTo(184 - b * 2, 316 + b * 6); c.stroke(); } // bellows ridges
  text(c, 'ENLARGER', 130, 284, 15, p.ink, 'center', '900');
  text(c, 'it flips everything', 130, 306, 11, p.accent, 'center');
  poly(c, [[112, 336], [148, 336], [142, 356], [118, 356]], '#0f0c08', p.accent); // lens barrel
  circle(c, 130, 352, 6, state.light === 'dark' ? '#ff8a70' : '#ffd98a');
  const cone = c.createLinearGradient(0, 356, 0, 452);
  cone.addColorStop(0, state.light === 'dark' ? 'rgba(255,90,54,.16)' : 'rgba(255,190,90,.34)');
  cone.addColorStop(1, 'rgba(255,190,90,.05)');
  poly(c, [[118, 356], [142, 356], [196, 452], [64, 452]], cone);
  if (state.negative) { // the projected image, flipped: a doorway, not yet a code
    rect(c, 92, 420, 76, 30, 'rgba(255,230,190,.20)');
    rect(c, 120, 424, 20, 26, 'rgba(20,14,10,.55)');
  }
  text(c, state.negative ? `NEGATIVE: ${state.negative}` : 'no negative loaded', 154, 482, 13, p.dim, 'center');
  // Lock 1 cabinet: steel door, hinges, knurled aperture dial with a pointer.
  shadow(c, 60, 512, 210, 128);
  vgrad(c, 60, 512, 210, 128, state.cabinetOpen ? '#1d3a24' : '#38200f', state.cabinetOpen ? '#10241a' : '#201108');
  c.strokeStyle = p.accent; c.lineWidth = 2; c.strokeRect(60, 512, 210, 128);
  rect(c, 60, 540, 8, 22, p.metalHi); rect(c, 60, 596, 8, 22, p.metalHi); // hinges
  text(c, 'LOCK 1 · APERTURE DIAL', 165, 532, 15, p.ink, 'center', '900');
  const spin = state.dialSpinAt ? Math.max(0, 1 - (state.tick - state.dialSpinAt) / 450) * 0.9 : 0;
  circle(c, 120, 586, 34, '#14100c', p.accent);
  ticks(c, 120, 586, 31, 14, p.dim, 5);
  const ang = -Math.PI / 2 + state.apertureSet.length * 0.7 + spin;
  c.strokeStyle = p.accent; c.lineWidth = 4;
  c.beginPath(); c.moveTo(120, 586); c.lineTo(120 + Math.cos(ang) * 26, 586 + Math.sin(ang) * 26); c.stroke();
  text(c, state.cabinetOpen ? 'OPEN' : 'f/·', 120, 586, 15, p.accent, 'center', '900');
  text(c, state.cabinetOpen ? 'canister + paper ✓' : `set: ${state.apertureSet.map((s) => 'f/' + s).join(' ') || '— — —'}`, 212, 572, 11.5, p.ink, 'center');
  text(c, 'clue: contact sheet ↑', 208, 598, 10.5, p.dim, 'center');
}

function drawBathTrays(c, p, state) {
  // The bench the trays stand on: top surface in perspective, front edge, shadow beneath.
  poly(c, [[284, 494], [792, 494], [806, 606], [270, 606]], p.bench, 'rgba(0,0,0,.5)');
  rect(c, 270, 600, 536, 10, 'rgba(0,0,0,.45)');
  text(c, 'DEVELOP HERE — chart order · timer from negative edge', 537, 478, 15, p.ink, 'center', '900');
  BATHS.forEach((bath, i) => {
    const x = 300 + i * 162;
    shadow(c, x, 500, 150, 96);
    poly(c, [[x, 512], [x + 150, 512], [x + 142, 596], [x + 8, 596]], '#171310', bath.tint); // tray walls taper
    const liq = c.createLinearGradient(0, 532, 0, 588);
    liq.addColorStop(0, bath.tint); liq.addColorStop(1, '#241a12');
    poly(c, [[x + 8, 532], [x + 142, 532], [x + 138, 588], [x + 12, 588]], liq);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.6; // ripples on the liquid
    for (let r = 0; r < 3; r++) {
      const ry = 544 + r * 14, wob = Math.sin(state.tick / 600 + i * 2 + r) * 4;
      c.beginPath(); c.ellipse(x + 75 + wob, ry, 34 - r * 7, 4, 0, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    }
    const chosen = state.bathOrder.indexOf(bath.id);
    text(c, bath.name, x + 75, 518, 16, p.ink, 'center', '900');
    if (chosen >= 0) { circle(c, x + 132, 518, 12, p.accent); text(c, String(chosen + 1), x + 132, 518, 13, '#14100c', 'center', '900'); }
    text(c, chosen >= 0 ? `step ${chosen + 1}` : 'click in order', x + 75, 560, 14, '#14100c', 'center', '900');
    if (state.printsDeveloped && i === 0) { // the surfaced print floats in the developer, mirrored code
      const age = state.printAt ? Math.min(1, (state.tick - state.printAt) / 900) : 1;
      c.save(); c.globalAlpha = 0.25 + age * 0.75; c.translate(x + 75, 560); c.rotate(-0.04);
      box(c, -41, -24, 82, 44, '#f3ead8', '#14100c');
      text(c, '9137', 0, -8, 22, '#14100c', 'center', '900');
      text(c, 'mirrored!', 0, 12, 11, '#a01808', 'center');
      c.restore();
    }
  });
  // Tongs resting across the fixer tray.
  c.strokeStyle = '#c8ccd2'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(716, 518); c.lineTo(762, 556); c.stroke();
  c.beginPath(); c.moveTo(728, 514); c.lineTo(770, 546); c.stroke();
  box(c, 786, 400, 44, 80, p.panel, p.dim); // timer dial with ticks and a hand
  circle(c, 808, 432, 18, '#14100c', p.accent);
  ticks(c, 808, 432, 16, 12, p.dim, 4);
  const ta = -Math.PI / 2 + (state.timer / 90) * Math.PI * 1.5;
  c.strokeStyle = p.accent; c.lineWidth = 3;
  c.beginPath(); c.moveTo(808, 432); c.lineTo(808 + Math.cos(ta) * 13, 432 + Math.sin(ta) * 13); c.stroke();
  text(c, `${state.timer}s`, 808, 432, 11, p.accent, 'center', '900');
  text(c, 'TIMER', 808, 466, 10, p.dim, 'center');
  shadow(c, 300, 614, 220, 52);
  vgrad(c, 300, 614, 220, 52, p.panel, '#120d0a'); c.strokeStyle = p.dim; c.strokeRect(300, 614, 220, 52);
  rect(c, 306, 619, 38, 6, p.paper); rect(c, 306, 626, 32, 5, 'rgba(233,225,205,.6)'); // paper stack peeking out
  rect(c, 386, 654, 48, 6, p.metalHi); // drawer pull
  text(c, `PAPER DRAWER · paper: ${state.paper}`, 440, 640, 14, p.ink, 'center', '900');
  shadow(c, 540, 614, 234, 52);
  vgrad(c, 540, 614, 234, 52, p.panel, '#120d0a'); c.strokeStyle = p.dim; c.strokeRect(540, 614, 234, 52);
  poly(c, [[552, 626], [622, 626], [615, 654], [559, 654]], '#3d434c', p.dim); // basin
  circle(c, 587, 643, 6, '#14181e', p.dim); // drain
  c.strokeStyle = '#c8ccd2'; c.lineWidth = 5; // faucet arc
  c.beginPath(); c.moveTo(634, 654); c.lineTo(634, 628); c.quadraticCurveTo(634, 618, 618, 620); c.stroke();
  text(c, 'SINK · wash prints', 706, 640, 14, p.dim, 'center', '900');
  // Torn bath chart, pinned, one corner ripped away.
  shadow(c, 660, 210, 150, 130);
  poly(c, [[660, 210], [810, 210], [810, 306], [782, 340], [660, 340]], p.paper, p.dim);
  circle(c, 735, 218, 5, '#c22e1f');
  text(c, 'BATH CHART', 735, 236, 15, '#33291c', 'center', '900');
  ['1 DEVELOPER', '2 STOP', '3 FIXER'].forEach((s, i) => text(c, s, 735, 262 + i * 26, 15, '#33291c', 'center', '900'));
  text(c, '(torn, but readable)', 728, 332, 11, '#7a6a52', 'center');
}

function drawSafeAndDoor(c, p, state) {
  // Wall clock with hands: 11:58, two minutes to midnight.
  shadow(c, 850, 120, 92, 92);
  circle(c, 896, 166, 46, p.paper, p.dim);
  ticks(c, 896, 166, 42, 12, '#7a6a52', 6);
  c.strokeStyle = '#33291c'; c.lineCap = 'round';
  c.lineWidth = 6; c.beginPath(); c.moveTo(896, 166); c.lineTo(889, 140); c.stroke(); // hour, near 12
  c.lineWidth = 4; c.beginPath(); c.moveTo(896, 166); c.lineTo(882, 136); c.stroke(); // minute at 58
  circle(c, 896, 166, 4, '#c22e1f');
  text(c, '11:58', 896, 192, 15, '#33291c', 'center', '900');
  // Lock 2 safe: riveted steel, hinge barrels, recessed keypad with a real 0 key.
  shadow(c, 838, 330, 180, 210);
  vgrad(c, 838, 330, 180, 210, state.safeOpen ? '#1d3a24' : p.metalHi, state.safeOpen ? '#10241a' : p.metal);
  c.strokeStyle = p.accent; c.lineWidth = 2; c.strokeRect(838, 330, 180, 210);
  c.strokeRect(848, 340, 160, 190);
  for (const [rx, ry] of [[852, 344], [1004, 344], [852, 526], [1004, 526]]) circle(c, rx, ry, 4, '#0f1116', p.dim);
  rect(c, 1006, 380, 10, 34, '#0f1116'); rect(c, 1006, 452, 10, 34, '#0f1116'); // hinges
  text(c, 'LOCK 2 · SAFE', 928, 356, 17, p.ink, 'center', '900');
  const flashAge = state.keypadFlashAt ? state.tick - state.keypadFlashAt : 9999;
  const flash = flashAge < 400 ? (state.keypadFlashOk === true ? '#7CFC9A' : state.keypadFlashOk === false ? '#ff3b1f' : '#e8b34b') : p.accent;
  box(c, 878, 368, 100, 30, '#0c0e12', flash);
  text(c, state.safeOpen ? 'OPEN' : (state.keypadEntry || '····'), 928, 383, 19, '#7CFC9A', 'center', '900');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLR', '0', 'ENT'];
  keys.forEach((k, i) => {
    const x = 884 + (i % 3) * 34, y = 404 + Math.floor(i / 3) * 28;
    vgrad(c, x, y, 28, 24, '#454b56', '#262b33'); c.strokeStyle = p.dim; c.lineWidth = 1.5; c.strokeRect(x, y, 28, 24);
    text(c, k, x + 14, y + 12, k.length > 1 ? 9 : 13, p.ink, 'center', '900');
  });
  text(c, state.safeOpen ? 'brass key + UV torch taken' : 'code? develop it first', 928, 522, 11, p.dim, 'center');
  shadow(c, 838, 560, 180, 80);
  vgrad(c, 838, 560, 180, 80, p.panel, '#120d0a'); c.strokeStyle = p.dim; c.strokeRect(838, 560, 180, 80);
  for (let r = 0; r < 4; r++) circle(c, 852, 574 + r * 18, 5, null, p.metalHi); // binder rings
  text(c, 'NEGATIVE BINDER', 934, 584, 14, p.ink, 'center', '900');
  text(c, '24 frames — pick one', 934, 608, 12, p.dim, 'center');
  // Lock 3 chained door: plank wood, bevelled panels, brass dials, link chain, padlock.
  const dx = 1046;
  shadow(c, dx, 190, 190, 450);
  if (state.doorOpen) {
    const day = c.createLinearGradient(dx, 0, dx + 190, 0);
    day.addColorStop(0, '#fff3cf'); day.addColorStop(1, '#f7d98a');
    rect(c, dx, 190, 190, 450, day);
    poly(c, [[dx + 150, 190], [dx + 196, 214], [dx + 196, 616], [dx + 150, 640]], p.wood, p.dim); // door slab ajar
    text(c, 'DAYLIGHT', dx + 75, 360, 28, '#7a5a18', 'center', '900');
    text(c, 'you are out', dx + 75, 400, 18, '#7a5a18', 'center');
    chainRun(c, dx + 10, 632, dx + 80, 652, dx + 160, 630); // the fallen chain on the floor
  } else {
    vgrad(c, dx, 190, 190, 450, p.woodHi, p.wood);
    c.strokeStyle = p.accent; c.lineWidth = 2; c.strokeRect(dx, 190, 190, 450);
    for (let pl = 1; pl < 5; pl++) { // plank seams + grain
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.moveTo(dx + pl * 38, 192); c.lineTo(dx + pl * 38, 638); c.stroke();
      c.strokeStyle = 'rgba(255,220,180,.10)'; c.beginPath(); c.moveTo(dx + pl * 38 - 9, 220); c.quadraticCurveTo(dx + pl * 38 - 14, 420, dx + pl * 38 - 8, 610); c.stroke();
    }
    box(c, dx + 18, 214, 154, 180, 'rgba(0,0,0,.18)', p.dim);
    c.strokeStyle = 'rgba(255,220,180,.22)'; c.strokeRect(dx + 24, 220, 142, 168);
    box(c, dx + 18, 560, 154, 62, 'rgba(0,0,0,.18)', p.dim);
    text(c, 'LOCK 3', dx + 95, 240, 18, p.ink, 'center', '900');
    text(c, 'CHAIN DIALS', dx + 95, 266, 15, p.dim, 'center', '900');
    state.chainDials.forEach((sym, i) => {
      const x = dx + 42 + i * 54;
      const spin = state.dialSpinAt && state.dialSpinIndex === i ? Math.max(0, 1 - (state.tick - state.dialSpinAt) / 450) * 1.1 : 0;
      circle(c, x, 330, 25, '#14100c', p.accent);
      ticks(c, x, 330, 23, 12, p.dim, 4);
      c.strokeStyle = p.accent; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x, 330 - 21); c.lineTo(x + Math.sin(spin) * 8, 330 - 21 + spin * 6); c.stroke();
      text(c, sym, x, 332, 11, p.accent, 'center', '900');
    });
    chainRun(c, dx + 2, 408, dx + 95, 492, dx + 188, 408); // sagging chain, crossing runs
    chainRun(c, dx + 2, 478, dx + 95, 402, dx + 188, 478);
    c.strokeStyle = '#8a6a1e'; c.lineWidth = 6; // padlock shackle
    c.beginPath(); c.arc(dx + 95, 438, 13, Math.PI, 0); c.stroke();
    vgrad(c, dx + 76, 438, 38, 34, '#e3b94e', '#a87e24'); c.strokeStyle = '#7a5a18'; c.strokeRect(dx + 76, 438, 38, 34);
    circle(c, dx + 95, 452, 5, '#33291c'); rect(c, dx + 93, 452, 4, 9, '#33291c');
    text(c, 'brass key + symbol order', dx + 95, 512, 13, p.dim, 'center');
    text(c, 'order hidden in UV ink →', dx + 95, 536, 12, p.dim, 'center');
  }
  // UV ink writing: invisible until UV light.
  if (state.light === 'uv' && !state.doorOpen) {
    c.save(); c.shadowColor = '#7CFC9A'; c.shadowBlur = 18;
    text(c, 'MOON →', 1031, 300, 17, '#7CFC9A', 'center', '900');
    text(c, 'KEY →', 1031, 340, 17, '#7CFC9A', 'center', '900');
    text(c, 'EYE', 1031, 380, 17, '#7CFC9A', 'center', '900');
    c.restore();
  }
}

function drawFloorProps(c, p, state) {
  // Bin of ruined prints, wobbly stool, chemical-ringed mat, floor drain: shapes, not labels.
  poly(c, [[44, 652], [116, 652], [108, 690], [52, 690]], p.metal, p.dim);
  circle(c, 64, 650, 9, p.paper); circle(c, 86, 646, 10, p.paper); circle(c, 102, 651, 8, 'rgba(233,225,205,.7)');
  text(c, `ruined: ${state.printsRuined}`, 80, 672, 11, p.ink, 'center', '900');
  rect(c, 156, 652, 78, 9, p.woodHi); // stool seat
  c.strokeStyle = p.woodHi; c.lineWidth = 6;
  c.beginPath(); c.moveTo(166, 661); c.lineTo(158, 690); c.stroke();
  c.beginPath(); c.moveTo(224, 661); c.lineTo(234, 690); c.stroke();
  c.beginPath(); c.moveTo(195, 661); c.lineTo(195, 688); c.stroke();
  text(c, 'stool', 195, 682, 10, p.dim, 'center');
  poly(c, [[392, 672], [588, 672], [600, 692], [380, 692]], 'rgba(20,16,12,.75)', p.dim); // rubber mat
  c.strokeStyle = 'rgba(232,179,75,.35)'; c.lineWidth = 2;
  c.beginPath(); c.ellipse(460, 682, 26, 5, 0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.ellipse(540, 684, 18, 4, 0, 0, Math.PI * 2); c.stroke();
  text(c, 'rubber mat', 490, 682, 11, p.dim, 'center');
  circle(c, 700, 680, 17, '#14181e', p.dim); // drain grate
  ticks(c, 700, 680, 15, 8, p.metalHi, 9);
  text(c, 'drain', 700, 680, 9, p.dim, 'center', '900');
}

export function drawRoom(c, state, hoverId) {
  const p = paletteFor(state.light);
  drawRoomShell(c, p, state);
  // Blackout blind with slats and taped corners; safelight dome in a wire cage.
  shadow(c, 40, 84, 180, 56);
  vgrad(c, 40, 84, 180, 56, '#241c14', '#0f0c08'); c.strokeStyle = p.dim; c.strokeRect(40, 84, 180, 56);
  c.strokeStyle = 'rgba(255,220,190,.16)'; c.lineWidth = 2;
  for (let sl = 0; sl < 4; sl++) { c.beginPath(); c.moveTo(44, 96 + sl * 12); c.lineTo(216, 96 + sl * 12); c.stroke(); }
  rect(c, 36, 80, 26, 12, 'rgba(232,220,190,.7)'); rect(c, 198, 80, 26, 12, 'rgba(232,220,190,.7)');
  text(c, 'BLACKOUT BLIND', 130, 106, 13, p.dim, 'center', '900');
  text(c, 'no daylight leaks', 130, 126, 11, p.dim, 'center');
  const dome = c.createRadialGradient(986, 116, 4, 995, 126, 34);
  dome.addColorStop(0, state.light === 'red' ? '#ff8a70' : '#8a4a3a');
  dome.addColorStop(1, state.light === 'red' ? '#c22e1f' : '#4a241c');
  circle(c, 995, 126, 30, dome, p.accent);
  c.strokeStyle = 'rgba(20,14,10,.55)'; c.lineWidth = 2;
  for (const off of [-18, -6, 6, 18]) { c.beginPath(); c.moveTo(995 + off, 98); c.quadraticCurveTo(995 + off * 1.25, 126, 995 + off, 154); c.stroke(); }
  text(c, 'SAFE', 995, 120, 11, '#fff', 'center', '900');
  text(c, 'LIGHT', 995, 136, 11, '#fff', 'center', '900');
  drawHangingPrints(c, p, state);
  drawContactSheet(c, p);
  drawEnlargerAndCabinet(c, p, state);
  drawBathTrays(c, p, state);
  drawSafeAndDoor(c, p, state);
  drawFloorProps(c, p, state);
  // Vignette: the corners of the room fall away into unease.
  const vg = c.createRadialGradient(640, 400, 380, 640, 400, 860);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.42)');
  rect(c, 0, 0, W, H, vg);
  if (state.light === 'dark') { rect(c, 0, 0, W, H, 'rgba(0,0,0,.72)'); text(c, 'TOTAL DARK — developing…', 640, 120, 26, '#ff8a70', 'center', '900'); }
  // Hover glow + label.
  const hover = HOTSPOTS.find((h) => h.id === hoverId);
  if (hover) {
    c.strokeStyle = p.accent; c.lineWidth = 3; c.strokeRect(hover.x, hover.y, hover.w, hover.h);
    const labelW = Math.max(180, hover.label.length * 8.4);
    box(c, Math.min(hover.x, W - labelW - 8), Math.max(64, hover.y - 34), labelW, 28, '#0c0a08', p.accent);
    text(c, hover.label, Math.min(hover.x, W - labelW - 8) + 10, Math.max(64, hover.y - 34) + 14, 14, '#fff');
  }
  return p;
}
