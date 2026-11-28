// art.js — every picture in the game is drawn here with canvas paths: the
// autumn sky and its three backdrops, Wobbles the turkey, Farmer Brine, and
// all the props (hay bales, ovens, falling knives, corn, the Pinewood Gate).
// One coherent harvest palette throughout: cream, amber, rust and sage.

import { WORLD, zoneAt } from './world.js';
import { clamp } from './rng.js';

export const PAL = {
  skyTop: '#f9e3ae', skyBot: '#f6b26b',
  sun: '#ffdf8a', hillFar: '#d99a55', hillNear: '#b5722f',
  ground: '#a05c2c', groundDark: '#7e421e', dirt: '#8a4f24',
  tile: '#e8ddc8', tileAlt: '#d9c6a5', grout: '#b39b72',
  wall: '#caa06a', wallDark: '#a87f4c',
  wood: '#7a4a21', woodDark: '#5d3717', woodLight: '#9c6a33',
  hay: '#e8b93e', hayDark: '#c79422',
  pumpkin: '#e07b24', pumpkinDark: '#b85c14', leaf: '#5f7d33',
  turkeyBody: '#8a5a30', turkeyDark: '#6e4522', turkeyLight: '#caa06a',
  featherA: '#a33f22', featherB: '#d97b2f', featherC: '#e8b93e', featherEye: '#3f6d8e',
  wattle: '#c22f2f', beak: '#f0a51e',
  farmerSkin: '#e8b08a', farmerShirt: '#b8402f', farmerPants: '#3f5d8a',
  farmerHat: '#e8cf8a', knife: '#cfd6dd', knifeDark: '#8a939c', handle: '#4a3220',
  corn: '#f4c531', cornDark: '#d9a416', husk: '#6f9a3d',
  white: '#fff8ea', ink: '#33200e',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

// ---------------------------------------------------------------- the sky
export function drawBackground(ctx, W, H, camX, world, t) {
  // The backdrop follows the zone the view is heading into, and past the
  // Pinewood Gate the kitchen gives way to open sky again.
  let zone = zoneAt(camX + W * 0.72);
  if (camX + W > WORLD.length + 260) zone = 0;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (zone === 2) { g.addColorStop(0, '#e9d3a0'); g.addColorStop(1, '#caa06a'); }
  else { g.addColorStop(0, PAL.skyTop); g.addColorStop(1, PAL.skyBot); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  if (zone === 2) { drawKitchenBackdrop(ctx, W, H, camX, t); return; }

  // Sun with a soft halo, drifting very slowly against the camera.
  const sunX = W * 0.78 - (camX * 0.02) % 200;
  const sunY = 96;
  ctx.fillStyle = 'rgba(255,223,138,.35)';
  ellipse(ctx, sunX, sunY, 92, 92); ctx.fill();
  ctx.fillStyle = PAL.sun;
  ellipse(ctx, sunX, sunY, 58, 58); ctx.fill();

  // Clouds (world-placed, heavy parallax).
  ctx.fillStyle = 'rgba(255,248,234,.9)';
  for (const c of world.clouds) {
    const cx = c.x - camX * 0.35;
    if (cx < -220 || cx > W + 220) continue;
    ellipse(ctx, cx, c.y, 52 * c.s, 20 * c.s); ctx.fill();
    ellipse(ctx, cx + 38 * c.s, c.y + 6 * c.s, 38 * c.s, 15 * c.s); ctx.fill();
    ellipse(ctx, cx - 40 * c.s, c.y + 7 * c.s, 34 * c.s, 13 * c.s); ctx.fill();
  }

  // Far hills and the barn silhouette on the horizon.
  ctx.fillStyle = PAL.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, WORLD.groundY);
  for (let x = 0; x <= W; x += 40) {
    const wx = x + camX * 0.25;
    ctx.lineTo(x, WORLD.groundY - 120 - Math.sin(wx * 0.004) * 42 - Math.sin(wx * 0.0013) * 30);
  }
  ctx.lineTo(W, WORLD.groundY); ctx.closePath(); ctx.fill();

  drawBarnSilhouette(ctx, 300 - camX * 0.45, WORLD.groundY - 118);
  drawBarnSilhouette(ctx, 2600 - camX * 0.45, WORLD.groundY - 100);

  // Near tree line in the orchard.
  if (zone === 1) {
    for (const tr of world.trees) {
      const tx = tr.x - camX * 0.6;
      if (tx < -200 || tx > W + 200) continue;
      drawOrchardTree(ctx, tx, WORLD.groundY - 40, tr.s, t);
    }
  }

  // A split-rail fence marching along the back of the farmyard.
  ctx.strokeStyle = 'rgba(93,55,23,.55)';
  ctx.lineWidth = 5;
  const off = -(camX * 0.7) % 90;
  ctx.beginPath();
  for (let x = off - 90; x < W + 90; x += 90) {
    ctx.moveTo(x, WORLD.groundY - 66); ctx.lineTo(x + 8, WORLD.groundY - 4);
    ctx.moveTo(x - 6, WORLD.groundY - 52); ctx.lineTo(x + 92, WORLD.groundY - 44);
    ctx.moveTo(x - 6, WORLD.groundY - 24); ctx.lineTo(x + 92, WORLD.groundY - 16);
  }
  ctx.stroke();
}

function drawBarnSilhouette(ctx, x, y) {
  if (x < -260 || x > 1500) return;
  ctx.fillStyle = 'rgba(140,52,32,.5)';
  ctx.fillRect(x, y + 30, 170, 88);
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 32); ctx.lineTo(x + 85, y - 18); ctx.lineTo(x + 182, y + 32); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(90,30,18,.5)';
  ctx.fillRect(x + 66, y + 62, 38, 56);
}

