// entities.js — the living things: Wobbles the turkey (player), Farmer Brine
// (a chaser who searches when he loses the trail), the falling carving
// knives, the ovens' fire cycle, and the particle mess they all kick up.
// Updates push short event names into state.fx; main.js turns them into
// sounds and banner text, so this file never touches audio or screens.

import { WORLD, zoneAt, hideSpotAt, inMud } from './world.js';
import { clamp } from './rng.js';

const GRAV = 2100;
const RUN_SPEED = 252;
const DASH_SPEED = 438;

export function createTurkey(x) {
  return {
    x, y: WORLD.groundY, vx: 0, vy: 0, face: 1,
    onGround: true, crouch: false, hidden: false,
    stamina: 100, staminaDelay: 0, invuln: 0, animT: 0,
    dustT: 0, muddy: false,
  };
}

export function createFarmer(x) {
  return {
    x, y: WORLD.groundY, vx: 0, vy: 0, face: 1,
    state: 'chase', alert: 'spotted', active: false, activeT: 0,
    lastSeenX: x, loseTimer: 0, searchTimer: 0, windedT: 0,
    onGround: true, animT: 0,
  };
}

// The floor under a point: the kitchen ovens double as platforms.
export function surfaceY(world, x, feetY) {
  for (const o of world.ovens) {
    if (x >= o.x - 2 && x <= o.x + 110) {
      const top = WORLD.groundY - 128;
      if (feetY <= top + 14) return top;
    }
  }
  return WORLD.groundY;
}

function burst(state, x, y, kind, n, col) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 130;
    state.parts.push({
      kind, x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      life: 0.5 + Math.random() * 0.5, maxLife: 1,
      rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 9,
      r: 3 + Math.random() * 5, col: col || '#d97b2f',
    });
  }
}

export function hurtTurkey(state, cause) {
  const tk = state.turkey;
  if (tk.invuln > 0 || state.phase !== 'playing') return;
  state.lives -= 1;
  tk.invuln = 2.1;
  burst(state, tk.x, tk.y - 40, 'feather', 10, '#a33f22');
  burst(state, tk.x, tk.y - 30, 'feather', 6, '#e8b93e');
  state.shake = 7;
  state.fx.push('hurt:' + cause);
  if (state.lives <= 0) {
    state.phase = 'caught';
    state.fx.push('caught');
  }
}

function grabTurkey(state) {
  const tk = state.turkey, fm = state.farmer;
  if (tk.invuln > 0 || state.phase !== 'playing') return;
  state.lives -= 1;
  tk.invuln = 2.3;
  tk.vy = -580; // the shake-free leap clears any fence on the farm
  tk.vx = (tk.x >= fm.x ? 1 : -1) * 470;
  tk.onGround = false;
  fm.state = 'winded';
  fm.windedT = 1.5;
  fm.vx = 0;
  burst(state, tk.x, tk.y - 44, 'feather', 12, '#d97b2f');
  state.shake = 9;
  state.fx.push('grabbed');
  if (state.lives <= 0) {
    state.phase = 'caught';
    state.fx.push('caught');
  }
}

