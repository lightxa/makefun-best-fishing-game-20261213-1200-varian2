// Starfall Trench: steer a glowing lure down a 900 m trench, hook what
// lives in the dark, then winch it past the jellyfish to the boat.
// Deeper zones hold stranger, richer fish; the shop sells the line, lamp,
// reel and guard you need to survive down there. Earn 1,600 coins across
// your days to buy the trench deed — or land the Starfall Leviathan.

import {
  VIEW, SURFACE_Y, MAX_DEPTH, GOAL_COINS, DIVES_PER_DAY, ZONES, zoneAt,
  SPECIES, LURES, UPGRADES, LINE_DEPTH, LAMP_RADIUS,
  rollSpecies, rollWeight, catchValue,
} from './data.js';
import {
  roundRect, panel, label, bar, hash,
  drawSkyAndBoat, drawWater, drawCliffs, drawFish, drawJelly, drawLure,
} from './render.js';
import { unlockSound, toggleMute, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const PX_PER_M = 2.0;
const BOAT_X = 600;
const ROD_TIP = { x: 712, y: 52 };

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(Number(params.get('seed')) || (Date.now() % 100000));
const rand = (lo, hi) => lo + rng() * (hi - lo);

const game = {
  state: 'title', // title drop reel caught shop
  time: 0,
  day: 1,
  divesLeft: DIVES_PER_DAY,
  coins: 60,
  lifetimeEarned: 0,
  totalCaught: 0,
  bestValue: 0,
  lureId: 'shrimp',
  lureStock: { sardine: 3, lantern: 1 },
  upgrades: { line: 0, lamp: 0, reel: 0, guard: 0 },
  log: [],
  collection: new Set(),
  message: '',
  messageT: 0,
  won: false,
  paused: false,
};

const dive = {
  depth: 0, x: BOAT_X + 90, vx: 0, camera: 0,
  fish: [], jellies: [], particles: [], bubbles: [],
  hooked: null, tension: 0, integrity: 1,
  surgePhase: 'calm', surgeT: 2.5, stunT: 0, invulnT: 0,
  reelHeld: false, clickT: 0, pingT: 0, maxDepth: 0,
};

let lastCatch = null;
let clickZones = [];
const keys = new Set();
let pointer = { x: VIEW.w / 2, y: VIEW.h / 2, down: false, seen: false };

function say(text) {
  game.message = text;
  game.messageT = 3.4;
  statusEl.textContent = text;
}
function lure() { return LURES.find((l) => l.id === game.lureId); }
function maxLineDepth() { return LINE_DEPTH[game.upgrades.line]; }
function lampRadius() { return LAMP_RADIUS[game.upgrades.lamp]; }
function screenY(depth) { return SURFACE_Y + (depth - dive.camera) * PX_PER_M; }
function wallInset(depth) { return 92 + Math.min(120, depth * 0.11); }

function spawnFish(nearDepth) {
  const depth = Math.max(14, Math.min(MAX_DEPTH - 8, nearDepth + rand(-170, 190)));
  const species = rollSpecies(rng, depth, lure().charm);
  const dir = rng() < 0.5 ? -1 : 1;
  return {
    species, depth, dir,
    x: dir > 0 ? rand(150, 420) : rand(860, 1130),
    speed: rand(26, 58) * (species.shape === 'eel' ? 0.75 : 1),
    phase: rand(0, Math.PI * 2),
    scale: rand(0.8, 1.25),
  };
}
function spawnJelly(nearDepth) {
  return {
    depth: Math.max(130, Math.min(MAX_DEPTH - 20, nearDepth + rand(-140, 220))),
    x: rand(240, 1040),
    phase: rand(0, Math.PI * 2),
    scale: rand(0.8, 1.35),
  };
}
function topUpCreatures() {
  while (dive.fish.length < 10) dive.fish.push(spawnFish(dive.depth));
  while (dive.jellies.length < 5) dive.jellies.push(spawnJelly(dive.depth));
  dive.fish = dive.fish.filter((f) => Math.abs(f.depth - dive.depth) < 340);
  dive.jellies = dive.jellies.filter((j) => Math.abs(j.depth - dive.depth) < 340);
}

function burst(x, y, color, n = 16, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    dive.particles.push({
      x, y, vx: Math.cos(a) * speed * rng(), vy: Math.sin(a) * speed * rng() - 30,
      life: rand(0.4, 0.9), maxLife: 0.9, color, r: rand(1.6, 3.6),
    });
  }
}

