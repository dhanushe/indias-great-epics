import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, SCENE_KEYS } from '../config/constants.js';

export default class InterstitialScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.INTERSTITIAL);
  }

  init(data) {
    this.config = data || {};
  }

  create() {
    const cx = GAME_WIDTH / 2;

    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, COLORS.bg).setOrigin(0);
    for (let i = 0; i < 90; i += 1) {
      const x = Math.random() * GAME_WIDTH;
      const y = Math.random() * GAME_HEIGHT;
      const a = 0.15 + Math.random() * 0.5;
      this.add.circle(x, y, Math.random() * 1.5 + 0.4, 0xf5c14e, a);
    }

    this.add.rectangle(cx, GAME_HEIGHT / 2, GAME_WIDTH - 120, 380, 0x1a1428, 0.92)
      .setStrokeStyle(2, COLORS.gold);

    const completedTitle = this.config.completedTitle || 'Stage Complete';
    const completedSub = this.config.completedSubtitle || '';
    const nextLabel = this.config.nextLabel || 'Next Stage';
    const nextTitle = this.config.nextTitle || '';
    const nextSub = this.config.nextSubtitle || '';
    const buttonLabel = this.config.buttonLabel || 'Continue →';

    this.add.text(cx, GAME_HEIGHT / 2 - 130, completedTitle, {
      fontFamily: 'serif', fontSize: '34px', color: '#f5c14e', fontStyle: 'bold',
    }).setOrigin(0.5);

    if (completedSub) {
      this.add.text(cx, GAME_HEIGHT / 2 - 90, completedSub, {
        fontFamily: 'serif', fontStyle: 'italic', fontSize: '16px', color: '#f5e9c8',
        align: 'center', wordWrap: { width: GAME_WIDTH - 220 },
      }).setOrigin(0.5);
    }

    const divider = this.add.graphics();
    divider.lineStyle(1, 0xb8862c, 0.6);
    divider.lineBetween(cx - 220, GAME_HEIGHT / 2 - 36, cx + 220, GAME_HEIGHT / 2 - 36);

    if (nextLabel) {
      this.add.text(cx, GAME_HEIGHT / 2 - 14, nextLabel, {
        fontFamily: 'sans-serif', fontSize: '12px', color: '#9b8a6a',
      }).setOrigin(0.5);
    }

    if (nextTitle) {
      this.add.text(cx, GAME_HEIGHT / 2 + 16, nextTitle, {
        fontFamily: 'serif', fontSize: '26px', color: '#f5c14e',
      }).setOrigin(0.5);
    }

    if (nextSub) {
      this.add.text(cx, GAME_HEIGHT / 2 + 58, nextSub, {
        fontFamily: 'serif', fontSize: '15px', color: '#f5e9c8',
        align: 'center', wordWrap: { width: GAME_WIDTH - 220 },
      }).setOrigin(0.5);
    }

    this.makeButton(cx, GAME_HEIGHT / 2 + 130, buttonLabel, () => {
      this.cameras.main.fadeOut(380, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        if (this.config.nextSceneKey) this.scene.start(this.config.nextSceneKey);
        else this.scene.start(SCENE_KEYS.MAIN_MENU);
      });
    });

    this.input.keyboard.once('keydown-ENTER', () => {
      this.cameras.main.fadeOut(380, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        if (this.config.nextSceneKey) this.scene.start(this.config.nextSceneKey);
        else this.scene.start(SCENE_KEYS.MAIN_MENU);
      });
    });

    this.add.text(cx, GAME_HEIGHT - 26, 'Click the button or press Enter', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#7a6f5a',
    }).setOrigin(0.5);

    this.cameras.main.fadeIn(420, 0, 0, 0);
  }

  makeButton(x, y, label, onClick) {
    const w = 280;
    const h = 50;
    const bg = this.add.rectangle(x, y, w, h, COLORS.panel)
      .setStrokeStyle(2, COLORS.gold)
      .setInteractive({ useHandCursor: true });
    const text = this.add.text(x, y, label, {
      fontFamily: 'serif', fontSize: '22px', color: '#f5e9c8',
    }).setOrigin(0.5);
    bg.on('pointerover', () => bg.setFillStyle(COLORS.goldDark));
    bg.on('pointerout', () => bg.setFillStyle(COLORS.panel));
    bg.on('pointerdown', onClick);
    return { bg, text };
  }
}
