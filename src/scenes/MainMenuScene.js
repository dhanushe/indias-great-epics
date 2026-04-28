import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, SCENE_KEYS } from '../config/constants.js';
import { SaveSystem } from '../systems/SaveSystem.js';
import SFX from '../systems/SoundSystem.js';

export default class MainMenuScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.MAIN_MENU);
  }

  create() {
    this.add.text(GAME_WIDTH / 2, 130, 'India\'s Great Epics', {
      fontFamily: 'serif',
      fontSize: '52px',
      color: '#f5c14e',
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 190, 'The Ramayana', {
      fontFamily: 'serif',
      fontStyle: 'italic',
      fontSize: '26px',
      color: '#f5e9c8',
    }).setOrigin(0.5);

    const hasSave = SaveSystem.hasSave();
    const saveState = hasSave ? SaveSystem.load() : null;

    this.makeButton(GAME_WIDTH / 2, 310, 'New Game', () => {
      if (hasSave) {
        this.confirmNewGame();
      } else {
        this.startNewGame();
      }
    });

    if (hasSave) {
      const phaseLabel = saveState.currentPhase >= 4
        ? 'Replay (game complete!)'
        : `Continue — ${this.phaseDisplay(saveState.currentPhase)}`;
      this.makeButton(GAME_WIDTH / 2, 365, phaseLabel, () => {
        this.continueGame(saveState);
      });

      const seenCount = saveState.quiz.seenIds.length;
      this.add.text(GAME_WIDTH / 2, 410, `${seenCount} / 30 questions seen`, {
        fontFamily: 'sans-serif', fontSize: '12px', color: '#9b8a6a',
      }).setOrigin(0.5);

      this.makeButton(GAME_WIDTH / 2, 450, 'Erase Save', () => this.confirmErase(), { danger: true });
    } else {
      this.makeButton(GAME_WIDTH / 2, 365, 'Continue', null, { disabled: true });
    }

    this.makeButton(GAME_WIDTH / 2, 510, 'Credits', () => this.showCredits());

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 30, 'WASD or arrow keys to move', {
      fontFamily: 'sans-serif',
      fontSize: '14px',
      color: '#9b8a6a',
    }).setOrigin(0.5);
  }

  makeButton(x, y, label, onClick, opts = {}) {
    const w = opts.w || 280;
    const h = 44;
    const baseFill = opts.danger ? 0x4a1a1a : COLORS.panel;
    const hoverFill = opts.danger ? 0x6b2424 : COLORS.goldDark;
    const stroke = opts.disabled ? 0x4a4030 : (opts.danger ? 0xff5555 : COLORS.gold);
    const labelColor = opts.disabled ? '#5a5040' : '#f5e9c8';

    const bg = this.add.rectangle(x, y, w, h, baseFill).setStrokeStyle(2, stroke);
    const text = this.add.text(x, y, label, {
      fontFamily: 'serif',
      fontSize: '22px',
      color: labelColor,
    }).setOrigin(0.5);

    if (!opts.disabled) {
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => { SFX.uiHover(); bg.setFillStyle(hoverFill); });
      bg.on('pointerout', () => bg.setFillStyle(baseFill));
      bg.on('pointerdown', () => { SFX.uiClick(); onClick(); });
    }

    return { bg, text };
  }

  startNewGame() {
    SaveSystem.reset();
    SaveSystem.setPhase(1);
    this.scene.start(SCENE_KEYS.LANKA_WORLD);
  }

  continueGame(state) {
    if (state.currentPhase >= 3) this.scene.start(SCENE_KEYS.WAR);
    else if (state.currentPhase === 2) this.scene.start(SCENE_KEYS.BRIDGE);
    else this.scene.start(SCENE_KEYS.LANKA_WORLD);
  }

  phaseDisplay(n) {
    if (n === 1) return 'Phase 1: Lanka';
    if (n === 2) return 'Phase 2: The Bridge';
    if (n === 3) return 'Phase 3: The War';
    return `Phase ${n}`;
  }

  confirmNewGame() {
    this.showConfirm('Erase your save and start over?', () => this.startNewGame());
  }

  confirmErase() {
    this.showConfirm('This will delete your save. Continue?', () => {
      SaveSystem.reset();
      this.scene.restart();
    });
  }

  showConfirm(message, onYes) {
    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.92)
      .setInteractive().setDepth(200);
    const panel = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 460, 220, COLORS.panel)
      .setStrokeStyle(2, COLORS.gold).setDepth(210);
    const text = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 45, message, {
      fontFamily: 'serif', fontSize: '18px', color: '#f5e9c8', align: 'center',
      wordWrap: { width: 420 },
    }).setOrigin(0.5).setDepth(220);

    const cleanup = () => {
      overlay.destroy(); panel.destroy(); text.destroy();
      yesBtn.bg.destroy(); yesBtn.text.destroy();
      noBtn.bg.destroy(); noBtn.text.destroy();
    };

    const yesBtn = this.makeButton(GAME_WIDTH / 2 - 115, GAME_HEIGHT / 2 + 60, 'Yes', () => {
      cleanup();
      onYes();
    }, { danger: true, w: 160 });
    const noBtn = this.makeButton(GAME_WIDTH / 2 + 115, GAME_HEIGHT / 2 + 60, 'No', cleanup, { w: 160 });

    [yesBtn.bg, yesBtn.text, noBtn.bg, noBtn.text].forEach((o) => o.setDepth(230));
  }

  showCredits() {
    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.85);
    const title = this.add.text(GAME_WIDTH / 2, 150, 'Credits', {
      fontFamily: 'serif', fontSize: '40px', color: '#f5c14e',
    }).setOrigin(0.5);
    const body = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2,
      'A final-project Ramayana RPG.\n\nBuilt with Phaser 3.\n\nClick anywhere to return.', {
      fontFamily: 'serif', fontSize: '18px', color: '#f5e9c8', align: 'center',
    }).setOrigin(0.5);

    overlay.setInteractive();
    overlay.once('pointerdown', () => {
      overlay.destroy();
      title.destroy();
      body.destroy();
    });
  }
}
