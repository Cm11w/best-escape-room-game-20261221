// REDLIGHT engine: the chained lock state machine. Pure logic, no DOM, so tests drive it directly.
// Chain: aperture dial -> develop the mirrored print -> reversed keypad code -> UV chain dials + brass key.

import {
  APERTURE_SEQUENCE, BATH_ORDER, CHAIN_SEQUENCE, CORRECT_TIMER, HINTS, HINT_STALL_MS,
  PHOTO_CODE, SAFE_CODE, TRUE_NEGATIVE,
} from './data.js';

export function createGame(now = 0) {
  return {
    stage: 'aperture', // aperture -> develop -> keypad -> chain -> escaped
    light: 'red',
    unlockedLights: ['white', 'red'],
    inventory: [],
    selectedItem: null,
    paper: 0,
    negative: null,
    apertureSet: [],
    bathOrder: [],
    timer: 30,
    keypadEntry: '',
    chainDials: ['WAVE', 'STAR', 'FLAME'],
    cabinetOpen: false, safeOpen: false, doorOpen: false,
    printsDeveloped: 0, printsRuined: 0, hintsUsed: 0, hintTier: 0,
    startedAt: now, lastProgressAt: now, finishedAt: null,
    message: 'Locked in the darkroom. The contact sheet circles three f-stops — start there.',
    panel: null,
  };
}

function progress(state, now, message) {
  state.lastProgressAt = now; state.hintTier = 0;
  if (message) state.message = message;
  return state;
}
function give(state, item) { if (!state.inventory.includes(item)) state.inventory.push(item); }

export function objective(state) {
  return {
    aperture: 'LOCK 1/3 · Open the aperture-dial cabinet (clue: the contact sheet)',
    develop: 'Develop the safe negative: right baths, right timer — the clue does not exist yet',
    keypad: 'LOCK 2/3 · The print reads 9137 mirrored. The enlarger flips everything…',
    chain: 'LOCK 3/3 · UV light reveals the chain order beside the door',
    escaped: 'You developed your way out.',
  }[state.stage];
}

// --- Lock 1: aperture dial sequence -------------------------------------------------
export function setApertureStop(state, stop, now = 0) {
  if (state.cabinetOpen) return state;
  const expected = APERTURE_SEQUENCE[state.apertureSet.length];
  if (stop !== expected) {
    state.apertureSet = [];
    state.message = `The dial clicks back to zero. f/${stop} is not next — re-read the circled f-stops.`;
    return state;
  }
  state.apertureSet.push(stop);
  if (state.apertureSet.length < APERTURE_SEQUENCE.length) {
    return progress(state, now, `f/${stop} set. ${APERTURE_SEQUENCE.length - state.apertureSet.length} stop(s) to go.`);
  }
  state.cabinetOpen = true; state.stage = 'develop';
  give(state, 'canister'); give(state, 'paper'); state.paper = Math.max(state.paper, 3);
  return progress(state, now, 'Cabinet open: a film canister and photo paper. Now develop the frame that shows the safe.');
}

// --- Developing: bath order + timer + the true negative -----------------------------
export function chooseNegative(state, id, now = 0) {
  state.negative = id;
  // Neutral feedback only: naming the right frame here would make clicking every
  // negative a free oracle. The player deduces it from the contact-sheet thumbnail
  // (a heavy steel door with a round dial) matched against the frame labels.
  return progress(state, now, `Frame "${id}" loaded in the enlarger. Its edge print sets the timer.`);
}
export function pushBath(state, bath) {
  if (!state.bathOrder.includes(bath) && state.bathOrder.length < 3) state.bathOrder.push(bath);
  return state;
}
export function clearBaths(state) { state.bathOrder = []; return state; }
export function setTimer(state, seconds) { state.timer = seconds; return state; }
export function refillPaper(state, now = 0) {
  if (!state.cabinetOpen) { // the paper stock is Lock 1's reward; the drawer refills only after it
    state.message = 'No loose paper yet — the aperture cabinet holds the stock. Open it first.';
    return state;
  }
  state.paper = Math.max(state.paper, 3); give(state, 'paper');
  return progress(state, now, 'Fresh photo paper from the drawer. Ruined prints never soft-lock you.');
}

export function developPrint(state, now = 0) {
  if (!state.inventory.includes('canister')) { state.message = 'No film canister yet — the cabinet first.'; return state; }
  if (state.paper <= 0) { state.message = 'No photo paper. The drawer under the trays has more.'; return state; }
  if (!state.negative) { state.message = 'Load a negative from the contact sheet first.'; return state; }
  if (state.bathOrder.length < 3) { state.message = 'Choose all three baths, in order, before developing.'; return state; }
  if (state.light !== 'dark') { // photo paper fogs in any light: total dark is a real step, not set dressing
    state.message = 'Too much light — photo paper fogs. Hit LIGHTS OUT and develop in total dark. (No paper wasted.)';
    return state;
  }
  state.paper -= 1;
  const rightOrder = state.bathOrder.join() === BATH_ORDER.join();
  const rightTimer = state.timer === CORRECT_TIMER;
  const rightFrame = state.negative === TRUE_NEGATIVE;
  state.bathOrder = [];
  if (!(rightOrder && rightTimer && rightFrame)) {
    state.printsRuined += 1;
    const why = !rightFrame ? 'the wrong frame — no safe in this picture'
      : !rightOrder ? 'the baths were out of order — the image fogged to grey'
      : `the timer was ${state.timer}s, not the 60s on the negative edge`;
    state.message = `Print ruined: ${why}. Paper left: ${state.paper}. The drawer refills you.`;
    return state; // a ruined print is a lesson, never a soft-lock
  }
  state.printsDeveloped += 1; state.stage = 'keypad'; give(state, 'print');
  return progress(state, now, `The image surfaces: a safe keypad reading ${PHOTO_CODE} — mirrored. "The enlarger flips everything."`);
}