// ---------------------------------------------------------------- turkey
export function updateTurkey(state, input, dt) {
  const tk = state.turkey;
  const world = state.world;
  tk.animT += dt;
  if (tk.invuln > 0) tk.invuln -= dt;

  const spot = hideSpotAt(world, tk.x);
  tk.crouch = input.down && tk.onGround;
  tk.hidden = tk.crouch && !!spot;
  if (tk.hidden && !tk.wasHidden) state.fx.push('hidden');
  tk.wasHidden = tk.hidden;

  // Horizontal movement, with mud and dash in the mix.
  let want = 0;
  if (input.left) want -= 1;
  if (input.right) want += 1;
  const muddy = inMud(world, tk.x) && tk.onGround;
  if (muddy && !tk.wasMuddy && Math.abs(tk.vx) > 60) state.fx.push('splash');
  tk.wasMuddy = muddy;
  tk.muddy = muddy;

  const dashing = input.dash && tk.stamina > 1 && want !== 0 && !tk.crouch;
  if (dashing) {
    tk.stamina = Math.max(0, tk.stamina - 52 * dt);
    tk.staminaDelay = 0.55;
  } else if (tk.staminaDelay > 0) {
    tk.staminaDelay -= dt;
  } else {
    tk.stamina = Math.min(100, tk.stamina + 26 * dt);
  }

  const topSpeed = tk.crouch ? 0 : (dashing ? DASH_SPEED : RUN_SPEED) * (muddy ? 0.45 : 1);
  const accel = tk.onGround ? 2400 : 1500;
  if (want !== 0 && !tk.crouch) {
    tk.vx = clamp(tk.vx + want * accel * dt, -topSpeed, topSpeed);
    tk.face = want;
  } else if (tk.onGround) {
    const dec = 2600 * dt;
    tk.vx = Math.abs(tk.vx) <= dec ? 0 : tk.vx - Math.sign(tk.vx) * dec;
  }
  if (dashing && Math.random() < 0.5) {
    state.parts.push({ kind: 'dust', x: tk.x - tk.face * 18, y: tk.y - 4, vx: -tk.face * 30, vy: -24, life: 0.4, maxLife: 0.4, rot: 0, vr: 0, r: 6, col: '' });
  }

  // Jump.
  if (input.up && tk.onGround && !tk.crouch) {
    tk.vy = -800;
    tk.onGround = false;
    state.fx.push('jump');
  }

  // Gravity and ground.
  const prevFeet = tk.y;
  tk.vy += GRAV * dt;
  tk.x += tk.vx * dt;
  tk.y += tk.vy * dt;
  tk.x = clamp(tk.x, 30, WORLD.length + 60);
  const surf = surfaceY(world, tk.x, Math.min(prevFeet, tk.y));
  if (tk.y >= surf) {
    if (!tk.onGround && tk.vy > 320) {
      state.fx.push('land');
      burst(state, tk.x, tk.y - 2, 'dust', 5, '');
    }
    tk.y = surf;
    tk.vy = 0;
    tk.onGround = true;
  } else if (tk.y < surf - 2) {
    tk.onGround = false;
  }

  // Fences: a low hop clears them; running into one at ground level is a
  // clumsy bump. Airborne turkeys are never walled by them.
  if (tk.onGround && tk.y >= WORLD.groundY - 6) {
    for (const f of world.fences) {
      if (Math.abs(tk.x - (f.x + 17)) < 20) {
        if (Math.abs(tk.vx) > 40 && (f.bumpT || 0) <= 0) {
          state.fx.push('bump');
          f.bumpT = 0.8;
          burst(state, tk.x, tk.y - 30, 'dust', 4, '');
        }
        tk.x = tk.vx > 0 ? f.x + 17 - 20 : f.x + 17 + 20;
        tk.vx = 0;
      }
      if (f.bumpT > 0) f.bumpT -= dt;
    }
  }

  // Running feet kick up dust.
  if (tk.onGround && Math.abs(tk.vx) > 120) {
    tk.dustT -= dt;
    if (tk.dustT <= 0) {
      tk.dustT = 0.09;
      state.parts.push({ kind: 'dust', x: tk.x - tk.face * 14, y: tk.y - 3, vx: -tk.face * 22, vy: -14, life: 0.35, maxLife: 0.35, rot: 0, vr: 0, r: 4.5, col: '' });
    }
  }

  // Corn: the whole point of the detour.
  for (const c of world.corns) {
    if (c.taken) continue;
    const dx = c.x - tk.x, dy = c.y - (tk.y - 40);
    if (dx * dx + dy * dy < 42 * 42) {
      c.taken = true;
      state.cornCount += 1;
      state.score += c.gold ? 200 : 50;
      burst(state, c.x, c.y, 'spark', 7, c.gold ? '#ffd94a' : '#f4c531');
      state.fx.push(c.gold ? 'goldcorn' : 'corn');
    }
  }

  // Distance is score, too: a point a metre, counted once.
  const metres = Math.floor(tk.x / 10);
  if (metres > state.bestMetres) {
    state.score += metres - state.bestMetres;
    state.bestMetres = metres;
  }

  // The gate!
  if (tk.x >= WORLD.length && state.phase === 'playing') {
    state.phase = 'escaped';
    state.score += state.lives * 150 + Math.floor(tk.stamina);
    state.fx.push('escaped');
  }
}

