// main.js — boots "Wobbles on the Run", owns the game state and the frame
// loop, routes input to the screens, turns entity events (state.fx) into
// sounds and banners, and works the camera.
// Screenshot scenes: ?shot=title|play|kitchen|escaped (with ?seed=n) set up
// a frozen, real scene of the game for taking the maker's screenshots.

import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { buildWorld, WORLD, zoneAt } from './world.js';
import { createTurkey, createFarmer, updateTurkey, updateFarmer, updateHazards, updateParticles } from './entities.js';
import * as art from './art.js';
import { drawHUD, drawTitleScreen, drawPauseScreen, drawEndScreen, buttons } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const input = new Input(canvas);
const sound = new SoundBank();

const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') || 20261127);
const SHOT = params.get('shot');

let best = 0;
try { best = Number(localStorage.getItem('wobbles-best') || 0); } catch { best = 0; }

function freshState(phase) {
  const world = buildWorld(SEED);
  return {
    phase,
    world,
    turkey: createTurkey(240),
    farmer: createFarmer(-460),
    knives: [], parts: [], fx: [],
    score: 0, cornCount: 0, lives: 3, time: 0,
    bestMetres: 0, best,
    camX: 0, shake: 0, knifeT: 2.2,
    banner: '', bannerT: 0, bannerCol: null,
    zoneToast: 0, lastZone: 0,
    frozen: false,
  };
}

let state = freshState('title');

function startRun() {
  const keepBest = state.best;
  state = freshState('playing');
  state.best = keepBest;
  sound.unlock();
  sound.startMusic();
  sound.gobble();
}

function say(text, col) {
  state.banner = text;
  state.bannerT = 1.5;
  state.bannerCol = col || null;
}

function consumeFx() {
  for (const ev of state.fx) {
    if (ev === 'corn') sound.pop();
    else if (ev === 'goldcorn') { sound.goldenPop(); say('Golden corn! +200', '#b8860b'); }
    else if (ev === 'hurt:knife') { sound.squawk(); say('Sliced by a carving knife!', '#c22f2f'); }
    else if (ev === 'hurt:oven') { sound.squawk(); say('Singed by the oven!', '#c22f2f'); }
    else if (ev === 'grabbed') { sound.squawk(); say('He grabbed you — shake free!', '#c22f2f'); }
    else if (ev === 'near-miss') say('Close shave! +25', '#7a4a21');
    else if (ev === 'shook-off') { sound.gobble(); say('You shook him off! +30', '#5f7d33'); }
    else if (ev === 'hidden') sound.gobble();
    else if (ev === 'knife-fall') sound.whistle();
    else if (ev === 'knife-stick') sound.clang();
    else if (ev === 'oven-blast') sound.flame();
    else if (ev === 'bump') sound.thud();
    else if (ev === 'splash') sound.splash();
    else if (ev === 'farmer-comes') say('Here comes Farmer Brine!', '#c22f2f');
    else if (ev === 'caught') {
      sound.stopMusic(); sound.fanfare(false);
      if (state.score > state.best) {
        state.best = state.score;
        try { localStorage.setItem('wobbles-best', String(state.best)); } catch { /* private mode */ }
      }
    } else if (ev === 'escaped') {
      sound.stopMusic(); sound.fanfare(true);
      if (state.score > state.best) {
        state.best = state.score;
        try { localStorage.setItem('wobbles-best', String(state.best)); } catch { /* private mode */ }
      }
    }
  }
  state.fx.length = 0;
}

function handleButtons() {
  for (const c of input.clicks) {
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (c.x >= b.x && c.x <= b.x + b.w && c.y >= b.y && c.y <= b.y + b.h) {
        if (b.id === 'start' || b.id === 'restart') startRun();
        else if (b.id === 'resume') state.phase = 'playing';
        return;
      }
    }
  }
}

function update(dt) {
  sound.updateMusic();
  if (state.phase === 'title') {
    state.turkey.animT += dt;
    state.farmer.animT += dt;
    if (input.pressed.has('confirm')) startRun();
    handleButtons();
    return;
  }
  if (state.phase === 'paused') {
    if (input.pressed.has('pause')) state.phase = 'playing';
    handleButtons();
    return;
  }
  if (state.phase === 'caught' || state.phase === 'escaped') {
    updateParticles(state, dt);
    state.turkey.animT += dt;
    if (input.pressed.has('restart') || input.pressed.has('confirm')) startRun();
    handleButtons();
    return;
  }
  // playing
  if (input.pressed.has('pause')) { state.phase = 'paused'; return; }
  state.time += dt;
  updateTurkey(state, input, dt);
  updateFarmer(state, dt);
  updateHazards(state, dt);
  updateParticles(state, dt);
  consumeFx();
  if (state.bannerT > 0) state.bannerT -= dt;
  if (state.zoneToast > 0) state.zoneToast -= dt;
  const z = zoneAt(state.turkey.x);
  if (z !== state.lastZone) {
    state.lastZone = z;
    state.zoneToast = 2.2;
    if (z === 2) say('The Kitchen — mind the ovens!', '#a33f22');
  }
  const tk = state.turkey;
  const target = Math.max(0, Math.min(tk.x - W * 0.38, WORLD.length + 420 - W));
  state.camX += (target - state.camX) * Math.min(1, dt * 7);
}

