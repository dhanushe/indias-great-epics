import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from './config/constants.js';

import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import MainMenuScene from './scenes/MainMenuScene.js';
import LankaWorldScene from './scenes/phase1/LankaWorldScene.js';
import EncounterScene from './scenes/phase1/EncounterScene.js';
import BridgeScene from './scenes/phase2/BridgeScene.js';
import WarScene from './scenes/phase3/WarScene.js';
import InterstitialScene from './scenes/InterstitialScene.js';
import QuizOverlay from './scenes/overlays/QuizOverlay.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: COLORS.bg,
  pixelArt: true,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, PreloadScene, MainMenuScene, LankaWorldScene, EncounterScene, BridgeScene, WarScene, InterstitialScene, QuizOverlay],
};

new Phaser.Game(config);
