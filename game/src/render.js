// render.js — the rink from above: pebbled ice, painted house, granite
// stones with handles, sweepers and their glossy brush trail, and the HUD
// a skip reads — end, hammer, score, weight and the per-end scoreboard.

import { SHEET, STONE_RADIUS, TEAMS, VIEW, weightName } from './config.js';
import { currentCount } from './rules.js';

const INK = '#10233b';
const PANEL = 'rgba(13,32,54,0.92)';

// Deterministic pebble speckle so the ice texture is identical every frame.
const PEBBLES = [];
{
  let seed = 1234567;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 900; i++) {
    PEBBLES.push({
      x: SHEET.left + rand() * (SHEET.right - SHEET.left),
      y: SHEET.top + rand() * (SHEET.bottom - SHEET.top),
      r: 0.8 + rand() * 1.9, a: 0.05 + rand() * 0.13,
    });
  }
}
const CROWD = [];
{
  let seed = 987654;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const coats = ['#31435f', '#5b3a4a', '#37503f', '#6b5636', '#403a5e', '#71504a'];
  for (let i = 0; i < 210; i++) {
    CROWD.push({
      x: 20 + rand() * 1240, y: rand() < 0.5 ? 8 + rand() * 34 : 682 + rand() * 32,
      r: 4 + rand() * 3.4, c: coats[Math.floor(rand() * coats.length)],
    });
  }
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function drawArena(g) {
  const bg = g.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, '#0a1626'); bg.addColorStop(0.5, '#132a44'); bg.addColorStop(1, '#0a1626');
  g.fillStyle = bg;
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const fan of CROWD) {
    g.fillStyle = fan.c;
    g.beginPath(); g.arc(fan.x, fan.y, fan.r, 0, 6.284); g.fill();
    g.fillStyle = 'rgba(240,214,190,0.85)';
    g.beginPath(); g.arc(fan.x, fan.y - fan.r * 0.35, fan.r * 0.45, 0, 6.284); g.fill();
  }
  // Boards with the rink's own sponsors, top and bottom of the sheet.
  const boards = ['BUTTON & BROOM', 'NORTHLIGHT ICE CO.', 'PEBBLE & SONS', 'THE HOG LINE CAFE', 'GRANITE SUPPLY'];
  g.font = '700 17px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  boards.forEach((name, i) => {
    const x = 150 + i * 245;
    g.fillStyle = i % 2 ? '#f2e7cf' : '#dfeaf2';
    roundRect(g, x - 112, 48, 224, 30, 5); g.fill();
    g.fillStyle = INK; g.fillText(name, x, 64);
    g.fillStyle = i % 2 ? '#dfeaf2' : '#f2e7cf';
    roundRect(g, x - 112, 642, 224, 30, 5); g.fill();
    g.fillStyle = INK; g.fillText(boards[(i + 2) % boards.length], x, 658);
  });
}

