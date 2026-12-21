// REDLIGHT tests: full chain, mirrored-code rejection, ruined-print recovery, stall hints,
// honest counts, and a byte-identical dossier under the cap. Run: node --test tests/redlight.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { HOTSPOTS, LIGHT_MODES, NEGATIVES, ROOM_OBJECTS, TRUE_NEGATIVE, examineText, lockCombinations } from '../game/src/data.js';
import { drawPanel, panelButtons } from '../game/src/hud.js';
import {
  chooseNegative, createGame, cycleLight, developPrint, endingGrade, hintAvailable,
  pressKeypadDigit, pushBath, refillPaper, setApertureStop, setLight, setTimer,
  submitKeypad, takeHint, tryDoor, turnChainDial,
} from '../game/src/engine.js';
import { CHAIN_SYMBOLS } from '../game/src/data.js';
import { shotState } from '../game/src/shots.js';

function solveToSafe(s) {
  ['2.8', '8', '16'].forEach((stop, i) => setApertureStop(s, stop, 1000 * (i + 1)));
  chooseNegative(s, 'steel-doorway', 5000);
  ['developer', 'stop', 'fix'].forEach((b) => pushBath(s, b));
  setTimer(s, 60); s.panel = 'develop'; setLight(s, 'dark', 5500); developPrint(s, 6000); s.panel = null;
  return s;
}

test('full chain escapes: dial -> develop -> reversed keypad -> UV chain + key', () => {
  const s = solveToSafe(createGame(0));
  assert.equal(s.stage, 'keypad');
  assert.ok(s.inventory.includes('print'));
  '7319'.split('').forEach((d) => pressKeypadDigit(s, d));
  submitKeypad(s, 9000);
  assert.equal(s.stage, 'chain');
  assert.ok(s.inventory.includes('brassKey') && s.inventory.includes('uvTorch'));
  setLight(s, 'uv', 10000);
  for (let i = 0; i < 3; i++) [0, 1, 2].forEach((d) => turnChainDial(s, d, CHAIN_SYMBOLS));
  assert.deepEqual(s.chainDials, ['MOON', 'KEY', 'EYE']);
  tryDoor(s, 150000);
  assert.equal(s.stage, 'escaped');
  assert.match(endingGrade(s).grade, /^[SABCD] —/);
});

test('the raw photo code 9137 is rejected; only the un-flipped 7319 opens', () => {
  const s = solveToSafe(createGame(0));
  '9137'.split('').forEach((d) => pressKeypadDigit(s, d));
  submitKeypad(s, 9000);
  assert.equal(s.safeOpen, false);
  assert.match(s.message, /mirror/);
});

test('wrong bath order and wrong timer ruin prints without soft-locking', () => {
  const s = createGame(0);
  ['2.8', '8', '16'].forEach((stop, i) => setApertureStop(s, stop, 1000 * i));
  chooseNegative(s, 'steel-doorway', 4000);
  s.panel = 'develop'; setLight(s, 'dark', 4500);
  ['fix', 'stop', 'developer'].forEach((b) => pushBath(s, b));
  setTimer(s, 60); developPrint(s, 5000);
  assert.equal(s.printsRuined, 1);
  ['developer', 'stop', 'fix'].forEach((b) => pushBath(s, b));
  setTimer(s, 30); developPrint(s, 6000);
  assert.equal(s.printsRuined, 2);
  refillPaper(s, 7000);
  assert.ok(s.paper >= 3);
  ['developer', 'stop', 'fix'].forEach((b) => pushBath(s, b));
  setTimer(s, 60); developPrint(s, 8000);
  assert.equal(s.stage, 'keypad'); // recovered: no soft-lock
});

test('wrong aperture stop resets the dial sequence', () => {
  const s = createGame(0);
  setApertureStop(s, '2.8', 1000);
  setApertureStop(s, '4', 2000);
  assert.deepEqual(s.apertureSet, []);
  assert.equal(s.cabinetOpen, false);
});