function startDive() {
  if (game.divesLeft <= 0) { say('No dives left today. Sleep, then dive again.'); sfx.deny(); return; }
  if (game.lureId !== 'shrimp') {
    if (game.lureStock[game.lureId] <= 0) {
      say(`Out of ${lure().name}. Back to Glow Shrimp.`);
      game.lureId = 'shrimp';
    } else {
      game.lureStock[game.lureId] -= 1;
    }
  }
  game.divesLeft -= 1;
  dive.depth = 6;
  dive.x = BOAT_X + 90;
  dive.vx = 0;
  dive.camera = 0;
  dive.hooked = null;
  dive.tension = 0;
  dive.integrity = 1;
  dive.stunT = 0;
  dive.invulnT = 0;
  dive.maxDepth = 0;
  dive.fish = [];
  dive.jellies = [];
  topUpCreatures();
  game.state = 'drop';
  sfx.splash();
  say(`Dive! Steer with A/D or mouse. Your line reaches ${maxLineDepth()} m.`);
}

function hookFish(f) {
  const kg = rollWeight(rng, f.species);
  dive.hooked = { species: f.species, kg, depth: f.depth, scale: f.scale };
  dive.fish = dive.fish.filter((other) => other !== f);
  dive.tension = 0.34;
  dive.surgePhase = 'calm';
  dive.surgeT = rand(2.0, 3.2);
  game.state = 'reel';
  burst(dive.x, screenY(dive.depth), f.species.glow || '#bae6fd', 22, 170);
  sfx.hook();
  say(`Hooked a ${f.species.name} at ${Math.round(f.depth)} m! Hold SPACE to reel, ease off when it surges.`);
}

function loseFish(reason) {
  const name = dive.hooked ? dive.hooked.species.name : 'fish';
  burst(dive.x, screenY(dive.depth), '#fda4af', 26, 200);
  dive.hooked = null;
  game.state = 'shop';
  sfx.snap();
  say(reason === 'snap'
    ? `The line snapped. The ${name} is gone.`
    : `Jelly venom cut the line. The ${name} slips into the dark.`);
}

function landFish() {
  const h = dive.hooked;
  const value = catchValue(h.species, h.kg, h.depth);
  const isNew = !game.collection.has(h.species.id);
  game.collection.add(h.species.id);
  game.coins += value;
  game.lifetimeEarned += value;
  game.totalCaught += 1;
  game.bestValue = Math.max(game.bestValue, value);
  lastCatch = { ...h, value, isNew };
  game.log.unshift({
    name: h.species.name, kg: h.kg, depth: Math.round(h.depth),
    value, day: game.day,
  });
  dive.hooked = null;
  dive.depth = 0;
  dive.camera = 0;
  game.state = 'caught';
  sfx.splash();
  sfx.coin(Math.min(7, 2 + Math.floor(value / 90)));
  if (!game.won && game.lifetimeEarned >= GOAL_COINS) {
    game.won = true;
    sfx.win();
    say('You earned enough to buy the trench deed. The abyss is yours!');
  } else {
    say(`Landed a ${h.species.name} worth ${value} coins.`);
  }
}

function nextDay() {
  game.day += 1;
  game.divesLeft = DIVES_PER_DAY;
  game.lureStock.sardine += 1;
  game.state = 'shop';
  sfx.coin(3);
  say(`Day ${game.day}. Eight fresh dives, and a free Silver Sardine in the tackle box.`);
}

function buyUpgrade(id) {
  const up = UPGRADES.find((u) => u.id === id);
  const level = game.upgrades[id];
  if (level >= 3) { say(`${up.name} is already top of the line.`); sfx.deny(); return; }
  const cost = up.costs[level];
  if (game.coins < cost) { say(`Need ${cost} coins for ${up.name}. Dive deeper.`); sfx.deny(); return; }
  game.coins -= cost;
  game.upgrades[id] += 1;
  sfx.buy();
  say(`${up.name} upgraded: ${up.blurb[level]}.`);
}

function buyLure(id) {
  const item = LURES.find((l) => l.id === id);
  if (id === 'shrimp') { game.lureId = 'shrimp'; say('Glow Shrimp tied on.'); return; }
  if (game.lureStock[id] > 0) {
    game.lureId = id;
    say(`${item.name} tied on (${game.lureStock[id]} in the box).`);
    sfx.buy();
    return;
  }
  if (game.coins < item.cost) { say(`Need ${item.cost} coins for a ${item.name}.`); sfx.deny(); return; }
  game.coins -= item.cost;
  game.lureStock[id] += 1;
  game.lureId = id;
  sfx.buy();
  say(`Bought and tied on a ${item.name}.`);
}