export function drawSheet(g) {
  // Wooden surround, then the ice itself with a soft sheen.
  g.fillStyle = '#6d4a2f';
  roundRect(g, SHEET.left - 14, SHEET.top - 14, SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 28, 14);
  g.fill();
  g.fillStyle = '#7d5836';
  roundRect(g, SHEET.left - 8, SHEET.top - 8, SHEET.right - SHEET.left + 16, SHEET.bottom - SHEET.top + 16, 10);
  g.fill();
  const ice = g.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  ice.addColorStop(0, '#eef6fa'); ice.addColorStop(0.45, '#dceef6');
  ice.addColorStop(0.75, '#e9f4f9'); ice.addColorStop(1, '#d3e7f1');
  g.fillStyle = ice;
  g.fillRect(SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top);
  for (const p of PEBBLES) {
    g.fillStyle = `rgba(120,165,195,${p.a})`;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.284); g.fill();
  }
  // Skate-polished lanes running the length of the sheet.
  g.fillStyle = 'rgba(255,255,255,0.20)';
  for (let i = 0; i < 5; i++) g.fillRect(SHEET.left, SHEET.top + 44 + i * 104, SHEET.right - SHEET.left, 26);
  // Centre-ice emblem, painted under the pebble like a real rink logo.
  g.save();
  g.globalAlpha = 0.16;
  g.strokeStyle = '#1c4a6e'; g.lineWidth = 5;
  g.beginPath(); g.arc(468, SHEET.centreY, 118, 0, 6.284); g.stroke();
  g.beginPath(); g.arc(468, SHEET.centreY, 92, 0, 6.284); g.stroke();
  g.fillStyle = '#1c4a6e';
  g.font = '900 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('BUTTON', 468, SHEET.centreY - 24);
  g.fillText('& BROOM', 468, SHEET.centreY + 12);
  g.font = '700 15px system-ui, sans-serif';
  g.fillText('EST. ON THE PEBBLE', 468, SHEET.centreY + 44);
  g.restore();

  drawHouse(g);

  g.strokeStyle = 'rgba(28,64,96,0.55)';
  g.lineWidth = 2;
  // Centre line and tee line.
  g.beginPath(); g.moveTo(SHEET.left, SHEET.centreY); g.lineTo(SHEET.right, SHEET.centreY); g.stroke();
  g.beginPath(); g.moveTo(SHEET.teeX, SHEET.top); g.lineTo(SHEET.teeX, SHEET.bottom); g.stroke();
  // Hog lines, painted red and thick enough to read at a glance.
  g.strokeStyle = '#c23b2e'; g.lineWidth = 7;
  for (const x of [SHEET.nearHogX, SHEET.farHogX]) {
    g.beginPath(); g.moveTo(x, SHEET.top); g.lineTo(x, SHEET.bottom); g.stroke();
  }
  g.fillStyle = '#c23b2e';
  g.font = '800 15px system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText('HOG LINE', SHEET.farHogX, SHEET.top + 18);
  // Back line and hack.
  g.strokeStyle = 'rgba(28,64,96,0.7)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(SHEET.backLineX, SHEET.top); g.lineTo(SHEET.backLineX, SHEET.bottom); g.stroke();
  g.fillStyle = '#33475e';
  roundRect(g, SHEET.hackX - 26, SHEET.centreY - 34, 14, 68, 4); g.fill();
  g.fillStyle = '#f4f8fb';
  g.font = '800 13px system-ui, sans-serif';
  g.save();
  g.translate(SHEET.hackX - 19, SHEET.centreY); g.rotate(-Math.PI / 2);
  g.fillText('HACK', 0, 0); g.restore();
  // Free guard zone tint between hog line and tee, outside the house.
  g.fillStyle = 'rgba(255,196,64,0.10)';
  g.fillRect(SHEET.farHogX, SHEET.top, SHEET.teeX - SHEET.farHogX, SHEET.bottom - SHEET.top);
  g.fillStyle = 'rgba(146,102,10,0.85)';
  g.font = '700 12px system-ui, sans-serif';
  g.fillText('FREE GUARD ZONE', (SHEET.farHogX + SHEET.teeX) / 2, SHEET.bottom - 14);
}

export function drawHouse(g) {
  const rings = ['#2f6fb4', '#f7fbfd', '#d23c2a', '#f7fbfd'];
  SHEET.houseRadii.forEach((radius, i) => {
    const grad = g.createRadialGradient(
      SHEET.teeX - radius * 0.3, SHEET.centreY - radius * 0.3, radius * 0.1,
      SHEET.teeX, SHEET.centreY, radius,
    );
    grad.addColorStop(0, rings[i]);
    grad.addColorStop(1, i % 2 ? '#e3eef4' : rings[i]);
    g.fillStyle = grad;
    g.beginPath(); g.arc(SHEET.teeX, SHEET.centreY, radius, 0, 6.284); g.fill();
    g.strokeStyle = 'rgba(20,50,80,0.35)'; g.lineWidth = 1.5; g.stroke();
  });
  g.fillStyle = '#10233b';
  g.beginPath(); g.arc(SHEET.teeX, SHEET.centreY, 4.5, 0, 6.284); g.fill();
  g.font = '800 13px system-ui, sans-serif'; g.textAlign = 'center';
  g.fillStyle = 'rgba(16,35,59,0.75)';
  g.fillText('BUTTON', SHEET.teeX, SHEET.centreY + SHEET.houseRadii[0] + 20);
}

