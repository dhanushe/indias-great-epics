import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, SCENE_KEYS } from '../../config/constants.js';
import { QuizSystem } from '../../systems/QuizSystem.js';
import { SaveSystem } from '../../systems/SaveSystem.js';
import SFX from '../../systems/SoundSystem.js';

const PANEL_W = 720;
const PANEL_H = 460;
const OPTION_W = 600;
const OPTION_H = 44;
const REVEAL_DELAY_MS = 1000;

export default class QuizOverlay extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.QUIZ_OVERLAY);
  }

  static show(parentScene, config = {}) {
    return new Promise((resolve) => {
      parentScene.scene.pause();
      parentScene.scene.launch(SCENE_KEYS.QUIZ_OVERLAY, {
        ...config,
        parentSceneKey: parentScene.scene.key,
        resolve,
      });
    });
  }

  init(data) {
    this.config = data || {};
    // Phaser reuses scene instances across launches — reset per-run state
    // so the second-and-later quizzes don't start with locked = true.
    this.locked = false;
    this.question = null;
    this.optionButtons = [];
  }

  create() {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.7).setOrigin(0);

    this.add.rectangle(cx, cy, PANEL_W, PANEL_H, COLORS.panel)
      .setStrokeStyle(2, COLORS.gold);

    if (this.config.title) {
      this.add.text(cx, cy - PANEL_H / 2 + 28, this.config.title, {
        fontFamily: 'serif', fontSize: '24px', color: '#f5c14e', fontStyle: 'bold',
      }).setOrigin(0.5);
    }

    if (this.config.subtitle) {
      this.add.text(cx, cy - PANEL_H / 2 + 58, this.config.subtitle, {
        fontFamily: 'serif', fontStyle: 'italic', fontSize: '14px', color: '#9b8a6a',
      }).setOrigin(0.5);
    }

    const question = this.config.question || QuizSystem.draw(this.config.filter);
    if (!question) {
      this.add.text(cx, cy, 'No questions available.', {
        fontFamily: 'serif', fontSize: '20px', color: '#f5e9c8',
      }).setOrigin(0.5);
      this.add.text(cx, cy + 36, 'Click anywhere or press any key to continue.', {
        fontFamily: 'sans-serif', fontSize: '12px', color: '#7a6f5a',
      }).setOrigin(0.5);
      // Allow either keyboard or pointer to dismiss (touch / mouse-only users
      // were stuck on this branch otherwise).
      let dismissed = false;
      const dismiss = () => {
        if (dismissed) return;
        dismissed = true;
        this.resolveAndExit({ correct: true, exhausted: true });
      };
      this.input.keyboard.once('keydown', dismiss);
      this.input.once('pointerdown', dismiss);
      return;
    }
    this.question = question;

    this.add.text(cx, cy - 100, question.question, {
      fontFamily: 'serif', fontSize: '20px', color: '#f5e9c8', align: 'center',
      wordWrap: { width: PANEL_W - 60 },
    }).setOrigin(0.5);

    this.optionButtons = [];
    const startY = cy - 20;
    question.options.forEach((opt, i) => {
      this.makeOption(cx, startY + i * (OPTION_H + 10), `${'ABCD'[i]}.  ${opt}`, i);
    });

    this.add.text(cx, cy + PANEL_H / 2 - 26, 'Click an answer or press 1, 2, 3, or 4', {
      fontFamily: 'sans-serif', fontSize: '12px', color: '#7a6f5a',
    }).setOrigin(0.5);

    this.input.keyboard.on('keydown-ONE', () => this.choose(0));
    this.input.keyboard.on('keydown-TWO', () => this.choose(1));
    this.input.keyboard.on('keydown-THREE', () => this.choose(2));
    this.input.keyboard.on('keydown-FOUR', () => this.choose(3));
  }

  makeOption(x, y, label, index) {
    const bg = this.add.rectangle(x, y, OPTION_W, OPTION_H, COLORS.bg)
      .setStrokeStyle(1, COLORS.goldDark)
      .setInteractive({ useHandCursor: true });
    const text = this.add.text(x - OPTION_W / 2 + 16, y, label, {
      fontFamily: 'serif', fontSize: '17px', color: '#f5e9c8',
    }).setOrigin(0, 0.5);

    bg.on('pointerover', () => { if (!this.locked) { SFX.uiHover(); bg.setFillStyle(COLORS.panel); } });
    bg.on('pointerout', () => { if (!this.locked) bg.setFillStyle(COLORS.bg); });
    bg.on('pointerdown', () => this.choose(index));

    this.optionButtons.push({ bg, text, index });
  }

  choose(index) {
    if (this.locked || !this.question) return;
    this.locked = true;

    const correct = index === this.question.answerIndex;
    const correctBtn = this.optionButtons[this.question.answerIndex];
    correctBtn.bg.setFillStyle(0x2d5a36);
    correctBtn.bg.setStrokeStyle(2, 0x6cd06b);

    if (!correct) {
      const wrongBtn = this.optionButtons[index];
      wrongBtn.bg.setFillStyle(0x5a1a1a);
      wrongBtn.bg.setStrokeStyle(2, 0xff6b6b);
    }

    if (correct) SFX.quizCorrect(); else SFX.quizWrong();

    SaveSystem.markQuizSeen(this.question.id, correct);

    this.cameras.main.flash(180, correct ? 60 : 200, correct ? 200 : 40, correct ? 90 : 40, false);

    this.time.delayedCall(REVEAL_DELAY_MS, () => {
      this.resolveAndExit({ correct, question: this.question });
    });
  }

  resolveAndExit(result) {
    const { resolve, parentSceneKey } = this.config;
    this.scene.stop();
    if (parentSceneKey) this.scene.resume(parentSceneKey);
    if (resolve) resolve(result);
  }
}
