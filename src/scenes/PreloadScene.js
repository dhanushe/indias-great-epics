import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  COLORS,
  SCENE_KEYS,
  TILE_SIZE,
  TILESET_KEY,
  TILESET_FRAME_COUNT,
} from '../config/constants.js';

export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PRELOAD);
  }

  preload() {
    const barWidth = 360;
    const barHeight = 16;
    const x = (GAME_WIDTH - barWidth) / 2;
    const y = GAME_HEIGHT / 2;

    this.add.text(GAME_WIDTH / 2, y - 40, 'Loading...', {
      fontFamily: 'serif',
      fontSize: '20px',
      color: '#f5e9c8',
    }).setOrigin(0.5);

    const frame = this.add.rectangle(x, y, barWidth, barHeight, 0x000000, 0)
      .setOrigin(0, 0.5)
      .setStrokeStyle(2, COLORS.gold);
    const fill = this.add.rectangle(x + 2, y, 0, barHeight - 6, COLORS.gold).setOrigin(0, 0.5);

    this.load.on('progress', (value) => {
      fill.width = (barWidth - 4) * value;
    });

    // Generate placeholder textures procedurally — real sprites land in week 2+.
    this.generatePlaceholderTextures();
    this.generateTilesetTexture();
  }

  create() {
    this.scene.start(SCENE_KEYS.MAIN_MENU);
  }

  generatePlaceholderTextures() {
    const make = (key, color, size = 32) => {
      const g = this.make.graphics({ x: 0, y: 0, add: false });
      g.fillStyle(color, 1);
      g.fillRect(0, 0, size, size);
      g.lineStyle(2, 0x000000, 0.4);
      g.strokeRect(0, 0, size, size);
      g.generateTexture(key, size, size);
      g.destroy();
    };

    make('hanuman-placeholder', COLORS.hanumanOrange);
    make('rama-placeholder', COLORS.ramaBlue);
    make('sita-placeholder', COLORS.sitaYellow);
    make('rakshasa-placeholder', COLORS.rakshasaRed);
    make('sentinel-placeholder', 0x6b1518);
    make('watcher-placeholder', 0xc94a2e);
    make('wall-placeholder', 0x4a2f1a, 32);
    make('grass-placeholder', COLORS.grassDark, 32);

    // Lankini — purple base with a gold crown band so the boss reads as distinct.
    const lankini = this.make.graphics({ x: 0, y: 0, add: false });
    lankini.fillStyle(0x6a1a8a, 1); lankini.fillRect(0, 0, 32, 32);
    lankini.fillStyle(0xf5c14e, 1); lankini.fillRect(8, 2, 16, 5);
    lankini.fillStyle(0xb8862c, 1); lankini.fillRect(8, 7, 16, 1);
    lankini.lineStyle(2, 0x000000, 0.45); lankini.strokeRect(0, 0, 32, 32);
    lankini.generateTexture('lankini-placeholder', 32, 32);
    lankini.destroy();

    // Rock — gray slab with a darker mottle and a small gold "Ra" mark suggesting Rama's name.
    const rock = this.make.graphics({ x: 0, y: 0, add: false });
    rock.fillStyle(0x6b6b78, 1); rock.fillRect(0, 0, 44, 28);
    rock.fillStyle(0x55555f, 1);
    rock.fillRect(3, 4, 10, 7);
    rock.fillRect(20, 6, 8, 5);
    rock.fillRect(30, 16, 11, 8);
    rock.fillRect(6, 18, 7, 6);
    rock.fillStyle(0xf5c14e, 0.9);
    rock.fillCircle(22, 14, 3);
    rock.lineStyle(2, 0x2c2228, 0.7); rock.strokeRect(0, 0, 44, 28);
    rock.generateTexture('rock', 44, 28);
    rock.destroy();

    // Mainland silhouette — dark green slab with a campfire dot.
    const mainland = this.make.graphics({ x: 0, y: 0, add: false });
    mainland.fillStyle(0x224a2c, 1); mainland.fillRect(0, 0, 130, 220);
    mainland.fillStyle(0x163420, 1); mainland.fillRect(8, 30, 30, 30);
    mainland.fillRect(60, 90, 50, 26);
    mainland.fillRect(20, 140, 40, 30);
    mainland.fillStyle(0xff8a3d, 0.9); mainland.fillCircle(85, 80, 4);
    mainland.lineStyle(2, 0x000000, 0.5); mainland.strokeRect(0, 0, 130, 220);
    mainland.generateTexture('mainland', 130, 220);
    mainland.destroy();

    // Lanka silhouette — gold-and-shadow palace skyline.
    const lanka = this.make.graphics({ x: 0, y: 0, add: false });
    lanka.fillStyle(0x3a1a18, 1); lanka.fillRect(0, 0, 130, 220);
    lanka.fillStyle(0xb8862c, 1); lanka.fillRect(20, 60, 40, 130);
    lanka.fillRect(70, 90, 50, 100);
    lanka.fillStyle(0xf5c14e, 1);
    lanka.fillRect(28, 50, 24, 16);
    lanka.fillRect(78, 80, 36, 16);
    lanka.fillStyle(0x4a2418, 1); lanka.fillRect(35, 130, 12, 30); lanka.fillRect(85, 140, 18, 40);
    lanka.lineStyle(2, 0x000000, 0.5); lanka.strokeRect(0, 0, 130, 220);
    lanka.generateTexture('lanka-silhouette', 130, 220);
    lanka.destroy();

    // Arrow — gold streak with a red tip.
    const arrow = this.make.graphics({ x: 0, y: 0, add: false });
    arrow.fillStyle(0xb8862c, 1); arrow.fillRect(0, 1, 14, 3);
    arrow.fillStyle(0xf5c14e, 1); arrow.fillRect(2, 2, 12, 1);
    arrow.fillStyle(0xff5555, 1); arrow.fillRect(14, 0, 4, 5);
    arrow.generateTexture('arrow', 18, 5);
    arrow.destroy();

    // Asura — dark crimson with a steel-gray armor band.
    const asura = this.make.graphics({ x: 0, y: 0, add: false });
    asura.fillStyle(0x7a1a1a, 1); asura.fillRect(0, 0, 28, 28);
    asura.fillStyle(0x4a2418, 1); asura.fillRect(0, 12, 28, 6);
    asura.fillStyle(0x3a3a40, 1); asura.fillRect(2, 14, 24, 2);
    asura.fillStyle(0xff5555, 1); asura.fillCircle(10, 8, 2); asura.fillCircle(18, 8, 2);
    asura.lineStyle(2, 0x000000, 0.5); asura.strokeRect(0, 0, 28, 28);
    asura.generateTexture('asura', 28, 28);
    asura.destroy();

    // Sanjivani herb — the magical healing herb Hanuman brought from the Himalayas.
    const sanjivani = this.make.graphics({ x: 0, y: 0, add: false });
    sanjivani.fillStyle(0x0f4a22, 1); sanjivani.fillCircle(13, 13, 13);
    sanjivani.fillStyle(0x1a8a40, 1); sanjivani.fillCircle(13, 13, 9);
    sanjivani.fillStyle(0x3ddb72, 1);
    sanjivani.fillCircle(13, 5, 4);
    sanjivani.fillCircle(5, 13, 4);
    sanjivani.fillCircle(21, 13, 4);
    sanjivani.fillCircle(13, 21, 4);
    sanjivani.fillStyle(0xf5c14e, 1); sanjivani.fillCircle(13, 13, 3);
    sanjivani.lineStyle(1, 0x6cd06b, 0.8); sanjivani.strokeCircle(13, 13, 12);
    sanjivani.generateTexture('sanjivani', 26, 26);
    sanjivani.destroy();

    // Ravana — high-contrast teal/gold body so it reads clearly on the dark red background.
    const ravana = this.make.graphics({ x: 0, y: 0, add: false });
    // Outer glow border
    ravana.fillStyle(0xf5c14e, 1); ravana.fillRect(0, 0, 80, 96);
    // Body — bright teal so it pops against the dark-red battlefield
    ravana.fillStyle(0x1a5a6a, 1); ravana.fillRect(3, 3, 74, 90);
    ravana.fillStyle(0x2a8a9a, 1); ravana.fillRect(8, 16, 64, 58);
    // Gold crown band
    ravana.fillStyle(0xb8862c, 1); ravana.fillRect(4, 6, 72, 12);
    // Ten golden crown spikes
    ravana.fillStyle(0xf5c14e, 1);
    for (let i = 0; i < 10; i += 1) ravana.fillRect(8 + i * 7, 2, 4, 8);
    // Bright red eyes
    ravana.fillStyle(0xff3333, 1);
    ravana.fillCircle(27, 38, 5); ravana.fillCircle(53, 38, 5);
    ravana.fillStyle(0xffff00, 1);
    ravana.fillCircle(27, 38, 2); ravana.fillCircle(53, 38, 2);
    // Mouth
    ravana.fillStyle(0x000000, 1); ravana.fillRect(30, 58, 20, 5);
    ravana.fillStyle(0xff5555, 1); ravana.fillRect(31, 59, 18, 3);
    // Outline
    ravana.lineStyle(2, 0xf5c14e, 1); ravana.strokeRect(0, 0, 80, 96);
    ravana.generateTexture('ravana', 80, 96);
    ravana.destroy();
  }

  generateTilesetTexture() {
    const g = this.make.graphics({ x: 0, y: 0, add: false });

    const drawAt = (frameIndex, fn) => fn(g, frameIndex * TILE_SIZE, 0);

    // Frame 0 — GRASS
    drawAt(0, (gx, x, y) => {
      gx.fillStyle(0x2d5a36, 1); gx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      gx.fillStyle(0x356a40, 1);
      gx.fillRect(x + 5, y + 8, 3, 3);
      gx.fillRect(x + 18, y + 22, 3, 2);
      gx.fillRect(x + 24, y + 5, 2, 2);
    });
    // Frame 1 — GRASS_DARK
    drawAt(1, (gx, x, y) => {
      gx.fillStyle(0x224a2c, 1); gx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      gx.fillStyle(0x163420, 1);
      gx.fillRect(x + 8, y + 12, 4, 4);
      gx.fillRect(x + 22, y + 24, 3, 3);
    });
    // Frame 2 — STONE_PATH
    drawAt(2, (gx, x, y) => {
      gx.fillStyle(0xa49680, 1); gx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      gx.lineStyle(1, 0x6b5e4c, 0.8);
      gx.strokeRect(x + 1, y + 1, 14, 14);
      gx.strokeRect(x + 16, y + 1, 14, 14);
      gx.strokeRect(x + 1, y + 16, 14, 14);
      gx.strokeRect(x + 16, y + 16, 14, 14);
    });
    // Frame 3 — COBBLESTONE
    drawAt(3, (gx, x, y) => {
      gx.fillStyle(0x6b6b78, 1); gx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      gx.fillStyle(0x55555f, 1);
      gx.fillRect(x + 2, y + 2, 12, 8);
      gx.fillRect(x + 18, y + 4, 10, 8);
      gx.fillRect(x + 4, y + 14, 10, 7);
      gx.fillRect(x + 16, y + 18, 12, 8);
      gx.fillRect(x + 2, y + 24, 8, 6);
      gx.fillRect(x + 22, y + 24, 8, 6);
    });
    // Frame 4 — PALACE_FLOOR (red carpet w/ gold trim)
    drawAt(4, (gx, x, y) => {
      gx.fillStyle(0x7a1a1a, 1); gx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      gx.lineStyle(1, 0xf5c14e, 0.6);
      gx.strokeRect(x + 3, y + 3, 26, 26);
      gx.lineBetween(x + 3, y + 15, x + 29, y + 15);
      gx.lineBetween(x + 15, y + 3, x + 15, y + 29);
    });
    // Frame 5 — WALL_OUTER
    drawAt(5, (gx, x, y) => {
      gx.fillStyle(0x3a2418, 1); gx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      gx.fillStyle(0x4a2f1a, 1);
      gx.fillRect(x + 1, y + 1, 14, 14);
      gx.fillRect(x + 17, y + 1, 14, 14);
      gx.fillRect(x + 1, y + 17, 14, 14);
      gx.fillRect(x + 17, y + 17, 14, 14);
    });
    // Frame 6 — WALL_PALACE (gold-banded)
    drawAt(6, (gx, x, y) => {
      gx.fillStyle(0xb8862c, 1); gx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      gx.fillStyle(0xf5c14e, 1);
      gx.fillRect(x + 2, y + 2, 28, 6);
      gx.fillRect(x + 2, y + 24, 28, 6);
      gx.fillStyle(0x8a6520, 1);
      gx.fillRect(x + 2, y + 10, 28, 12);
    });
    // Frame 7 — TREE_ASHOKA
    drawAt(7, (gx, x, y) => {
      gx.fillStyle(0x2d5a36, 1); gx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      gx.fillStyle(0x1a3a25, 1);
      gx.fillCircle(x + 16, y + 14, 13);
      gx.fillStyle(0x2d6e3a, 1);
      gx.fillCircle(x + 16, y + 12, 9);
      gx.fillStyle(0xff5555, 0.85);
      gx.fillCircle(x + 10, y + 10, 2);
      gx.fillCircle(x + 22, y + 8, 2);
      gx.fillCircle(x + 18, y + 18, 2);
      gx.fillStyle(0x4a2f1a, 1);
      gx.fillRect(x + 15, y + 22, 3, 8);
    });
    // Frame 8 — OCEAN
    drawAt(8, (gx, x, y) => {
      gx.fillStyle(0x1d4e7a, 1); gx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      gx.lineStyle(1, 0x3a7ab0, 0.7);
      gx.lineBetween(x + 2, y + 8, x + 12, y + 8);
      gx.lineBetween(x + 18, y + 16, x + 28, y + 16);
      gx.lineBetween(x + 4, y + 24, x + 14, y + 24);
    });
    // Frame 9 — GATE
    drawAt(9, (gx, x, y) => {
      gx.fillStyle(0xa49680, 1); gx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      gx.fillStyle(0xb8862c, 1);
      gx.fillRect(x + 6, y + 4, 20, 26);
      gx.fillStyle(0x4a2f1a, 1);
      gx.fillRect(x + 10, y + 8, 12, 22);
      gx.lineStyle(1, 0xf5c14e, 1);
      gx.strokeRect(x + 10, y + 8, 12, 22);
    });

    g.generateTexture(TILESET_KEY, TILE_SIZE * TILESET_FRAME_COUNT, TILE_SIZE);
    g.destroy();
  }
}