export function drawStone(g, stone, highlight) {
  const team = TEAMS[stone.team];
  g.fillStyle = 'rgba(18,42,66,0.30)';
  g.beginPath(); g.ellipse(stone.x + 4, stone.y + 6, STONE_RADIUS, STONE_RADIUS * 0.82, 0, 0, 6.284); g.fill();
  const granite = g.createRadialGradient(
    stone.x - 6, stone.y - 7, 3, stone.x, stone.y, STONE_RADIUS,
  );
  granite.addColorStop(0, '#9fb2bf'); granite.addColorStop(0.55, '#5d7182'); granite.addColorStop(1, '#33424f');
  g.fillStyle = granite;
  g.beginPath(); g.arc(stone.x, stone.y, STONE_RADIUS, 0, 6.284); g.fill();
  g.strokeStyle = 'rgba(10,24,38,0.6)'; g.lineWidth = 1.4; g.stroke();
  // Running band speckle.
  g.fillStyle = 'rgba(230,240,246,0.5)';
  for (let i = 0; i < 7; i++) {
    const a = stone.handle + i * 0.9;
    g.beginPath();
    g.arc(stone.x + Math.cos(a) * 13.5, stone.y + Math.sin(a) * 13.5, 1.3, 0, 6.284);
    g.fill();
  }
  // Coloured handle, turned by the stone's rotation.
  g.save();
  g.translate(stone.x, stone.y); g.rotate(stone.handle);
  g.fillStyle = team.colour;
  roundRect(g, -11, -4.6, 22, 9.2, 4.6); g.fill();
  g.strokeStyle = team.dark; g.lineWidth = 1.6; g.stroke();
  g.fillStyle = team.light;
  roundRect(g, -8, -3.4, 9, 3, 1.5); g.fill();
  g.restore();
  g.fillStyle = '#e8f1f6';
  g.beginPath(); g.arc(stone.x, stone.y, 3.4, 0, 6.284); g.fill();
  if (highlight) {
    g.strokeStyle = '#ffc440'; g.lineWidth = 3.4;
    g.setLineDash([7, 5]);
    g.beginPath(); g.arc(stone.x, stone.y, STONE_RADIUS + 6, 0, 6.284); g.stroke();
    g.setLineDash([]);
  }
}

// The glossy ribbon the brushes leave: swept ice shines, and the trail is
// the visible proof that sweeping bent the stone's line.
export function drawBrushTrail(g, trail, team) {
  if (trail.length < 2) return;
  for (const [width, alpha] of [[46, 0.28], [32, 0.34], [18, 0.42]]) {
    g.strokeStyle = `rgba(255,255,255,${alpha})`;
    g.lineWidth = width; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(trail[0].x, trail[0].y);
    for (const p of trail) g.lineTo(p.x, p.y);
    g.stroke();
  }
  g.strokeStyle = TEAMS[team].colour;
  g.globalAlpha = 0.5; g.lineWidth = 2.4; g.setLineDash([2, 9]);
  g.beginPath();
  g.moveTo(trail[0].x, trail[0].y);
  for (const p of trail) g.lineTo(p.x, p.y);
  g.stroke();
  g.setLineDash([]); g.globalAlpha = 1;
}

