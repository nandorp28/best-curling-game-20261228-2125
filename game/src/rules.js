// rules.js — the sport's laws, kept apart from the sliding: who counts,
// who holds hammer next, hog-line and free-guard protection.

import {
  FREE_GUARD_STONES, SHEET, distanceToButton, isInFreeGuardZone, isInHouse,
} from './config.js';

// Stones in the house, closest to the button first. Only the team with the
// closest stone scores, one point per stone nearer than the opponent's best.
export function houseStonesByDistance(stones) {
  return stones
    .filter((s) => !s.removed && isInHouse(s))
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
}

export function scoreEnd(stones) {
  const ranked = houseStonesByDistance(stones);
  if (ranked.length === 0) return { team: -1, points: 0, counting: [] };
  const winner = ranked[0].team;
  const counting = [];
  for (const stone of ranked) {
    if (stone.team !== winner) break;
    counting.push(stone);
  }
  return { team: winner, points: counting.length, counting };
}

// The team that scores gives hammer up; a blank end keeps it where it was,
// which is why skips blank ends on purpose.
export function hammerAfterEnd(currentHammer, scoredTeam) {
  if (scoredTeam === -1) return currentHammer;
  return 1 - scoredTeam;
}

// A delivered stone that stops short of the far hog line without touching
// another stone is hogged and removed.
export function isHogged(stone) {
  return stone.thrown && !stone.hitAny && stone.x < SHEET.farHogX;
}

// Five-rock rule: during the first stones of the end, an opponent's guard
// in the free guard zone may not be removed from play. Returns the guard
// that was illegally removed, or null when the shot was legal.
export function freeGuardViolation(before, stones, throwingTeam, stonesThrownThisEnd) {
  if (stonesThrownThisEnd > FREE_GUARD_STONES) return null;
  for (const snapshot of before) {
    if (snapshot.team === throwingTeam || snapshot.removed) continue;
    const guard = { x: snapshot.x, y: snapshot.y, removed: false };
    if (!isInFreeGuardZone(guard)) continue;
    const now = stones.find((s) => s.id === snapshot.id);
    if (now && now.removed) return now;
  }
  return null;
}

export function snapshotStones(stones) {
  return stones.map((s) => ({
    id: s.id, team: s.team, x: s.x, y: s.y, removed: s.removed,
  }));
}

export function restoreStones(stones, snapshot) {
  for (const snap of snapshot) {
    const stone = stones.find((s) => s.id === snap.id);
    if (!stone) continue;
    stone.x = snap.x; stone.y = snap.y;
    stone.vx = 0; stone.vy = 0; stone.moving = false;
    stone.removed = snap.removed;
  }
}

// Shot rock right now, for the HUD: whose stone is closest, and by how much
// the house is worth if the end stopped here.
export function currentCount(stones) {
  const result = scoreEnd(stones);
  if (result.team === -1) return null;
  return result;
}

export function stonesRemaining(thrownByTeam, team) {
  return Math.max(0, 8 - thrownByTeam[team]);
}
