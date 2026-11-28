// ui.js — everything drawn over the world: the HUD (score, corn, lives, the
// road-to-freedom progress bar, stamina, alerts) and the screens (title,
// pause, caught, escaped). Screens register their buttons here; main.js
// routes mouse clicks into the list.

import { PAL } from './art.js';
import { WORLD, zoneAt } from './world.js';

export const buttons = [];

function panel(ctx, x, y, w, h, fill) {
  ctx.fillStyle = 'rgba(42,22,8,.45)';
  ctx.beginPath(); ctx.roundRect(x + 5, y + 7, w, h, 16); ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = PAL.woodDark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();
}

function drawButton(ctx, input, id, x, y, w, h, label, accent) {
  const hover = input.mouseX >= x && input.mouseX <= x + w && input.mouseY >= y && input.mouseY <= y + h;
  ctx.fillStyle = hover ? accent : PAL.wood;
  ctx.beginPath(); ctx.roundRect(x, y + (hover ? 1 : 0), w, h, 12); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.roundRect(x, y + h - 8, w, 8, 4); ctx.fill();
  ctx.fillStyle = PAL.white;
  ctx.font = 'bold 24px Georgia';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + 9);
  buttons.push({ id, x, y, w, h });
}

function drumstick(ctx, x, y, s, lit) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.globalAlpha = lit ? 1 : 0.25;
  ctx.fillStyle = '#b85c14';
  ctx.beginPath(); ctx.ellipse(0, -4, 10, 13, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a33f22';
  ctx.beginPath(); ctx.ellipse(-2, -7, 6, 8, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f3e5cd'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(5, 6); ctx.lineTo(11, 14); ctx.stroke();
  ctx.fillStyle = '#f3e5cd';
  ctx.beginPath(); ctx.ellipse(13, 16, 4, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(9, 18, 3.6, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function cornIcon(ctx, x, y) {
  ctx.fillStyle = PAL.corn;
  ctx.beginPath(); ctx.roundRect(x - 6, y - 11, 12, 20, 5); ctx.fill();
  ctx.strokeStyle = PAL.cornDark; ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - 2, y - 10); ctx.lineTo(x - 2, y + 8);
  ctx.moveTo(x + 2, y - 10); ctx.lineTo(x + 2, y + 8);
  ctx.stroke();
  ctx.fillStyle = PAL.husk;
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 8); ctx.quadraticCurveTo(x - 11, y + 2, x - 8, y - 6); ctx.quadraticCurveTo(x - 4, y + 1, x - 3, y + 9); ctx.fill();
}

// ---------------------------------------------------------------- HUD
export function drawHUD(ctx, state, W) {
  const tk = state.turkey, fm = state.farmer;
  ctx.textAlign = 'left';

  // Score and corn, top left.
  ctx.fillStyle = 'rgba(42,22,8,.55)';
  ctx.beginPath(); ctx.roundRect(14, 12, 252, 64, 12); ctx.fill();
  ctx.fillStyle = PAL.white;
  ctx.font = 'bold 15px Georgia';
  ctx.fillText('SCORE', 28, 36);
  ctx.font = 'bold 30px Georgia';
  ctx.fillText(String(state.score).padStart(6, '0'), 28, 68);
  cornIcon(ctx, 196, 50);
  ctx.font = 'bold 24px Georgia';
  ctx.fillText('× ' + state.cornCount, 212, 59);

  // Lives, top right, as drumsticks (eat your heart out, Brine).
  ctx.fillStyle = 'rgba(42,22,8,.55)';
  ctx.beginPath(); ctx.roundRect(W - 178, 12, 164, 64, 12); ctx.fill();
  ctx.fillStyle = PAL.white;
  ctx.font = 'bold 15px Georgia';
  ctx.fillText('LIVES', W - 162, 36);
  for (let i = 0; i < 3; i++) drumstick(ctx, W - 140 + i * 46, 52, 1.05, i < state.lives);

  // The road to freedom, top centre.
  const bx = W / 2 - 270, bw = 540, by = 20;
  ctx.fillStyle = 'rgba(42,22,8,.55)';
  ctx.beginPath(); ctx.roundRect(bx - 12, by - 8, bw + 24, 62, 12); ctx.fill();
  const zoneCols = ['#d97b2f', '#e8b93e', '#a33f22'];
  for (let z = 0; z < 3; z++) {
    ctx.fillStyle = zoneCols[z];
    const zx = bx + (WORLD.zoneEnds[z] - (z ? WORLD.zoneEnds[z - 1] : 0)) / WORLD.length * bw;
    const zw = (WORLD.zoneEnds[z] - (z ? WORLD.zoneEnds[z - 1] : 0)) / WORLD.length * bw;
    ctx.fillRect(bx + (z ? WORLD.zoneEnds[z - 1] : 0) / WORLD.length * bw, by + 8, zw, 12);
    void zx;
  }
  ctx.fillStyle = PAL.white;
  ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('FARMYARD', bx + bw * (2500 / 15000), by + 44);
  ctx.fillText('ORCHARD', bx + bw * (7500 / 15000), by + 44);
  ctx.fillText('KITCHEN', bx + bw * (12500 / 15000), by + 44);
  // The gate flag and the two runners.
  ctx.fillStyle = PAL.leaf;
  ctx.fillRect(bx + bw - 2, by - 4, 3, 26);
  ctx.beginPath();
  ctx.moveTo(bx + bw + 1, by - 4); ctx.lineTo(bx + bw + 15, by + 1); ctx.lineTo(bx + bw + 1, by + 6); ctx.fill();
  const tx = bx + Math.min(1, tk.x / WORLD.length) * bw;
  ctx.fillStyle = '#fff8ea';
  ctx.beginPath(); ctx.ellipse(tx, by + 14, 7, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.featherA;
  ctx.beginPath(); ctx.ellipse(tx, by + 14, 4, 4, 0, 0, Math.PI * 2); ctx.fill();
  if (fm.active) {
    const fx = bx + Math.max(0, fm.x / WORLD.length) * bw;
    ctx.fillStyle = PAL.ink;
    ctx.beginPath(); ctx.ellipse(fx, by + 14, 5.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PAL.farmerHat;
    ctx.beginPath(); ctx.ellipse(fx, by + 11, 5.5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = PAL.white;
  ctx.font = 'bold 17px Georgia';
  ctx.fillText(Math.floor(tk.x / 10) + ' m', bx + bw + 24, by + 22);

  // Stamina, under the score.
  if (tk.stamina < 99.5) {
    ctx.fillStyle = 'rgba(42,22,8,.55)';
    ctx.beginPath(); ctx.roundRect(14, 84, 180, 20, 9); ctx.fill();
    ctx.fillStyle = tk.stamina > 30 ? '#7fb069' : '#c22f2f';
    ctx.beginPath(); ctx.roundRect(19, 89, 170 * (tk.stamina / 100), 10, 5); ctx.fill();
  }

  // Alert chip.
  if (state.phase === 'playing') {
    if (tk.hidden) chip(ctx, W / 2, 96, 'HIDDEN — he can\u2019t see you', '#5f7d33');
    else if (fm.active && fm.state === 'chase') chip(ctx, W / 2, 96, 'SPOTTED!', '#c22f2f');
    else if (fm.active && fm.state === 'search') chip(ctx, W / 2, 96, 'He\u2019s searching…', '#e08a1e');
  }

  // Zone toast.
  if (state.zoneToast > 0) {
    ctx.globalAlpha = Math.min(1, state.zoneToast);
    ctx.fillStyle = PAL.ink;
    ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(WORLD.zoneNames[zoneAt(tk.x)], W / 2, 170);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  // Event banner.
  if (state.bannerT > 0) {
    ctx.globalAlpha = Math.min(1, state.bannerT * 1.6);
    ctx.fillStyle = state.bannerCol || PAL.ink;
    ctx.font = 'bold 27px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(state.banner, W / 2, 128);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
}

function chip(ctx, cx, y, text, col) {
  ctx.font = 'bold 17px Georgia';
  const w = ctx.measureText(text).width + 30;
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.roundRect(cx - w / 2, y - 19, w, 30, 15); ctx.fill();
  ctx.fillStyle = '#fff8ea';
  ctx.textAlign = 'center';
  ctx.fillText(text, cx, y + 3);
  ctx.textAlign = 'left';
}

// ---------------------------------------------------------------- screens
export function drawTitleScreen(ctx, state, input, W, H, t) {
  buttons.length = 0;
  // A parchment sign hung over the farm.
  panel(ctx, W / 2 - 400, 84, 800, 300, '#fdf0cd');
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL.featherA;
  ctx.font = 'bold 64px Georgia';
  ctx.fillText('WOBBLES', W / 2, 168);
  ctx.fillStyle = PAL.ink;
  ctx.font = 'bold 40px Georgia';
  ctx.fillText('ON THE RUN', W / 2, 216);
  ctx.fillStyle = '#7a4a21';
  ctx.font = 'italic 20px Georgia';
  ctx.fillText('Farmer Brine has sharpened his carving knife…', W / 2, 256);
  ctx.fillText('The Pinewood Gate stands 1,500 m east. Gobble. Dash. HIDE.', W / 2, 284);
  ctx.fillStyle = PAL.ink;
  ctx.font = '17px Georgia';
  ctx.fillText('← → run · ↑ jump · ↓ crouch & hide in hay, crates and pumpkins', W / 2, 322);
  ctx.fillText('SHIFT dash · P pause · M sound — grab corn, dodge knives and oven fire!', W / 2, 348);
  drawButton(ctx, input, 'start', W / 2 - 130, 404, 260, 58, 'START THE ESCAPE', '#b8402f');
  if (state.best > 0) {
    ctx.fillStyle = PAL.white;
    ctx.font = 'bold 19px Georgia';
    ctx.fillText('Best score: ' + state.best, W / 2, 502);
  }
  ctx.fillStyle = 'rgba(255,248,234,.85)';
  ctx.font = '15px Georgia';
  ctx.fillText('A Thanksgiving escape in three courses: the Farmyard, the Orchard, and Brine\u2019s own Kitchen.', W / 2, H - 26);
  ctx.textAlign = 'left';
}

export function drawPauseScreen(ctx, state, input, W, H) {
  buttons.length = 0;
  ctx.fillStyle = 'rgba(30,16,4,.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 240, 220, 480, 240, '#fdf0cd');
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL.ink;
  ctx.font = 'bold 40px Georgia';
  ctx.fillText('PAUSED', W / 2, 292);
  ctx.font = '18px Georgia';
  ctx.fillText('Wobbles is holding his breath…', W / 2, 330);
  drawButton(ctx, input, 'resume', W / 2 - 110, 356, 220, 52, 'KEEP RUNNING', '#5f7d33');
  ctx.textAlign = 'left';
}

export function drawEndScreen(ctx, state, input, W, H, caught) {
  buttons.length = 0;
  ctx.fillStyle = caught ? 'rgba(60,10,4,.5)' : 'rgba(16,42,10,.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, 112, 660, 448, '#fdf0cd');
  ctx.textAlign = 'center';
  ctx.fillStyle = caught ? PAL.wattle : PAL.leaf;
  ctx.font = 'bold 54px Georgia';
  ctx.fillText(caught ? 'CAUGHT!' : 'ESCAPED!', W / 2, 192);
  ctx.fillStyle = PAL.ink;
  ctx.font = 'italic 20px Georgia';
  if (caught) {
    ctx.fillText('Farmer Brine finally got his drumsticks…', W / 2, 230);
    ctx.fillText('Wobbles gave him the run of his life first.', W / 2, 258);
  } else {
    ctx.fillText('Through the Pinewood Gate and into the trees —', W / 2, 230);
    ctx.fillText('Wobbles will see Thanksgiving from the free side of the fence.', W / 2, 258);
  }
  ctx.font = '21px Georgia';
  const rows = [
    ['Final score', state.score],
    ['Distance run', Math.floor(state.turkey.x / 10) + ' m'],
    ['Corn collected', state.cornCount],
    ['Time', state.time.toFixed(1) + ' s'],
  ];
  if (!caught) rows.push(['Lives to spare', state.lives]);
  rows.forEach(([k, v], i) => {
    ctx.textAlign = 'right'; ctx.fillText(k, W / 2 - 24, 300 + i * 30);
    ctx.textAlign = 'left'; ctx.font = 'bold 21px Georgia';
    ctx.fillText(String(v), W / 2 + 24, 300 + i * 30);
    ctx.font = '21px Georgia';
  });
  ctx.textAlign = 'center';
  drawButton(ctx, input, 'restart', W / 2 - 130, 446, 260, 56, 'RUN AGAIN  (R)', '#b8402f');
  if (state.score >= state.best && state.best > 0) {
    ctx.fillStyle = PAL.featherB;
    ctx.font = 'bold 18px Georgia';
    ctx.fillText('★ A new best score! ★', W / 2, 534);
  }
  ctx.textAlign = 'left';
}