export function drawSweeper(g, x, y, team, phase, flip) {
  const t = TEAMS[team];
  const scrub = Math.sin(phase) * 8;
  g.save();
  g.translate(x, y);
  g.scale(1.38, 1.38);
  g.fillStyle = 'rgba(18,42,66,0.25)';
  g.beginPath(); g.ellipse(3, 6, 20, 13, 0, 0, 6.284); g.fill();
  // Sliding feet trailing behind, then the brush scrubbing ahead.
  g.fillStyle = '#22364c';
  g.beginPath(); g.ellipse(-17, -8, 9, 4.6, 0.5, 0, 6.284); g.fill();
  g.beginPath(); g.ellipse(-15, 9, 9, 4.6, -0.4, 0, 6.284); g.fill();
  g.strokeStyle = '#8a6238'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(4, flip * 5); g.lineTo(34, flip * 16 + scrub * 0.45); g.stroke();
  g.save();
  g.translate(38, flip * 17 + scrub * 0.45); g.rotate(0.42);
  g.fillStyle = '#f4f8fb';
  for (let i = -16; i <= 16; i += 5) g.fillRect(2, i, 8, 3);
  g.fillStyle = t.colour;
  roundRect(g, -5, -19, 11, 38, 4); g.fill();
  g.strokeStyle = t.dark; g.lineWidth = 1.8; g.stroke();
  g.restore();
  // Torso from above: navy jacket, team chest stripe, arms to the shaft.
  g.strokeStyle = '#1d3550'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(2, -9); g.lineTo(15, flip * 8); g.stroke();
  g.beginPath(); g.moveTo(2, 9); g.lineTo(13, flip * 13); g.stroke();
  g.fillStyle = '#24405e';
  g.beginPath(); g.ellipse(0, 0, 17, 13.5, 0, 0, 6.284); g.fill();
  g.fillStyle = t.colour;
  g.beginPath(); g.ellipse(3, 0, 11, 13.5, 0, -1.35, 1.35); g.fill();
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(-6, 0, 3.2, 0, 6.284); g.fill();
  // Head and cap, leaning into the sweep.
  g.fillStyle = '#f0d6be';
  g.beginPath(); g.arc(13, flip * 2, 7.4, 0, 6.284); g.fill();
  g.fillStyle = t.dark;
  g.beginPath(); g.arc(13, flip * 2, 7.4, -1.5, 1.1); g.fill();
  g.restore();
}

export function drawParticles(g, particles) {
  for (const p of particles) {
    g.globalAlpha = Math.max(0, p.life);
    g.fillStyle = p.colour;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.284); g.fill();
  }
  g.globalAlpha = 1;
}

export function drawAimGuide(g, points, team) {
  if (points.length < 2) return;
  g.strokeStyle = TEAMS[team].colour;
  g.lineWidth = 3.4; g.setLineDash([1, 11]); g.lineCap = 'round';
  g.beginPath();
  g.moveTo(points[0].x, points[0].y);
  for (const p of points) g.lineTo(p.x, p.y);
  g.stroke();
  g.setLineDash([]);
  const end = points[points.length - 1];
  g.strokeStyle = TEAMS[team].dark; g.lineWidth = 2.6;
  g.beginPath(); g.arc(end.x, end.y, STONE_RADIUS, 0, 6.284); g.stroke();
  g.fillStyle = TEAMS[team].colour;
  g.beginPath(); g.arc(end.x, end.y, 4, 0, 6.284); g.fill();
}

function hammerIcon(g, x, y, colour) {
  g.save(); g.translate(x, y); g.rotate(-0.6);
  g.fillStyle = '#8a6238'; g.fillRect(-2.4, -3, 4.8, 19);
  g.fillStyle = colour; roundRect(g, -10, -12, 20, 10, 3); g.fill();
  g.restore();
}

function stonesDots(g, x, y, remaining, team) {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i < remaining ? TEAMS[team].colour : 'rgba(70,100,125,0.35)';
    g.beginPath(); g.arc(x + i * 17, y, 6.4, 0, 6.284); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1; g.stroke();
  }
}

// Top bar: title, end, hammer, score, stones left — readable when shrunk.
export function drawHud(g, state) {
  g.fillStyle = PANEL;
  g.fillRect(0, 78, VIEW.width, 34);
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillStyle = '#ffd98a';
  g.font = '900 21px Georgia, serif';
  g.fillText('BUTTON & BROOM', 22, 96);
  g.font = '700 13px system-ui, sans-serif';
  g.fillStyle = '#bcd6e8';
  g.fillText(state.modeLabel, 252, 96);

  const count = currentCount(state.stones);
  const centre = `END ${state.end} OF ${state.totalEnds}   ·   HAMMER: ${TEAMS[state.hammer].name}`
    + (count ? `   ·   ${TEAMS[count.team].name} COUNTS ${count.points}` : '   ·   HOUSE EMPTY');
  g.textAlign = 'center';
  g.fillStyle = '#ffffff';
  g.font = '800 17px system-ui, sans-serif';
  g.fillText(centre, 640, 96);

  g.textAlign = 'right';
  g.font = '900 22px system-ui, sans-serif';
  g.fillStyle = TEAMS[0].light;
  g.fillText(`EMBER ${state.scores[0]}`, 982, 96);
  g.textAlign = 'center';
  g.fillStyle = '#8fb3cc'; g.fillText('—', 998, 96);
  g.textAlign = 'left';
  g.fillStyle = TEAMS[1].light;
  g.fillText(`${state.scores[1]} TIDE`, 1014, 96);
  g.textAlign = 'right';
  hammerIcon(g, 1172, 92, TEAMS[state.hammer].colour);
  g.fillStyle = '#bcd6e8'; g.font = '700 12px system-ui, sans-serif';
  g.fillText('HAMMER', 1256, 96);

  // Stones remaining, tucked under each team's end of the sheet.
  stonesDots(g, 92, SHEET.top + 22, 8 - state.thrownByTeam[0], 0);
  stonesDots(g, 1062, SHEET.top + 22, 8 - state.thrownByTeam[1], 1);
}

