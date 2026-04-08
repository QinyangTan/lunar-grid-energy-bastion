export const GAME_WIDTH = 480;
export const GAME_HEIGHT = 800;

export const REACTOR = {
  x: GAME_WIDTH / 2,
  y: 420,
  radius: 42,
  maxIntegrity: 100,
};

export const PLAYER = {
  width: 28,
  height: 28,
  speed: 320,
  maxHull: 4,
  fireRate: 0.18,
  overclockRate: 0.1,
  overclockDuration: 6,
};

export const BULLET = {
  speed: 640,
  radius: 4,
  damage: 1,
  ttl: 1.4,
};

export const ENEMY_BULLET = {
  speed: 230,
  radius: 5,
};

export const ENEMY_TYPES = {
  skimmer: {
    width: 26,
    height: 26,
    speed: 86,
    health: 1,
    score: 90,
    coreDamage: 9,
    fireChance: 0,
    color: "#f2a86e",
    accent: "#fff1cf",
  },
  miner: {
    width: 34,
    height: 34,
    speed: 72,
    health: 2,
    score: 160,
    coreDamage: 13,
    fireChance: 0.08,
    color: "#d690ff",
    accent: "#f7e4ff",
  },
  siege: {
    width: 44,
    height: 44,
    speed: 58,
    health: 4,
    score: 320,
    coreDamage: 18,
    fireChance: 0.32,
    preferredRadius: 210,
    color: "#7de0df",
    accent: "#ebfffe",
  },
};

export const POWERUPS = {
  overclock: {
    color: "#e8c86b",
    outline: "#fff0b8",
  },
  reactor: {
    color: "#75d9f0",
    outline: "#d8fcff",
  },
  hull: {
    color: "#8ef0ba",
    outline: "#e1ffe9",
  },
};

export const STAR_LAYERS = [
  { count: 34, speed: 10, size: [1, 2], alpha: 0.28 },
  { count: 24, speed: 18, size: [1, 3], alpha: 0.44 },
  { count: 12, speed: 34, size: [2, 4], alpha: 0.78 },
];

export const STORAGE_KEY = "lunar-grid-energy-bastion-best-score";