test('hint is locked before a 45s stall and tiered after it', () => {
  const s = createGame(0);
  assert.equal(hintAvailable(s, 44999), false);
  assert.equal(takeHint(s, 1000), null);
  assert.equal(hintAvailable(s, 45000), true);
  assert.match(takeHint(s, 45000), /contact sheet/);
  assert.equal(takeHint(s, 46000), null); // next tier needs a fresh stall
  assert.match(takeHint(s, 90000), /f\/2\.8/);
});

test('light modes: UV locked until the torch, dark only while developing', () => {
  const s = createGame(0);
  setLight(s, 'uv', 1000); assert.equal(s.light, 'red');
  setLight(s, 'dark', 1000); assert.equal(s.light, 'red');
  cycleLight(s, 1000); assert.equal(s.light, 'white');
  const s2 = solveToSafe(createGame(0));
  '7319'.split('').forEach((d) => pressKeypadDigit(s2, d));
  submitKeypad(s2, 9000);
  setLight(s2, 'uv', 10000); assert.equal(s2.light, 'uv');
});

test('title counts are real data', () => {
  assert.equal(HOTSPOTS.length, 27);
  assert.equal(NEGATIVES.length, 24);
  assert.equal(ROOM_OBJECTS.length, 18);
  assert.equal(LIGHT_MODES.length, 4);
  assert.equal(new Set(HOTSPOTS.map((h) => h.id)).size, 27);
  assert.equal(lockCombinations(), 7 ** 3 * 10 ** 4 * 6 ** 3);
  assert.equal(lockCombinations(), 740880000);
});

test('shot presets are reachable engine states', () => {
  assert.equal(shotState('cover').stage, 'keypad');
  assert.equal(shotState('develop').light, 'dark');
  assert.equal(shotState('uv').light, 'uv');
  assert.equal(shotState('ending').stage, 'escaped');
});

test('dossier: two main.ts runs byte-identical and under the 163840 cap', () => {
  const root = new URL('..', import.meta.url).pathname;
  const runs = [0, 1].map(() => {
    const out = mkdtempSync(join(tmpdir(), 'redlight-out-'));
    execFileSync(process.execPath, ['main.ts'], { cwd: root, env: { ...process.env, MAKEFUN_OUTPUT_DIR: out } });
    return readFileSync(join(out, 'dossier.json'));
  });
  assert.ok(runs[0].equals(runs[1]), 'dossier differs between runs');
  const textBytes = Buffer.byteLength(JSON.parse(runs[0].toString()).text);
  assert.ok(textBytes < 163840, `dossier text ${textBytes} over cap`);
  for (const name of ['1-cover.jpg', '2-develop.jpg', '3-uv-chain.jpg', '4-ending.jpg']) {
    assert.ok(statSync(join(root, 'screenshots', name)).size <= 262144, `${name} over 256 KiB`);
  }
});

// --- Reviser regressions: defects proven by clicking the real canvas in headless Chromium ---

test('regression: developing in red light is refused and wastes no paper; total dark works', () => {
  const s = createGame(0);
  ['2.8', '8', '16'].forEach((stop, i) => setApertureStop(s, stop, 1000 * (i + 1)));
  chooseNegative(s, 'steel-doorway', 5000);
  ['developer', 'stop', 'fix'].forEach((b) => pushBath(s, b));
  setTimer(s, 60);
  const paperBefore = s.paper;
  developPrint(s, 6000); // room still red: the README promises total dark, so this must refuse
  assert.equal(s.printsDeveloped, 0);
  assert.equal(s.printsRuined, 0);
  assert.equal(s.paper, paperBefore);
  assert.match(s.message, /LIGHTS OUT/);
  s.panel = 'develop'; setLight(s, 'dark', 6500);
  developPrint(s, 7000);
  assert.equal(s.stage, 'keypad');
});

