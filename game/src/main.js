// main.js — Button & Broom: a complete curling match in the browser.
// Owns the match state and the turn loop (aim, deliver, sweep, settle,
// score the end, hammer passes), and wires physics, rules, the AI skip,
// synthesized sound and the top-down renderer together.

import {
  DIFFICULTIES, SHEET, TEAMS, drawSpeedTo, makeStone, powerToSpeed,
} from './config.js';
import {
  anyStoneMoving, predictPath, resolveAllCollisions, stepStone, stoneOutOfPlay,
} from './physics.js';
import {
  freeGuardViolation, hammerAfterEnd, isHogged, scoreEnd,
  snapshotStones, restoreStones,
} from './rules.js';
import { chooseAiShot } from './ai.js';
import {
  initAudio, playClack, playRelease, playScoreChime, playWhistle,
  setMuted, stopSlideAudio, updateSlideAudio,
} from './audio.js';
import {
  drawAimGuide, drawArena, drawBanner, drawBrushTrail, drawControlStrip,
  drawHelp, drawHud, drawParticles, drawScoreboard, drawSheet,
  drawStone, drawSweeper,
} from './render.js';
import { attachInput, pollHeldKeys } from './input.js';
import { stageShotScene } from './shots.js';

const canvas = document.getElementById('rink');
const g = canvas.getContext('2d');

const state = {
  phase: 'aim', // aim | sliding | aiThink | endScore | gameOver
  stones: [], activeStone: null, nextId: 1,
  end: 1, totalEnds: 8, hammer: 1, currentTeam: 0,
  scores: [0, 0], endScores: [], thrownByTeam: [0, 0],
  angle: -0.03, power: 45, spin: 1, call: 'DRAW TO THE BUTTON',
  sweeping: false, sweepHeld: false, particles: [], trail: [],
  banner: null, bannerUntil: 0, paused: false, help: false,
  mode: 'ai', difficulty: 1, modeLabel: 'VS AI · PRO · 8 ENDS',
  soundOn: true, frozen: false, showScoreboard: true,
  scoreTitle: '', scoreSub: '', snapshot: null, aiTimer: 0,
  replay: null, lastTrail: [], sweepPhase: 0, message: '',
};

function modeLabel() {
  state.modeLabel = state.mode === 'ai'
    ? `VS AI · ${DIFFICULTIES[state.difficulty].name} · ${state.totalEnds} ENDS`
    : `2 PLAYERS · HOTSEAT · ${state.totalEnds} ENDS`;
}

function showBanner(text, sub, seconds = 2.4) {
  state.banner = { text, sub };
  state.bannerUntil = performance.now() + seconds * 1000;
}

function startMatch() {
  state.stones = [];
  state.end = 1;
  state.scores = [0, 0];
  state.endScores = [];
  state.hammer = 1; // Tide holds hammer first; Ember throws first stone.
  modeLabel();
  startEnd();
  showBanner('END 1 — EMBER TO THROW', 'Tide holds hammer: last stone of the end');
}

function startEnd() {
  state.stones = [];
  state.thrownByTeam = [0, 0];
  state.currentTeam = 1 - state.hammer;
  state.trail = [];
  state.particles = [];
  state.activeStone = null;
  planHumanShot('DRAW TO THE BUTTON');
  state.phase = 'aim';
  maybeAiTurn();
}

function isAiTurn() {
  return state.mode === 'ai' && state.currentTeam === 1;
}

function maybeAiTurn() {
  if (isAiTurn() && state.phase === 'aim') {
    state.phase = 'aiThink';
    state.aiTimer = 1.15;
    const plan = chooseAiShot(state);
    state.aiPlan = plan;
    state.call = `TIDE: ${plan.call}`;
    state.power = Math.max(5, Math.min(100, plan.power));
    state.spin = plan.spin;
    state.angle = plan.angle;
  }
}

// Preset calls a skip would shout: they set line and weight, the player
// can still fine-tune both before delivering.
function planHumanShot(call) {
  state.call = call;
  if (call.startsWith('DRAW')) {
    state.power = Math.round((drawSpeedTo(SHEET.teeX) - 150) / 3.35) + 1;
    state.angle = state.spin > 0 ? -0.095 : 0.095;
  } else if (call.startsWith('GUARD')) {
    state.power = Math.round((drawSpeedTo(SHEET.teeX - 126) - 150) / 3.35);
    state.angle = state.spin > 0 ? -0.08 : 0.08;
  } else if (call.startsWith('TAKEOUT')) {
    const ranked = state.stones.filter((s) => !s.removed && s.team !== state.currentTeam)
      .sort((a, b) => Math.hypot(a.x - SHEET.teeX, a.y - SHEET.centreY)
        - Math.hypot(b.x - SHEET.teeX, b.y - SHEET.centreY));
    if (ranked.length) {
      state.angle = Math.atan2(ranked[0].y - SHEET.centreY, ranked[0].x - SHEET.hackX);
    }
    state.power = 78;
  }
  state.power = Math.max(5, Math.min(100, state.power));
}

