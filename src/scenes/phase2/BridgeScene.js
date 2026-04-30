import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, SCENE_KEYS } from '../../config/constants.js';
import QuizOverlay from '../overlays/QuizOverlay.js';
import DialogBox from '../../ui/DialogBox.js';
import { SaveSystem } from '../../systems/SaveSystem.js';
import SFX from '../../systems/SoundSystem.js';

const TOTAL_ROCKS = 12;
const SUPPLY_SLOT_COUNT = 4;
const BRIDGE_Y = 400;
const BRIDGE_LEFT_X = 158;
const SLOT_SPACING = 56;
const SUPPLY_Y = 110;
const SUPPLY_LEFT_X = 280;
const SUPPLY_SLOT_GAP = 100;
const QUIZ_AT_COUNTS = new Set([3, 6, 9]);

export default class BridgeScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BRIDGE);
  }

  create() {
    SaveSystem.setPhase(2);
    this.cameras.main.fadeIn(420, 0, 0, 0);

    SFX.musicBridge();
    this.events.once('shutdown', () => SFX.musicStop());

    this.drawBackdrop();
    this.drawIslands();
    this.drawBridgeSlots();

    this.placedRocks = [];
    this.rocksPlaced = 0;
    this.completed = false;
    this.draggingActive = false;

    this.makeSupply();
    this.dialog = new DialogBox(this);
    this.buildHud();
    this.updateHud();

    this.input.on('dragstart', (_pointer, obj) => {
      if (!obj.getData || !obj.getData('isSupplyRock')) return;
      SFX.rockPickup();
      this.draggingActive = true;
      this.tweens.add({ targets: obj, scale: 1.18, duration: 110 });
      obj.setDepth(50);
    });

    this.input.on('drag', (_pointer, obj, dragX, dragY) => {
      if (!obj.getData || !obj.getData('isSupplyRock')) return;
      obj.x = dragX;
      obj.y = dragY;
      this.highlightDropHint(dragX, dragY);
    });

    this.input.on('dragend', (_pointer, obj) => {
      if (!obj.getData || !obj.getData('isSupplyRock')) return;
      this.clearDropHint();
      this.draggingActive = false;
      obj.setDepth(20);
      this.tweens.add({ targets: obj, scale: 1, duration: 110 });
      this.tryPlaceRock(obj);
    });

    // Guard against ESC stranding the QuizOverlay launched during a checkpoint.
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.scene.isActive(SCENE_KEYS.QUIZ_OVERLAY)) return;
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });

    this.showIntroDialog();
  }

  drawBackdrop() {
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x1a3a5a, 0x1a3a5a, 0x4a3a5a, 0x4a3a5a, 1);
    sky.fillRect(0, 0, GAME_WIDTH, 280);

    const ocean = this.add.graphics();
    ocean.fillGradientStyle(0x1d4e7a, 0x1d4e7a, 0x113050, 0x113050, 1);
    ocean.fillRect(0, 280, GAME_WIDTH, GAME_HEIGHT - 280);

    for (let i = 0; i < 6; i += 1) {
      const y = 320 + i * 50;
      const wave = this.add.graphics();
      wave.lineStyle(1, 0x3a7ab0, 0.5);
      for (let x = 0; x < GAME_WIDTH; x += 50) {
        wave.lineBetween(x, y, x + 28, y);
      }
      this.tweens.add({
        targets: wave, x: { from: -10, to: 10 }, yoyo: true, repeat: -1,
        duration: 2000 + i * 300, ease: 'Sine.inOut',
      });
    }

    this.add.text(GAME_WIDTH / 2, 32, 'The Setu Bridge', {
      fontFamily: 'serif', fontSize: '24px', color: '#f5c14e', fontStyle: 'bold',
    }).setOrigin(0.5);
  }

  drawIslands() {
    this.add.image(70, 380, 'mainland').setScale(1).setDepth(5);
    this.add.text(70, 510, 'Vanara army', {
      fontFamily: 'serif', fontSize: '12px', color: '#f5e9c8',
    }).setOrigin(0.5).setDepth(5);

    this.add.image(GAME_WIDTH - 70, 380, 'lanka-silhouette').setScale(1).setDepth(5);
    this.add.text(GAME_WIDTH - 70, 510, 'Lanka', {
      fontFamily: 'serif', fontSize: '12px', color: '#f5c14e',
    }).setOrigin(0.5).setDepth(5);
  }

  drawBridgeSlots() {
    this.slots = [];
    this.slotIndicators = [];
    for (let i = 0; i < TOTAL_ROCKS; i += 1) {
      const x = BRIDGE_LEFT_X + i * SLOT_SPACING;
      const y = BRIDGE_Y;
      const indicator = this.add.rectangle(x, y, 50, 32, 0x000000, 0)
        .setStrokeStyle(2, 0xf5c14e, 0.18);
      this.slots.push({ x, y, filled: false, index: i });
      this.slotIndicators.push(indicator);
    }

    for (const count of QUIZ_AT_COUNTS) {
      const idx = count - 1;
      if (idx < this.slots.length) {
        const s = this.slots[idx];
        this.add.text(s.x, s.y - 28, '?', {
          fontFamily: 'serif', fontSize: '18px', color: '#f5c14e',
        }).setOrigin(0.5);
      }
    }
  }

  makeSupply() {
    this.supply = [];
    for (let i = 0; i < SUPPLY_SLOT_COUNT; i += 1) {
      const x = SUPPLY_LEFT_X + i * SUPPLY_SLOT_GAP;
      this.spawnSupplyRock(x, SUPPLY_Y);
    }
  }

  spawnSupplyRock(x, y) {
    if (this.rocksPlaced + this.supply.length >= TOTAL_ROCKS) return;
    const rock = this.add.image(x, y, 'rock').setDepth(20);
    rock.setData('isSupplyRock', true);
    rock.setData('homeX', x);
    rock.setData('homeY', y);
    rock.setInteractive({ draggable: true, useHandCursor: true });
    this.input.setDraggable(rock);
    this.supply.push(rock);

    rock.setAlpha(0).setScale(0.6);
    this.tweens.add({ targets: rock, alpha: 1, scale: 1, duration: 280, ease: 'Back.out' });
  }

  highlightDropHint(x, y) {
    if (this.rocksPlaced >= TOTAL_ROCKS) return;
    const target = this.slots[this.rocksPlaced];
    const hovering = x > 130 && x < GAME_WIDTH - 130 && y > 320 && y < 480;
    this.slotIndicators[this.rocksPlaced].setStrokeStyle(2, hovering ? 0x6cd06b : 0xf5c14e, hovering ? 0.9 : 0.5);
  }

  clearDropHint() {
    if (this.rocksPlaced < this.slotIndicators.length) {
      this.slotIndicators[this.rocksPlaced].setStrokeStyle(2, 0xf5c14e, 0.18);
    }
  }

  tryPlaceRock(rock) {
    const inOcean = rock.x > 130 && rock.x < GAME_WIDTH - 130 && rock.y > 320 && rock.y < 480;
    if (!inOcean || this.rocksPlaced >= TOTAL_ROCKS) {
      this.tweens.add({
        targets: rock,
        x: rock.getData('homeX'),
        y: rock.getData('homeY'),
        duration: 250, ease: 'Sine.out',
      });
      return;
    }

    this.beginRockPlacement(rock);
    const idx = this.supply.indexOf(rock);
    if (idx >= 0) this.supply.splice(idx, 1);
  }

  // Reserves the next slot synchronously (incrementing rocksPlaced and marking
  // the slot filled) so a rapid second drop targets slot N+1, not the same
  // slot N. Save + HUD update also run synchronously so an ESC mid-tween
  // doesn't leave the in-memory rocksPlaced out of sync with disk. The tween
  // onComplete only handles refill, quiz checkpoint, and phase completion.
  beginRockPlacement(rock) {
    const slot = this.slots[this.rocksPlaced];
    this.rocksPlaced += 1;
    slot.filled = true;
    rock.setData('isSupplyRock', false);
    rock.disableInteractive();

    SFX.rockPlace();
    SaveSystem.save({ ...SaveSystem.load(), phase2: { segmentsCompleted: this.rocksPlaced } });
    this.updateHud();
    this.cameras.main.shake(80, 0.0025);

    this.tweens.add({
      targets: rock,
      x: slot.x, y: slot.y,
      duration: 280, ease: 'Sine.out',
      onComplete: () => {
        this.placedRocks.push(rock);
        this.afterRockPlaced();
      },
    });
  }

  afterRockPlaced() {
    if (this.rocksPlaced >= TOTAL_ROCKS) {
      this.completePhase();
      return;
    }

    if (this.supply.length < SUPPLY_SLOT_COUNT && this.rocksPlaced + this.supply.length < TOTAL_ROCKS) {
      const occupied = new Set(this.supply.map((r) => r.getData('homeX')));
      for (let i = 0; i < SUPPLY_SLOT_COUNT; i += 1) {
        const x = SUPPLY_LEFT_X + i * SUPPLY_SLOT_GAP;
        if (!occupied.has(x)) {
          this.spawnSupplyRock(x, SUPPLY_Y);
          break;
        }
      }
    }

    if (QUIZ_AT_COUNTS.has(this.rocksPlaced)) {
      this.runQuizCheckpoint();
    }
  }

  async runQuizCheckpoint() {
    const result = await QuizOverlay.show(this, {
      title: 'A Vanara Calls Out a Question!',
      subtitle: 'Show your knowledge of the Ramayana to the watching army.',
      filter: { phase: 2 },
    });

    if (result && result.correct) {
      await this.dialog.show('The vanaras cheer! Keep building.', {
        speaker: 'Nala', hint: 'click to continue',
      });
      this.input.once('pointerdown', () => this.dialog.hide());
    } else if (result) {
      const correctText = result.question
        ? `The answer was "${result.question.options[result.question.answerIndex]}".`
        : '';
      await this.dialog.show(`The vanaras shake their heads. ${correctText} Keep building.`, {
        speaker: 'Nala', hint: 'click to continue',
      });
      this.input.once('pointerdown', () => this.dialog.hide());
    }
  }

  buildHud() {
    this.hudText = this.add.text(GAME_WIDTH / 2, 70, '', {
      fontFamily: 'serif', fontSize: '15px', color: '#f5e9c8',
      backgroundColor: 'rgba(0,0,0,0.45)', padding: { x: 10, y: 4 },
    }).setOrigin(0.5);

    this.add.text(8, GAME_HEIGHT - 22, 'Drag rocks from the top onto the ocean. ESC: menu', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#9b8a6a',
    });
  }

  updateHud() {
    this.hudText.setText(`Rocks placed:  ${this.rocksPlaced}  /  ${TOTAL_ROCKS}`);
  }

  async showIntroDialog() {
    // Await the typewriter completing before binding the dismiss listener;
    // otherwise the very first click (e.g. grabbing a rock) hides the intro
    // mid-sentence.
    await this.dialog.show(
      'Nala: Drag the rocks onto the ocean. The bridge has to reach Lanka. Every few stones, a vanara will quiz you on the Ramayana.',
      { speaker: 'Nala (Vanara Architect)', hint: 'click to begin' }
    );
    this.input.once('pointerdown', () => this.dialog.hide());
  }

  async completePhase() {
    if (this.completed) return;
    this.completed = true;
    SFX.bridgeComplete();

    for (const r of this.supply) r.destroy();
    this.supply = [];

    await this.dialog.show(
      'The bridge is complete! The vanara army surges across the Setu toward Lanka. The war begins.',
      { speaker: 'Narrator', charsPerSec: 36 }
    );
    this.input.once('pointerdown', () => {
      this.dialog.hide();
      SaveSystem.setPhase(3);
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start(SCENE_KEYS.INTERSTITIAL, {
          completedTitle: 'Stage 2 Complete',
          completedSubtitle: 'The Setu bridge spans the ocean. The vanara army roars across the stones, and Lanka comes into view.',
          nextLabel: 'NEXT STAGE',
          nextTitle: 'Phase 3: The War for Lanka',
          nextSubtitle: 'Asuras swarm the battlefield. Ravana stands with his ten heads. Rama auto-fires arrows. You just move around and answer questions.',
          buttonLabel: 'Begin Stage 3 →',
          nextSceneKey: SCENE_KEYS.WAR,
        });
      });
    });
  }
}