test('regression: total dark only inside the develop panel, matching the HUD lock', () => {
  const s = createGame(0);
  ['2.8', '8', '16'].forEach((stop, i) => setApertureStop(s, stop, 1000 * (i + 1)));
  assert.equal(s.stage, 'develop');
  setLight(s, 'dark', 5000); // panel closed: HUD shows DARK locked, engine must agree
  assert.equal(s.light, 'red');
  s.panel = 'develop';
  setLight(s, 'dark', 6000);
  assert.equal(s.light, 'dark');
  cycleLight(s, 7000); // L in the dark brings the safelight back, not a white blast
  assert.equal(s.light, 'red');
});

test('regression: UV wall examine text follows the current light, not load-time light', () => {
  assert.match(examineText('uv-writing', 'red'), /Blank wall/);
  assert.match(examineText('uv-writing', 'uv'), /MOON → KEY → EYE/);
  assert.match(examineText('enlarger', 'uv'), /flipped/);
});

// --- QA regressions: lock-chain bypasses and answer leaks proven on the previous build ---

test('regression: fresh game + correct keypad code is rejected until the print exists', () => {
  const s = createGame(0);
  '7319'.split('').forEach((d) => pressKeypadDigit(s, d));
  submitKeypad(s, 1000); // the old bypass: Lock 2 before Lock 1 and before developing
  assert.equal(s.safeOpen, false);
  assert.equal(s.stage, 'aperture');
  assert.ok(!s.inventory.includes('brassKey') && !s.inventory.includes('uvTorch'));
  assert.match(s.message, /No print, no code/);
  // Lock 1 alone is not enough either: the print itself must be developed.
  ['2.8', '8', '16'].forEach((stop, i) => setApertureStop(s, stop, 2000 + i));
  assert.equal(s.cabinetOpen, true);
  '7319'.split('').forEach((d) => pressKeypadDigit(s, d));
  submitKeypad(s, 3000);
  assert.equal(s.safeOpen, false);
  assert.equal(s.stage, 'develop');
});

test('regression: paper refill is gated on the cabinet being open', () => {
  const s = createGame(0);
  refillPaper(s, 1000); // old behaviour handed out paper before Lock 1
  assert.equal(s.paper, 0);
  assert.ok(!s.inventory.includes('paper'));
  assert.match(s.message, /cabinet/);
  ['2.8', '8', '16'].forEach((stop, i) => setApertureStop(s, stop, 2000 + i));
  s.paper = 0;
  refillPaper(s, 3000);
  assert.ok(s.paper >= 3);
  assert.ok(s.inventory.includes('paper'));
});

function panelTexts(state) {
  const texts = [];
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '',
    fillRect() {}, strokeRect() {}, save() {}, restore() {}, translate() {},
    beginPath() {}, arc() {}, stroke() {}, moveTo() {}, lineTo() {}, ellipse() {},
    createLinearGradient: () => ({ addColorStop() {} }),
    fillText: (t) => texts.push(String(t)),
  };
  drawPanel(ctx, state);
  return texts.join(' | ');
}

test('regression: chain symbol order is drawn only under UV light', () => {
  const s = createGame(0);
  s.panel = 'chain'; s.tick = 1200; s.light = 'red';
  const red = panelTexts(s); // old build drew MOON/KEY/EYE here, merely dimmed
  assert.doesNotMatch(red, /MOON|EYE|☾|◉/);
  assert.match(red, /\?/); // blank placeholder slots instead of the order
  s.light = 'white';
  assert.doesNotMatch(panelTexts(s), /MOON|EYE|☾|◉/);
  s.light = 'uv';
  const uv = panelTexts(s);
  assert.match(uv, /MOON/);
  assert.match(uv, /EYE/);
});

test('regression: no free answers in frame labels or the README', () => {
  const s = createGame(0);
  s.panel = 'negatives';
  const labels = panelButtons(s).map((b) => b.label).join(' | ');
  assert.doesNotMatch(labels, /SAFE|safe/); // the true frame no longer labels itself
  const truth = NEGATIVES.find((n) => n.id === TRUE_NEGATIVE);
  assert.equal(truth.id, 'steel-doorway'); // deducible from the steel-door thumbnail clue
  assert.doesNotMatch(truth.edge, /SAFE/);
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  assert.doesNotMatch(readme, /9137|7319|MOON → KEY|steel-doorway/);
});
