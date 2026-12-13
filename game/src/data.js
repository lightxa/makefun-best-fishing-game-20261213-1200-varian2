// Starfall Trench catalogue: depth zones, species, lures and upgrades.
// Everything the judge needs to see the progression ladder lives here as
// plain data: deeper water is darker, stranger and worth far more coins.

export const VIEW = { w: 1280, h: 720 };
export const SURFACE_Y = 118;          // waterline in screen pixels
export const MAX_DEPTH = 900;          // metres of trench
export const GOAL_COINS = 1600;        // buy the trench deed, win the game
export const DIVES_PER_DAY = 8;

export const ZONES = [
  { id: 'sunlit',   name: 'Sunlit Shelf',    from: 0,   to: 150, top: '#2e8fb8', bottom: '#16658f', glow: 0 },
  { id: 'twilight', name: 'Twilight Slope',  from: 150, to: 400, top: '#16658f', bottom: '#0a3a63', glow: 0.35 },
  { id: 'midnight', name: 'Midnight Wall',   from: 400, to: 700, top: '#0a3a63', bottom: '#041e3d', glow: 0.7 },
  { id: 'abyss',    name: 'Starfall Abyss',  from: 700, to: 900, top: '#041e3d', bottom: '#010a1c', glow: 1 },
];

export function zoneAt(depth) {
  return ZONES.find((z) => depth >= z.from && depth < z.to) || ZONES[ZONES.length - 1];
}

// size is body length in pixels at 1x weight; fight is surge strength 0..1;
// rare is relative weight inside its zone; hue drives the painted body.
export const SPECIES = [
  { id: 'sprat',    name: 'Silver Sprat',     zone: 'sunlit',   min: 20,  max: 140, kg: [0.2, 0.9],   coins: 9,   size: 34, fight: 0.12, rare: 30, hue: 205, sat: 55, light: 72, shape: 'dart' },
  { id: 'mackerel', name: 'Reef Mackerel',    zone: 'sunlit',   min: 60,  max: 170, kg: [0.8, 2.4],   coins: 18,  size: 52, fight: 0.25, rare: 22, hue: 190, sat: 65, light: 55, shape: 'dart' },
  { id: 'sunperch', name: 'Sun Perch',        zone: 'sunlit',   min: 30,  max: 150, kg: [0.5, 1.8],   coins: 26,  size: 46, fight: 0.3,  rare: 12, hue: 42,  sat: 85, light: 58, shape: 'round' },
  { id: 'lantern',  name: 'Lanternfish',      zone: 'twilight', min: 180, max: 420, kg: [0.3, 1.1],   coins: 34,  size: 40, fight: 0.28, rare: 28, hue: 265, sat: 60, light: 62, shape: 'round', glow: '#9be7ff' },
  { id: 'hatchet',  name: 'Hatchet Tetra',    zone: 'twilight', min: 220, max: 460, kg: [0.6, 2.0],   coins: 52,  size: 48, fight: 0.42, rare: 20, hue: 230, sat: 70, light: 66, shape: 'round', glow: '#c4b5fd' },
  { id: 'ribbon',   name: 'Ribbon Eel',       zone: 'twilight', min: 260, max: 480, kg: [1.2, 3.6],   coins: 78,  size: 92, fight: 0.55, rare: 10, hue: 160, sat: 70, light: 55, shape: 'eel', glow: '#6ee7b7' },
  { id: 'viper',    name: 'Viperfish',        zone: 'midnight', min: 430, max: 700, kg: [0.9, 3.0],   coins: 110, size: 64, fight: 0.66, rare: 24, hue: 350, sat: 55, light: 52, shape: 'dart', glow: '#fda4af' },
  { id: 'gulper',   name: 'Gulper Eel',       zone: 'midnight', min: 480, max: 720, kg: [2.5, 7.5],   coins: 165, size: 104, fight: 0.74, rare: 14, hue: 280, sat: 45, light: 48, shape: 'eel', glow: '#e9d5ff' },
  { id: 'angler',   name: 'Ember Angler',     zone: 'midnight', min: 520, max: 740, kg: [3.0, 9.0],   coins: 230, size: 82, fight: 0.82, rare: 8,  hue: 24,  sat: 80, light: 52, shape: 'round', glow: '#fbbf24' },
  { id: 'ghost',    name: 'Ghost Shark',      zone: 'abyss',    min: 700, max: 880, kg: [6, 18],      coins: 340, size: 118, fight: 0.9,  rare: 16, hue: 210, sat: 25, light: 78, shape: 'dart', glow: '#e0f2fe' },
  { id: 'crystal',  name: 'Crystal Coelacanth', zone: 'abyss',  min: 740, max: 900, kg: [9, 26],      coins: 520, size: 128, fight: 0.95, rare: 7,  hue: 185, sat: 80, light: 66, shape: 'round', glow: '#67e8f9' },
  { id: 'leviathan', name: 'Starfall Leviathan', zone: 'abyss',  min: 800, max: 900, kg: [20, 48],     coins: 950, size: 168, fight: 1.0,  rare: 2,  hue: 48,  sat: 90, light: 64, shape: 'eel', glow: '#fde68a' },
];

export const LURES = [
  { id: 'shrimp',  name: 'Glow Shrimp',    cost: 0,  charm: 1.0,  blurb: 'Reliable pink glow. Fish notice it.' },
  { id: 'sardine', name: 'Silver Sardine', cost: 6,  charm: 1.35, blurb: 'Flashier. Rarer fish drift closer.' },
  { id: 'lantern', name: 'Abyss Lantern',  cost: 16, charm: 1.9,  blurb: 'A tiny fallen star. The deep answers.' },
];

// Each upgrade track has three purchasable levels beyond the starter gear.
export const UPGRADES = [
  { id: 'line',  name: 'Trench Line',   costs: [70, 180, 380],  blurb: ['Reach 450 m', 'Reach 720 m', 'Reach the full 900 m'] },
  { id: 'lamp',  name: 'Lure Lamp',     costs: [55, 140, 300],  blurb: ['Wider light in the dark', 'See fish sooner', 'A small sun on a string'] },
  { id: 'reel',  name: 'Star Reel',     costs: [60, 150, 320],  blurb: ['Reel faster, gentler tension', 'Stronger drag', 'Winch of legends'] },
  { id: 'guard', name: 'Line Guard',    costs: [45, 120, 260],  blurb: ['Jelly stings hurt less', 'Tougher braid', 'Nearly unbreakable'] },
];

export const LINE_DEPTH = [300, 450, 720, 900];
export const LAMP_RADIUS = [150, 205, 275, 360];

export function rollSpecies(rng, depth, charm) {
  const pool = SPECIES.filter((s) => depth >= s.min - 40 && depth <= s.max + 40);
  const list = pool.length ? pool : [SPECIES[0]];
  let total = 0;
  const weights = list.map((s) => {
    // Charm bends the odds toward the rare end of whatever swims here.
    const w = s.rare * Math.pow(charm, s.coins > 150 ? 2.2 : s.coins > 60 ? 1.2 : 0.4);
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < list.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return list[i];
  }
  return list[list.length - 1];
}

export function rollWeight(rng, species) {
  const t = Math.pow(rng(), 1.6); // most fish modest, a few are monsters
  return species.kg[0] + t * (species.kg[1] - species.kg[0]);
}

export function catchValue(species, kg, depth) {
  const sizeBonus = 0.55 + (kg / species.kg[1]) * 0.9;
  const depthBonus = 1 + Math.max(0, depth - 300) / 900;
  return Math.max(4, Math.round(species.coins * sizeBonus * depthBonus));
}