function drawOrchardTree(ctx, x, baseY, s, t) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(s, s);
  ctx.fillStyle = PAL.woodDark;
  ctx.fillRect(-7, -78, 14, 78);
  ctx.fillStyle = '#7d8f3a';
  ellipse(ctx, 0, -118, 58, 44); ctx.fill();
  ctx.fillStyle = '#93a847';
  ellipse(ctx, -30, -96, 36, 28); ctx.fill();
  ellipse(ctx, 32, -100, 34, 26); ctx.fill();
  ctx.fillStyle = PAL.pumpkin;
  for (let i = 0; i < 5; i++) {
    const px = Math.sin(i * 2.4 + x) * 34;
    const py = -128 + Math.cos(i * 1.7 + x) * 22;
    ellipse(ctx, px, py, 7, 6); ctx.fill();
  }
  ctx.restore();
}

// The kitchen is indoors: panelled wall, a window, hanging pans, shelves.
function drawKitchenBackdrop(ctx, W, H, camX, t) {
  ctx.fillStyle = PAL.wall;
  ctx.fillRect(0, 0, W, WORLD.groundY);
  ctx.fillStyle = PAL.wallDark;
  for (let x = -((camX * 0.85) % 160); x < W; x += 160) ctx.fillRect(x, 0, 3, WORLD.groundY);
  ctx.fillRect(0, WORLD.groundY - 14, W, 4);

  // A window with the dusk outside — freedom, so close.
  const winX = 10600 - camX;
  if (winX > -300 && winX < W + 100) {
    ctx.fillStyle = '#f9e3ae';
    rr(ctx, winX, 90, 210, 250, 8); ctx.fill();
    ctx.fillStyle = '#7d8f3a';
    ctx.beginPath();
    ctx.moveTo(winX, 300); ctx.quadraticCurveTo(winX + 100, 220, winX + 210, 300); ctx.lineTo(winX + 210, 340); ctx.lineTo(winX, 340); ctx.fill();
    ctx.strokeStyle = PAL.woodDark; ctx.lineWidth = 10;
    rr(ctx, winX, 90, 210, 250, 8); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(winX + 105, 90); ctx.lineTo(winX + 105, 340);
    ctx.moveTo(winX, 215); ctx.lineTo(winX + 210, 215);
    ctx.stroke();
  }

  // Hanging pans and ladles sway gently from a rail.
  ctx.strokeStyle = PAL.woodDark; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.lineTo(W, 58); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const px = ((i * 340 + 140 - camX * 0.9) % (W + 300) + (W + 300)) % (W + 300) - 150;
    const sway = Math.sin(t * 1.4 + i * 1.9) * 4;
    ctx.strokeStyle = '#6b6f75'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px, 58); ctx.lineTo(px + sway, 96); ctx.stroke();
    ctx.fillStyle = i % 2 ? '#9aa1a8' : '#7c8288';
    ellipse(ctx, px + sway, 122, 24, 26); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    ellipse(ctx, px + sway - 7, 112, 8, 10); ctx.fill();
  }

  // A shelf of jars and spice tins.
  const shelfX = 12400 - camX;
  if (shelfX > -500 && shelfX < W + 100) {
    ctx.fillStyle = PAL.wood;
    ctx.fillRect(shelfX, 250, 420, 12);
    const jarCols = ['#d97b2f', '#a33f22', '#e8b93e', '#5f7d33', '#c22f2f', '#3f6d8e'];
    jarCols.forEach((c, i) => {
      ctx.fillStyle = c;
      rr(ctx, shelfX + 18 + i * 66, 196, 44, 54, 6); ctx.fill();
      ctx.fillStyle = PAL.woodDark;
      ctx.fillRect(shelfX + 22 + i * 66, 188, 36, 10);
    });
  }

  // The recipe card of doom, pinned by the door.
  const cardX = 14550 - camX;
  if (cardX > -200 && cardX < W + 100) {
    ctx.save();
    ctx.translate(cardX, 210); ctx.rotate(-0.05);
    ctx.fillStyle = '#fdf6e0';
    rr(ctx, -70, -90, 140, 180, 4); ctx.fill();
    ctx.fillStyle = PAL.wattle;
    ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('TONIGHT:', 0, -58);
    ctx.fillStyle = PAL.ink;
    ctx.font = 'bold 15px Georgia';
    ctx.fillText('ROAST WOBBLES', 0, -30);
    ctx.font = '12px Georgia';
    ctx.fillText('1 turkey (fast)', 0, 0);
    ctx.fillText('2 tbsp panic', 0, 22);
    ctx.fillText('a pinch of luck', 0, 44);
    ctx.fillStyle = PAL.wattle;
    ctx.font = 'bold 13px Georgia';
    ctx.fillText('DO NOT LET HIM', 0, 72);
    ctx.fillText('REACH THE GATE!', 0, 90);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- the ground
export function drawGround(ctx, W, camX, zone) {
  const gy = WORLD.groundY;
  if (zone === 2) {
    // Checkered kitchen tiles.
    const tileW = 80;
    const off = -(camX % (tileW * 2));
    for (let x = off - tileW * 2, i = 0; x < W + tileW * 2; x += tileW, i++) {
      for (let r = 0; r < 2; r++) {
        ctx.fillStyle = (i + r) % 2 ? PAL.tile : PAL.tileAlt;
        ctx.fillRect(x, gy + r * 60, tileW, 60);
      }
    }
    ctx.fillStyle = PAL.grout;
    ctx.fillRect(0, gy, W, 4);
  } else {
    ctx.fillStyle = PAL.ground;
    ctx.fillRect(0, gy, W, 720 - gy);
    ctx.fillStyle = PAL.groundDark;
    ctx.fillRect(0, gy, W, 6);
    // Dirt speckles scrolling with the world.
    ctx.fillStyle = 'rgba(0,0,0,.13)';
    const step = 46;
    const start = Math.floor(camX / step) * step;
    for (let x = start; x < camX + W + step; x += step) {
      const sx = x - camX;
      const yy = gy + 22 + ((x * 7919) % 70);
      ctx.fillRect(sx, yy, 16, 4);
      ctx.fillRect(sx + 20, yy + 26, 10, 3);
    }
    // Grass tufts along the top edge in the open-air zones.
    ctx.strokeStyle = PAL.leaf; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = start; x < camX + W + step; x += step * 2) {
      const sx = x - camX + 12;
      ctx.moveTo(sx, gy + 2); ctx.lineTo(sx - 4, gy - 9);
      ctx.moveTo(sx + 5, gy + 2); ctx.lineTo(sx + 6, gy - 11);
    }
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- props
export function drawFence(ctx, f) {
  const gy = WORLD.groundY;
  ctx.fillStyle = PAL.wood;
  ctx.fillRect(f.x - 4, gy - f.h, 8, f.h);
  ctx.fillRect(f.x + 34, gy - f.h, 8, f.h);
  ctx.fillStyle = PAL.woodLight;
  ctx.fillRect(f.x - 14, gy - f.h + 8, 76, 9);
  ctx.fillRect(f.x - 14, gy - 22, 76, 9);
  ctx.fillStyle = PAL.woodDark;
  ctx.beginPath();
  ctx.moveTo(f.x - 4, gy - f.h); ctx.lineTo(f.x, gy - f.h - 7); ctx.lineTo(f.x + 4, gy - f.h); ctx.fill();
}

export function drawMud(ctx, m) {
  const gy = WORLD.groundY;
  ctx.fillStyle = '#5d3a1a';
  ellipse(ctx, m.x + m.w / 2, gy + 12, m.w / 2, 10); ctx.fill();
  ctx.fillStyle = '#6e4522';
  ellipse(ctx, m.x + m.w / 2, gy + 10, m.w / 2 - 10, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ellipse(ctx, m.x + m.w * 0.35, gy + 8, 16, 3); ctx.fill();
}

export function drawHideSpot(ctx, h, t) {
  const gy = WORLD.groundY;
  if (h.kind === 'hay') {
    ctx.fillStyle = PAL.hayDark;
    rr(ctx, h.x, gy - 64, h.w, 64, 14); ctx.fill();
    ctx.fillStyle = PAL.hay;
    rr(ctx, h.x + 5, gy - 70, h.w - 10, 62, 12); ctx.fill();
    ctx.strokeStyle = PAL.hayDark; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const sx = h.x + 12 + i * (h.w - 24) / 5;
      ctx.moveTo(sx, gy - 62); ctx.lineTo(sx + 7, gy - 16);
    }
    ctx.stroke();
    ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(h.x + 2, gy - 34); ctx.lineTo(h.x + h.w - 2, gy - 34); ctx.stroke();
  } else if (h.kind === 'crate' || h.kind === 'sack') {
    if (h.kind === 'crate') {
      ctx.fillStyle = PAL.wood;
      rr(ctx, h.x, gy - 68, h.w, 68, 4); ctx.fill();
      ctx.strokeStyle = PAL.woodDark; ctx.lineWidth = 4;
      rr(ctx, h.x + 3, gy - 65, h.w - 6, 62, 4); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(h.x + 4, gy - 64); ctx.lineTo(h.x + h.w - 4, gy - 4);
      ctx.moveTo(h.x + h.w - 4, gy - 64); ctx.lineTo(h.x + 4, gy - 4);
      ctx.stroke();
      ctx.fillStyle = PAL.woodLight;
      ctx.fillRect(h.x - 3, gy - 40, h.w + 6, 8);
    } else {
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath();
      ctx.moveTo(h.x + 8, gy);
      ctx.quadraticCurveTo(h.x - 4, gy - 52, h.x + 26, gy - 58);
      ctx.quadraticCurveTo(h.x + 34, gy - 74, h.x + 48, gy - 60);
      ctx.quadraticCurveTo(h.x + 84, gy - 56, h.x + h.w - 6, gy);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#a5824c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(h.x + 20, gy - 52); ctx.quadraticCurveTo(h.x + 48, gy - 40, h.x + 76, gy - 50); ctx.stroke();
      ctx.fillStyle = '#8a6a38';
      ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('FLOUR', h.x + h.w / 2, gy - 22);
    }
  } else if (h.kind === 'pumpkin') {
    drawPumpkin(ctx, h.x + 14, gy, 34, 30);
    drawPumpkin(ctx, h.x + 52, gy, 44, 38);
    drawPumpkin(ctx, h.x + 26, gy - 30, 30, 26);
    drawPumpkin(ctx, h.x + 78, gy, 26, 22);
  } else { // barrel
    ctx.fillStyle = PAL.wood;
    rr(ctx, h.x + 8, gy - 76, h.w - 16, 76, 10); ctx.fill();
    ctx.fillStyle = PAL.woodDark;
    ctx.fillRect(h.x + 4, gy - 58, h.w - 8, 7);
    ctx.fillRect(h.x + 4, gy - 22, h.w - 8, 7);
    ctx.fillStyle = PAL.woodLight;
    ctx.fillRect(h.x + 20, gy - 72, 8, 68);
  }
}

export function drawPumpkin(ctx, x, baseY, w, h) {
  ctx.fillStyle = PAL.pumpkinDark;
  ellipse(ctx, x + w / 2, baseY - h / 2, w / 2, h / 2); ctx.fill();
  ctx.fillStyle = PAL.pumpkin;
  ellipse(ctx, x + w / 2, baseY - h / 2, w / 2 - 3, h / 2 - 2); ctx.fill();
  ctx.strokeStyle = PAL.pumpkinDark; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.32, baseY - h + 3); ctx.quadraticCurveTo(x + w * 0.36, baseY - h / 2, x + w * 0.32, baseY - 3);
  ctx.moveTo(x + w * 0.68, baseY - h + 3); ctx.quadraticCurveTo(x + w * 0.64, baseY - h / 2, x + w * 0.68, baseY - 3);
  ctx.stroke();
  ctx.fillStyle = PAL.leaf;
  ctx.fillRect(x + w / 2 - 3, baseY - h - 5, 6, 8);
}

export function drawCorn(ctx, c, t) {
  const bobY = Math.sin(t * 2.2 + c.bob) * 4;
  const x = c.x, y = c.y + bobY;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 1.7 + c.bob) * 0.18);
  if (c.gold) {
    ctx.fillStyle = 'rgba(255,215,90,.35)';
    ellipse(ctx, 0, 0, 22, 22); ctx.fill();
  }
  ctx.fillStyle = PAL.husk;
  ctx.beginPath();
  ctx.moveTo(-4, 12); ctx.quadraticCurveTo(-14, 2, -9, -12); ctx.quadraticCurveTo(-3, 2, -1, 10); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, 12); ctx.quadraticCurveTo(14, 2, 9, -12); ctx.quadraticCurveTo(3, 2, 1, 10); ctx.fill();
  ctx.fillStyle = c.gold ? '#ffd94a' : PAL.corn;
  rr(ctx, -7, -16, 14, 28, 6); ctx.fill();
  ctx.strokeStyle = c.gold ? '#e0a916' : PAL.cornDark; ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) { ctx.moveTo(i * 4.4, -15); ctx.lineTo(i * 4.4, 11); }
  for (let j = 0; j < 4; j++) { ctx.moveTo(-6, -10 + j * 6.4); ctx.lineTo(6, -10 + j * 6.4); }
  ctx.stroke();
  ctx.restore();
}

