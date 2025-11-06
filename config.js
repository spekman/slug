
const CONFIG = {
  // Arena settings
  tileSize: 32,
  gridWidth: 30,
  gridHeight: 20,
  
  // Arena generation
  indestructibleWallChance: 0.05,
  destructibleTileChance: 0.20,
  indestructibleWallColor: 0x444444,
  destructibleTileColor: 0x8B4513,
  
  // Slug settings
  baseSegments: 6,
  segmentMultiplier: 2, // Visual segments multiplier
  moveSpeed: 120, // pixels per second
  segmentSpacing: 0.4, // Multiplier of tileSize
  headRadiusMultiplier: 0.4, // Multiplier of tileSize
  segmentHistoryLimit: 100,
  
  // Antennae settings
  antennaSwaySpeed: 2.5,
  antennaSwayAmount: 0.15,
  antennaSmoothingFactor: 0.15,
  
  // Bomb settings
  bombTimer: 2000, // milliseconds
  explosionRange: 2, // tiles
  bombPlacementDelay: 500, // milliseconds
  explosionLifetime: 500, // milliseconds
  explosionRadiusMultiplier: 0.5, // Multiplier of tileSize
  bombRadiusMultiplier: 0.3, // Multiplier of tileSize
  
  // Colors
  slugColor: 0xffffff,
  bombColor: 0x000000,
  bombFuseColor: 0xff0000,
  explosionColor: 0xffaa00,
  explosionCoreColor: 0xffffff,
  
  // Game settings
  gameWidth: 960,
  gameHeight: 640,
  backgroundColor: '#111'
};

