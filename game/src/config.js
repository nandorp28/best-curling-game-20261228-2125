// config.js — sheet geometry, teams and tuning constants for Button & Broom.
// The sheet runs left to right: hack on the left, house on the right,
// seen from directly above, exactly as a skip reads it from the far end.

export const VIEW = { width: 1280, height: 720 };

export const SHEET = {
  left: 64, right: 1216, top: 118, bottom: 612,
  hackX: 150, nearHogX: 330, farHogX: 812,
  teeX: 1012, centreY: 365, backLineX: 1162,
  houseRadii: [150, 102, 56, 23], // twelve-foot, eight-foot, four-foot, button
};

export const STONE_RADIUS = 17;
export const STONES_PER_TEAM = 8;
export const FREE_GUARD_STONES = 5; // five-rock rule: guards are protected early

export const TEAMS = [
  { id: 0, name: 'EMBER', short: 'EMB', colour: '#e8442e', dark: '#8f1d10', light: '#ffb59d', ink: '#fff3ec' },
  { id: 1, name: 'TIDE', short: 'TID', colour: '#0e8fa8', dark: '#075a6e', light: '#a8ecf5', ink: '#ecfbff' },
];

export const DIFFICULTIES = [
  { name: 'CLUB', aimError: 0.016, weightError: 26, label: 'Club — friendly skip' },
  { name: 'PRO', aimError: 0.008, weightError: 14, label: 'Pro — tour skip' },
  { name: 'ELITE', aimError: 0.0035, weightError: 7, label: 'Elite — world finalist' },
];

export const PHYSICS = {
  iceFriction: 47,        // px/s^2 of deceleration on clean pebble
  sweptFriction: 36,      // sweeping warms the ice: the stone runs farther
  curlStrength: 10.5,     // lateral px/s^2 at full turn, growing as speed dies
  sweptCurlFactor: 0.45,  // sweeping also holds the line straighter
  restitution: 0.93,      // granite on granite keeps almost all its pace
  restSpeed: 4,           // below this a stone is called stopped
  minThrowSpeed: 150,
  maxThrowSpeed: 485,
};

export function makeStone(team, x, y) {
  return {
    team, x, y, vx: 0, vy: 0, spin: 0, handle: Math.random() * 6.28,
    moving: false, thrown: false, hitAny: false, removed: false, id: 0,
  };
}

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y - SHEET.centreY);
}

export function isInHouse(stone) {
  return distanceToButton(stone) <= SHEET.houseRadii[0] + STONE_RADIUS * 0.4;
}

export function isInFreeGuardZone(stone) {
  return stone.x > SHEET.farHogX && stone.x < SHEET.teeX && !isInHouse(stone)
    && stone.y > SHEET.top && stone.y < SHEET.bottom;
}

export function weightName(power) {
  if (power < 34) return 'GUARD weight';
  if (power < 52) return 'DRAW weight';
  if (power < 66) return 'HACK weight';
  if (power < 84) return 'TAKEOUT weight';
  return 'PEEL weight';
}

export function powerToSpeed(power) {
  return PHYSICS.minThrowSpeed
    + (PHYSICS.maxThrowSpeed - PHYSICS.minThrowSpeed) * (power / 100);
}

export function speedToPower(speed) {
  return Math.round(100 * (speed - PHYSICS.minThrowSpeed)
    / (PHYSICS.maxThrowSpeed - PHYSICS.minThrowSpeed));
}

// Speed a stone needs at the hack to stop exactly at targetX, unswept.
export function drawSpeedTo(targetX) {
  const run = Math.max(40, targetX - SHEET.hackX);
  return Math.sqrt(2 * PHYSICS.iceFriction * run);
}