export function drawOven(ctx, o, t) {
  const gy = WORLD.groundY;
  const x = o.x;
  // Brick body with an arched mouth.
  ctx.fillStyle = '#8a4436';
  rr(ctx, x, gy - 128, 108, 128, 8); ctx.fill();
  ctx.fillStyle = '#9c5040';
  rr(ctx, x + 6, gy - 122, 96, 116, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(60,20,10,.35)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let r = 0; r < 4; r++) { ctx.moveTo(x + 8, gy - 96 + r * 26); ctx.lineTo(x + 100, gy - 96 + r * 26); }
  ctx.stroke();
  // Chimney with a lazy smoke curl.
  ctx.fillStyle = '#75402f';
  ctx.fillRect(x + 70, gy - 168, 26, 44);
  ctx.fillStyle = 'rgba(240,235,225,.5)';
  const puffs = 3;
  for (let i = 0; i < puffs; i++) {
    const ph = ((t * 0.35 + i / puffs) % 1);
    ellipse(ctx, x + 83 + Math.sin(ph * 6 + o.phase) * 8, gy - 176 - ph * 56, 8 + ph * 13, 7 + ph * 10); ctx.fill();
  }
  // The mouth: glows as the oven warms up, gapes when it blasts.
  const mouthH = o.state === 'blast' ? 52 : o.state === 'warn' ? 40 : 30;
  ctx.fillStyle = '#2a1408';
  rr(ctx, x + 24, gy - 16 - mouthH, 60, mouthH, 6); ctx.fill();
  const glow = o.state === 'idle' ? 0.35 : o.state === 'warn' ? 0.65 + Math.sin(t * 26) * 0.2 : 1;
  ctx.fillStyle = `rgba(255,${Math.floor(120 + 100 * glow)},40,${0.55 + glow * 0.4})`;
  rr(ctx, x + 30, gy - 12 - mouthH + 8, 48, mouthH - 10, 5); ctx.fill();
  ctx.fillStyle = '#ffd94a';
  ellipse(ctx, x + 54, gy - 14, 14, 5 + glow * 3); ctx.fill();
  // Iron band and a little dial.
  ctx.fillStyle = '#3c3f45';
  ctx.fillRect(x, gy - 128, 108, 9);
  ellipse(ctx, x + 54, gy - 106, 9, 9); ctx.fill();
  ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 54, gy - 106); ctx.lineTo(x + 54 + Math.sin(o.phase) * 6, gy - 106 - 6); ctx.stroke();
  // The flame blast itself.
  if (o.state === 'blast') {
    const dir = o.dir || 1;
    const len = 168;
    const fx = dir > 0 ? x + 108 : x - len;
    const flick = Math.sin(t * 41 + o.phase * 9) * 8;
    const grad = ctx.createLinearGradient(fx, 0, fx + dir * len, 0);
    grad.addColorStop(0, 'rgba(255,190,60,.95)');
    grad.addColorStop(0.6, 'rgba(240,110,30,.85)');
    grad.addColorStop(1, 'rgba(220,60,20,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(fx, gy - 58);
    ctx.quadraticCurveTo(fx + dir * len * 0.5, gy - 66 + flick, fx + dir * len, gy - 40 + flick);
    ctx.quadraticCurveTo(fx + dir * len * 0.5, gy - 14 - flick, fx, gy - 12);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,180,.9)';
    ctx.beginPath();
    ctx.moveTo(fx, gy - 46);
    ctx.quadraticCurveTo(fx + dir * len * 0.4, gy - 48, fx + dir * len * 0.62, gy - 36);
    ctx.quadraticCurveTo(fx + dir * len * 0.4, gy - 26, fx, gy - 24);
    ctx.closePath(); ctx.fill();
  }
  if (o.state === 'warn') {
    ctx.fillStyle = '#c22f2f';
    ctx.font = 'bold 26px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('!', x + 54, gy - 182);
  }
}

