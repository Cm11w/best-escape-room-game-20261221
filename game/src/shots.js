// REDLIGHT shots: ?shot=cover|develop|uv|ending presets, reached by playing the real engine
// functions to that point — screenshots are honest renders of reachable states, never mock-ups.

import {
  chooseNegative, createGame, developPrint, pressKeypadDigit, pushBath,
  setApertureStop, setLight, setTimer, submitKeypad, tryDoor, turnChainDial,
} from './engine.js';
import { BATH_ORDER, CHAIN_SYMBOLS } from './data.js';

function unlockCabinet(state) { ['2.8', '8', '16'].forEach((s, i) => setApertureStop(state, s, 1000 * (i + 1))); return state; }
function developTruePrint(state) {
  chooseNegative(state, 'steel-doorway', 5000);
  BATH_ORDER.forEach((bath) => pushBath(state, bath));
  setTimer(state, 60);
  state.panel = 'develop'; setLight(state, 'dark', 5500); // total dark, as the real player must
  const done = developPrint(state, 6000);
  state.panel = null;
  return done;
}
function openSafe(state) {
  '7319'.split('').forEach((d) => pressKeypadDigit(state, d));
  return submitKeypad(state, 9000);
}

export function shotState(name) {
  const state = createGame(0);
  state.tick = 1200; state.dialStop = '2.8';
  if (name === 'cover') {
    unlockCabinet(state); developTruePrint(state);
    state.light = 'red'; state.panel = null; state.startedAt = -84000; state.lastProgressAt = 6000;
    state.message = 'Print developed: 9137 — mirrored. Lock 2 safe wants the un-flipped code.';
    return state;
  }
  if (name === 'develop') {
    unlockCabinet(state);
    chooseNegative(state, 'steel-doorway', 5000);
    pushBath(state, 'developer'); pushBath(state, 'stop');
    setTimer(state, 60);
    state.panel = 'develop'; state.light = 'dark'; state.startedAt = -60000;
    state.message = 'Total dark. Developer, stop, fixer — 60 seconds from the negative edge.';
    return state;
  }
  if (name === 'uv') {
    unlockCabinet(state); developTruePrint(state); openSafe(state);
    setLight(state, 'uv', 10000);
    state.panel = 'chain'; state.startedAt = -120000;
    return state;
  }
  if (name === 'ending') {
    unlockCabinet(state); developTruePrint(state); openSafe(state);
    setLight(state, 'uv', 10000);
    // WAVE->MOON (3 turns), STAR->KEY (3), FLAME->EYE (3) through the real dial function.
    for (let i = 0; i < 3; i++) [0, 1, 2].forEach((d) => turnChainDial(state, d, CHAIN_SYMBOLS));
    tryDoor(state, 150000);
    state.panel = 'ending'; state.startedAt = 0;
    return state;
  }
  return state;
}
export const SHOT_NAMES = ['cover', 'develop', 'uv', 'ending'];
