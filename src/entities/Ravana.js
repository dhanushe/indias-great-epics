import Phaser from 'phaser';

const HEAD_COUNT = 10;
const HEAD_HP = 5;
const HEAD_RADIUS = 8;
const HEAD_SPACING = 22;
const REGROW_DELAY_MS = 8000;

// Each head is one of:
//   'alive'       — currently up; arrows damage it
//   'temp'        — just cut; will regrow unless quiz answered correctly
//   'perm'        — quiz-answered correctly; permanently destroyed
export default class Ravana {
  constructor(scene, x, y) {
    this.scene = scene;
    this.x = x;
    this.y = y;

    this.sprite = scene.physics.add.staticSprite(x, y, 'ravana');
    this.sprite.body.setSize(72, 80).setOffset(4, 8);
    this.sprite.setData('owner', this);

    // Restore sprite visibility every time the parent scene resumes after a quiz pause.
    scene.events.on('resume', () => {
      if (this.sprite && this.sprite.active) {
        this.sprite.clearTint();
        this.sprite.setVisible(true).setAlpha(1);
      }
    });

    this.heads = [];
    const startX = x - ((HEAD_COUNT - 1) / 2) * HEAD_SPACING;
    for (let i = 0; i < HEAD_COUNT; i += 1) {
      const ix = startX + i * HEAD_SPACING;
      const iy = y - 70;
      const icon = scene.add.circle(ix, iy, HEAD_RADIUS, 0xff5555).setStrokeStyle(1, 0xffffff);
      const xMark = scene.add.text(ix, iy, '', {
        fontFamily: 'serif', fontSize: '14px', color: '#f5c14e', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(icon.depth + 1);
      this.heads.push({ index: i, state: 'alive', icon, xMark, regrowEvent: null });
    }

    this.currentHeadHp = HEAD_HP;
    this.maxHeadHp = HEAD_HP;

    this.label = scene.add.text(x, y + 64, 'Ravana', {
      fontFamily: 'serif', fontSize: '18px', color: '#f5c14e', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.hpBarBg = scene.add.rectangle(x, y - 50, 180, 10, 0x000000).setStrokeStyle(1, 0xffffff);
    this.hpBarFill = scene.add.rectangle(x - 89, y - 50, 178, 8, 0xff5555).setOrigin(0, 0.5);
    this.updateHpBar();
  }

  isVulnerable() {
    return this.heads.some((h) => h.state === 'alive');
  }

  isFinished() {
    return this.heads.every((h) => h.state === 'perm');
  }

  takeDamage(amount, onHeadCut) {
    if (!this.isVulnerable()) return;
    this.currentHeadHp = Math.max(0, this.currentHeadHp - amount);

    // Brief hit flash — setTint (not setTintFill) so the texture stays visible
    // and clearTint() is guaranteed to restore it on all Phaser versions.
    this.sprite.setVisible(true).setAlpha(1);
    this.sprite.setTint(0xff8888);
    if (this.tintResetEvent) this.tintResetEvent.remove();
    this.tintResetEvent = this.scene.time.delayedCall(90, () => {
      if (this.sprite && this.sprite.active) this.sprite.clearTint();
      this.tintResetEvent = null;
    });

    this.updateHpBar();
    if (this.currentHeadHp <= 0) {
      this.cutLeftmostAliveHead(onHeadCut);
    }
  }

  cutLeftmostAliveHead(onHeadCut) {
    const head = this.heads.find((h) => h.state === 'alive');
    if (!head) return;
    head.state = 'temp';
    head.icon.setFillStyle(0x222228);
    head.icon.setStrokeStyle(1, 0x9b8a6a);

    head.regrowEvent = this.scene.time.delayedCall(REGROW_DELAY_MS, () => {
      if (head.state === 'temp') {
        head.state = 'alive';
        head.icon.setFillStyle(0xff5555);
        head.icon.setStrokeStyle(1, 0xffffff);
      }
    });

    this.currentHeadHp = this.maxHeadHp;
    this.updateHpBar();

    // Make sure the hit flash is cleared before the quiz overlay pauses the
    // scene — otherwise the tintFill can stick and the sprite reads as gone.
    if (this.tintResetEvent) { this.tintResetEvent.remove(); this.tintResetEvent = null; }
    if (this.sprite && this.sprite.active) this.sprite.clearTint();

    if (onHeadCut) onHeadCut(head);
  }

  resolveQuiz(head, correct) {
    // Defensive: always restore the sprite to a clean visible state once the
    // quiz returns, regardless of what state the flash was in when it paused.
    if (this.sprite && this.sprite.active) {
      this.sprite.clearTint();
      this.sprite.setVisible(true).setAlpha(1);
    }

    if (correct) {
      if (head.regrowEvent) head.regrowEvent.remove();
      head.regrowEvent = null;
      head.state = 'perm';
      head.icon.setFillStyle(0x000000);
      head.icon.setStrokeStyle(2, 0xf5c14e);
      head.xMark.setText('×');
    }
  }

  updateHpBar() {
    const pct = this.currentHeadHp / this.maxHeadHp;
    // Kill any in-flight tween before queuing a new one — rapid hits would
    // otherwise stack tweens on the same target/property and visibly stutter.
    if (this.hpBarTween) this.hpBarTween.stop();
    this.hpBarTween = this.scene.tweens.add({
      targets: this.hpBarFill,
      width: 178 * pct,
      duration: 180,
      ease: 'Sine.out',
    });
    if (pct > 0.5) this.hpBarFill.fillColor = 0xff5555;
    else if (pct > 0.25) this.hpBarFill.fillColor = 0xf5c14e;
    else this.hpBarFill.fillColor = 0xffffff;
  }

  permanentCount() {
    return this.heads.filter((h) => h.state === 'perm').length;
  }

  remainingCount() {
    return HEAD_COUNT - this.permanentCount();
  }
}