export function drawKnife(ctx, k) {
  // k: {x, y, state} — a carving knife, blade down, handle up.
  ctx.save();
  ctx.translate(k.x, k.y);
  if (k.state === 'telegraph') {
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.save();
    ctx.rotate(k.spin || 0);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -3); ctx.lineTo(16, 0); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    // The shadow of doom on the ground.
    ctx.fillStyle = 'rgba(40,10,0,.30)';
    ellipse(ctx, 0, WORLD.groundY + 14 - k.y, 20, 5); ctx.fill();
    return;
  }
  ctx.fillStyle = PAL.knife;
  ctx.beginPath();
  ctx.moveTo(-5, -34); ctx.lineTo(6, -34); ctx.lineTo(4, 6); ctx.quadraticCurveTo(3, 20, 0, 26); ctx.quadraticCurveTo(-3, 18, -4, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = PAL.knifeDark;
  ctx.fillRect(4, -34, 2.5, 40);
  ctx.fillStyle = PAL.handle;
  rr(ctx, -6, -58, 13, 26, 5); ctx.fill();
  ctx.fillStyle = '#d9c6a5';
  ellipse(ctx, 0.5, -50, 2, 2); ctx.fill();
  ellipse(ctx, 0.5, -41, 2, 2); ctx.fill();
  ctx.restore();
}

