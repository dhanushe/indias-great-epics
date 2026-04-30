import Phaser from 'phaser';
import { TILE_SIZE } from '../config/constants.js';

const NPC_SPEED = 60;
const ARRIVE_THRESHOLD = 4;
const PAUSE_AT_WAYPOINT_MS = 600;

export default class NPC extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, config) {
    const path = config.path.map((p) => ({
      x: p.x * TILE_SIZE + TILE_SIZE / 2,
      y: p.y * TILE_SIZE + TILE_SIZE / 2,
    }));
    super(scene, path[0].x, path[0].y, 'rakshasa-placeholder');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.id = config.id;
    this.enemyKey = config.enemyKey || 'rakshasa-patrol';
    this.path = path;
    this.targetIndex = 1 % path.length;
    this.facing = new Phaser.Math.Vector2(1, 0);
    this.visionRange = 4 * TILE_SIZE;
    this.visionAngle = Math.PI / 3;
    this.spotted = false;
    this.pauseUntil = 0;

    this.body.setSize(24, 24).setOffset(4, 4);
    this.body.setCollideWorldBounds(true);

    this.cone = scene.add.graphics();
    this.cone.setDepth(this.depth - 1);
  }

  tick(time, player) {
    this.updateMovement(time);
    this.spotted = this.canSee(player);
    this.drawCone();
    return this.spotted;
  }

  updateMovement(time) {
    if (time < this.pauseUntil) {
      this.body.setVelocity(0, 0);
      return;
    }

    const target = this.path[this.targetIndex];
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist < ARRIVE_THRESHOLD) {
      this.body.setVelocity(0, 0);
      this.pauseUntil = time + PAUSE_AT_WAYPOINT_MS;
      this.targetIndex = (this.targetIndex + 1) % this.path.length;
      return;
    }

    const nx = dx / dist;
    const ny = dy / dist;
    this.body.setVelocity(nx * NPC_SPEED, ny * NPC_SPEED);
    this.facing.set(nx, ny);
  }

  canSee(target) {
    if (!target) return false;
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.hypot(dx, dy);
    if (dist > this.visionRange) return false;

    const facingAngle = Math.atan2(this.facing.y, this.facing.x);
    const toTarget = Math.atan2(dy, dx);
    const diff = Math.abs(Phaser.Math.Angle.Wrap(toTarget - facingAngle));
    if (diff >= this.visionAngle / 2) return false;

    // Line-of-sight check: walk along the segment from npc to target and bail
    // if any blocking tile (wall, tree, ocean) sits between us. Without this,
    // a guard can spot the player through a wall / through trees in the grove.
    const layer = this.scene.tileLayer;
    if (layer) {
      const steps = Math.max(2, Math.ceil(dist / 16));
      for (let i = 1; i < steps; i += 1) {
        const t = i / steps;
        const tile = layer.getTileAtWorldXY(this.x + dx * t, this.y + dy * t);
        if (tile && tile.collides) return false;
      }
    }
    return true;
  }

  drawCone() {
    this.cone.clear();
    const angle = Math.atan2(this.facing.y, this.facing.x);
    const half = this.visionAngle / 2;
    const range = this.visionRange;

    const left = {
      x: this.x + Math.cos(angle - half) * range,
      y: this.y + Math.sin(angle - half) * range,
    };
    const right = {
      x: this.x + Math.cos(angle + half) * range,
      y: this.y + Math.sin(angle + half) * range,
    };

    const fill = this.spotted ? 0xff5555 : 0xffe066;
    this.cone.fillStyle(fill, this.spotted ? 0.32 : 0.15);
    this.cone.lineStyle(1, fill, 0.55);
    this.cone.beginPath();
    this.cone.moveTo(this.x, this.y);
    this.cone.lineTo(left.x, left.y);
    this.cone.lineTo(right.x, right.y);
    this.cone.closePath();
    this.cone.fillPath();
    this.cone.strokePath();
  }

  destroy(fromScene) {
    if (this.cone) this.cone.destroy();
    super.destroy(fromScene);
  }
}