function steer(dt) {
  let ax = 0;
  if (keys.has('a') || keys.has('arrowleft')) ax -= 1;
  if (keys.has('d') || keys.has('arrowright')) ax += 1;
  if (pointer.seen && ax === 0) {
    const dx = pointer.x - dive.x;
    if (Math.abs(dx) > 14) ax = Math.max(-1, Math.min(1, dx / 130));
  }
  const stunned = dive.stunT > 0;
  dive.vx += ax * (stunned ? 260 : 1150) * dt;
  dive.vx *= Math.pow(0.12, dt); // water drag
  dive.x += dive.vx * dt;
  const inset = wallInset(dive.depth) + 26;
  dive.x = Math.max(inset, Math.min(VIEW.w - inset, dive.x));
}

function checkJellies() {
  if (dive.invulnT > 0 || dive.depth < 110) return;
  for (const j of dive.jellies) {
    const dy = (j.depth - dive.depth) * PX_PER_M;
    if (Math.abs(j.x - dive.x) < 40 * j.scale && Math.abs(dy) < 52 * j.scale) {
      const guard = game.upgrades.guard;
      dive.integrity -= 0.36 - guard * 0.075;
      dive.stunT = 0.85;
      dive.invulnT = 1.7;
      dive.tension = Math.min(0.92, dive.tension + 0.18);
      burst(dive.x, screenY(dive.depth), '#f9a8d4', 20, 160);
      sfx.sting();
      if (dive.integrity <= 0) {
        if (dive.hooked) loseFish('sting');
        else { game.state = 'shop'; say('The line is shredded by jelly venom. Dive over.'); sfx.snap(); }
      } else {
        say('Jelly sting! Line integrity down. Steer clear of the pink bells.');
      }
      return;
    }
  }
}

function updateCreatures(dt) {
  for (const f of dive.fish) {
    f.x += f.dir * f.speed * dt;
    f.depth += Math.sin(game.time * 0.9 + f.phase) * 3.2 * dt;
    // A charming lure bends curious fish toward it.
    const dyM = dive.depth - f.depth;
    const dx = dive.x - f.x;
    if (game.state === 'drop' && Math.abs(dyM) < 90 && Math.abs(dx) < 300) {
      const pull = (lure().charm - 0.75) * 26;
      f.x += Math.sign(dx) * pull * dt;
      f.depth += Math.sign(dyM) * pull * 0.35 * dt;
      if (Math.abs(dx) > 30) f.dir = dx > 0 ? 1 : -1;
    }
    const inset = wallInset(f.depth) + 30;
    if (f.x < inset) { f.x = inset; f.dir = 1; }
    if (f.x > VIEW.w - inset) { f.x = VIEW.w - inset; f.dir = -1; }
  }
  for (const j of dive.jellies) {
    j.x += Math.sin(game.time * 0.5 + j.phase) * 14 * dt;
    j.depth += Math.cos(game.time * 0.4 + j.phase) * 5 * dt;
  }
  topUpCreatures();
}