export function drawGate(ctx, t) {
  const x = WORLD.length;
  const gy = WORLD.groundY;
  // Pine trees behind the gate: freedom smells of sap.
  for (let i = 0; i < 6; i++) {
    const tx = x + 130 + i * 92;
    ctx.fillStyle = '#4c6b2f';
    ctx.beginPath();
    ctx.moveTo(tx, gy - 190 - (i % 3) * 22); ctx.lineTo(tx + 34, gy - 60); ctx.lineTo(tx - 34, gy - 60); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(tx, gy - 230 - (i % 3) * 22); ctx.lineTo(tx + 26, gy - 130); ctx.lineTo(tx - 26, gy - 130); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PAL.woodDark;
    ctx.fillRect(tx - 5, gy - 62, 10, 62);
  }
  // The arch itself.
  ctx.fillStyle = PAL.wood;
  ctx.fillRect(x - 12, gy - 210, 18, 210);
  ctx.fillRect(x + 168, gy - 210, 18, 210);
  ctx.fillStyle = PAL.woodDark;
  ctx.fillRect(x - 26, gy - 238, 240, 30);
  ctx.save();
  ctx.translate(x + 87, gy - 223);
  ctx.rotate(Math.sin(t * 1.2) * 0.02);
  ctx.fillStyle = '#fdf6e0';
  rr(ctx, -96, -19, 192, 38, 6); ctx.fill();
  ctx.fillStyle = PAL.leaf;
  ctx.font = 'bold 21px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('PINEWOOD — FREEDOM!', 0, 7);
  ctx.restore();
  // Bunting in harvest colours.
  const cols = [PAL.featherA, PAL.featherB, PAL.featherC, PAL.leaf];
  for (let i = 0; i < 8; i++) {
    const bx = x + 2 + i * 24;
    const by = gy - 200 + Math.sin(i * 0.9) * 6 + 14;
    ctx.fillStyle = cols[i % 4];
    ctx.beginPath();
    ctx.moveTo(bx, by - 12); ctx.lineTo(bx + 18, by - 10); ctx.lineTo(bx + 9, by + 8); ctx.closePath(); ctx.fill();
  }
}