function render(t) {
  const tk = state.turkey, fm = state.farmer;
  const camX = state.camX;
  let zone = zoneAt(camX + W * 0.72);
  if (camX + W > WORLD.length + 260) zone = 0; // past the gate: open air
  art.drawBackground(ctx, W, H, camX, state.world, t);
  art.drawGround(ctx, W, camX, zone);

  const shX = state.shake ? (Math.random() - 0.5) * state.shake : 0;
  const shY = state.shake ? (Math.random() - 0.5) * state.shake * 0.6 : 0;
  ctx.save();
  ctx.translate(-Math.round(camX) + shX, shY);

  for (const m of state.world.muds) if (m.x > camX - 260 && m.x < camX + W + 60) art.drawMud(ctx, m);
  for (const h of state.world.hides) if (h.x > camX - 200 && h.x < camX + W + 60) art.drawHideSpot(ctx, h, t);
  art.drawGate(ctx, t);
  for (const f of state.world.fences) if (f.x > camX - 120 && f.x < camX + W + 60) art.drawFence(ctx, f);
  for (const o of state.world.ovens) if (o.x > camX - 340 && o.x < camX + W + 340) art.drawOven(ctx, o, t);
  for (const c of state.world.corns) {
    if (c.taken) continue;
    if (c.x > camX - 60 && c.x < camX + W + 60) art.drawCorn(ctx, c, t);
  }
  for (const k of state.knives) art.drawKnife(ctx, k);
  if (fm.active || state.phase === 'title') art.drawFarmer(ctx, fm, t);
  art.drawTurkey(ctx, tk, t);
  art.drawParticles(ctx, state.parts);
  ctx.restore();

  if (state.phase === 'title') {
    drawTitleScreen(ctx, state, input, W, H, t);
  } else {
    drawHUD(ctx, state, W);
    if (state.phase === 'paused') drawPauseScreen(ctx, state, input, W, H);
    if (state.phase === 'caught') drawEndScreen(ctx, state, input, W, H, true);
    if (state.phase === 'escaped') drawEndScreen(ctx, state, input, W, H, false);
  }
}

// ------------------------------------------------------------ shot scenes
function setupShot(name) {
  if (name === 'title') {
    state = freshState('title');
    state.farmer.x = 690;
    state.farmer.face = -1;
    state.turkey.x = 300;
    return;
  }
  state = freshState('playing');
  state.frozen = true;
  const tk = state.turkey, fm = state.farmer;
  if (name === 'play') {
    tk.x = 2790; tk.vx = 205;
    fm.active = true; fm.x = 2475; fm.state = 'chase'; fm.alert = 'spotted'; fm.face = 1; fm.vx = 190;
    state.score = 1280; state.cornCount = 7; state.bestMetres = 279; state.time = 21.3;
    state.knives.push({ x: 3010, y: WORLD.groundY - 430, state: 'telegraph', timer: 9, spin: 1.2 });
    state.camX = tk.x - W * 0.38;
  } else if (name === 'kitchen') {
    tk.x = 12350; tk.vx = 215;
    fm.active = true; fm.x = 12030; fm.state = 'chase'; fm.alert = 'spotted'; fm.face = 1; fm.vx = 195;
    state.score = 6420; state.cornCount = 23; state.bestMetres = 1235; state.lives = 2; state.time = 74.8;
    const oven = state.world.ovens.reduce((a, b) => (Math.abs(b.x - 12700) < Math.abs(a.x - 12700) ? b : a));
    oven.state = 'warn'; oven.timer = 99;
    state.knives.push({ x: 12510, y: WORLD.groundY - 210, state: 'falling', timer: 0, spin: 0 });
    state.camX = tk.x - W * 0.38;
  } else if (name === 'escaped') {
    state.phase = 'escaped';
    tk.x = WORLD.length + 30;
    state.score = 9150; state.cornCount = 31; state.lives = 2; state.time = 96.4;
    state.bestMetres = 1500;
    state.camX = WORLD.length + 420 - W;
  }
}
if (SHOT) setupShot(SHOT);

// ------------------------------------------------------------ boot & loop
function fitCanvas() {
  const s = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = Math.floor(W * s) + 'px';
  canvas.style.height = Math.floor(H * s) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
function frame(now) {
  const t = now / 1000;
  let dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (state.frozen) {
    // Screenshot scenes hold their pose; only idle animation advances.
    state.turkey.animT += dt;
    state.farmer.animT += dt;
  } else {
    if (input.pressed.has('mute')) {
      const m = sound.toggleMute();
      say(m ? 'Sound off' : 'Sound on', '#7a4a21');
    }
    if (input.clicks.length || input.pressed.size) sound.unlock();
    update(dt);
  }
  render(t);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
