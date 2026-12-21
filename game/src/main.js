// REDLIGHT main: wires engine + render + hud + input + audio into the playable room.
// Click hotspots, work the three chained locks, switch light modes, escape with a grade.

import { CHAIN_SYMBOLS, TIMER_CHOICES, examineText } from './data.js';
import {
  chooseNegative, clearBaths, createGame, cycleLight, developPrint, pressKeypadDigit,
  pushBath, refillPaper, setApertureStop, setLight, setTimer, submitKeypad, takeHint,
  tryDoor, turnChainDial,
} from './engine.js';
import { drawHud, drawPanel, hudButtons, inventorySlots, panelButtons } from './hud.js';
import { buttonAt, canvasPoint, hotspotAt, keyboardIntent } from './input.js';
import { H, W, drawRoom } from './render.js';
import { sfx } from './audio.js';
import { shotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
let state = params.has('shot') ? shotState(params.get('shot')) : createGame(performance.now());
state.dialStop = state.dialStop ?? '2.8';
let hoverId = null;


function openPanel(panel) { state.panel = panel; state.panelOpenedAt = performance.now(); sfx.click(); }
function afterAction() { status.textContent = state.message; if (state.doorOpen) state.panel = 'ending'; }

function clickHotspot(hotspot, now) {
  if (state.selectedItem === 'brassKey' && hotspot.id === 'chained-door') { sfx.chainRattle(); tryDoor(state, now); return afterAction(); }
  if (state.selectedItem === 'uvTorch' && hotspot.id === 'uv-writing') { setLight(state, 'uv', now); sfx.lightSwitch(); return afterAction(); }
  switch (hotspot.action) {
    case 'aperture': return state.cabinetOpen ? (state.message = 'Cabinet open and empty — canister and paper taken.') : openPanel('aperture');
    case 'negatives': return openPanel('negatives');
    case 'develop': return openPanel('develop');
    case 'keypad': return state.safeOpen ? (state.message = 'Safe open and empty — brass key and UV torch taken.') : openPanel('keypad');
    case 'chain': return openPanel('chain');
    case 'paper': refillPaper(state, now); sfx.click(); return afterAction();
    case 'light': cycleLight(state, now); sfx.lightSwitch(); return afterAction();
    default: state.message = examineText(hotspot.id, state.light) ?? hotspot.label; sfx.click(); return afterAction();
  }
}

function clickButton(id, now) {
  const [kind, arg] = id.split(':');
  if (kind === 'light') { setLight(state, arg, now); sfx.lightSwitch(); }
  else if (id === 'hint') takeHint(state, now);
  else if (id === 'close') { state.panel = null; if (state.light === 'dark') state.light = 'red'; sfx.click(); }
  else if (kind === 'fstop') { state.dialStop = arg; state.dialSpinAt = now; sfx.dialTurn(); }
  else if (id === 'aperture-set') { setApertureStop(state, state.dialStop, now); sfx.dialSet(); if (state.cabinetOpen) state.panel = null; }
  else if (kind === 'negative') { chooseNegative(state, arg, now); sfx.click(); }
  else if (kind === 'bath') { pushBath(state, arg); sfx.traySlosh(); }
  else if (id === 'bath-clear') clearBaths(state);
  else if (id === 'timer-cycle') { setTimer(state, TIMER_CHOICES[(TIMER_CHOICES.indexOf(state.timer) + 1) % TIMER_CHOICES.length]); sfx.dialTurn(); }
  else if (id === 'lights-out') { setLight(state, state.light === 'dark' ? 'red' : 'dark', now); sfx.lightSwitch(); }
  else if (id === 'develop-go') {
    const before = state.printsDeveloped, ruinedBefore = state.printsRuined;
    developPrint(state, now);
    if (state.printsDeveloped > before) { sfx.printSurfaces(); state.printAt = now; state.panel = null; state.light = 'red'; }
    else if (state.printsRuined > ruinedBefore) sfx.printRuined();
    else sfx.click(); // refused before paper was spent (e.g. lights still on)
  }
  else if (kind === 'digit') { pressKeypadDigit(state, arg); state.keypadFlashAt = now; state.keypadFlashOk = null; sfx.keypadBeep(); }
  else if (id === 'keypad-clear') state.keypadEntry = '';
  else if (id === 'keypad-enter') { const was = state.safeOpen; submitKeypad(state, now); state.keypadFlashAt = now; state.keypadFlashOk = state.safeOpen && !was; if (state.safeOpen && !was) { sfx.safeOpen(); state.panel = null; } else sfx.keypadReject(); }
  else if (kind === 'chain') { turnChainDial(state, Number(arg), CHAIN_SYMBOLS); state.dialSpinAt = now; state.dialSpinIndex = Number(arg); sfx.chainRattle(); }
  else if (id === 'door-try') { tryDoor(state, now); if (state.doorOpen) sfx.doorOpen(); else sfx.chainRattle(); }
  else if (id === 'restart') { state = createGame(now); state.dialStop = '2.8'; }
  afterAction();
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPoint(event, canvas, W, H);
  hoverId = state.panel ? null : hotspotAt(p.x, p.y)?.id ?? null;
  canvas.style.cursor = hoverId || buttonAt([...hudButtons(state, performance.now()), ...panelButtons(state)], p.x, p.y) ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', (event) => {
  const now = performance.now();
  const p = canvasPoint(event, canvas, W, H);
  const button = buttonAt([...panelButtons(state), ...hudButtons(state, now)], p.x, p.y);
  if (button) return clickButton(button.id, now);
  const slot = inventorySlots(state).find((s) => p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h);
  if (slot) { state.selectedItem = state.selectedItem === slot.item ? null : slot.item; sfx.click(); return; }
  if (state.panel) return;
  const hotspot = hotspotAt(p.x, p.y);
  if (hotspot) clickHotspot(hotspot, now);
});
window.addEventListener('keydown', (event) => {
  const intent = keyboardIntent(event.key, state.panel);
  if (!intent) return;
  const now = performance.now();
  if (intent === 'close') clickButton('close', now);
  else if (intent === 'light') { cycleLight(state, now); sfx.lightSwitch(); afterAction(); }
  else if (intent === 'hint') { takeHint(state, now); afterAction(); }
  else if (intent.startsWith('digit:')) clickButton(intent, now);
  else if (intent === 'enter') clickButton('keypad-enter', now);
  else if (intent === 'clear') clickButton('keypad-clear', now);
});

function frame(now) {
  state.tick = now;
  drawRoom(ctx, state, hoverId);
  drawHud(ctx, state, now);
  drawPanel(ctx, state);
  requestAnimationFrame(frame);
}
status.textContent = state.message;
requestAnimationFrame(frame);