function update(dt) {
  game.time += dt;
  if (game.messageT > 0) game.messageT -= dt;
  dive.particles = dive.particles.filter((p) => (p.life -= dt) > 0);
  for (const p of dive.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 55 * dt;
  }
  if (rng() < dt * 2.2 && (game.state === 'drop' || game.state === 'reel')) {
    dive.bubbles.push({ x: dive.x + rand(-24, 24), depth: dive.depth + rand(0, 30), r: rand(1.6, 4.2) });
    if (rng() < 0.4) sfx.bubble();
  }
  dive.bubbles = dive.bubbles.filter((b) => (b.depth -= dt * 26) > dive.camera - 20);
  if (dive.stunT > 0) dive.stunT -= dt;
  if (dive.invulnT > 0) dive.invulnT -= dt;

  if (game.state === 'title' || game.state === 'shop' || game.state === 'caught') {
    if (dive.fish.length === 0) { dive.depth = 420; topUpCreatures(); }
    updateCreatures(dt * 0.7);
    return;
  }

  steer(dt);
  updateCreatures(dt);
  dive.maxDepth = Math.max(dive.maxDepth, dive.depth);
  dive.pingT -= dt;
  if (dive.pingT <= 0) { sfx.sonar(dive.depth); dive.pingT = 1.6; }

  if (game.state === 'drop') {
    let sink = 74;
    if (keys.has('s') || keys.has('arrowdown')) sink = 128;
    if (keys.has('w') || keys.has('arrowup')) sink = 34;
    if (dive.stunT > 0) sink *= 0.45;
    dive.depth += sink * dt;
    if (dive.depth >= maxLineDepth()) {
      dive.depth = maxLineDepth();
      if (game.messageT <= 0) {
        say(maxLineDepth() < MAX_DEPTH
          ? `Line fully out at ${maxLineDepth()} m. Buy Trench Line to go deeper, or press SPACE to reel in empty.`
          : 'The trench floor. Press SPACE to reel in, or touch a fish.');
      }
    }
    checkJellies();
    if (game.state !== 'drop') return;
    for (const f of dive.fish) {
      const dy = (f.depth - dive.depth) * PX_PER_M;
      if (Math.abs(f.x - dive.x) < f.species.size * 0.42 * f.scale + 14 && Math.abs(dy) < 40) {
        hookFish(f);
        break;
      }
    }
  } else if (game.state === 'reel') {
    const h = dive.hooked;
    // Surge cycle: calm, a visible warning shake, then the run.
    dive.surgeT -= dt;
    if (dive.surgeT <= 0) {
      if (dive.surgePhase === 'calm') {
        dive.surgePhase = 'warn'; dive.surgeT = 0.75;
      } else if (dive.surgePhase === 'warn') {
        dive.surgePhase = 'surge'; dive.surgeT = rand(0.9, 1.35); sfx.surge();
        say(`The ${h.species.name} surges! Ease off the reel!`);
      } else {
        dive.surgePhase = 'calm'; dive.surgeT = rand(1.9, 3.4) - h.species.fight * 0.7;
      }
    }
    const holding = dive.reelHeld;
    const reelLevel = game.upgrades.reel;
    let rise = 30 + reelLevel * 6;
    if (holding) rise += 40 + reelLevel * 7;
    if (dive.surgePhase === 'surge') rise -= 26 + h.species.fight * 30;
    if (dive.stunT > 0) rise *= 0.4;
    dive.depth -= rise * dt;
    // Tension: holding loads the line, surging loads it far more,
    // letting go bleeds it off. A better reel forgives more.
    let load = holding ? 0.30 + h.species.fight * 0.22 - reelLevel * 0.045 : -0.55;
    if (dive.surgePhase === 'surge') load += holding ? 0.85 : 0.22;
    dive.tension = Math.max(0.04, dive.tension + load * dt);
    dive.clickT -= dt;
    if (holding && dive.clickT <= 0) { sfx.reelClick(dive.tension); dive.clickT = 0.09; }
    if (dive.tension >= 1) { loseFish('snap'); return; }
    checkJellies();
    if (game.state !== 'reel') return;
    if (dive.depth <= 3) { landFish(); return; }
  }

  const targetCamera = Math.max(0, Math.min(MAX_DEPTH - 300, dive.depth - 118));
  dive.camera += (targetCamera - dive.camera) * Math.min(1, dt * 3.2);
}

// ---------------------------------------------------------------- drawing

