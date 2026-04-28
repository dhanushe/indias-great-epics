export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 640;

export const TILE_SIZE = 32;

export const COLORS = {
  bg: 0x0b0b14,
  panel: 0x1a1428,
  gold: 0xf5c14e,
  goldDark: 0xb8862c,
  cream: 0xf5e9c8,
  rakshasaRed: 0x9b1d20,
  vanaraBrown: 0x8a5a2b,
  hanumanOrange: 0xff8a3d,
  ramaBlue: 0x3a6fb0,
  sitaYellow: 0xf2d27a,
  ocean: 0x1d4e7a,
  grassDark: 0x224a2c,
};

export const SCENE_KEYS = {
  BOOT: 'BootScene',
  PRELOAD: 'PreloadScene',
  MAIN_MENU: 'MainMenuScene',
  PROLOGUE: 'PrologueScene',
  LANKA_WORLD: 'LankaWorldScene',
  ENCOUNTER: 'EncounterScene',
  BRIDGE: 'BridgeScene',
  WAR: 'WarScene',
  BOSS_BATTLE: 'BossBattleScene',
  INTERSTITIAL: 'InterstitialScene',
  GAME_OVER: 'GameOverScene',
  QUIZ_OVERLAY: 'QuizOverlay',
};

export const PLAYER_SPEED = 180;

export const TILES = {
  GRASS: 1,
  GRASS_DARK: 2,
  STONE_PATH: 3,
  COBBLESTONE: 4,
  PALACE_FLOOR: 5,
  WALL_OUTER: 6,
  WALL_PALACE: 7,
  TREE_ASHOKA: 8,
  OCEAN: 9,
  GATE: 10,
};

export const BLOCKING_TILES = [
  TILES.WALL_OUTER,
  TILES.WALL_PALACE,
  TILES.TREE_ASHOKA,
  TILES.OCEAN,
];

export const TILESET_KEY = 'lanka-tileset';
export const TILESET_FRAME_COUNT = 10;
