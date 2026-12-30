// physics.js — how granite behaves on pebble: slide, curl, sweep, collide.
// Fixed-step integration lives in main.js; every function here advances the
// stones by one dt and reports what happened (impacts, stones leaving play).

import { PHYSICS, SHEET, STONE_RADIUS } from './config.js';

// Curl grows as the stone slows: the turn bites hardest in the last metres,
// which is why a draw bends late and a takeout runs almost straight.
export function curlAcceleration(stone, sweeping) {
  const speed = Math.hypot(stone.vx, stone.vy);
  const bite = Math.max(0, 1 - speed / 520);
  const hold = sweeping ? PHYSICS.sweptCurlFactor : 1;
  return stone.spin * PHYSICS.curlStrength * (0.25 + bite) * hold;
}

// Advance one stone: friction against the direction of travel, curl across
// it. Sweeping in front of the stone cuts both, so the line straightens
// and the stone carries — the two things a real brush does.
export function stepStone(stone, dt, sweeping) {
  if (!stone.moving) return;
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < PHYSICS.restSpeed) {
    stone.vx = 0; stone.vy = 0; stone.moving = false;
    return;
  }
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const friction = sweeping ? PHYSICS.sweptFriction : PHYSICS.iceFriction;
  const curl = curlAcceleration(stone, sweeping);
  // Lateral direction is travel rotated a quarter turn; spin picks the side.
  stone.vx += (-uy * curl - ux * friction) * dt;
  stone.vy += (ux * curl - uy * friction) * dt;
  const newSpeed = Math.hypot(stone.vx, stone.vy);
  if (newSpeed < PHYSICS.restSpeed && speed < 26) {
    stone.vx = 0; stone.vy = 0; stone.moving = false;
    return;
  }
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.handle += stone.spin * dt * 0.9;
}

// Equal-mass elastic collision with a whisper of loss. Returns the impact
// strength (closing speed) so the caller can clack, spark and shake.
export function resolveStoneCollision(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = STONE_RADIUS * 2;
  if (dist === 0 || dist >= minDist) return 0;
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) / 2;
  a.x -= nx * overlap; a.y -= ny * overlap;
  b.x += nx * overlap; b.y += ny * overlap;
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 0) return 0;
  const impulse = closing * (1 + PHYSICS.restitution) / 2;
  a.vx -= impulse * nx; a.vy -= impulse * ny;
  b.vx += impulse * nx; b.vy += impulse * ny;
  // A glancing hit hands some turn across, like real granite does.
  const turnShare = (a.spin - b.spin) * 0.18;
  a.spin = (a.spin - turnShare) * 0.55;
  b.spin = (b.spin + turnShare) * 0.55;
  a.moving = Math.hypot(a.vx, a.vy) >= PHYSICS.restSpeed;
  b.moving = Math.hypot(b.vx, b.vy) >= PHYSICS.restSpeed;
  a.hitAny = true; b.hitAny = true;
  return closing;
}

export function resolveAllCollisions(stones, onImpact) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i];
      const b = stones[j];
      if (a.removed || b.removed) continue;
      const impact = resolveStoneCollision(a, b);
      if (impact > 12) onImpact(a, b, impact);
    }
  }
}

// A stone fully past the back line or off the side of the sheet is out of
// play the moment it crosses, however it got there.
export function stoneOutOfPlay(stone) {
  return stone.x - STONE_RADIUS > SHEET.backLineX
    || stone.y + STONE_RADIUS < SHEET.top
    || stone.y - STONE_RADIUS > SHEET.bottom
    || stone.x + STONE_RADIUS < SHEET.left;
}

export function anyStoneMoving(stones) {
  return stones.some((s) => s.moving && !s.removed);
}

// Simulate a thrown stone alone (no collisions) to draw the predicted line:
// the dotted arc the skip sees while aiming, curl included.
export function predictPath(angle, speed, spin, steps = 560) {
  const ghost = {
    x: SHEET.hackX, y: SHEET.centreY,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    spin, handle: 0, moving: true, hitAny: false, removed: false,
  };
  const points = [];
  const dt = 1 / 60;
  for (let i = 0; i < steps && ghost.moving; i++) {
    stepStone(ghost, dt, false);
    if (i % 6 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (ghost.x > SHEET.backLineX) break;
  }
  points.push({ x: ghost.x, y: ghost.y });
  return points;
}
