// world.js — builds the escape route from a seed: three zones (the Farmyard,
// the Pumpkin Orchard, and Farmer Brine's Kitchen) laid out along one long
// ground line, ending at the Pinewood Gate. Everything the turkey can touch
// — fences, mud, hiding spots, corn, ovens — is placed here, once.

import { makeRng } from './rng.js';

export const WORLD = {
  length: 15000,        // the gate stands at x = length
  groundY: 600,         // top of the ground band
  zoneEnds: [5000, 10000, 15000],
  zoneNames: ['Brine Farm — the Farmyard', 'The Pumpkin Orchard', 'Farmer Brine\u2019s Kitchen'],
};

export function zoneAt(x) {
  if (x < WORLD.zoneEnds[0]) return 0;
  if (x < WORLD.zoneEnds[1]) return 1;
  return 2;
}

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const fences = [];   // {x, h} — hop them, or bump and lose speed
  const muds = [];     // {x, w} — sticky patches that slow the turkey
  const hides = [];    // {x, w, kind} — crouch here to vanish from the farmer
  const corns = [];    // {x, y, gold, taken}
  const ovens = [];    // {x, phase} — they breathe fire on a cycle
  const trees = [];    // orchard dressing {x, s}
  const clouds = [];   // sky dressing {x, y, s}

  for (let x = -400; x < WORLD.length + 1600; x += rng.range(260, 520)) {
    clouds.push({ x, y: rng.range(40, 170), s: rng.range(0.7, 1.5) });
  }
  for (let x = 5050; x < 9900; x += rng.range(300, 560)) {
    trees.push({ x, s: rng.range(0.85, 1.25) });
  }

  // Farmyard dressing and obstacles.
  for (let x = 700; x < 4900; x += rng.range(620, 980)) {
    fences.push({ x, h: rng.range(44, 58) });
  }
  for (let x = 500; x < 4900; x += rng.range(900, 1500)) {
    muds.push({ x, w: rng.range(120, 210) });
  }
  for (let x = 420; x < 4900; x += rng.range(760, 1250)) {
    hides.push({ x, w: 96, kind: rng.chance(0.55) ? 'hay' : 'crate' });
  }

  // Orchard: pumpkins to hide behind, more fences, fewer puddles.
  for (let x = 5400; x < 9900; x += rng.range(560, 880)) {
    fences.push({ x, h: rng.range(46, 62) });
  }
  for (let x = 5600; x < 9900; x += rng.range(1300, 2100)) {
    muds.push({ x, w: rng.range(110, 180) });
  }
  for (let x = 5300; x < 9900; x += rng.range(700, 1150)) {
    hides.push({ x, w: 104, kind: rng.chance(0.6) ? 'pumpkin' : 'barrel' });
  }

  // The Kitchen: ovens line the run, with pantry crates to duck behind.
  for (let x = 10400; x < 14700; x += rng.range(640, 860)) {
    ovens.push({ x, phase: rng.range(0, 3.4), state: 'idle', timer: rng.range(0.5, 2) });
  }
  for (let x = 10250; x < 14800; x += rng.range(820, 1300)) {
    hides.push({ x, w: 92, kind: rng.chance(0.5) ? 'crate' : 'sack' });
  }
  // Two brave little ovens guard the farmyard too (the outdoor smokers).
  ovens.push({ x: 2350, phase: 0.7, state: 'idle', timer: 1.2 });
  ovens.push({ x: 4150, phase: 2.1, state: 'idle', timer: 0.4 });

  // Corn: a trail of snacks, some low, some worth a jump, a few golden.
  for (let x = 350; x < 14850; x += rng.range(210, 420)) {
    const r = rng.next();
    const y = r < 0.55 ? WORLD.groundY - 46 : r < 0.9 ? WORLD.groundY - 132 : WORLD.groundY - 196;
    corns.push({ x, y, gold: rng.chance(0.07), taken: false, bob: rng.range(0, Math.PI * 2) });
  }

  hides.sort((a, b) => a.x - b.x);
  return { fences, muds, hides, corns, ovens, trees, clouds, seed };
}

// Is the turkey standing in a hiding spot (and so able to vanish)?
export function hideSpotAt(world, x) {
  for (const h of world.hides) {
    if (x >= h.x - 6 && x <= h.x + h.w + 6) return h;
  }
  return null;
}

export function inMud(world, x) {
  for (const m of world.muds) {
    if (x >= m.x && x <= m.x + m.w) return true;
  }
  return false;
}