// ---------------------------------------------------------------- farmer
export function updateFarmer(state, dt) {
  const fm = state.farmer, tk = state.turkey;
  if (!fm.active) {
    fm.activeT += dt;
    if (fm.activeT > 1.6) {
      fm.active = true;
      state.fx.push('farmer-comes');
    }
    return;
  }
  fm.animT += dt;
  const zone = zoneAt(tk.x);
  const dx = tk.x - fm.x;
  const adx = Math.abs(dx);
  const canSee = !tk.hidden && adx < 1650;

  if (fm.state === 'winded') {
    fm.windedT -= dt;
    fm.vx = 0;
    fm.alert = 'none';
    if (fm.windedT <= 0) { fm.state = 'search'; fm.searchTimer = 0.5; fm.loseTimer = 0; }
  } else if (canSee) {
    if (fm.state !== 'chase') state.fx.push('spotted');
    if (fm.state === 'search' && fm.hadLost) {
      state.score += 0; // finding him again is its own punishment
    }
    fm.state = 'chase';
    fm.alert = 'spotted';
    fm.lastSeenX = tk.x;
    fm.loseTimer = 0;
  } else {
    fm.loseTimer += dt;
    if (fm.state === 'chase' && fm.loseTimer > 1.35) {
      fm.state = 'search';
      fm.searchTimer = 2.6;
      fm.hadLost = true;
      fm.alert = 'search';
      state.score += 30;
      state.fx.push('shook-off');
    }
    if (fm.state === 'search') {
      fm.alert = 'search';
      if (Math.abs(fm.x - fm.lastSeenX) < 26) {
        fm.searchTimer -= dt;
        fm.face = Math.sin(state.time * 2.1) > 0 ? 1 : -1;
        if (fm.searchTimer <= 0) { fm.state = 'stroll'; fm.alert = 'none'; }
      }
    } else if (fm.state === 'stroll') {
      fm.alert = 'none';
      fm.lastSeenX = Math.max(fm.lastSeenX, tk.x - 500);
    }
  }

  // Movement by state.
  let targetSpeed = 0;
  if (fm.state === 'chase') {
    let sp = 227 + zone * 10;
    if (adx > 850) sp += 36;              // he hates a long chase
    if (adx < 130) sp -= 30;              // but he is no sprinter at the grab
    if (tk.muddy) sp += 6;
    targetSpeed = sp * Math.sign(dx || 1);
    fm.face = dx >= 0 ? 1 : -1;
  } else if (fm.state === 'search') {
    const d = fm.lastSeenX - fm.x;
    targetSpeed = Math.abs(d) < 26 ? 0 : 148 * Math.sign(d);
    if (targetSpeed) fm.face = Math.sign(d);
  } else if (fm.state === 'stroll') {
    const d = fm.lastSeenX - fm.x;
    targetSpeed = Math.abs(d) < 30 ? 0 : 118 * Math.sign(d);
    if (targetSpeed) fm.face = Math.sign(d);
  }
  const accel = 1500;
  fm.vx = clamp(fm.vx + clamp(targetSpeed - fm.vx, -accel * dt, accel * dt), -480, 480);

  // He hops fences and scrambles over ovens rather than be beaten by them.
  const aheadX = fm.x + fm.face * 30;
  const blockedByFence = state.world.fences.some((f) => Math.abs(aheadX - (f.x + 17)) < 22);
  const blockedByOven = state.world.ovens.some((o) => aheadX > o.x - 6 && aheadX < o.x + 116 && fm.y > WORLD.groundY - 120);
  if ((blockedByFence || blockedByOven) && fm.onGround && Math.abs(fm.vx) > 30) {
    fm.vy = blockedByOven ? -860 : -700;
    fm.onGround = false;
  }

  const prevFeet = fm.y;
  fm.vy += GRAV * dt;
  fm.x += fm.vx * dt;
  fm.y += fm.vy * dt;
  fm.x = clamp(fm.x, -80, WORLD.length + 40);
  const surf = surfaceY(state.world, fm.x, Math.min(prevFeet, fm.y));
  if (fm.y >= surf) { fm.y = surf; fm.vy = 0; fm.onGround = true; }
  else if (fm.y < surf - 2) fm.onGround = false;

  // The grab.
  if (state.phase === 'playing' && tk.invuln <= 0 && !tk.hidden) {
    if (Math.abs(tk.x - fm.x) < 36 && Math.abs(tk.y - fm.y) < 60) grabTurkey(state);
  }
}

