// REDLIGHT data: every named hotspot, negative, object, bath and clue the room is built from.
// The counts in the title are read from these arrays, never typed twice.

export const TITLE = 'REDLIGHT — the clue only exists once you develop it';
export const SUBTITLE = '1 room · 3 locks · 27 hotspots · 24 negatives · 4 light modes';

export const LIGHT_MODES = [
  { id: 'white', name: 'White light', key: 'W' },
  { id: 'red', name: 'Red safelight', key: 'R' },
  { id: 'uv', name: 'UV torch', key: 'U' },
  { id: 'dark', name: 'Total dark (developing)', key: 'D' },
];

export const F_STOPS = ['2.8', '4', '5.6', '8', '11', '16', '22'];
export const APERTURE_SEQUENCE = ['2.8', '8', '16']; // circled on the contact sheet, in plain sight
export const BATHS = [
  { id: 'developer', name: 'DEVELOPER', tint: '#c98a3d' },
  { id: 'stop', name: 'STOP BATH', tint: '#7fa6a0' },
  { id: 'fix', name: 'FIXER', tint: '#8d9bb5' },
];
export const BATH_ORDER = ['developer', 'stop', 'fix']; // the torn wall chart, read top to bottom
export const TIMER_CHOICES = [30, 45, 60, 90];
export const CORRECT_TIMER = 60; // printed on the edge of the true negative: "60s"
export const SAFE_CODE = '7319';
export const PHOTO_CODE = [...SAFE_CODE].reverse().join(''); // the enlarger flips everything: 9137
export const CHAIN_SYMBOLS = ['MOON', 'KEY', 'EYE', 'WAVE', 'STAR', 'FLAME'];
export const CHAIN_SEQUENCE = ['MOON', 'KEY', 'EYE']; // written in UV ink beside the door
export const HINT_STALL_MS = 45000;

// Honest lock search space, computed from the data above: aperture dial^3 x keypad^4 x chain dials^3.
export function lockCombinations() {
  return F_STOPS.length ** APERTURE_SEQUENCE.length * 10 ** SAFE_CODE.length * CHAIN_SYMBOLS.length ** CHAIN_SEQUENCE.length;
}

// 24 named negatives in the canister. One shows the safe; its edge number sets the timer.
export const NEGATIVES = [
  'harbour-fog', 'sister-laughing', 'roof-pigeons', 'market-awnings', 'train-window',
  'cat-on-enlarger', 'wedding-steps', 'rain-gutter', 'orchard-ladder', 'bus-stop-night',
  'steel-doorway', 'hands-in-tray', 'negative-strip-test', 'studio-chair', 'river-bridge',
  'birthday-candles', 'empty-theatre', 'snow-boots', 'greenhouse-glass', 'portrait-turned',
  'corridor-arch', 'chemical-bottles', 'contact-sheet-self', 'last-frame-blank',
].map((name, i) => ({ id: name, frame: i + 1, edge: name === 'steel-doorway' ? '60s' : `${20 + ((i * 7) % 50)}s` }));
// Neutral label: the frame is found by matching the contact-sheet thumbnail (heavy
// steel door, round dial) to this scene name — never by a label that says SAFE.
export const TRUE_NEGATIVE = 'steel-doorway';

// 18 named room objects drawn in the single frame.
export const ROOM_OBJECTS = [
  'hanging-print-line', 'contact-sheet', 'enlarger', 'aperture-cabinet', 'three-bath-trays',
  'torn-bath-chart', 'safe-with-keypad', 'chained-door', 'chemical-shelf', 'paper-drawer',
  'sink-and-tap', 'wall-clock', 'safelight-lamp', 'negative-binder', 'tongs-and-clips',
  'stool', 'floor-drain', 'uv-ink-writing',
];

