import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, SCENE_KEYS } from '../../config/constants.js';
import enemies from '../../data/enemies.json';
import QuizOverlay from '../overlays/QuizOverlay.js';
import SFX from '../../systems/SoundSystem.js';

const PLAYER_MAX_HP = 50;
const ATTACK_DMG = 8;
const QUIZ_DMG_REGULAR = 14;
const QUIZ_DMG_BOSS = 10;
const FLEE_SUCCESS_RATE = 0.8;
const STEP_DELAY = 700;

export default class EncounterScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.ENCOUNTER);
  }

  static show(parentScene, config) {
    return new Promise((resolve) => {
      parentScene.scene.pause();
      parentScene.scene.launch(SCENE_KEYS.ENCOUNTER, {
        ...config,
        parentSceneKey: parentScene.scene.key,
        resolve,
      });
    });
  }

  init(data) {
    this.config = data || {};
    this.enemy = enemies[data.enemyKey] || enemies['rakshasa-patrol'];
  }

  create() {
    this.drawBackdrop();

    this.enemySprite = this.add.sprite(GAME_WIDTH * 0.72, GAME_HEIGHT * 0.32, this.enemy.sprite)
      .setScale(2.6);
    this.enemyNameText = this.add.text(GAME_WIDTH * 0.72, GAME_HEIGHT * 0.16, this.enemy.name, {
      fontFamily: 'serif', fontSize: '20px', color: this.enemy.isBoss ? '#ff8a3d' : '#ff8a8a',
      fontStyle: this.enemy.isBoss ? 'bold' : 'normal',
    }).setOrigin(0.5);
    this.enemyHp = new HpBar(this, GAME_WIDTH * 0.55, GAME_HEIGHT * 0.20, 240, 12, this.enemy.maxHp);

    this.playerSprite = this.add.sprite(GAME_WIDTH * 0.27, GAME_HEIGHT * 0.52, 'hanuman-placeholder')
      .setScale(2.6);
    this.add.text(GAME_WIDTH * 0.27, GAME_HEIGHT * 0.64, 'Hanuman', {
      fontFamily: 'serif', fontSize: '20px', color: '#ff8a3d',
    }).setOrigin(0.5);
    this.playerHp = new HpBar(this, GAME_WIDTH * 0.13, GAME_HEIGHT * 0.68, 240, 12, PLAYER_MAX_HP);

    const panelY = GAME_HEIGHT - 90;
    this.add.rectangle(GAME_WIDTH / 2, panelY, GAME_WIDTH - 16, 160, 0x1a1428)
      .setStrokeStyle(2, COLORS.gold);

    this.statusText = this.add.text(28, panelY - 64, '', {
      fontFamily: 'serif', fontSize: '17px', color: '#f5e9c8',
      wordWrap: { width: GAME_WIDTH - 56 }, lineSpacing: 4,
    });

    this.menuButtons = [];
    this.buildMenu();

    // Carry HP in from the overworld so each fight isn't a full reset.
    const startHp = (typeof this.config.startingPlayerHp === 'number')
      ? Math.max(1, Math.min(PLAYER_MAX_HP, this.config.startingPlayerHp))
      : PLAYER_MAX_HP;
    this.playerHpVal = startHp;
    this.playerHp.set(this.playerHpVal);
    this.enemyHpVal = this.enemy.maxHp;
    this.busy = true;
    this.ended = false;
    this.quizCorrectCount = 0;

    this.startBattle();
  }

  drawBackdrop() {
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x1a1428).setOrigin(0);

    const sky = this.add.graphics();
    sky.fillGradientStyle(0x2d1f3a, 0x2d1f3a, 0x4a2438, 0x4a2438, 1);
    sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT * 0.55);

    const ground = this.add.graphics();
    ground.fillGradientStyle(0x3a2418, 0x3a2418, 0x261208, 0x261208, 1);
    ground.fillRect(0, GAME_HEIGHT * 0.55, GAME_WIDTH, GAME_HEIGHT * 0.45);

    for (let i = 0; i < 5; i += 1) {
      const x = 110 + i * 195;
      this.add.rectangle(x, GAME_HEIGHT * 0.34, 4, 50, 0x4a2f1a);
      const flame = this.add.circle(x, GAME_HEIGHT * 0.30, 6, 0xff8a3d);
      this.tweens.add({
        targets: flame,
        scale: { from: 0.85, to: 1.15 },
        yoyo: true, repeat: -1, duration: 400 + i * 80, ease: 'Sine.inOut',
      });
    }
  }

  buildMenu() {
    const actions = [
      { label: 'Attack', key: 'attack', enabled: this.enemy.allowAttack !== false },
      { label: 'Quiz', key: 'quiz', enabled: true },
      { label: 'Flee', key: 'flee', enabled: this.enemy.allowFlee !== false },
    ];
    const menuY = GAME_HEIGHT - 56;
    const totalW = actions.length * 200 + (actions.length - 1) * 12;
    const startX = (GAME_WIDTH - totalW) / 2 + 100;

    actions.forEach((a, i) => {
      const x = startX + i * 212;
      const btn = this.makeMenuButton(x, menuY, a);
      this.menuButtons.push(btn);
    });

    this.input.keyboard.on('keydown-ONE', () => this.tryAction('attack'));
    this.input.keyboard.on('keydown-TWO', () => this.tryAction('quiz'));
    this.input.keyboard.on('keydown-THREE', () => this.tryAction('flee'));
  }

  makeMenuButton(x, y, action) {
    const w = 200;
    const h = 38;
    const stroke = action.enabled ? COLORS.goldDark : 0x4a4030;
    const labelColor = action.enabled ? '#f5e9c8' : '#5a5040';

    const bg = this.add.rectangle(x, y, w, h, COLORS.bg).setStrokeStyle(1, stroke);
    const text = this.add.text(x, y, action.label, {
      fontFamily: 'serif', fontSize: '18px', color: labelColor,
    }).setOrigin(0.5);

    if (action.enabled) {
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => { if (!this.busy) { SFX.uiHover(); bg.setFillStyle(COLORS.panel); } });
      bg.on('pointerout', () => bg.setFillStyle(COLORS.bg));
      bg.on('pointerdown', () => { SFX.uiClick(); this.tryAction(action.key); });
    }

    return { bg, text, action };
  }

  setMenuEnabled(on) {
    for (const btn of this.menuButtons) {
      if (!btn.action.enabled) continue;
      btn.bg.setAlpha(on ? 1 : 0.5);
      if (on) btn.bg.setInteractive({ useHandCursor: true });
      else btn.bg.disableInteractive();
    }
  }

  tryAction(key) {
    if (this.busy || this.ended) return;
    const action = this.menuButtons.find((b) => b.action.key === key);
    if (!action || !action.action.enabled) return;
    this.handleAction(key);
  }

  async startBattle() {
    const banner = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.4,
      `A wild ${this.enemy.name} appeared!`, {
      fontFamily: 'serif', fontSize: '32px', color: '#f5c14e', fontStyle: 'bold',
      backgroundColor: 'rgba(0,0,0,0.75)', padding: { x: 22, y: 12 }, align: 'center',
    }).setOrigin(0.5).setDepth(100);

    await this.wait(1100);
    banner.destroy();

    if (this.enemy.introLine) {
      await this.setStatusAndWait(`${this.enemy.name}: "${this.enemy.introLine}"`, 1500);
    }

    this.beginPlayerTurn();
  }

  beginPlayerTurn() {
    if (this.ended) return;
    this.busy = false;
    this.setStatus('What will Hanuman do?');
    this.setMenuEnabled(true);
  }

  async handleAction(key) {
    this.busy = true;
    this.setMenuEnabled(false);

    let enemyGetsTurn = true;

    if (key === 'attack') {
      await this.setStatusAndWait('Hanuman strikes!', 350);
      await this.dealDamageToEnemy(ATTACK_DMG);
    } else if (key === 'quiz') {
      const result = await QuizOverlay.show(this, {
        title: `Vs. ${this.enemy.name}`,
        subtitle: 'A correct answer deals big damage and gives you a free turn. Wrong answers let the enemy strike.',
        filter: { phase: 1 },
      });
      if (result.exhausted) {
        await this.setStatusAndWait('No more questions in the bank!', 700);
      } else if (result.correct) {
        const dmg = this.enemy.isBoss ? QUIZ_DMG_BOSS : QUIZ_DMG_REGULAR;
        this.quizCorrectCount += 1;
        await this.setStatusAndWait(`Correct! Hanuman lands a sharp blow for ${dmg}.`, 500);
        await this.dealDamageToEnemy(dmg);
        enemyGetsTurn = false;
      } else {
        const correctText = result.question.options[result.question.answerIndex];
        await this.setStatusAndWait(`Wrong! The answer was "${correctText}".`, 900);
      }
    } else if (key === 'flee') {
      if (Math.random() < FLEE_SUCCESS_RATE) {
        SFX.flee();
        await this.setStatusAndWait('Hanuman slips away into the alley.', 700);
        return this.endBattle({ result: 'flee' });
      }
      await this.setStatusAndWait('Hanuman fails to escape!', 700);
    }

    if (this.enemyHpVal <= 0) {
      return this.handleVictory();
    }

    if (enemyGetsTurn) {
      await this.enemyTurn();
      if (this.playerHpVal <= 0) return this.handleDefeat();
    }

    this.beginPlayerTurn();
  }

  async dealDamageToEnemy(amount) {
    SFX.attackHit();
    this.enemyHpVal = Math.max(0, this.enemyHpVal - amount);
    this.enemyHp.set(this.enemyHpVal);
    this.flashAndShake(this.enemySprite, 0xff5555);
    await this.wait(STEP_DELAY);
  }

  async dealDamageToPlayer(amount) {
    SFX.playerHit();
    this.playerHpVal = Math.max(0, this.playerHpVal - amount);
    this.playerHp.set(this.playerHpVal);
    this.flashAndShake(this.playerSprite, 0xff5555);
    await this.wait(STEP_DELAY);
  }

  async enemyTurn() {
    await this.setStatusAndWait(`${this.enemy.name} attacks!`, 400);
    await this.dealDamageToPlayer(this.enemy.attackDmg);
  }

  async handleVictory() {
    this.ended = true;
    SFX.battleVictory();
    await this.setStatusAndWait(this.enemy.defeatLine || `${this.enemy.name} is defeated!`, 1200);
    this.endBattle({ result: 'win' });
  }

  async handleDefeat() {
    this.ended = true;
    SFX.battleDefeat();
    await this.setStatusAndWait(this.enemy.victoryLine || `${this.enemy.name} stands triumphant.`, 1200);
    this.endBattle({ result: 'lose' });
  }

  endBattle(result) {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      const { resolve, parentSceneKey } = this.config;
      this.scene.stop();
      if (parentSceneKey) this.scene.resume(parentSceneKey);
      if (resolve) resolve({
        ...result,
        npcId: this.config.npcId,
        enemyKey: this.config.enemyKey,
        playerHpRemaining: this.playerHpVal,
      });
    };
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', finish);
    // Backstop: if the camera event never fires (scene torn down externally),
    // resolve the awaiter anyway so the parent doesn't hang forever.
    this.time.delayedCall(500, finish);
  }

  flashAndShake(sprite, color) {
    sprite.setTint(color);
    this.tweens.add({
      targets: sprite,
      x: sprite.x + 6,
      yoyo: true, duration: 60, repeat: 2,
      onComplete: () => sprite.clearTint(),
    });
  }

  setStatus(text) {
    this.statusText.setText(text);
  }

  async setStatusAndWait(text, ms) {
    this.setStatus(text);
    await this.wait(ms);
  }

  wait(ms) {
    return new Promise((resolve) => this.time.delayedCall(ms, resolve));
  }
}

class HpBar {
  constructor(scene, x, y, w, h, max) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.max = max;
    this.cur = max;

    this.bg = scene.add.rectangle(x, y, w, h, 0x000000).setOrigin(0).setStrokeStyle(1, 0xffffff, 0.8);
    this.fill = scene.add.rectangle(x + 1, y + 1, w - 2, h - 2, 0x6cd06b).setOrigin(0);
    this.label = scene.add.text(x + w + 8, y + h / 2, `${max} / ${max}`, {
      fontFamily: 'sans-serif', fontSize: '12px', color: '#f5e9c8',
    }).setOrigin(0, 0.5);
  }

  set(value) {
    this.cur = Math.max(0, Math.min(this.max, value));
    const pct = this.cur / this.max;
    this.scene.tweens.add({
      targets: this.fill,
      width: (this.w - 2) * pct,
      duration: 280,
      ease: 'Sine.out',
    });
    if (pct > 0.5) this.fill.fillColor = 0x6cd06b;
    else if (pct > 0.25) this.fill.fillColor = 0xf5c14e;
    else this.fill.fillColor = 0xff5555;
    this.label.setText(`${this.cur} / ${this.max}`);
  }
}