// ---------------------------------------------------------------- hazards
export function updateHazards(state, dt) {
  const tk = state.turkey, fm = state.farmer;
  const zone = zoneAt(tk.x);

  // Ovens breathe on a cycle: idle, a warning hiss and glow, then flame.
  for (const o of state.world.ovens) {
    o.timer -= dt;
    if (o.timer <= 0) {
      if (o.state === 'idle') { o.state = 'warn'; o.timer = 0.6; if (Math.abs(o.x - tk.x) < 700) state.fx.push('oven-warn'); }
      else if (o.state === 'warn') {
        o.state = 'blast'; o.timer = 0.85;
        o.dir = tk.x < o.x + 54 ? -1 : 1; // flame licks toward the turkey's side
        if (Math.abs(o.x - tk.x) < 700) state.fx.push('oven-blast');
      } else { o.state = 'idle'; o.timer = 2.1 + ((o.phase * 37) % 1) * 0.9; }
    }
    if (o.state === 'blast' && state.phase === 'playing' && tk.invuln <= 0) {
      const fx0 = o.dir > 0 ? o.x + 100 : o.x - 168;
      const fx1 = o.dir > 0 ? o.x + 268 : o.x + 8;
      const feetOnGround = tk.y >= WORLD.groundY - 4;
      if (feetOnGround && tk.x > fx0 - 16 && tk.x < fx1 + 16) hurtTurkey(state, 'oven');
    }
  }

  // Falling carving knives: Brine hurls them from behind in the open zones;
  // in the kitchen they drop from the racks all on their own.
  state.knifeT -= dt;
  const directorOn = zone === 2 || (fm.active && Math.abs(fm.x - tk.x) < 950);
  if (directorOn && state.knifeT <= 0 && state.phase === 'playing') {
    state.knifeT = zone === 2 ? 1.15 + Math.random() * 0.9 : 1.9 + Math.random() * 1.3;
    const kx = clamp(tk.x + tk.vx * 0.45 + (Math.random() * 300 - 70), 60, WORLD.length - 40);
    state.knives.push({ x: kx, y: WORLD.groundY - 430, state: 'telegraph', timer: 0.65, spin: Math.random() * 3 });
    state.fx.push('knife-warn');
  }
  for (const k of state.knives) {
    if (k.state === 'telegraph') {
      k.timer -= dt;
      k.spin += dt * 9;
      if (k.timer <= 0) { k.state = 'falling'; state.fx.push('knife-fall'); }
    } else if (k.state === 'falling') {
      k.y += 880 * dt;
      if (state.phase === 'playing' && tk.invuln <= 0) {
        if (Math.abs(k.x - tk.x) < 24 && k.y > tk.y - 92 && k.y < tk.y + 6) {
          hurtTurkey(state, 'knife');
          k.state = 'stuck'; k.timer = 0.5; k.y = WORLD.groundY - 6;
          continue;
        }
      }
      if (k.y >= WORLD.groundY - 6) {
        k.y = WORLD.groundY - 6;
        k.state = 'stuck';
        k.timer = 0.75;
        state.fx.push('knife-stick');
        if (state.phase === 'playing' && Math.abs(k.x - tk.x) >= 24 && Math.abs(k.x - tk.x) < 78 && tk.invuln <= 0) {
          state.score += 25;
          state.fx.push('near-miss');
        }
      }
    } else {
      k.timer -= dt;
    }
  }
  state.knives = state.knives.filter((k) => k.state !== 'stuck' || k.timer > 0);
}

// ---------------------------------------------------------------- particles
export function updateParticles(state, dt) {
  for (const p of state.parts) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.kind === 'dust' ? -30 : 300) * dt;
    p.rot += (p.vr || 0) * dt;
  }
  state.parts = state.parts.filter((p) => p.life > 0);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
}
