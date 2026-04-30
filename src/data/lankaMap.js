import { TILES } from '../config/constants.js';

const MAP_WIDTH = 50;
const MAP_HEIGHT = 32;

export function buildLankaMap() {
  const T = TILES;
  const tiles = Array.from({ length: MAP_HEIGHT }, () => Array(MAP_WIDTH).fill(T.GRASS));

  fillRect(tiles, 0, 0, MAP_WIDTH, 1, T.WALL_OUTER);
  fillRect(tiles, 0, MAP_HEIGHT - 1, MAP_WIDTH, 1, T.WALL_OUTER);
  fillRect(tiles, 0, 0, 1, MAP_HEIGHT, T.WALL_OUTER);
  fillRect(tiles, MAP_WIDTH - 1, 0, 1, MAP_HEIGHT, T.WALL_OUTER);

  for (let y = 14; y <= 17; y++) tiles[y][0] = T.GATE;

  fillRect(tiles, 1, 15, 14, 2, T.STONE_PATH);

  fillRect(tiles, 16, 4, 17, 23, T.COBBLESTONE);

  fillRect(tiles, 22, 6, 9, 9, T.PALACE_FLOOR);
  for (let x = 22; x <= 30; x++) {
    tiles[6][x] = T.WALL_PALACE;
    tiles[14][x] = T.WALL_PALACE;
  }
  for (let y = 6; y <= 14; y++) {
    tiles[y][22] = T.WALL_PALACE;
    tiles[y][30] = T.WALL_PALACE;
  }
  tiles[14][25] = T.PALACE_FLOOR;
  tiles[14][26] = T.PALACE_FLOOR;
  tiles[14][27] = T.PALACE_FLOOR;

  fillRect(tiles, 16, 15, 10, 2, T.STONE_PATH);

  fillRect(tiles, 33, 4, 16, 23, T.GRASS);

  const sprinkleDark = [
    [5, 36], [7, 40], [9, 34], [11, 44], [13, 39],
    [17, 35], [19, 43], [21, 37], [23, 41], [25, 36],
  ];
  for (const [y, x] of sprinkleDark) tiles[y][x] = T.GRASS_DARK;

  const treeSpots = [
    [5, 35], [6, 38], [7, 42], [8, 46], [10, 34], [10, 40],
    [12, 44], [14, 36], [14, 42], [16, 34], [16, 46],
    [18, 38], [20, 42], [20, 35], [22, 40], [24, 46],
    [24, 36], [25, 42], [9, 47], [13, 47], [22, 33],
  ];
  for (const [y, x] of treeSpots) tiles[y][x] = T.TREE_ASHOKA;

  return {
    tiles,
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    spawn: { tileX: 1.5, tileY: 15.5 },
    sita: { tileX: 41, tileY: 16 },
    npcs: [
      { id: 'city-guard-1', enemyKey: 'rakshasa-patrol', path: [{ x: 5, y: 5 }, { x: 13, y: 5 }, { x: 13, y: 25 }, { x: 5, y: 25 }] },
      { id: 'city-guard-2', enemyKey: 'rakshasa-patrol', path: [{ x: 8, y: 20 }, { x: 8, y: 10 }] },
      // palace-guard-1 patrols north of the palace walls (cobblestone row 5).
      // The previous path at row 8 ran straight through WALL_PALACE at col 22/30
      // and wedged the NPC against the wall.
      { id: 'palace-guard-1', enemyKey: 'rakshasa-sentinel', path: [{ x: 18, y: 5 }, { x: 31, y: 5 }] },
      { id: 'palace-guard-2', enemyKey: 'rakshasa-sentinel', path: [{ x: 18, y: 24 }, { x: 31, y: 24 }] },
      // grove-patrol now runs along the top of the grove (row 5, cols 36–44),
      // which is clear of every TREE_ASHOKA. The previous rectangle path
      // crossed four trees and wedged the NPC.
      { id: 'grove-patrol', enemyKey: 'rakshasa-watcher', path: [{ x: 36, y: 5 }, { x: 44, y: 5 }] },
      // Tight ring of four watchers around Sita at (col 41, row 16) so the
      // player must engage at least one to reach her, no matter the approach.
      { id: 'grove-guard-N', enemyKey: 'rakshasa-watcher', path: [{ x: 38, y: 13 }, { x: 44, y: 13 }] },
      { id: 'grove-guard-S', enemyKey: 'rakshasa-watcher', path: [{ x: 38, y: 19 }, { x: 44, y: 19 }] },
      { id: 'grove-guard-W', enemyKey: 'rakshasa-watcher', path: [{ x: 37, y: 14 }, { x: 37, y: 18 }] },
      { id: 'grove-guard-E', enemyKey: 'rakshasa-watcher', path: [{ x: 45, y: 14 }, { x: 45, y: 18 }] },
    ],
    triggers: [
      {
        // Lankini is the mandatory gate boss — her trigger zone spans the
        // full map height across cols 2.5–5.5 so the player cannot route
        // around her by ducking to a different row.
        id: 'boss-lankini',
        enemyKey: 'lankini',
        sprite: 'lankini-placeholder',
        tileX: 4,
        tileY: 15.5,
        zoneTileX: 2.5,
        zoneTileY: 1,
        zoneTileW: 3,
        zoneTileH: MAP_HEIGHT - 2,
      },
    ],
  };
}

function fillRect(tiles, x, y, w, h, value) {
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      tiles[y + dy][x + dx] = value;
    }
  }
}
