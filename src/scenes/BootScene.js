import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, SCENE_KEYS } from '../config/constants.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  create() {
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'India\'s Great Epics', {
      fontFamily: 'serif',
      fontSize: '40px',
      color: '#f5c14e',
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 50, 'Ramayana RPG', {
      fontFamily: 'serif',
      fontSize: '20px',
      color: '#f5e9c8',
    }).setOrigin(0.5);

    this.cameras.main.setBackgroundColor(COLORS.bg);
    this.time.delayedCall(700, () => this.scene.start(SCENE_KEYS.PRELOAD));
  }
}
