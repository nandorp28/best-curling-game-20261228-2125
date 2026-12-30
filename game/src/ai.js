// ai.js — the opposing skip. Reads the house the way a skip does: protect a
// lead with guards, remove shot rock, draw behind cover, and use hammer
// last. Difficulty is honest error on line and weight, not cheating physics.

import {
  DIFFICULTIES, SHEET, drawSpeedTo, distanceToButton, isInHouse, speedToPower,
} from './config.js';
import { houseStonesByDistance, scoreEnd } from './rules.js';

function jitter(amount) {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5 * amount;
}

// Aim a draw at a resting spot: pick the turn that curls toward the button,
// start the line wide of the spot, and let the late curl bring it home.
function planDraw(targetX, targetY, difficulty, call) {
  const spin = targetY >= SHEET.centreY ? -1 : 1;
  const curlDrift = 62; // px the stone bends over a full draw
  const startY = targetY - spin * curlDrift;
  const angle = Math.atan2(startY - SHEET.centreY, targetX - SHEET.hackX);
  const speed = drawSpeedTo(targetX) + 7 + jitter(difficulty.weightError);
  return finishPlan(call, angle + jitter(difficulty.aimError), speed, spin);
}

function planTakeout(target, difficulty, peel) {
  const spin = target.y >= SHEET.centreY ? -1 : 1;
  const angle = Math.atan2(target.y - SHEET.centreY, target.x - SHEET.hackX);
  const speed = (peel ? 452 : 408) + jitter(difficulty.weightError * 1.4);
  return finishPlan(peel ? 'PEEL' : 'TAKEOUT', angle + jitter(difficulty.aimError), speed, spin);
}

function finishPlan(call, angle, speed, spin) {
  return { call, angle, speed, spin, power: speedToPower(speed) };
}

function openDrawSpot(stones, team) {
  const spots = [
    { x: SHEET.teeX, y: SHEET.centreY },
    { x: SHEET.teeX - 34, y: SHEET.centreY - 42 },
    { x: SHEET.teeX - 34, y: SHEET.centreY + 42 },
    { x: SHEET.teeX + 40, y: SHEET.centreY - 30 },
    { x: SHEET.teeX + 40, y: SHEET.centreY + 30 },
    { x: SHEET.teeX - 70, y: SHEET.centreY },
  ];
  let best = spots[0];
  let bestClearance = -1;
  for (const spot of spots) {
    let clearance = 999;
    for (const stone of stones) {
      if (stone.removed) continue;
      clearance = Math.min(clearance, Math.hypot(stone.x - spot.x, stone.y - spot.y));
    }
    // Prefer spots near the button that no stone is sitting on.
    const value = clearance - Math.hypot(spot.x - SHEET.teeX, spot.y - SHEET.centreY) * 0.4;
    if (value > bestClearance) { bestClearance = value; best = spot; }
  }
  void team;
  return best;
}

// Decide the AI's shot from the state of the end. Returns a plan the main
// loop delivers exactly like a human shot, sweeping included.
export function chooseAiShot(state) {
  const difficulty = DIFFICULTIES[state.difficulty];
  const team = state.currentTeam;
  const ranked = houseStonesByDistance(state.stones);
  const count = scoreEnd(state.stones);
  const thrown = state.thrownByTeam[0] + state.thrownByTeam[1];
  const lastStone = state.thrownByTeam[team] === 7;
  const guards = state.stones.filter(
    (s) => !s.removed && s.team === team && s.x > SHEET.farHogX && !isInHouse(s),
  );

  // Hammer's last stone with the end on the line: draw for the win.
  if (lastStone && count.team !== team) {
    const spot = openDrawSpot(state.stones, team);
    return planDraw(spot.x, spot.y, difficulty, 'DRAW FOR THE END');
  }
  // Opponent sits shot rock: remove it, unless it is buried behind a guard.
  if (ranked.length && ranked[0].team !== team && thrown >= 4) {
    const shot = ranked[0];
    const buried = state.stones.some((s) => !s.removed && s.team !== team
      && s.x < shot.x - 46 && Math.abs(s.y - shot.y) < 30 && !isInHouse(s));
    if (!buried) return planTakeout(shot, difficulty, count.points >= 2);
    const spot = openDrawSpot(state.stones, team);
    return planDraw(spot.x, spot.y, difficulty, 'DRAW BEHIND COVER');
  }
  // Ahead late with hammer gone: guards make the opponent earn it.
  const leading = state.scores[team] > state.scores[1 - team];
  if (leading && state.end >= state.totalEnds - 1 && guards.length === 0 && thrown < 10) {
    return planDraw(SHEET.teeX - 128, SHEET.centreY + jitter(26), difficulty, 'CENTRE GUARD');
  }
  // Early stones set the table: a corner guard, then draws behind it.
  if (thrown <= 1 && state.hammer !== team) {
    const side = Math.random() < 0.5 ? -1 : 1;
    return planDraw(SHEET.teeX - 118, SHEET.centreY + side * 92, difficulty, 'CORNER GUARD');
  }
  const spot = openDrawSpot(state.stones, team);
  const call = distanceToButton({ x: spot.x, y: spot.y }) < 12 ? 'DRAW TO THE BUTTON' : 'DRAW';
  return planDraw(spot.x, spot.y, difficulty, call);
}