// Bottom control strip: whose stone, the call, weight meter, turn, sweep.
export function drawControlStrip(g, state) {
  const team = TEAMS[state.currentTeam];
  g.fillStyle = PANEL;
  g.fillRect(0, 676, VIEW.width, 44);
  g.textBaseline = 'middle'; g.textAlign = 'left';
  g.fillStyle = team.colour;
  roundRect(g, 18, 686, 150, 24, 6); g.fill();
  g.fillStyle = '#ffffff'; g.font = '900 15px system-ui, sans-serif';
  g.fillText(`${team.name} TO THROW`, 28, 699);
  g.fillStyle = '#ffd98a'; g.font = '800 16px system-ui, sans-serif';
  g.fillText(state.call || 'DRAW', 182, 699);

  // Weight meter with the bands a skip calls.
  const mx = 448; const mw = 300;
  g.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(g, mx, 690, mw, 16, 8); g.fill();
  const grad = g.createLinearGradient(mx, 0, mx + mw, 0);
  grad.addColorStop(0, '#39c2d7'); grad.addColorStop(0.5, '#7ed957');
  grad.addColorStop(0.78, '#ffc440'); grad.addColorStop(1, '#e8442e');
  g.fillStyle = grad;
  roundRect(g, mx, 690, mw * state.power / 100, 16, 8); g.fill();
  g.fillStyle = '#dcebf5'; g.font = '700 12px system-ui, sans-serif';
  g.fillText(`WEIGHT ${state.power} · ${weightName(state.power)}`, mx, 686 - 2 + 34 - 34);
  g.fillText('GUARD      DRAW        HACK       TAKEOUT     PEEL', mx + 4, 714);

  // Turn indicator: which way the handle will curl the stone.
  const tx = 770;
  g.fillStyle = '#dcebf5'; g.font = '800 14px system-ui, sans-serif';
  g.fillText(state.spin > 0 ? 'TURN IN ↷ down' : 'TURN OUT ↶ up', tx, 694);
  g.fillStyle = '#8fb3cc'; g.font = '600 12px system-ui, sans-serif';
  g.fillText('Q/E turn · ↑↓ aim · ←→ weight · SPACE deliver / sweep', tx, 712);

  if (state.phase === 'sliding') {
    g.fillStyle = state.sweeping ? '#7ed957' : '#ffc440';
    g.font = '900 19px system-ui, sans-serif'; g.textAlign = 'right';
    g.fillText(state.sweeping ? 'SWEEPING! LINE HOLDS' : 'HOLD SPACE / MOUSE TO SWEEP', 1258, 698);
  } else {
    g.fillStyle = '#7ed957'; g.font = '900 17px system-ui, sans-serif'; g.textAlign = 'right';
    g.fillText('SPACE / CLICK = DELIVER', 1258, 698);
  }
}