// 27 clickable hotspots, [x, y, w, h] in the 1280x800 room. action: what the engine does with a click.
export const HOTSPOTS = [
  ['hanging-prints', 'Hanging prints', 250, 84, 560, 86, 'examine'],
  ['contact-sheet', 'Contact sheet — f/2.8 f/8 f/16 circled', 330, 196, 300, 150, 'negatives'],
  ['enlarger', 'Enlarger', 60, 250, 190, 250, 'examine'],
  ['aperture-cabinet', 'LOCK 1 · Aperture dial cabinet', 60, 512, 210, 128, 'aperture'],
  ['developer-tray', 'Tray 1 · DEVELOPER', 300, 500, 150, 96, 'develop'],
  ['stop-tray', 'Tray 2 · STOP BATH', 462, 500, 150, 96, 'develop'],
  ['fixer-tray', 'Tray 3 · FIXER', 624, 500, 150, 96, 'develop'],
  ['torn-chart', 'Torn bath chart', 660, 210, 150, 130, 'examine'],
  ['safe-keypad', 'LOCK 2 · Safe keypad', 838, 330, 180, 210, 'keypad'],
  ['chained-door', 'LOCK 3 · Chained door', 1046, 190, 190, 450, 'chain'],
  ['chemical-shelf', 'Chemical shelf', 60, 150, 220, 78, 'examine'],
  ['paper-drawer', 'Photo paper drawer', 300, 614, 220, 52, 'paper'],
  ['sink', 'Sink and tap', 540, 614, 234, 52, 'examine'],
  ['wall-clock', 'Wall clock', 850, 120, 92, 92, 'examine'],
  ['safelight', 'Red safelight lamp', 960, 96, 70, 60, 'light'],
  ['negative-binder', 'Negative binder (24 frames)', 838, 560, 180, 80, 'negatives'],
  ['tongs', 'Tongs and clips', 786, 500, 44, 96, 'examine'],
  ['stool', 'Wobbly stool', 150, 646, 90, 44, 'examine'],
  ['floor-drain', 'Floor drain', 660, 668, 80, 24, 'examine'],
  ['timer-dial', 'Develop timer dial', 786, 400, 44, 80, 'develop'],
  ['uv-writing', 'Wall beside the door', 1018, 190, 26, 450, 'examine'],
  ['window-blind', 'Blackout blind', 40, 84, 180, 56, 'examine'],
  ['coat-hook', 'Coat hook, empty', 1028, 120, 60, 50, 'examine'],
  ['spare-bulb', 'Spare safelight bulb', 290, 150, 36, 50, 'examine'],
  ['waste-bin', 'Bin of ruined prints', 40, 646, 80, 44, 'examine'],
  ['key-hook', 'Key hook — no key', 1046, 150, 60, 36, 'examine'],
  ['floor-mat', 'Rubber floor mat', 380, 668, 220, 24, 'examine'],
].map(([id, label, x, y, w, h, action]) => ({ id, label, x, y, w, h, action }));

export const ITEMS = {
  canister: { name: 'Film canister', glyph: '◎' },
  paper: { name: 'Photo paper', glyph: '▭' },
  print: { name: 'Print: 9137 mirrored', glyph: '▣' },
  brassKey: { name: 'Brass door key', glyph: '⚿' },
  uvTorch: { name: 'UV torch', glyph: '☀' },
};

export const HINTS = {
  aperture: ['The contact sheet circles three f-stops. Read them left to right.', 'Set the cabinet dial to f/2.8, then f/8, then f/16, pressing SET each time.'],
  develop: ['One negative shows a heavy steel door. Its edge number is the timer. The torn chart lists the baths top to bottom.', 'Pick the "steel-doorway" frame, baths DEVELOPER → STOP → FIXER, timer from its edge print, then DEVELOP in total dark.'],
  keypad: ['The print shows 9137, but the enlarger flips everything. What does the safe actually want?', 'Reverse the print: enter 7319 on the keypad.'],
  chain: ['The UV torch reveals writing the white light hides. Shine it beside the door.', 'UV order is MOON → KEY → EYE. Set the three chain dials, then use the brass key.'],
};

// Examine text is a function of the CURRENT light, never captured once at load:
// the UV ink line must appear only while the torch is actually on.
const EXAMINE = {
  'hanging-prints': 'Seven prints drying. None of them shows a code — the clue is not developed yet.',
  enlarger: 'The enlarger projects the negative flipped. Whatever it prints, read it mirrored.',
  'torn-chart': 'Torn bath chart: 1 DEVELOPER, 2 STOP, 3 FIXER. Top to bottom.',
  'chemical-shelf': 'Developer, stop, fixer, wash. Labels facing out, like the chart.',
  sink: 'Cold water only. Ruined prints go in the bin, not here.',
  'wall-clock': '11:58. Two minutes to midnight, and the door is chained.',
  tongs: 'Print tongs. Your fingers stay out of the fixer.',
  stool: 'A wobbly stool. Standing on it shows the same locked room, taller.',
  'floor-drain': 'A drain. No key glinting down there.',
  'window-blind': 'Blackout blind, taped at the edges. No daylight, no exit.',
  'coat-hook': 'An empty coat hook. Whoever locked you in took their coat.',
  'spare-bulb': 'A spare red safelight bulb. The room stays red either way.',
  'waste-bin': 'Ruined prints. Every one taught you something.',
  'key-hook': 'A key hook with no key. The brass key must be locked up somewhere.',
  'floor-mat': 'A rubber mat, chemical-stained in rings.',
};
export function examineText(id, light) {
  if (id === 'uv-writing') return light === 'uv' ? 'UV ink: MOON → KEY → EYE.' : 'Blank wall in this light. Something could be written here…';
  return EXAMINE[id] ?? null;
}