// ---------------------------------------------------------------- characters
export function drawTurkey(ctx, tk, t) {
  const gy = tk.y; // feet on the ground line
  const run = Math.abs(tk.vx) > 12 && tk.onGround;
  const legSwing = run ? Math.sin(tk.animT * 16) * 13 : 0;
  const bob = run ? Math.abs(Math.sin(tk.animT * 16)) * 3.5 : Math.sin(t * 2.4) * 1.4;
  const dir = tk.face >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(tk.x, gy - bob);
  ctx.scale(dir, 1);
  if (tk.invuln > 0 && Math.floor(t * 14) % 2 === 0) ctx.globalAlpha = 0.45;

  if (tk.hidden) {
    // Only the eyes and the tip of the tail betray him.
    ctx.fillStyle = PAL.turkeyDark;
    ellipse(ctx, -16, -52, 15, 12); ctx.fill();
    ctx.fillStyle = PAL.white;
    ellipse(ctx, 2, -38, 5.5, 6.5); ctx.fill();
    ellipse(ctx, 14, -38, 5.5, 6.5); ctx.fill();
    ctx.fillStyle = PAL.ink;
    ellipse(ctx, 3.5, -37, 2.6, 3.2); ctx.fill();
    ellipse(ctx, 15.5, -37, 2.6, 3.2); ctx.fill();
    ctx.restore();
    return;
  }

  // Legs (little orange drumsticks, ironically).
  ctx.strokeStyle = '#e08a1e'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath();
  if (!tk.onGround) {
    ctx.moveTo(-4, -18); ctx.lineTo(-10, -4); ctx.lineTo(-16, -2);
    ctx.moveTo(8, -18); ctx.lineTo(14, -6); ctx.lineTo(20, -5);
  } else if (tk.crouch) {
    ctx.moveTo(-4, -14); ctx.lineTo(-8, -2);
    ctx.moveTo(8, -14); ctx.lineTo(12, -2);
  } else {
    ctx.moveTo(-4, -18); ctx.lineTo(-4 + legSwing, -2); ctx.lineTo(-7 + legSwing, 0);
    ctx.moveTo(8, -18); ctx.lineTo(8 - legSwing, -2); ctx.lineTo(5 - legSwing, 0);
  }
  ctx.stroke();

  // The magnificent tail fan.
  const fan = tk.crouch ? 0.55 : 1;
  ctx.save();
  ctx.translate(-24, -44);
  ctx.rotate(-0.5 * fan - (run ? Math.sin(tk.animT * 16) * 0.05 : 0));
  const feathers = [-0.85, -0.55, -0.28, 0, 0.28, 0.55, 0.85];
  const cols = [PAL.featherA, PAL.featherB, PAL.featherC, PAL.featherB, PAL.featherC, PAL.featherB, PAL.featherA];
  feathers.forEach((a, i) => {
    ctx.save();
    ctx.rotate(a * fan);
    ctx.fillStyle = cols[i];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-7, -26, 0, -46);
    ctx.quadraticCurveTo(7, -26, 0, 0);
    ctx.fill();
    ctx.fillStyle = PAL.featherEye;
    ellipse(ctx, 0, -36, 3.6, 5); ctx.fill();
    ctx.restore();
  });
  ctx.restore();

  // Plump body.
  ctx.fillStyle = PAL.turkeyBody;
  ellipse(ctx, 0, -36, 31, 24); ctx.fill();
  ctx.fillStyle = PAL.turkeyLight;
  ellipse(ctx, 6, -28, 20, 13); ctx.fill();
  // Wing.
  ctx.fillStyle = PAL.turkeyDark;
  const flap = !tk.onGround ? Math.sin(t * 30) * 0.5 - 0.4 : run ? Math.sin(tk.animT * 16) * 0.16 : 0;
  ctx.save();
  ctx.translate(-2, -42);
  ctx.rotate(0.5 + flap);
  ellipse(ctx, 4, 8, 17, 9); ctx.fill();
  ctx.restore();

  // Neck and head, held high and hopeful.
  ctx.strokeStyle = '#7d94a8'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(20, -48);
  ctx.quadraticCurveTo(30, -62, 32, -72);
  ctx.stroke();
  ctx.fillStyle = '#8fa9bd';
  ellipse(ctx, 33, -76, 11.5, 10); ctx.fill();
  // Snood and wattle — the red bits every turkey is proud of.
  ctx.fillStyle = PAL.wattle;
  ctx.beginPath();
  ctx.moveTo(38, -82); ctx.quadraticCurveTo(46, -76, 40, -66); ctx.quadraticCurveTo(36, -74, 34, -78); ctx.fill();
  ellipse(ctx, 30, -64, 4.5, 7); ctx.fill();
  // Beak.
  ctx.fillStyle = PAL.beak;
  ctx.beginPath();
  ctx.moveTo(42, -78); ctx.lineTo(55, -74); ctx.lineTo(42, -70); ctx.closePath(); ctx.fill();
  // Eye: wide, determined, slightly worried.
  ctx.fillStyle = PAL.white;
  ellipse(ctx, 35, -78, 4.6, 5); ctx.fill();
  ctx.fillStyle = PAL.ink;
  ellipse(ctx, 36.5, -78, 2.4, 2.8); ctx.fill();
  ctx.restore();
}

