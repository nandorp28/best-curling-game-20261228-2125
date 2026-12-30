// shots.js — staged moments for screenshots, reached with ?shot=<name>.
// Each scene is a real position from a real end, frozen at the instant that
// shows the game best: a swept draw on its way home, the aim, the count,
// and the scoreboard. The same renderer draws them as any live frame.

import { SHEET, makeStone } from './config.js';

function place(state, team, x, y, handle) {
  const stone = makeStone(team, x, y);
  stone.id = state.nextId++;
  stone.thrown = true;
  stone.handle = handle;
  state.stones.push(stone);
  return stone;
}

function brushTrailTo(state, fromX, toX, bend, endY) {
  state.trail = [];
  for (let i = 0; i <= 42; i++) {
    const t = i / 42;
    state.trail.push({
      x: fromX + (toX - fromX) * t,
      y: SHEET.centreY + (endY - SHEET.centreY) * t * t + bend * Math.sin(t * Math.PI),
    });
  }
}

function iceSpray(state, x, y) {
  state.particles = [];
  for (let i = 0; i < 46; i++) {
    const a = -0.9 + (i % 12) * 0.16;
    const d = 18 + (i * 37) % 66;
    state.particles.push({
      x: x + Math.cos(a) * d, y: y + Math.sin(a) * d * 0.8,
      vx: 0, vy: 0, r: 1.6 + (i % 4), life: 0.95 - (i % 5) * 0.13,
      colour: i % 3 ? '#ffffff' : '#bfe6f2',
    });
  }
}

// Cover: end 6, Ember sweeping a draw around the guard toward shot rock,
// both teams in the house, hammer and score in the HUD.
export function stageCoverShot(state) {
  state.end = 6; state.totalEnds = 8; state.hammer = 0;
  state.scores = [5, 4]; state.currentTeam = 0;
  state.thrownByTeam = [6, 7];
  state.call = 'DRAW AROUND GUARD';
  state.power = 46; state.spin = -1; state.phase = 'sliding';
  state.sweeping = true; state.frozen = true;
  place(state, 1, SHEET.teeX - 128, SHEET.centreY - 6, 0.4);   // Tide guard
  place(state, 1, SHEET.teeX + 18, SHEET.centreY + 30, 2.1);   // Tide shot rock
  place(state, 0, SHEET.teeX - 44, SHEET.centreY + 66, 1.2);   // Ember in the eight
  place(state, 1, SHEET.teeX + 74, SHEET.centreY - 58, 2.8);
  place(state, 0, SHEET.teeX - 96, SHEET.centreY - 88, 0.9);
  place(state, 0, SHEET.teeX + 96, SHEET.centreY + 74, 1.7);
  place(state, 1, SHEET.teeX - 170, SHEET.centreY + 104, 0.2); // corner guard
  const thrown = place(state, 0, SHEET.teeX - 232, SHEET.centreY + 52, 5.4);
  thrown.moving = true; thrown.vx = 128; thrown.vy = -22; thrown.spin = -1;
  state.activeStone = thrown;
  brushTrailTo(state, SHEET.hackX + 30, thrown.x - 16, 20, thrown.y);
  iceSpray(state, thrown.x + 26, thrown.y - 6);
  state.banner = { text: 'SWEEP! HOLD THE LINE', sub: 'Ember drawing around the guard for shot rock' };
}

// Aim: the skip's view before delivery — predicted curl, weight, turn.
export function stageAimShot(state) {
  state.end = 3; state.totalEnds = 8; state.hammer = 1;
  state.scores = [2, 2]; state.currentTeam = 0;
  state.thrownByTeam = [4, 4];
  state.call = 'DRAW TO THE BUTTON';
  state.power = 41; state.spin = 1; state.phase = 'aim';
  state.angle = -0.095; state.frozen = true;
  place(state, 1, SHEET.teeX - 126, SHEET.centreY + 4, 0.5);
  place(state, 0, SHEET.teeX - 30, SHEET.centreY - 52, 1.4);
  place(state, 1, SHEET.teeX + 44, SHEET.centreY + 40, 2.4);
  place(state, 0, SHEET.teeX + 88, SHEET.centreY - 70, 0.8);
  place(state, 1, SHEET.teeX - 178, SHEET.centreY - 102, 1.9);
  state.banner = { text: 'END 3 — EMBER TO THROW', sub: 'Aim the line, set the weight, pick the turn' };
}

// Count: the end just finished, counting stones ringed in gold.
export function stageCountShot(state) {
  state.end = 6; state.totalEnds = 8; state.hammer = 1;
  state.scores = [7, 4]; state.currentTeam = 0;
  state.thrownByTeam = [8, 8];
  state.call = 'EMBER COUNTS 3';
  state.power = 45; state.spin = 1; state.phase = 'endScore';
  state.frozen = true; state.showScoreboard = false;
  place(state, 0, SHEET.teeX - 8, SHEET.centreY + 10, 0.6);
  place(state, 0, SHEET.teeX + 38, SHEET.centreY - 34, 1.8);
  place(state, 0, SHEET.teeX - 58, SHEET.centreY + 48, 2.6);
  place(state, 1, SHEET.teeX + 84, SHEET.centreY + 58, 1.1);
  place(state, 1, SHEET.teeX - 104, SHEET.centreY - 66, 0.3);
  place(state, 1, SHEET.teeX - 140, SHEET.centreY + 8, 2.2);
  place(state, 0, SHEET.teeX + 118, SHEET.centreY - 96, 1.5);
  state.banner = { text: 'EMBER COUNTS 3', sub: 'Three stones nearer the button than Tide’s best' };
}

// Scoreboard: the full match table after eight ends.
export function stageScoreboardShot(state) {
  state.end = 8; state.totalEnds = 8; state.hammer = 0;
  state.scores = [8, 6]; state.currentTeam = 0;
  state.thrownByTeam = [8, 8];
  state.call = 'MATCH TO EMBER';
  state.phase = 'gameOver'; state.frozen = true;
  state.endScores = [[0, 2], [2, 0], [1, 0], [0, 1], [2, 0], [3, 0], [0, 3], [0, 0]];
  state.scoreTitle = 'EMBER WINS 8 — 6';
  state.scoreSub = 'Eight ends · hammer decided the last two';
  place(state, 0, SHEET.teeX - 16, SHEET.centreY + 6, 0.7);
  place(state, 1, SHEET.teeX + 52, SHEET.centreY - 40, 2.0);
  place(state, 0, SHEET.teeX - 120, SHEET.centreY - 30, 1.3);
}

export function stageShotScene(state, name) {
  if (name === 'cover') stageCoverShot(state);
  else if (name === 'aim') stageAimShot(state);
  else if (name === 'count') stageCountShot(state);
  else if (name === 'scoreboard') stageScoreboardShot(state);
  else return false;
  return true;
}
