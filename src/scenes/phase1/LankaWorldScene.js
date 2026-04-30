import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  COLORS,
  SCENE_KEYS,
  TILE_SIZE,
  TILESET_KEY,
  PLAYER_SPEED,
  BLOCKING_TILES,
} from '../../config/constants.js';
import { buildLankaMap } from '../../data/lankaMap.js';
import NPC from '../../entities/NPC.js';
import DialogBox from '../../ui/DialogBox.js';
import EncounterScene from './EncounterScene.js';
import QuizOverlay from '../overlays/QuizOverlay.js';
import { SaveSystem } from '../../systems/SaveSystem.js';
import SFX from '../../systems/SoundSystem.js';

const SPOTTED_FREEZE_MS = 350;
// Mirrors PLAYER_MAX_HP in EncounterScene — Hanuman's HP persists across
// encounters so each fight chips away rather than fully resetting.
const HANUMAN_MAX_HP = 50;

export default class LankaWorldScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.LANKA_WORLD);
  }

  create() {
    SaveSystem.setPhase(1);

    SFX.musicLanka();
    this.events.once('shutdown', () => SFX.musicStop());

    this.hanumanHp = HANUMAN_MAX_HP;

    const map = buildLankaMap();
    this.mapData = map;

    const tilemap = this.make.tilemap({
      data: map.tiles,
      tileWidth: TILE_SIZE,
      tileHeight: TILE_SIZE,
    });
    const tileset = tilemap.addTilesetImage(TILESET_KEY, TILESET_KEY, TILE_SIZE, TILE_SIZE, 0, 0, 1);
    const layer = tilemap.createLayer(0, tileset, 0, 0);
    layer.setCollision(BLOCKING_TILES);
    this.tileLayer = layer;

    const worldW = map.width * TILE_SIZE;
    const worldH = map.height * TILE_SIZE;
    this.physics.world.setBounds(0, 0, worldW, worldH);

    this.player = this.physics.add.sprite(
      map.spawn.tileX * TILE_SIZE,
      map.spawn.tileY * TILE_SIZE,
      'hanuman-placeholder'
    );
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(24, 24).setOffset(4, 4);
    this.physics.add.collider(this.player, layer);

    this.sita = this.physics.add.staticSprite(
      map.sita.tileX * TILE_SIZE,
      map.sita.tileY * TILE_SIZE,
      'sita-placeholder'
    );
    this.sita.body.setSize(28, 28).setOffset(2, 2);
    this.add.text(this.sita.x, this.sita.y - 22, 'Sita', {
      fontFamily: 'serif', fontSize: '12px', color: '#f2d27a',
    }).setOrigin(0.5);

    const saveState = SaveSystem.load();
    const defeated = new Set(saveState.phase1.defeatedNpcs);

    this.npcs = map.npcs
      .filter((cfg) => !defeated.has(cfg.id))
      .map((cfg) => {
        const npc = new NPC(this, cfg);
        this.physics.add.collider(npc, layer);
        return npc;
      });
    this.physics.add.collider(this.player, this.npcs);

    this.triggers = [];
    for (const t of (map.triggers || [])) {
      if (defeated.has(t.id)) continue;
      this.spawnTrigger(t);
    }

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });
    // Guard against ESC stranding launched overlays (EncounterScene, QuizOverlay)
    // — those would keep running with stale resolve callbacks if the parent
    // restarts mid-flight.
    this.input.keyboard.on('keydown-ESC', () => {
      if (this.encounterActive) return;
      this.scene.start(SCENE_KEYS.MAIN_MENU);
    });
    this.input.keyboard.on('keydown-B', () => this.debugQuiz());

    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.cameras.main.setBackgroundColor(COLORS.bg);

    this.dialog = new DialogBox(this);
    this.buildHud();

    this.spottedFreezeUntil = 0;
    this.encounterActive = false;

    this.physics.add.overlap(this.player, this.sita, () => this.onReachSita());
    this.reachedSita = saveState.phase1.reachedSita;
    if (this.reachedSita) this.markSitaFound();
  }

  spawnTrigger(t) {
    const sprite = this.add.sprite(t.tileX * TILE_SIZE, t.tileY * TILE_SIZE, t.sprite)
      .setScale(1.1)
      .setDepth(2);
    this.add.text(sprite.x, sprite.y - 22, t.id === 'boss-lankini' ? 'Lankini' : '', {
      fontFamily: 'serif', fontSize: '11px', color: '#f5c14e',
    }).setOrigin(0.5).setDepth(2);

    const zone = this.add.zone(
      (t.zoneTileX + t.zoneTileW / 2) * TILE_SIZE,
      (t.zoneTileY + t.zoneTileH / 2) * TILE_SIZE,
      t.zoneTileW * TILE_SIZE,
      t.zoneTileH * TILE_SIZE,
    );
    this.physics.add.existing(zone, true);

    const data = { id: t.id, enemyKey: t.enemyKey, sprite, zone, fired: false };
    this.physics.add.overlap(this.player, zone, () => {
      if (data.fired || this.encounterActive) return;
      data.fired = true;
      this.handleTriggerEncounter(data);
    });
    this.triggers.push(data);
  }

  buildHud() {
    this.banner = this.add.text(GAME_WIDTH / 2, 12, 'Lanka: sneak past the guards and find Sita', {
      fontFamily: 'serif', fontSize: '14px', color: '#f5e9c8',
      backgroundColor: 'rgba(0,0,0,0.45)', padding: { x: 8, y: 4 },
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(1000);

    this.hpBarBg = this.add.rectangle(8, 38, 200, 14, 0x000000)
      .setOrigin(0, 0).setStrokeStyle(1, 0xffffff).setScrollFactor(0).setDepth(1000);
    this.hpBarFill = this.add.rectangle(9, 39, 198, 12, 0x6cd06b)
      .setOrigin(0, 0).setScrollFactor(0).setDepth(1000);
    this.hpLabel = this.add.text(214, 45, '', {
      fontFamily: 'sans-serif', fontSize: '12px', color: '#f5e9c8',
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(1000);
    this.updateHpHud();

    this.help = this.add.text(8, GAME_HEIGHT - 22,
      'WASD/arrows: move    ESC: menu    B: practice quiz', {
      fontFamily: 'sans-serif', fontSize: '11px', color: '#9b8a6a',
    }).setScrollFactor(0).setDepth(1000);
  }

  updateHpHud() {
    if (!this.hpBarFill) return;
    const pct = Math.max(0, this.hanumanHp / HANUMAN_MAX_HP);
    this.hpBarFill.width = 198 * pct;
    if (pct > 0.5) this.hpBarFill.fillColor = 0x6cd06b;
    else if (pct > 0.25) this.hpBarFill.fillColor = 0xf5c14e;
    else this.hpBarFill.fillColor = 0xff5555;
    this.hpLabel.setText(`Hanuman  ${this.hanumanHp} / ${HANUMAN_MAX_HP}`);
  }

  update(time) {
    if (this.encounterActive) {
      this.player.body.setVelocity(0, 0);
      return;
    }

    this.updatePlayerMovement(time);

    for (const npc of this.npcs) {
      if (npc.tick(time, this.player) && time >= this.spottedFreezeUntil) {
        this.handleSpottedEncounter(npc);
        break;
      }
    }
  }

  updatePlayerMovement(time) {
    const body = this.player.body;
    if (time < this.spottedFreezeUntil) {
      body.setVelocity(0, 0);
      return;
    }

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

  async handleSpottedEncounter(npc) {
    this.encounterActive = true;
    this.spottedFreezeUntil = this.time.now + SPOTTED_FREEZE_MS;
    this.player.body.setVelocity(0, 0);
    npc.body.setVelocity(0, 0);
    this.cameras.main.shake(160, 0.004);
    SFX.npcAlert();

    const result = await EncounterScene.show(this, {
      enemyKey: npc.enemyKey,
      npcId: npc.id,
      startingPlayerHp: this.hanumanHp,
    });

    this.cameras.main.fadeIn(280, 0, 0, 0);
    await this.afterEncounter(result, npc);
    this.encounterActive = false;
  }

  async handleTriggerEncounter(triggerData) {
    this.encounterActive = true;
    this.player.body.setVelocity(0, 0);
    this.cameras.main.shake(160, 0.004);
    SFX.npcAlert();

    const result = await EncounterScene.show(this, {
      enemyKey: triggerData.enemyKey,
      npcId: triggerData.id,
      startingPlayerHp: this.hanumanHp,
    });

    this.cameras.main.fadeIn(280, 0, 0, 0);
    await this.applyEncounterHp(result);

    if (result.result === 'win') {
      SaveSystem.markNpcDefeated(triggerData.id);
      triggerData.sprite.destroy();
      triggerData.zone.destroy();
    } else {
      // For triggers, allow the player to leave the zone before re-firing.
      triggerData.fired = false;
      if (result.result === 'lose') {
        this.player.setPosition(
          this.mapData.spawn.tileX * TILE_SIZE,
          this.mapData.spawn.tileY * TILE_SIZE,
        );
      }
    }

    this.encounterActive = false;
  }

  async afterEncounter(result, npc) {
    await this.applyEncounterHp(result);

    if (result.result === 'win') {
      SaveSystem.markNpcDefeated(npc.id);
      const idx = this.npcs.indexOf(npc);
      if (idx >= 0) this.npcs.splice(idx, 1);
      npc.destroy();
    } else if (result.result === 'lose') {
      this.player.setPosition(
        this.mapData.spawn.tileX * TILE_SIZE,
        this.mapData.spawn.tileY * TILE_SIZE,
      );
    } else if (result.result === 'flee') {
      // Nudge the player away from the npc on both axes so the vision cone
      // doesn't immediately re-trigger no matter which side they fled from.
      const dx = this.player.x - npc.x;
      const dy = this.player.y - npc.y;
      const mag = Math.hypot(dx, dy) || 1;
      this.player.x += (dx / mag) * 24;
      this.player.y += (dy / mag) * 24;
    }
  }

  // Apply remaining HP returned by the encounter scene. On 'lose' we reset to
  // full so the player can keep playing; otherwise the new HP carries forward.
  async applyEncounterHp(result) {
    if (result.result === 'lose') {
      this.hanumanHp = HANUMAN_MAX_HP;
      this.updateHpHud();
      await this.showDialogAndWait(
        'Hanuman retreats to the gate and recovers his strength.',
        { speaker: 'Narrator', hint: 'click anywhere or press SPACE' }
      );
      this.dialog.hide();
      return;
    }
    if (typeof result.playerHpRemaining === 'number') {
      this.hanumanHp = Math.max(0, Math.min(HANUMAN_MAX_HP, result.playerHpRemaining));
      this.updateHpHud();
    }
  }

  async debugQuiz() {
    if (this.encounterActive) return;
    this.encounterActive = true;
    this.player.body.setVelocity(0, 0);

    const result = await QuizOverlay.show(this, {
      title: 'Practice: Wild Question!',
      subtitle: 'Press B anytime to test the quiz system.',
    });

    const msg = result.exhausted
      ? 'You\'ve seen every question in the bank!'
      : (result.correct ? 'Correct!' : `Wrong. The answer was: ${result.question.options[result.question.answerIndex]}`);
    await this.showDialogAndWait(msg, { speaker: 'Practice', hint: 'click anywhere or press SPACE' });
    this.dialog.hide();
    this.encounterActive = false;
  }

  showDialogAndWait(text, opts = {}) {
    // Listen at scene level so input works even when the camera has scrolled
    // (Phaser container children with scrollFactor 0 don't receive clicks reliably).
    const showPromise = this.dialog.show(text, opts);

    return new Promise((resolve) => {
      let done = false;
      const onAdvance = () => {
        if (done) return;
        if (this.dialog.busy) {
          this.dialog.skipOrHide();
          return;
        }
        done = true;
        this.input.off('pointerdown', onAdvance);
        this.input.keyboard.off('keydown-SPACE', onAdvance);
        this.input.keyboard.off('keydown-ENTER', onAdvance);
        resolve();
      };
      this.input.on('pointerdown', onAdvance);
      this.input.keyboard.on('keydown-SPACE', onAdvance);
      this.input.keyboard.on('keydown-ENTER', onAdvance);
      showPromise.then(() => { /* typewriter finished — wait for click */ });
    });
  }

  async onReachSita() {
    if (this.reachedSita || this.encounterActive) return;
    this.reachedSita = true;
    SaveSystem.setReachedSita();
    this.encounterActive = true;
    this.player.body.setVelocity(0, 0);

    this.markSitaFound();
    SFX.reachSita();

    await this.showDialogAndWait(
      'Devi Sita! Lord Rama sent me. Take this ring as proof, and hold onto hope. The vanara army marches for Lanka. I have to return and lead them across the sea.',
      { speaker: 'Hanuman', charsPerSec: 38, hint: 'click anywhere or press SPACE' }
    );
    this.dialog.hide();

    SaveSystem.setPhase(2);
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(SCENE_KEYS.INTERSTITIAL, {
        completedTitle: 'Stage 1 Complete',
        completedSubtitle: 'Hanuman found Sita in the Ashoka grove and set Lanka on fire. Now Rama has to reach the island to free her.',
        nextLabel: 'NEXT STAGE',
        nextTitle: 'Phase 2: The Setu Bridge',
        nextSubtitle: 'Help Nala and the vanara army drag rocks across the ocean to build a bridge to Lanka.',
        buttonLabel: 'Begin Stage 2 →',
        nextSceneKey: SCENE_KEYS.BRIDGE,
      });
    });
  }

  markSitaFound() {
    this.banner.setText('Sita found! Return to Rama and build the bridge.');
    this.banner.setColor('#f5c14e');
  }
}