export function drawFarmer(ctx, fm, t) {
  const gy = fm.y;
  const run = Math.abs(fm.vx) > 10 && fm.state !== 'winded';
  const swing = run ? Math.sin(fm.animT * 13) * 15 : 0;
  const dir = fm.face >= 0 ? 1 : -1;
  ctx.save();
  ctx.translate(fm.x, gy);
  ctx.scale(dir, 1);

  // Boots and overall legs.
  ctx.strokeStyle = PAL.farmerPants; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath();
  if (fm.state === 'winded') {
    ctx.moveTo(-6, -52); ctx.lineTo(-10, -2);
    ctx.moveTo(8, -52); ctx.lineTo(16, -2);
  } else {
    ctx.moveTo(-5, -54); ctx.lineTo(-5 + swing, -4);
    ctx.moveTo(7, -54); ctx.lineTo(7 - swing, -4);
  }
  ctx.stroke();
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(-13 + (run ? swing : 0), -6, 15, 6);
  ctx.fillRect(-1 - (run ? swing : 0), -6, 15, 6);

  // Torso: plaid shirt under overalls.
  ctx.fillStyle = PAL.farmerShirt;
  rr(ctx, -17, -104, 36, 54, 8); ctx.fill();
  ctx.fillStyle = PAL.farmerPants;
  rr(ctx, -15, -84, 32, 36, 5); ctx.fill();
  ctx.fillRect(-15, -104, 7, 22); ctx.fillRect(10, -104, 7, 22);
  ctx.fillStyle = '#d9c6a5';
  ellipse(ctx, -4, -92, 2.4, 2.4); ctx.fill();
  ellipse(ctx, 6, -92, 2.4, 2.4); ctx.fill();

  // Arm swinging the great carving fork.
  const armSwing = fm.state === 'winded' ? 0.7 : run ? Math.sin(fm.animT * 13) * 0.35 : Math.sin(t * 2) * 0.08;
  ctx.strokeStyle = PAL.farmerSkin; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(14, -96);
  ctx.lineTo(26, -78 + armSwing * 16);
  ctx.stroke();
  // The fork, gleaming with intent.
  ctx.save();
  ctx.translate(28, -74 + armSwing * 16);
  ctx.rotate(0.5 + armSwing * 0.3);
  ctx.strokeStyle = PAL.knife; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(0, 30);
  ctx.moveTo(-6, 30); ctx.lineTo(-6, 44);
  ctx.moveTo(0, 30); ctx.lineTo(0, 46);
  ctx.moveTo(6, 30); ctx.lineTo(6, 44);
  ctx.stroke();
  ctx.strokeStyle = PAL.handle; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 0); ctx.stroke();
  ctx.restore();
  // Back arm.
  ctx.strokeStyle = PAL.farmerSkin; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-14, -96);
  ctx.lineTo(-24, -76 - armSwing * 14);
  ctx.stroke();

  // Head: sunburnt, stubborn, straw hat.
  ctx.fillStyle = PAL.farmerSkin;
  ellipse(ctx, 2, -118, 13, 12); ctx.fill();
  ctx.fillStyle = '#c98f66';
  ellipse(ctx, 13, -114, 4, 5); ctx.fill(); // nose
  ctx.fillStyle = PAL.farmerHat;
  ellipse(ctx, 2, -126, 24, 6); ctx.fill();
  rr(ctx, -9, -142, 22, 17, 5); ctx.fill();
  ctx.fillStyle = '#c9a24a';
  ctx.fillRect(-9, -130, 22, 4);
  // Eyes under the brim: fixed on dinner.
  ctx.fillStyle = PAL.ink;
  const look = fm.state === 'search' ? Math.sin(t * 2.2) * 2 : 1.6;
  ellipse(ctx, 6 + look, -119, 1.9, 2.4); ctx.fill();
  ellipse(ctx, 13 + look, -119, 1.9, 2.4); ctx.fill();
  ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(4, -124); ctx.lineTo(9, -123);
  ctx.moveTo(11, -123); ctx.lineTo(16, -124);
  ctx.stroke();

  ctx.restore();

  // Alert marker — drawn unflipped, above his head.
  if (fm.alert === 'spotted') {
    ctx.fillStyle = '#c22f2f';
    ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('!', fm.x, gy - 158 + Math.sin(t * 10) * 3);
  } else if (fm.alert === 'search') {
    ctx.fillStyle = '#e08a1e';
    ctx.font = 'bold 28px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('?', fm.x, gy - 154 + Math.sin(t * 5) * 3);
  }
}

// Particles are simple shapes with a lifetime; main.js owns the list.
export function drawParticles(ctx, parts) {
  for (const p of parts) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    ctx.globalAlpha = a;
    if (p.kind === 'feather') {
      ctx.fillStyle = p.col;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ellipse(ctx, 0, 0, 7, 3.4); ctx.fill();
      ctx.restore();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.col;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    } else { // dust
      ctx.fillStyle = 'rgba(190,150,100,.5)';
      ellipse(ctx, p.x, p.y, p.r * (1.6 - a * 0.6), p.r * 0.6); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
