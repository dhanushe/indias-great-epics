import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, COLORS, SCENE_KEYS } from '../../config/constants.js';
import QuizOverlay from '../overlays/QuizOverlay.js';
import DialogBox from '../../ui/DialogBox.js';
import Ravana from '../../entities/Ravana.js';
import { SaveSystem } from '../../systems/SaveSystem.js';
import SFX from '../../systems/SoundSystem.js';

const PLAYER_SPEED = 200;
const PLAYER_MAX_HP = 100;
const FIRE_INTERVAL_MS = 380;
const ARROW_SPEED = 480;
const ARROW_LIFETIME_MS = 1500;
const ARROW_DAMAGE_ASURA = 2;
const ARROW_DAMAGE_RAVANA = 1;
const ASURA_SPAWN_INTERVAL_MS = 2400;
const ASURA_HP = 4;
const ASURA_SPEED = 75;
const ASURA_DAMAGE = 8;
const PLAYER_INVULN_MS = 700;
const MAX_ASURAS_ON_SCREEN = 8;
const SANJIVANI_HP = 25;
const SANJIVANI_INTERVAL_MS = 9000;
const MAX_SANJIVANI = 3;

export default class WarScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.WAR);
  }

  create() {
    SaveSystem.setPhase(3);
    this.cameras.main.fadeIn(420, 0, 0, 0);

    SFX.musicWar();
    this.events.once('shutdown', () => SFX.musicStop());

    this.drawBackdrop();

    this.physics.world.setBounds(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.player = this.physics.add.sprite(GAME_WIDTH / 2, GAME_HEIGHT - 140, 'rama-placeholder');
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(26, 26).setOffset(3, 3);
    this.playerHp = PLAYER_MAX_HP;
    this.invulnUntil = 0;

    this.arrows = this.physics.add.group();
    this.asuras = this.physics.add.group();
    this.herbs = this.physics.add.group();

    this.ravana = new Ravana(this, GAME_WIDTH / 2, 170);

    this.physics.add.overlap(this.arrows, this.asuras, this.onArrowHitAsura, null, this);
    // Arrow→Ravana hits are checked manually in update() — physics.add.overlap with
    // a staticSprite body becomes unreliable after the first callback fires in Phaser 3.
    this.physics.add.overlap(this.player, this.asuras, this.onPlayerTouchedAsura, null, this);
    this.physics.add.overlap(this.player, this.herbs, this.onPickupHerb, null, this);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });
    // Guard against ESC stranding the QuizOverlay launched during a head-cut.
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.quizActive || this.scene.isActive(SCENE_KEYS.QUIZ_OVERLAY)) return;
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });
    this.input.keyboard.on('keydown-R', () => {
      if (this.gameOver) this.scene.restart();
    });

    this.dialog = new DialogBox(this);
    this.buildHud();

    this.lastFireTime = 0;
    this.lastSpawnTime = 0;
    this.lastHerbTime = -SANJIVANI_INTERVAL_MS;
    this.gameOver = false;
    this.victory = false;
    this.quizActive = false;
    this.introActive = true; // blocks update until intro dialog dismissed

    this.showIntroDialog();
  }

  drawBackdrop() {
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x2a0a18, 0x2a0a18, 0x4a1a18, 0x4a1a18, 1);
    bg.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    for (let i = 0; i < 60; i += 1) {
      const x = Math.random() * GAME_WIDTH;
      const y = Math.random() * GAME_HEIGHT;
      const size = Math.random() * 1.5 + 0.5;
      this.add.circle(x, y, size, 0xf5c14e, 0.4 + Math.random() * 0.3);
    }

    const ground = this.add.graphics();
    ground.fillStyle(0x1a0a08, 1);
    ground.fillRect(0, GAME_HEIGHT - 60, GAME_WIDTH, 60);
    ground.fillStyle(0x4a2418, 0.6);
    for (let i = 0; i < 14; i += 1) {
      ground.fillRect(Math.random() * GAME_WIDTH, GAME_HEIGHT - 60 + Math.random() * 50, 14, 4);
    }
  }

  buildHud() {
    this.hpBarBg = this.add.rectangle(120, 30, 220, 14, 0x000000).setStrokeStyle(1, 0xffffff).setScrollFactor(0).setDepth(100);
    this.hpBarFill = this.add.rectangle(11, 30, 218, 12, 0x6cd06b).setOrigin(0, 0.5).setScrollFactor(0).setDepth(100);
    this.hpLabel = this.add.text(238, 30, '', {
      fontFamily: 'sans-serif', fontSize: '13px', color: '#f5e9c8',
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(100);

    this.headLabel = this.add.text(GAME_WIDTH - 16, 18, '', {
      fontFamily: 'serif', fontSize: '14px', color: '#f5c14e',
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(100);

    this.helpText = this.add.text(8, GAME_HEIGHT - 22,
      'WASD/arrows: move    Rama auto-fires    ESC: menu', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#9b8a6a',
    }).setScrollFactor(0).setDepth(100);

    this.updateHud();
  }

  updateHud() {
    const pct = this.playerHp / PLAYER_MAX_HP;
    this.hpBarFill.width = 218 * pct;
    if (pct > 0.5) this.hpBarFill.fillColor = 0x6cd06b;
    else if (pct > 0.25) this.hpBarFill.fillColor = 0xf5c14e;
    else this.hpBarFill.fillColor = 0xff5555;
    this.hpLabel.setText(`Rama  ${this.playerHp} / ${PLAYER_MAX_HP}`);
    if (this.ravana) {
      this.headLabel.setText(`Heads remaining: ${this.ravana.remainingCount()} / 10`);
    }
  }

  showIntroDialog() {
    this.physics.pause();
    this.dialog.show(
      'Lakshmana: Brother, Ravana\'s ten heads grow back when cut. Only correct answers can keep them down for good.',
      { speaker: 'Lakshmana', hint: 'click or press SPACE to charge!' }
    );

    const dismiss = () => {
      if (!this.introActive) return;
      this.introActive = false;
      this.dialog.hide();
      this.physics.resume();
      // Reset fire/spawn timers so nothing triggers instantly on resume.
      this.lastFireTime = this.time.now;
      this.lastSpawnTime = this.time.now;
      this.input.off('pointerdown', dismiss);
      this.input.keyboard.off('keydown-SPACE', dismiss);
      this.input.keyboard.off('keydown-ENTER', dismiss);
    };

    this.input.on('pointerdown', dismiss);
    this.input.keyboard.on('keydown-SPACE', dismiss);
    this.input.keyboard.on('keydown-ENTER', dismiss);
  }

  update(time) {
    if (this.gameOver || this.quizActive || this.introActive) {
      this.player.body.setVelocity(0, 0);
      return;
    }

    this.updatePlayerMovement();

    if (time - this.lastFireTime > FIRE_INTERVAL_MS) {
      this.fireArrow();
      this.lastFireTime = time;
    }

    if (time - this.lastSpawnTime > ASURA_SPAWN_INTERVAL_MS && this.asuras.countActive(true) < MAX_ASURAS_ON_SCREEN) {
      this.spawnAsura();
      this.lastSpawnTime = time;
    }

    if (time - this.lastHerbTime > SANJIVANI_INTERVAL_MS && this.herbs.countActive(true) < MAX_SANJIVANI) {
      this.spawnHerb();
      this.lastHerbTime = time;
    }

    this.checkArrowHitsRavana();

    this.asuras.children.iterate((asura) => {
      if (!asura || !asura.active) return;
      // Respect knockback: skip the chase rewrite while the asura is stunned.
      const stunUntil = asura.getData('stunUntil') || 0;
      if (time < stunUntil) return;
      const dx = this.player.x - asura.x;
      const dy = this.player.y - asura.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0) {
        asura.body.setVelocity((dx / dist) * ASURA_SPEED, (dy / dist) * ASURA_SPEED);
      }
    });

    this.updateHud();
  }

  updatePlayerMovement() {
    const body = this.player.body;
    body.setVelocity(0);
    const left = this.cursors.left.isDown || this.wasd.left.isDown;
    const right = this.cursors.right.isDown || this.wasd.right.isDown;
    const up = this.cursors.up.isDown || this.wasd.up.isDown;
    const down = this.cursors.down.isDown || this.wasd.down.isDown;
    if (left) body.setVelocityX(-PLAYER_SPEED);
    else if (right) body.setVelocityX(PLAYER_SPEED);
    if (up) body.setVelocityY(-PLAYER_SPEED);
    else if (down) body.setVelocityY(PLAYER_SPEED);
    body.velocity.normalize().scale(PLAYER_SPEED);
  }

  fireArrow() {
    const target = this.findNearestTarget();
    if (!target) return;
    SFX.arrowFire();
    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y);
    const arrow = this.physics.add.sprite(this.player.x, this.player.y, 'arrow');
    arrow.setRotation(angle);
    arrow.body.setSize(14, 4);
    this.physics.velocityFromRotation(angle, ARROW_SPEED, arrow.body.velocity);
    this.arrows.add(arrow);
    this.time.delayedCall(ARROW_LIFETIME_MS, () => arrow.destroy());
  }

  findNearestTarget() {
    let best = null;
    let bestDist = Infinity;
    this.asuras.children.iterate((a) => {
      if (!a || !a.active) return;
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, a.x, a.y);
      if (d < bestDist) { bestDist = d; best = a; }
    });
    if (this.ravana && this.ravana.isVulnerable()) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.ravana.sprite.x, this.ravana.sprite.y);
      if (d < bestDist) { bestDist = d; best = this.ravana.sprite; }
    }
    return best;
  }

  spawnAsura() {
    const edge = Math.floor(Math.random() * 4);
    let x; let y;
    if (edge === 0) { x = Math.random() * GAME_WIDTH; y = -20; }
    else if (edge === 1) { x = GAME_WIDTH + 20; y = Math.random() * GAME_HEIGHT; }
    else if (edge === 2) { x = Math.random() * GAME_WIDTH; y = GAME_HEIGHT + 20; }
    else { x = -20; y = Math.random() * GAME_HEIGHT; }

    const asura = this.physics.add.sprite(x, y, 'asura');
    asura.setData('hp', ASURA_HP);
    asura.body.setSize(24, 24).setOffset(2, 2);
    this.asuras.add(asura);
  }

  onArrowHitAsura(arrow, asura) {
    arrow.destroy();
    const newHp = (asura.getData('hp') || ASURA_HP) - ARROW_DAMAGE_ASURA;
    if (newHp <= 0) {
      SFX.asuraDeath();
      this.cameras.main.shake(60, 0.0015);
      const burst = this.add.circle(asura.x, asura.y, 4, 0xf5c14e, 0.85);
      this.tweens.add({ targets: burst, radius: 22, alpha: 0, duration: 280, onComplete: () => burst.destroy() });
      asura.destroy();
    } else {
      SFX.arrowHit();
      asura.setData('hp', newHp);
      asura.setTintFill(0xffffff);
      this.time.delayedCall(60, () => asura && asura.active && asura.clearTint());
    }
  }

  // Manual AABB check called every update — bypasses static-body overlap quirks.
  // Collects hits first, then destroys after iteration so we don't mutate the
  // group while iterating (Phaser 3.80 Group.iterate skips entries on splice).
  checkArrowHitsRavana() {
    if (!this.ravana || !this.ravana.isVulnerable() || this.quizActive) return;
    const rx = this.ravana.sprite.x;
    const ry = this.ravana.sprite.y;
    const hw = 40;
    const hh = 44;
    const hits = [];
    this.arrows.children.iterate((arrow) => {
      if (!arrow || !arrow.active) return;
      if (Math.abs(arrow.x - rx) < hw && Math.abs(arrow.y - ry) < hh) {
        hits.push(arrow);
      }
    });
    for (const arrow of hits) {
      arrow.destroy();
      SFX.arrowHit();
      this.ravana.takeDamage(ARROW_DAMAGE_RAVANA, (cutHead) => this.onHeadCut(cutHead));
      // Once the quiz overlay is up, stop applying further damage this tick —
      // the scene is about to pause and we don't want extra cuts queued.
      if (this.quizActive) break;
    }
  }

  spawnHerb() {
    const margin = 90;
    const x = margin + Math.random() * (GAME_WIDTH - margin * 2);
    const y = 260 + Math.random() * (GAME_HEIGHT - 360);
    const herb = this.physics.add.sprite(x, y, 'sanjivani').setDepth(8);
    herb.body.setSize(22, 22);
    this.herbs.add(herb);
    herb.setAlpha(0).setScale(0.4);
    this.tweens.add({ targets: herb, alpha: 1, scale: 1, duration: 450, ease: 'Back.out' });
    this.tweens.add({
      targets: herb, scale: { from: 0.88, to: 1.12 },
      yoyo: true, repeat: -1, duration: 700, ease: 'Sine.inOut',
    });
    const label = this.add.text(x, y - 20, 'Sanjivani', {
      fontFamily: 'serif', fontSize: '10px', color: '#6cd06b',
    }).setOrigin(0.5).setDepth(9).setAlpha(0.85);
    herb.setData('label', label);
  }

  onPickupHerb(_player, herb) {
    const label = herb.getData('label');
    if (label) label.destroy();
    herb.destroy();
    const healed = Math.min(SANJIVANI_HP, PLAYER_MAX_HP - this.playerHp);
    this.playerHp = Math.min(PLAYER_MAX_HP, this.playerHp + SANJIVANI_HP);
    this.updateHud();
    SFX.reachSita();
    const txt = this.add.text(this.player.x, this.player.y - 24, `+${healed} HP`, {
      fontFamily: 'serif', fontSize: '20px', color: '#6cd06b', fontStyle: 'bold',
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(300);
    this.tweens.add({
      targets: txt, y: this.player.y - 80, alpha: 0,
      duration: 1200, ease: 'Sine.out',
      onComplete: () => txt.destroy(),
    });
  }

  async onHeadCut(head) {
    if (this.victory || this.quizActive) return;
    this.quizActive = true;
    SFX.ravanaHeadCut();
    this.cameras.main.flash(180, 200, 60, 60);

    // QuizOverlay.show() pauses the whole scene; no need to also pause physics
    // separately (doing both can leave physics state inconsistent).
    const headsLeft = this.ravana.remainingCount();
    const result = await QuizOverlay.show(this, {
      title: `A wild ${headsLeft === 1 ? 'final ' : ''}head of Ravana falls!`,
      subtitle: 'Answer correctly to keep the head down. A wrong answer lets it grow back in 8 seconds.',
      filter: { phase: 3 },
    });

    this.ravana.resolveQuiz(head, result && result.correct);

    this.quizActive = false;
    this.updateHud();

    if (this.ravana.isFinished()) {
      this.handleVictory();
    }
  }

  onPlayerTouchedAsura(_player, asura) {
    if (this.time.now < this.invulnUntil) return;
    this.invulnUntil = this.time.now + PLAYER_INVULN_MS;
    this.playerHp = Math.max(0, this.playerHp - ASURA_DAMAGE);

    // Set a stun window so the per-frame chase rewrite respects the knockback.
    asura.body.setVelocity((asura.x - this.player.x) * 4, (asura.y - this.player.y) * 4);
    asura.setData('stunUntil', this.time.now + 250);
    SFX.playerHit();
    this.player.setTintFill(0xff5555);
    this.cameras.main.shake(80, 0.004);
    this.time.delayedCall(160, () => this.player && this.player.clearTint());

    this.updateHud();
    if (this.playerHp <= 0) this.handleDefeat();
  }

  async handleVictory() {
    if (this.victory) return;
    this.victory = true;
    this.gameOver = true;
    this.physics.pause();
    SaveSystem.setPhase(4);

    SFX.warVictory();
    this.cameras.main.flash(500, 245, 200, 80);
    this.cameras.main.fadeOut(900, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENE_KEYS.INTERSTITIAL, {
        completedTitle: 'Ravana Falls',
        completedSubtitle: 'All ten heads of Ravana lie still. Sita is rescued, Lakshmana lives, and the war is won.',
        nextLabel: 'EPILOGUE',
        nextTitle: 'Rama Rajya',
        nextSubtitle: 'Rama returns to Ayodhya in triumph. The age of his just reign begins, and the people light lamps to celebrate.',
        buttonLabel: 'Return to Menu',
        nextSceneKey: SCENE_KEYS.MAIN_MENU,
      });
    });
  }

  handleDefeat() {
    if (this.gameOver) return;
    this.gameOver = true;
    this.physics.pause();
    SFX.musicStop();
    SFX.warDefeat();
    this.cameras.main.shake(280, 0.012);

    const overlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, 200, 0x000000, 0.85)
      .setScrollFactor(0).setDepth(500);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 30, 'Defeated.', {
      fontFamily: 'serif', fontSize: '36px', color: '#ff5555', fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(501);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 16, 'Press R to retry, or click to go to the menu.', {
      fontFamily: 'sans-serif', fontSize: '14px', color: '#f5e9c8',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(501);

    overlay.setInteractive();
    overlay.once('pointerdown', () => this.scene.start(SCENE_KEYS.MAIN_MENU));
  }
}