function deliver(angle, speed, spin) {
  state.snapshot = snapshotStones(state.stones);
  const stone = makeStone(state.currentTeam, SHEET.hackX, SHEET.centreY);
  stone.id = state.nextId++;
  stone.thrown = true;
  stone.spin = spin;
  stone.handle = spin > 0 ? 0.5 : 2.6;
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.moving = true;
  state.stones.push(stone);
  state.activeStone = stone;
  state.thrownByTeam[state.currentTeam]++;
  state.trail = [{ x: stone.x, y: stone.y }];
  state.phase = 'sliding';
  state.sweeping = false;
  playRelease();
}

function spawnIceSpray(x, y, count, colour) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.284;
    const v = 24 + Math.random() * 90;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: 1.4 + Math.random() * 2.4, life: 0.55 + Math.random() * 0.4, colour,
    });
  }
}

function onStoneImpact(a, b, impact) {
  playClack(impact);
  spawnIceSpray((a.x + b.x) / 2, (a.y + b.y) / 2, Math.min(22, 5 + impact / 9), '#ffffff');
  if (impact > 150) showBanner('TAKEOUT!', 'Granite on granite — that stone is gone', 1.5);
}

function settleShot() {
  stopSlideAudio();
  const stone = state.activeStone;
  const thrownTotal = state.thrownByTeam[0] + state.thrownByTeam[1];

  // Five-rock rule: an early guard removed illegally comes back, and the
  // delivered stone is taken out instead.
  const violation = freeGuardViolation(state.snapshot, state.stones, state.currentTeam, thrownTotal);
  if (violation) {
    restoreStones(state.stones, state.snapshot);
    stone.removed = true;
    playWhistle();
    showBanner('FREE GUARD — STONE RESTORED', 'Guards cannot be removed this early in the end', 3);
  } else if (stone && !stone.removed && isHogged(stone)) {
    stone.removed = true;
    playWhistle();
    showBanner('HOGGED!', 'The stone never crossed the far hog line', 2.6);
  }
  state.lastTrail = state.trail.slice();
  state.activeStone = null;

  if (state.thrownByTeam[0] >= 8 && state.thrownByTeam[1] >= 8) {
    finishEnd();
    return;
  }
  state.currentTeam = 1 - state.currentTeam;
  state.phase = 'aim';
  planHumanShot('DRAW TO THE BUTTON');
  if (!isAiTurn()) {
    showBanner(`${TEAMS[state.currentTeam].name} TO THROW`,
      state.thrownByTeam[state.currentTeam] === 7
        ? (state.hammer === state.currentTeam ? 'Hammer stone — last of the end' : 'Last stone before hammer')
        : '', 1.6);
  }
  maybeAiTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  const row = [0, 0];
  if (result.team !== -1) {
    row[result.team] = result.points;
    state.scores[result.team] += result.points;
  }
  state.endScores[state.end - 1] = row;
  state.hammer = hammerAfterEnd(state.hammer, result.team);
  playScoreChime(result.points);

  const matchDone = state.end >= state.totalEnds && state.scores[0] !== state.scores[1];
  if (matchDone) {
    const winner = state.scores[0] > state.scores[1] ? 0 : 1;
    state.phase = 'gameOver';
    state.scoreTitle = `${TEAMS[winner].name} WINS ${state.scores[winner]} — ${state.scores[1 - winner]}`;
    state.scoreSub = `${state.totalEnds} ends · hammer told the story · ENTER for a rematch`;
  } else {
    if (state.end >= state.totalEnds) state.totalEnds++; // tied: extra end
    state.phase = 'endScore';
    state.scoreTitle = result.team === -1
      ? `END ${state.end} BLANKED`
      : `${TEAMS[result.team].name} SCORES ${result.points}`;
    state.scoreSub = result.team === -1
      ? `${TEAMS[state.hammer].name} keeps hammer`
      : `Hammer passes to ${TEAMS[state.hammer].name}`;
  }
  state.showScoreboard = true;
}

