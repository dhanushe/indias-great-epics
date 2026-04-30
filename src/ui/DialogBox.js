import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS } from '../config/constants.js';
import SFX from '../systems/SoundSystem.js';

const BOX_HEIGHT = 96;
const SIDE_MARGIN = 16;
const BOTTOM_MARGIN = 16;
const DEFAULT_CHARS_PER_SEC = 45;

export default class DialogBox extends Phaser.GameObjects.Container {
  constructor(scene) {
    super(scene, 0, 0);
    scene.add.existing(this);
    this.setScrollFactor(0).setDepth(900);

    const w = GAME_WIDTH - SIDE_MARGIN * 2;
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT - BOTTOM_MARGIN - BOX_HEIGHT / 2;

    this.bg = scene.add.rectangle(cx, cy, w, BOX_HEIGHT, COLORS.panel, 0.92)
      .setStrokeStyle(2, COLORS.gold);

    this.speakerLabel = scene.add.text(SIDE_MARGIN + 14, cy - BOX_HEIGHT / 2 - 6, '', {
      fontFamily: 'serif', fontSize: '13px', color: '#f5c14e', fontStyle: 'bold',
      backgroundColor: '#1a1428', padding: { x: 6, y: 2 },
    });

    this.text = scene.add.text(SIDE_MARGIN + 14, cy - BOX_HEIGHT / 2 + 12, '', {
      fontFamily: 'serif', fontSize: '15px', color: '#f5e9c8',
      wordWrap: { width: w - 28 }, lineSpacing: 4,
    });

    this.hint = scene.add.text(GAME_WIDTH - SIDE_MARGIN - 14, cy + BOX_HEIGHT / 2 - 14, '', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#7a6f5a',
    }).setOrigin(1, 0.5);

    this.add([this.bg, this.speakerLabel, this.text, this.hint]);
    this.setVisible(false);

    this.timer = null;
    this.fullText = '';
    this.charIndex = 0;
    this.busy = false;
  }

  show(message, opts = {}) {
    const speaker = opts.speaker || '';
    const charsPerSec = opts.charsPerSec || DEFAULT_CHARS_PER_SEC;

    this.setVisible(true);
    this.speakerLabel.setText(speaker);
    this.speakerLabel.setVisible(Boolean(speaker));
    this.hint.setText(opts.hint || '');
    this.fullText = message;
    this.charIndex = 0;
    this.text.setText('');
    this.busy = true;

    if (this.timer) this.timer.remove();
    // Resolve any pending Promise before starting a new one — otherwise a
    // caller awaiting the previous show() would hang forever.
    this._resolvePending();

    return new Promise((resolve) => {
      this.pendingResolve = resolve;
      this.timer = this.scene.time.addEvent({
        delay: 1000 / charsPerSec,
        loop: true,
        callback: () => {
          this.charIndex += 1;
          if (this.charIndex % 4 === 0) SFX.dialogTick();
          this.text.setText(this.fullText.substring(0, this.charIndex));
          if (this.charIndex >= this.fullText.length) {
            this.timer.remove();
            this.timer = null;
            this.busy = false;
            this._resolvePending();
          }
        },
      });
    });
  }

  skipOrHide() {
    if (this.busy && this.timer) {
      this.timer.remove();
      this.timer = null;
      this.charIndex = this.fullText.length;
      this.text.setText(this.fullText);
      this.busy = false;
      this._resolvePending();
      return 'completed';
    }
    this.hide();
    return 'hidden';
  }

  hide() {
    if (this.timer) {
      this.timer.remove();
      this.timer = null;
    }
    this.busy = false;
    this._resolvePending();
    this.setVisible(false);
  }

  _resolvePending() {
    if (this.pendingResolve) {
      const r = this.pendingResolve;
      this.pendingResolve = null;
      r();
    }
  }
}