function chip(x, y, text, accent = '#7dd3fc') {
  ctx.save();
  ctx.font = '700 15px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 26;
  ctx.fillStyle = 'rgba(3, 22, 40, 0.78)';
  roundRect(ctx, x, y, w, 32, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#e0f2fe';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 17);
  ctx.restore();
  return w;
}

function button(x, y, w, h, text, action, primary = false) {
  clickZones.push({ x, y, w, h, action });
  ctx.save();
  ctx.fillStyle = primary ? '#f59e0b' : 'rgba(14, 60, 96, 0.92)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = primary ? '#fde68a' : 'rgba(125,211,252,0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 + 1, 17, primary ? '#451a03' : '#e0f2fe', 'center', 800);
  ctx.restore();
}

function drawScene() {
  const t = game.time;
  drawWater(ctx, t, dive.camera, PX_PER_M);
  drawCliffs(ctx, t, dive.camera, PX_PER_M);
  // Plankton snow drifting through the beam.
  ctx.save();
  for (let i = 0; i < 70; i++) {
    const px = (hash(i * 17) * VIEW.w + Math.sin(t * 0.4 + i) * 12 + VIEW.w) % VIEW.w;
    const py = SURFACE_Y + ((hash(i * 29) * (VIEW.h - SURFACE_Y) + t * (6 + hash(i) * 10)) % (VIEW.h - SURFACE_Y));
    ctx.fillStyle = `rgba(224, 242, 254, ${0.14 + hash(i * 3) * 0.3})`;
    ctx.beginPath(); ctx.arc(px, py, 1 + hash(i * 7) * 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Darkness closes in below the twilight; creatures are painted after it
  // so their own lights still burn, and the lamp carves the rest back.
  const darkness = Math.max(0, Math.min(0.62, (dive.camera - 130) / 620));
  if (darkness > 0.02 && (game.state === 'drop' || game.state === 'reel')) {
    ctx.fillStyle = `rgba(1, 5, 16, ${darkness})`;
    ctx.fillRect(0, SURFACE_Y, VIEW.w, VIEW.h - SURFACE_Y);
  }
  for (const j of dive.jellies) {
    const y = screenY(j.depth);
    if (y > SURFACE_Y - 70 && y < VIEW.h + 90) drawJelly(ctx, j.x, y, t + j.phase, j.scale);
  }
  for (const f of dive.fish) {
    const y = screenY(f.depth) + Math.sin(t * 1.8 + f.phase) * 5;
    if (y > SURFACE_Y - 60 && y < VIEW.h + 60) drawFish(ctx, f.x, y, f.species, f.dir, t + f.phase, f.scale);
  }
  for (const b of dive.bubbles) {
    const y = screenY(b.depth);
    if (y < SURFACE_Y || y > VIEW.h) continue;
    ctx.strokeStyle = 'rgba(224,242,254,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(b.x, y, b.r, 0, Math.PI * 2); ctx.stroke();
  }
  const lureY = screenY(dive.depth);
  const inWater = game.state === 'drop' || game.state === 'reel';
  drawSkyAndBoat(ctx, t, BOAT_X, ROD_TIP.x, ROD_TIP.y,
    inWater ? { x: dive.x, y: Math.max(SURFACE_Y + 4, lureY) } : null);
  if (inWater) {
    if (dive.hooked) {
      const h = dive.hooked;
      const shake = dive.surgePhase === 'warn' ? Math.sin(t * 46) * 5 : dive.surgePhase === 'surge' ? Math.sin(t * 30) * 8 : 0;
      drawFish(ctx, dive.x + shake, lureY + 26, h.species, Math.sin(t * 1.4) > 0 ? 1 : -1, t, h.scale * 1.05, true);
      if (dive.surgePhase === 'warn') {
        label(ctx, '!', dive.x, lureY - 52, 40, '#fbbf24', 'center', 900);
      }
    }
    const blink = dive.invulnT > 0 && Math.floor(t * 10) % 2 === 0;
    if (!blink) drawLure(ctx, dive.x, lureY, t, lampRadius(), Math.min(1, darkness + 0.25));
  }
  for (const p of dive.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawHud() {
  let x = 16;
  x += chip(x, 14, `Day ${game.day}`) + 8;
  x += chip(x, 14, `Coins ${game.coins}`, '#fbbf24') + 8;
  x += chip(x, 14, `Dives ${game.divesLeft}`) + 8;
  x += chip(x, 14, `Caught ${game.totalCaught} · Species ${game.collection.size}/12`, '#6ee7b7') + 8;
  chip(x, 14, `Deed ${Math.min(game.lifetimeEarned, GOAL_COINS)}/${GOAL_COINS}`, '#f0abfc');
  label(ctx, isMuted() ? 'M sound off' : 'M sound on', VIEW.w - 16, 30, 13, 'rgba(224,242,254,0.75)', 'right', 600);

  if (game.state === 'drop' || game.state === 'reel') {
    const zone = zoneAt(dive.depth);
    panel(ctx, 16, VIEW.h - 108, 330, 92, 0.72);
    label(ctx, `${Math.round(dive.depth)} m`, 34, VIEW.h - 82, 30, '#e0f2fe', 'left', 900);
    label(ctx, zone.name, 34, VIEW.h - 50, 16, '#7dd3fc', 'left', 700);
    bar(ctx, 34, VIEW.h - 34, 294, 9, dive.depth / MAX_DEPTH, '#38bdf8');
    // Zone ladder on the right edge.
    const ladderX = VIEW.w - 54;
    const ladderY = 150;
    const ladderH = 400;
    for (const z of ZONES) {
      const y0 = ladderY + (z.from / MAX_DEPTH) * ladderH;
      const y1 = ladderY + (z.to / MAX_DEPTH) * ladderH;
      ctx.fillStyle = z.bottom;
      ctx.fillRect(ladderX, y0, 26, y1 - y0);
      ctx.strokeStyle = 'rgba(224,242,254,0.35)';
      ctx.strokeRect(ladderX, y0, 26, y1 - y0);
    }
    const markerY = ladderY + (dive.depth / MAX_DEPTH) * ladderH;
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.moveTo(ladderX - 12, markerY);
    ctx.lineTo(ladderX - 2, markerY - 7);
    ctx.lineTo(ladderX - 2, markerY + 7);
    ctx.closePath(); ctx.fill();
    label(ctx, '900m', ladderX + 13, ladderY + ladderH + 16, 12, 'rgba(224,242,254,0.8)', 'center', 700);
    // Line integrity always; tension while a fish is on.
    panel(ctx, VIEW.w - 356, VIEW.h - 108, 330, 92, 0.72);
    label(ctx, 'Line integrity', VIEW.w - 338, VIEW.h - 84, 14, '#f9a8d4', 'left', 700);
    bar(ctx, VIEW.w - 338, VIEW.h - 72, 294, 11, dive.integrity, dive.integrity > 0.4 ? '#f472b6' : '#ef4444');
    if (game.state === 'reel') {
      label(ctx, dive.surgePhase === 'surge' ? 'Tension — SURGE!' : 'Tension', VIEW.w - 338, VIEW.h - 48, 14,
        dive.tension > 0.75 ? '#fca5a5' : '#fde68a', 'left', 800);
      bar(ctx, VIEW.w - 338, VIEW.h - 36, 294, 13, dive.tension,
        dive.tension > 0.75 ? '#ef4444' : dive.tension > 0.5 ? '#f59e0b' : '#84cc16');
    } else {
      label(ctx, `Lure: ${lure().name} · line ${maxLineDepth()} m`, VIEW.w - 338, VIEW.h - 44, 14, '#bae6fd', 'left', 600);
    }
    label(ctx, game.state === 'drop'
      ? 'A/D or mouse steer · W/S sink slow/fast · SPACE reel in empty'
      : 'Steer past jellyfish · hold SPACE / mouse to reel · release on the surge',
      VIEW.w / 2, VIEW.h - 24, 15, 'rgba(224,242,254,0.92)', 'center', 700);
  }
  if (game.messageT > 0 && game.message) {
    ctx.save();
    ctx.font = '700 19px system-ui, sans-serif';
    const w = Math.min(980, ctx.measureText(game.message).width + 44);
    panel(ctx, (VIEW.w - w) / 2, 58, w, 44, 0.85);
    label(ctx, game.message, VIEW.w / 2, 81, 19, '#fef9c3', 'center', 700);
    ctx.restore();
  }
  if (game.paused) {
    panel(ctx, VIEW.w / 2 - 170, VIEW.h / 2 - 60, 340, 120, 0.9);
    label(ctx, 'Paused', VIEW.w / 2, VIEW.h / 2 - 18, 34, '#e0f2fe', 'center', 900);
    label(ctx, 'Press P to keep fishing', VIEW.w / 2, VIEW.h / 2 + 24, 16, '#bae6fd', 'center', 600);
  }
}

function drawTitle() {
  panel(ctx, 250, 128, 780, 470, 0.86);
  label(ctx, 'STARFALL TRENCH', VIEW.w / 2, 196, 58, '#fef9c3', 'center', 900);
  label(ctx, 'Reel the Abyss', VIEW.w / 2, 240, 26, '#7dd3fc', 'center', 800);
  const lines = [
    'Steer your glowing lure down a 900 m trench. Touch a fish to hook it,',
    'then winch it to the boat: hold to reel, ease off when it surges,',
    'and thread past the jellyfish or their venom cuts your line.',
    '',
    'Four zones, twelve species. The Sunlit Shelf pays pocket change;',
    'the Starfall Abyss hides the Crystal Coelacanth and a Leviathan',
    'worth a fortune. Earn 1,600 coins to buy the trench deed.',
  ];
  lines.forEach((line, i) => label(ctx, line, VIEW.w / 2, 292 + i * 27, 18, '#e0f2fe', 'center', 550));
  button(VIEW.w / 2 - 300, 508, 280, 56, `Dive (${game.divesLeft} left today)`, () => startDive(), true);
  button(VIEW.w / 2 + 20, 508, 280, 56, 'Shop & Catch Log', () => { game.state = 'shop'; });
  label(ctx, 'A/D or mouse steer · W/S sink · SPACE reel · P pause · M mute',
    VIEW.w / 2, 630, 15, 'rgba(186,230,253,0.9)', 'center', 600);
}

function drawCaught() {
  const h = lastCatch;
  if (!h) { game.state = 'shop'; return; }
  panel(ctx, 330, 150, 620, 420, 0.9);
  label(ctx, h.isNew ? 'NEW SPECIES!' : 'LANDED!', VIEW.w / 2, 205, 40, h.isNew ? '#6ee7b7' : '#fef9c3', 'center', 900);
  drawFish(ctx, VIEW.w / 2, 292, h.species, 1, game.time, Math.min(1.7, h.scale * 1.35));
  label(ctx, h.species.name, VIEW.w / 2, 368, 32, '#e0f2fe', 'center', 900);
  label(ctx, `${h.kg.toFixed(1)} kg · hooked at ${Math.round(h.depth)} m in the ${zoneAt(h.depth).name}`,
    VIEW.w / 2, 406, 18, '#bae6fd', 'center', 600);
  label(ctx, `+${h.value} coins`, VIEW.w / 2, 448, 30, '#fbbf24', 'center', 900);
  if (game.won) label(ctx, 'Trench deed earned. Keep fishing for the Leviathan!', VIEW.w / 2, 486, 17, '#f0abfc', 'center', 800);
  button(VIEW.w / 2 - 300, 500, 280, 52, game.divesLeft > 0 ? `Dive again (${game.divesLeft})` : 'Shop & sleep', () => {
    if (game.divesLeft > 0) startDive(); else game.state = 'shop';
  }, true);
  button(VIEW.w / 2 + 20, 500, 280, 52, 'Shop & Catch Log', () => { game.state = 'shop'; });
}

function drawShop() {
  panel(ctx, 90, 92, 1100, 560, 0.92);
  label(ctx, 'Tackle Shop & Catch Log', 130, 132, 32, '#fef9c3', 'left', 900);
  label(ctx, `Day ${game.day} · ${game.coins} coins · best catch ${game.bestValue} · species ${game.collection.size}/12`,
    1150, 132, 17, '#bae6fd', 'right', 700);
  // Upgrade tracks.
  UPGRADES.forEach((up, i) => {
    const y = 176 + i * 74;
    const level = game.upgrades[up.id];
    label(ctx, up.name, 130, y + 12, 20, '#e0f2fe', 'left', 800);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? '#f59e0b' : 'rgba(255,255,255,0.16)';
      ctx.beginPath(); ctx.arc(300 + p * 26, y + 12, 9, 0, Math.PI * 2); ctx.fill();
    }
    label(ctx, level >= 3 ? 'Top of the line' : up.blurb[level], 130, y + 42, 15, '#94a3b8', 'left', 550);
    if (level < 3) {
      button(430, y - 4, 150, 46, `Buy ${up.costs[level]}c`, () => buyUpgrade(up.id),
        game.coins >= up.costs[level]);
    } else {
      label(ctx, 'MAX', 505, y + 19, 18, '#6ee7b7', 'center', 900);
    }
  });
  // Lures.
  label(ctx, 'Lures (click to tie on)', 130, 486, 19, '#7dd3fc', 'left', 800);
  LURES.forEach((item, i) => {
    const x = 130 + i * 158;
    const owned = item.id === 'shrimp' ? '∞' : game.lureStock[item.id];
    const active = game.lureId === item.id;
    button(x, 508, 148, 64, `${item.name.split(' ')[1]} · ${owned}`, () => buyLure(item.id), active);
    label(ctx, item.id === 'shrimp' ? 'free' : `${item.cost}c each`, x + 74, 592, 13, '#94a3b8', 'center', 600);
  });
  label(ctx, lure().blurb, 130, 622, 15, '#bae6fd', 'left', 550);
  // Catch log and species collection.
  label(ctx, 'Recent catches', 660, 176, 19, '#7dd3fc', 'left', 800);
  if (game.log.length === 0) {
    label(ctx, 'Nothing landed yet. The trench is waiting.', 660, 210, 16, '#94a3b8', 'left', 550);
  }
  game.log.slice(0, 6).forEach((entry, i) => {
    const y = 208 + i * 34;
    label(ctx, `Day ${entry.day} · ${entry.name}`, 660, y, 16, '#e0f2fe', 'left', 650);
    label(ctx, `${entry.kg.toFixed(1)} kg · ${entry.depth} m · ${entry.value}c`, 1150, y, 16, '#fbbf24', 'right', 700);
  });
  label(ctx, 'Species collection', 660, 432, 19, '#7dd3fc', 'left', 800);
  SPECIES.forEach((s, i) => {
    const x = 660 + (i % 4) * 128;
    const y = 466 + Math.floor(i / 4) * 44;
    const found = game.collection.has(s.id);
    ctx.save();
    ctx.globalAlpha = found ? 1 : 0.28;
    drawFish(ctx, x + 34, y, s, 1, game.time + i, 0.42);
    ctx.restore();
    label(ctx, found ? s.name.split(' ').pop() : '???', x + 78, y, 13, found ? '#e0f2fe' : '#64748b', 'left', 650);
  });
  button(660, 584, 230, 52, game.divesLeft > 0 ? `Dive (${game.divesLeft} left)` : 'No dives left',
    () => startDive(), game.divesLeft > 0);
  button(910, 584, 240, 52, 'Sleep to next day', () => nextDay());
}

function draw() {
  clickZones = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#02101f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - VIEW.w * scale) / 2, (canvas.height - VIEW.h * scale) / 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.w, VIEW.h);
  ctx.clip();
  drawScene();
  if (game.state === 'title') drawTitle();
  else if (game.state === 'caught') drawCaught();
  else if (game.state === 'shop') drawShop();
  drawHud();
  ctx.restore();
}

// ------------------------------------------------------------------ input

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / VIEW.w, rect.height / VIEW.h);
  return {
    x: (event.clientX - rect.left - (rect.width - VIEW.w * scale) / 2) / scale,
    y: (event.clientY - rect.top - (rect.height - VIEW.h * scale) / 2) / scale,
  };
}

canvas.addEventListener('pointermove', (event) => {
  pointer = { ...pointer, ...toGameCoords(event), seen: true };
});
canvas.addEventListener('pointerdown', (event) => {
  unlockSound();
  pointer = { ...toGameCoords(event), down: true, seen: true };
  dive.reelHeld = true;
  for (const zone of clickZones) {
    if (pointer.x >= zone.x && pointer.x <= zone.x + zone.w &&
        pointer.y >= zone.y && pointer.y <= zone.y + zone.h) {
      zone.action();
      return;
    }
  }
  if (game.state === 'title') startDive();
});
window.addEventListener('pointerup', () => {
  pointer.down = false;
  dive.reelHeld = keys.has(' ');
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
  unlockSound();
  keys.add(key);
  if (key === ' ') {
    dive.reelHeld = true;
    if (game.state === 'title') startDive();
    else if (game.state === 'caught') { if (game.divesLeft > 0) startDive(); else game.state = 'shop'; }
    else if (game.state === 'drop' && dive.depth > 24) {
      // Reel in empty: the dive is spent, the lure comes home.
      game.state = 'shop';
      say(`Reeled in empty from ${Math.round(dive.maxDepth)} m. The fish down there are richer.`);
    }
  }
  if (key === 'p') game.paused = !game.paused;
  if (key === 'm') say(toggleMute() ? 'Sound off.' : 'Sound on.');
  if (key === 's' && game.state === 'title') game.state = 'shop';
  if (key === 'enter' && game.state === 'shop') startDive();
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key);
  if (key === ' ') dive.reelHeld = pointer.down;
});

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

// ------------------------------------------------------- screenshot staging
// ?shot=cover|drop|reel|shop&seed=7 stages a deterministic scene so the
// dossier screenshots are real renders of this exact code.
function stageShot(name) {
  game.coins = 486;
  game.day = 3;
  game.divesLeft = 5;
  game.totalCaught = 14;
  game.lifetimeEarned = 920;
  game.bestValue = 214;
  game.upgrades = { line: 2, lamp: 2, reel: 1, guard: 1 };
  game.lureId = 'lantern';
  game.lureStock = { sardine: 4, lantern: 2 };
  ['sprat', 'mackerel', 'sunperch', 'lantern', 'hatchet', 'ribbon', 'viper'].forEach((id) => game.collection.add(id));
  game.log = [
    { name: 'Ember Angler', kg: 6.4, depth: 612, value: 214, day: 3 },
    { name: 'Ribbon Eel', kg: 2.8, depth: 402, value: 96, day: 3 },
    { name: 'Hatchet Tetra', kg: 1.5, depth: 318, value: 58, day: 2 },
    { name: 'Lanternfish', kg: 0.8, depth: 244, value: 41, day: 2 },
    { name: 'Sun Perch', kg: 1.4, depth: 96, value: 33, day: 2 },
  ];
  dive.fish = [];
  dive.jellies = [];
  if (name === 'cover') {
    game.state = 'title';
    dive.depth = 520;
    dive.camera = 402;
    topUpCreatures();
  } else if (name === 'drop') {
    game.state = 'drop';
    dive.depth = 585;
    dive.x = 640;
    dive.camera = 467;
    dive.integrity = 0.86;
    topUpCreatures();
    say('Midnight Wall, 585 m. Something with a lantern is watching your lure.');
  } else if (name === 'reel') {
    game.state = 'reel';
    dive.depth = 438;
    dive.x = 640;
    dive.camera = 320;
    dive.tension = 0.72;
    dive.integrity = 0.64;
    dive.surgePhase = 'warn';
    const angler = SPECIES.find((s) => s.id === 'angler');
    dive.hooked = { species: angler, kg: 6.4, depth: 612, scale: 1.15 };
    topUpCreatures();
    say('The Ember Angler surges! Ease off the reel!');
  } else if (name === 'shop') {
    game.state = 'shop';
    dive.depth = 420;
    dive.camera = 300;
    topUpCreatures();
  }
}
const shot = params.get('shot');
if (shot) stageShot(shot);
else { dive.depth = 420; dive.camera = 300; topUpCreatures(); }

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.paused) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