function advanceAfterScore() {
  if (state.phase === 'gameOver') { startMatch(); return; }
  if (state.phase !== 'endScore') return;
  state.end++;
  startEnd();
  showBanner(`END ${state.end} — ${TEAMS[state.currentTeam].name} TO THROW`,
    `${TEAMS[state.hammer].name} holds hammer`);
}

function startReplay() {
  if (state.lastTrail.length < 4 || state.phase === 'sliding') return;
  state.replay = { points: state.lastTrail, t: 0 };
}

function update(dt) {
  if (state.paused || state.help || state.frozen) return;
  state.sweepPhase += dt * (state.sweeping ? 17 : 5);

  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.92; p.vy *= 0.92; p.life -= dt * 1.5;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.replay) {
    state.replay.t += dt * 0.55;
    if (state.replay.t >= 1) state.replay = null;
  }

  if (state.phase === 'aiThink') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const plan = state.aiPlan;
      deliver(plan.angle, plan.speed, plan.spin);
      // The AI sweepers work when the stone needs carrying.
      state.aiSweep = plan.call.includes('DRAW') || plan.call.includes('GUARD');
    }
    return;
  }
  if (state.phase !== 'sliding') return;

  const stone = state.activeStone;
  const aiSweeping = isAiTurn() && state.aiSweep && stone && stone.x > SHEET.farHogX - 180;
  state.sweeping = Boolean(stone && stone.moving && (state.sweepHeld || aiSweeping));

  // Fixed substeps keep collisions honest at takeout weight.
  const substeps = 4;
  for (let i = 0; i < substeps; i++) {
    for (const s of state.stones) {
      if (!s.removed) stepStone(s, dt / substeps, state.sweeping && s === stone);
    }
    resolveAllCollisions(state.stones, onStoneImpact);
    for (const s of state.stones) {
      if (!s.removed && stoneOutOfPlay(s)) {
        s.removed = true; s.moving = false;
        spawnIceSpray(Math.min(s.x, SHEET.backLineX), s.y, 10, '#cfe8f4');
      }
    }
  }
  if (stone && !stone.removed) {
    state.trail.push({ x: stone.x, y: stone.y });
    if (state.trail.length > 420) state.trail.shift();
    if (state.sweeping) {
      spawnIceSpray(stone.x + 22, stone.y + (Math.random() < 0.5 ? -18 : 18), 2, '#ffffff');
    }
    updateSlideAudio(Math.hypot(stone.vx, stone.vy), state.sweeping);
  }
  if (!anyStoneMoving(state.stones)) settleShot();
}

function draw() {
  drawArena(g);
  drawSheet(g);
  drawBrushTrail(g, state.trail, state.currentTeam);

  if ((state.phase === 'aim' || state.phase === 'aiThink') && !state.paused) {
    const points = predictPath(state.angle, powerToSpeed(state.power), state.spin);
    drawAimGuide(g, points, state.currentTeam);
    // The stone waiting in the hack.
    const waiting = makeStone(state.currentTeam, SHEET.hackX, SHEET.centreY);
    waiting.handle = state.spin > 0 ? 0.5 : 2.6;
    drawStone(g, waiting, false);
  }

  const counting = (state.phase === 'endScore' || state.phase === 'gameOver')
    ? scoreEnd(state.stones).counting : [];
  for (const stone of state.stones) {
    if (!stone.removed) drawStone(g, stone, counting.includes(stone));
  }

  // Sweepers flank the moving stone, brushes down when sweeping.
  const stone = state.activeStone;
  if (stone && !stone.removed && (state.phase === 'sliding' || state.frozen)) {
    const lift = state.sweeping ? 0 : 14;
    drawSweeper(g, stone.x - 20, stone.y - 48 - lift, stone.team, state.sweepPhase, -1);
    drawSweeper(g, stone.x - 20, stone.y + 48 + lift, stone.team, state.sweepPhase + 2.2, 1);
  }
  if (state.replay) {
    const idx = Math.min(state.replay.points.length - 1,
      Math.floor(state.replay.t * state.replay.points.length));
    const p = state.replay.points[idx];
    g.globalAlpha = 0.55;
    const ghost = makeStone(state.currentTeam, p.x, p.y);
    drawStone(g, ghost, true);
    g.globalAlpha = 1;
  }
  drawParticles(g, state.particles);
  drawHud(g, state);
  drawControlStrip(g, state);

  if (state.banner && (state.frozen || performance.now() < state.bannerUntil)) {
    drawBanner(g, state.banner.text, state.banner.sub);
  }
  if (state.phase === 'endScore' || state.phase === 'gameOver') {
    if (state.showScoreboard) drawScoreboard(g, state, state.scoreTitle, state.scoreSub);
  }
  if (state.help) drawHelp(g);
  if (state.paused) drawBanner(g, 'PAUSED', 'Press P to resume');
}