// --- Lock 2: keypad, reversed code only ----------------------------------------------
export function pressKeypadDigit(state, digit) {
  if (state.keypadEntry.length < 4) state.keypadEntry += String(digit);
  return state;
}
export function submitKeypad(state, now = 0) {
  const entered = state.keypadEntry; state.keypadEntry = '';
  if (state.safeOpen) return state;
  if (!state.inventory.includes('print')) { // Lock 2 cannot precede Lock 1 + developing:
    // without the developed print the code does not exist yet, however it was guessed.
    state.message = 'The keypad stays blank. No print, no code — develop the clue first.';
    return state;
  }
  if (entered === PHOTO_CODE) {
    state.message = `${PHOTO_CODE} is what the mirror showed. The safe wants the un-flipped code.`;
    return state;
  }
  if (entered !== SAFE_CODE) { state.message = 'The keypad buzzes red. Wrong code.'; return state; }
  state.safeOpen = true; state.stage = 'chain';
  give(state, 'brassKey'); give(state, 'uvTorch');
  if (!state.unlockedLights.includes('uv')) state.unlockedLights.push('uv');
  return progress(state, now, 'Safe open: a brass door key and a UV torch. What does UV light show beside the door?');
}

// --- Lock 3: UV chain dials + brass key ----------------------------------------------
export function turnChainDial(state, index, symbols) {
  const cur = symbols.indexOf(state.chainDials[index]);
  state.chainDials[index] = symbols[(cur + 1) % symbols.length];
  return state;
}
export function tryDoor(state, now = 0) {
  if (state.doorOpen) return state;
  if (!state.inventory.includes('brassKey')) { state.message = 'Chained and key-locked. You need the brass key from the safe.'; return state; }
  if (state.chainDials.join() !== CHAIN_SEQUENCE.join()) {
    state.message = `The chain holds: ${state.chainDials.join(' → ')} is not the UV order.`;
    return state;
  }
  state.doorOpen = true; state.stage = 'escaped'; state.finishedAt = now; state.light = 'white';
  return progress(state, now, 'MOON → KEY → EYE. The chain drops, the brass key turns, daylight floods in.');
}

export function endingGrade(state) {
  const seconds = Math.max(0, Math.round(((state.finishedAt ?? state.startedAt) - state.startedAt) / 1000));
  const score = 100 - state.hintsUsed * 12 - state.printsRuined * 8 - Math.max(0, Math.floor((seconds - 180) / 60)) * 4;
  const grade = score >= 92 ? 'S — Master Printer' : score >= 78 ? 'A — Darkroom Hand'
    : score >= 60 ? 'B — Careful Developer' : score >= 40 ? 'C — Fogged but Free' : 'D — Escaped, Barely';
  return { grade, score: Math.max(0, score), seconds, hints: state.hintsUsed, ruined: state.printsRuined, prints: state.printsDeveloped };
}

// --- Light modes and stall-only hints -------------------------------------------------
export function setLight(state, mode, now = 0) {
  if (mode === 'dark' && state.panel !== 'develop') { // matches the HUD lock: dark lives in the develop panel
    state.message = 'Total dark is for developing. Open the trays first.';
    return state;
  }
  if (mode === 'uv' && !state.unlockedLights.includes('uv')) {
    state.message = 'No UV torch yet — it is locked in the safe.';
    return state;
  }
  state.light = mode;
  if (mode === 'uv') progress(state, now, 'UV ink glows beside the door: MOON → KEY → EYE.');
  return state;
}
export function cycleLight(state, now = 0) {
  if (state.light === 'dark') return setLight(state, 'red', now); // safelight back on, never a white blast mid-develop
  const order = ['white', 'red', ...(state.unlockedLights.includes('uv') ? ['uv'] : [])];
  return setLight(state, order[(order.indexOf(state.light) + 1) % order.length] ?? 'red', now);
}
export function hintAvailable(state, now) { return now - state.lastProgressAt >= HINT_STALL_MS; }
export function takeHint(state, now) {
  if (!hintAvailable(state, now)) {
    const wait = Math.ceil((HINT_STALL_MS - (now - state.lastProgressAt)) / 1000);
    state.message = `No hint yet — hints unlock after 45s without progress (${wait}s to go).`;
    return null;
  }
  const tiers = HINTS[state.stage] ?? ['You are already out.'];
  const hint = tiers[Math.min(state.hintTier, tiers.length - 1)];
  state.hintTier += 1; state.hintsUsed += 1; state.lastProgressAt = now; // next tier needs a fresh stall
  state.message = `Hint: ${hint}`;
  return hint;
}