export function drawScoreboard(g, state, title, subtitle) {
  g.fillStyle = 'rgba(6,16,30,0.72)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 760; const h = 392;
  const x = (VIEW.width - w) / 2; const y = (VIEW.height - h) / 2 - 18;
  g.fillStyle = '#10273f';
  roundRect(g, x, y, w, h, 18); g.fill();
  g.strokeStyle = '#ffc440'; g.lineWidth = 3; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffd98a'; g.font = '900 34px Georgia, serif';
  g.fillText(title, VIEW.width / 2, y + 44);
  g.fillStyle = '#bcd6e8'; g.font = '700 16px system-ui, sans-serif';
  g.fillText(subtitle, VIEW.width / 2, y + 78);

  const ends = state.totalEnds;
  const colW = Math.min(56, 520 / ends);
  const tableX = VIEW.width / 2 - (colW * ends + 150) / 2;
  const tableY = y + 118;
  g.font = '800 14px system-ui, sans-serif';
  g.fillStyle = '#8fb3cc'; g.textAlign = 'left';
  g.fillText('END', tableX, tableY);
  g.textAlign = 'center';
  for (let e = 0; e < ends; e++) g.fillText(String(e + 1), tableX + 120 + e * colW, tableY);
  g.fillText('TOTAL', tableX + 120 + ends * colW + 16, tableY);
  TEAMS.forEach((team, ti) => {
    const rowY = tableY + 44 + ti * 52;
    g.fillStyle = team.colour;
    roundRect(g, tableX - 6, rowY - 19, 104, 38, 8); g.fill();
    g.fillStyle = '#fff'; g.font = '900 17px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText(team.name, tableX + 46, rowY);
    g.font = '800 20px system-ui, sans-serif';
    for (let e = 0; e < ends; e++) {
      const value = state.endScores[e] ? state.endScores[e][ti] : null;
      g.fillStyle = value ? '#ffffff' : 'rgba(255,255,255,0.35)';
      g.fillText(value === null ? '·' : String(value), tableX + 120 + e * colW, rowY);
    }
    g.fillStyle = '#ffd98a'; g.font = '900 26px system-ui, sans-serif';
    g.fillText(String(state.scores[ti]), tableX + 120 + ends * colW + 16, rowY);
  });
  g.fillStyle = '#dcebf5'; g.font = '700 16px system-ui, sans-serif';
  g.fillText(
    `Hammer next: ${TEAMS[state.hammer].name}   ·   Press ENTER or click to continue`,
    VIEW.width / 2, y + h - 36,
  );
}

export function drawHelp(g) {
  g.fillStyle = 'rgba(6,16,30,0.78)';
  g.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 820; const h = 520;
  const x = (VIEW.width - w) / 2; const y = (VIEW.height - h) / 2;
  g.fillStyle = '#10273f'; roundRect(g, x, y, w, h, 18); g.fill();
  g.strokeStyle = '#39c2d7'; g.lineWidth = 3; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffd98a'; g.font = '900 32px Georgia, serif';
  g.fillText('HOW TO PLAY BUTTON & BROOM', VIEW.width / 2, y + 42);
  const lines = [
    'Aim with the mouse or ↑ ↓ — the dotted line shows the curl.',
    'Set weight with ← → or the mouse wheel. Q / E choose the turn.',
    '1 = Draw to the button · 2 = Guard · 3 = Takeout. SPACE delivers.',
    'While your stone slides, HOLD space or the mouse to sweep:',
    'sweeping carries the stone farther and holds its line straighter.',
    'Closest stone to the button scores; every stone nearer than the',
    "opponent's best counts one. Scoring team gives up hammer.",
    'Guards are protected early (five-rock rule). Stop short of the',
    'far hog line without touching a stone and the stone is hogged.',
    'M mode (AI / 2 players) · D difficulty · N ends (4/8/10)',
    'P pause · R replay last shot · V sound on/off · H close help',
  ];
  g.font = '600 19px system-ui, sans-serif'; g.fillStyle = '#e6f1f8';
  lines.forEach((line, i) => g.fillText(line, VIEW.width / 2, y + 96 + i * 36));
}

export function drawBanner(g, text, sub) {
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 33px Georgia, serif';
  const w = Math.max(g.measureText(text).width + 76, 400);
  g.fillStyle = 'rgba(13,32,54,0.88)';
  roundRect(g, VIEW.width / 2 - w / 2, 126, w, sub ? 74 : 56, 13); g.fill();
  g.strokeStyle = '#ffc440'; g.lineWidth = 2.6; g.stroke();
  g.fillStyle = '#ffd98a';
  g.fillText(text, VIEW.width / 2, sub ? 150 : 154);
  if (sub) {
    g.fillStyle = '#dcebf5'; g.font = '700 15.5px system-ui, sans-serif';
    g.fillText(sub, VIEW.width / 2, 180);
  }
}