const input = attachInput(canvas, {
  onAim(point) {
    if (state.phase !== 'aim' || isAiTurn()) return;
    const angle = Math.atan2(point.y - SHEET.centreY, Math.max(120, point.x - SHEET.hackX));
    state.angle = Math.max(-0.16, Math.min(0.16, angle));
  },
  onAimNudge(delta) {
    if (state.phase === 'aim' && !isAiTurn()) {
      state.angle = Math.max(-0.16, Math.min(0.16, state.angle + delta));
    }
  },
  onWeight(delta) {
    if (state.phase === 'aim' && !isAiTurn()) {
      state.power = Math.max(5, Math.min(100, state.power + delta));
    }
  },
  onPress() {
    initAudio();
    if (state.phase === 'endScore' || state.phase === 'gameOver') { advanceAfterScore(); return; }
    if (state.phase === 'aim' && !isAiTurn()) {
      deliver(state.angle, powerToSpeed(state.power), state.spin);
    } else if (state.phase === 'sliding') {
      state.sweepHeld = true;
    }
  },
  onRelease() { state.sweepHeld = false; },
  onKey(key) {
    initAudio();
    if (key === 'h') { state.help = !state.help; return; }
    if (key === 'p') { state.paused = !state.paused; return; }
    if (key === 'v') {
      state.soundOn = !state.soundOn;
      setMuted(!state.soundOn);
      showBanner(state.soundOn ? 'SOUND ON' : 'SOUND OFF', '', 1);
      return;
    }
    if (key === 'm' && state.phase === 'aim') {
      state.mode = state.mode === 'ai' ? '2p' : 'ai';
      startMatch();
      return;
    }
    if (key === 'd' && state.phase === 'aim') {
      state.difficulty = (state.difficulty + 1) % DIFFICULTIES.length;
      modeLabel();
      showBanner(`AI: ${DIFFICULTIES[state.difficulty].label}`, '', 1.6);
      return;
    }
    if (key === 'n' && state.phase === 'aim' && state.end === 1) {
      state.totalEnds = state.totalEnds === 4 ? 8 : state.totalEnds === 8 ? 10 : 4;
      modeLabel();
      showBanner(`${state.totalEnds} ENDS`, 'A full match, or a quick one', 1.6);
      return;
    }
    if (key === 'r') { startReplay(); return; }
    if (key === 'enter') { advanceAfterScore(); return; }
    if (state.phase === 'aim' && !isAiTurn()) {
      if (key === 'q') { state.spin = -1; planHumanShot(state.call); }
      if (key === 'e') { state.spin = 1; planHumanShot(state.call); }
      if (key === '1') planHumanShot('DRAW TO THE BUTTON');
      if (key === '2') planHumanShot('GUARD THE HOUSE');
      if (key === '3') planHumanShot('TAKEOUT SHOT ROCK');
      if (key === ' ') deliver(state.angle, powerToSpeed(state.power), state.spin);
    } else if (state.phase === 'sliding' && (key === ' ' || key === 'f')) {
      state.sweepHeld = true;
    }
  },
  onKeyUp(key) {
    if (key === ' ' || key === 'f') state.sweepHeld = false;
  },
});

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastTime) / 1000);
  lastTime = now;
  pollHeldKeys(input.held, {
    onAimNudge: (d) => {
      if (state.phase === 'aim' && !isAiTurn()) {
        state.angle = Math.max(-0.16, Math.min(0.16, state.angle + d));
      }
    },
    onWeight: (d) => {
      if (state.phase === 'aim' && !isAiTurn()) {
        state.power = Math.max(5, Math.min(100, state.power + d));
      }
    },
  }, dt);
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// Screenshot scenes (?shot=cover|aim|count|scoreboard) stage a frozen
// moment; without the parameter a fresh match starts at once.
const shotName = new URLSearchParams(location.search).get('shot');
modeLabel();
if (shotName && stageShotScene(state, shotName)) {
  modeLabel();
  draw();
} else {
  startMatch();
}
requestAnimationFrame(frame);
