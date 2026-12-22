import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { ArrowUp } from 'lucide-react';
import { DINOSAURS, SCENES } from '../../data/assets';
import { TopBar } from '../../components/TopBar';
import { CelebrationModal } from '../../components/CelebrationModal';
import { audioManager } from '../../services/audioManager';

interface JumpAdventureGameProps {
  stars: number;
  onHome: () => void;
  onCollectReward: (eggs: number) => void;
}

interface RunnerDef {
  id: 'trex' | 'raptor' | 'styra';
  nameTr: string;
  portrait: string;
  run1: string;
  run2: string;
  jump: string;
}

const RUNNERS: RunnerDef[] = [
  {
    id: 'trex',
    nameTr: 'T-Reks',
    portrait: DINOSAURS[0].image,
    run1: '/assets/images/sprites/trex-run-1.png',
    run2: '/assets/images/sprites/trex-run-2.png',
    jump: '/assets/images/sprites/trex-jump.png',
  },
  {
    id: 'raptor',
    nameTr: 'Velosiraptor',
    portrait: DINOSAURS[11].image,
    run1: '/assets/images/sprites/raptor-run-1.png',
    run2: '/assets/images/sprites/raptor-run-2.png',
    jump: '/assets/images/sprites/raptor-jump.png',
  },
  {
    id: 'styra',
    nameTr: 'Stirakozor',
    portrait: DINOSAURS[7].image,
    run1: '/assets/images/sprites/styra-run-1.png',
    run2: '/assets/images/sprites/styra-run-2.png',
    jump: '/assets/images/sprites/styra-run-2.png',
  },
];

interface Collectible {
  container: Phaser.GameObjects.Container;
  kind: 'egg' | 'star';
  collected: boolean;
}

interface GentleObstacle {
  gfx: Phaser.GameObjects.Container;
  passed: boolean;
}

class DinoJumpScene extends Phaser.Scene {
  private runner: RunnerDef;
  private onScoreUpdate: (eggs: number, starsCollected: number) => void;
  private onMilestone: (total: number) => void;

  private bgA!: Phaser.GameObjects.Image;
  private bgB!: Phaser.GameObjects.Image;
  private groundFlowers: Phaser.GameObjects.Container[] = [];
  private dinoSprite!: Phaser.GameObjects.Image;
  private dinoShadow!: Phaser.GameObjects.Ellipse;
  private dinoX = 95;
  private dinoY = 0;
  private groundY = 0;
  private velY = 0;
  private jumpsUsed = 0;

  private collectibles: Collectible[] = [];
  private obstacles: GentleObstacle[] = [];
  private spawnTimer = 0;
  private obstacleTimer = 0;
  private dustTimer = 0;
  private frameTimer = 0;
  private runFrameIdx = 0;
  private eggsCollected = 0;
  private starsCollected = 0;
  private bobPhase = 0;

  constructor(
    runner: RunnerDef,
    onScoreUpdate: (eggs: number, starsCollected: number) => void,
    onMilestone: (total: number) => void
  ) {
    super({ key: 'DinoJumpScene' });
    this.runner = runner;
    this.onScoreUpdate = onScoreUpdate;
    this.onMilestone = onMilestone;
  }

  preload() {
    this.load.image('meadowBg', SCENES.jumpMeadow.src);
    this.load.image('pteraFly', '/assets/images/sprites/ptera-fly.png');
    this.load.image('runner_run1', this.runner.run1);
    this.load.image('runner_run2', this.runner.run2);
    this.load.image('runner_jump', this.runner.jump);
  }

  create() {
    const W = this.scale.width;
    const H = this.scale.height;

    // Seamless scrolling real Google Flow meadow panorama
    this.bgA = this.add.image(0, H / 2, 'meadowBg').setOrigin(0, 0.5);
    const scale = Math.max(H / this.bgA.height, W / this.bgA.width);
    this.bgA.setScale(scale);
    const dispW = this.bgA.displayWidth;
    this.bgB = this.add.image(dispW, H / 2, 'meadowBg').setOrigin(0, 0.5).setScale(scale);

    // Lush foreground running path with grass blades
    this.groundY = H * 0.78;
    const ground = this.add.graphics();
    ground.fillStyle(0x47b844, 0.92);
    ground.fillRect(0, this.groundY + 24, W, H - this.groundY);
    ground.fillStyle(0x7be061, 0.95);
    ground.fillRect(0, this.groundY + 18, W, 12);
    ground.fillStyle(0xd9b37c, 0.55);
    ground.fillRect(0, this.groundY + 34, W, 18);

    // Scrolling daisies along the path for crisp running speed sensation
    for (let i = 0; i < 6; i++) {
      const fx = (W / 5) * i;
      const fl = this.add.container(fx, this.groundY + 32 + (i % 2) * 14);
      const g = this.add.graphics();
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(-5, 0, 4);
      g.fillCircle(5, 0, 4);
      g.fillCircle(0, -5, 4);
      g.fillCircle(0, 5, 4);
      g.fillStyle(0xffd449, 1);
      g.fillCircle(0, 0, 4);
      fl.add(g);
      fl.setDepth(15);
      this.groundFlowers.push(fl);
    }

    // Real transparent Pteranodon flying smoothly across the sky!
    const ptera = this.add.image(W * 0.85, H * 0.16, 'pteraFly');
    ptera.setDisplaySize(96, 66);
    ptera.setDepth(20);
    this.tweens.add({
      targets: ptera,
      x: -110,
      duration: 9500,
      repeat: -1,
      onRepeat: () => {
        ptera.x = W + 110;
        ptera.y = H * Phaser.Math.FloatBetween(0.11, 0.25);
      },
    });
    this.tweens.add({
      targets: ptera,
      y: ptera.y + 16,
      angle: 6,
      duration: 950,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Ground shadow directly beneath running dinosaur (scales smaller as dino jumps high!)
    this.dinoX = Math.max(82, W * 0.23);
    this.dinoY = this.groundY;
    this.dinoShadow = this.add.ellipse(this.dinoX, this.groundY + 34, 72, 18, 0x164a20, 0.32);
    this.dinoShadow.setDepth(45);

    // REAL transparent running & jumping baby dinosaur sprite!
    this.dinoSprite = this.add.image(this.dinoX, this.dinoY, 'runner_run1');
    this.dinoSprite.setOrigin(0.5, 0.72);
    this.fitSpriteHeight(this.dinoSprite, 118);
    this.dinoSprite.setDepth(50);

    // Tap anywhere on canvas or press Space to jump!
    this.input.on('pointerdown', () => this.triggerJump());
    this.input.keyboard?.on('keydown-SPACE', () => this.triggerJump());
  }

  private fitSpriteHeight(sprite: Phaser.GameObjects.Image, targetH: number) {
    const tex = sprite.texture.getSourceImage() as HTMLImageElement;
    if (tex && tex.height > 0) {
      const ratio = tex.width / tex.height;
      sprite.setDisplaySize(targetH * ratio, targetH);
    }
  }

  public triggerJump() {
    if (this.jumpsUsed < 2) {
      this.velY = this.jumpsUsed === 0 ? -590 : -490;
      this.jumpsUsed++;
      audioManager.playSfx('jump');

      // Switch immediately to joyful mid-air jump sprite!
      this.dinoSprite.setTexture('runner_jump');
      this.fitSpriteHeight(this.dinoSprite, 126);

      // Cute takeoff dust puff!
      this.spawnFootDust(this.dinoX - 10, this.groundY + 26, 4);

      this.tweens.add({
        targets: this.dinoSprite,
        scaleX: this.dinoSprite.scaleX * 0.92,
        scaleY: this.dinoSprite.scaleY * 1.12,
        duration: 130,
        yoyo: true,
        ease: 'Sine.easeOut',
      });
    }
  }

  update(_time: number, delta: number) {
    const dt = Math.min(delta / 1000, 0.05);
    const W = this.scale.width;
    const scrollSpeed = 175;

    // Parallax scrolling meadow background
    const dispW = this.bgA.displayWidth;
    this.bgA.x -= scrollSpeed * 0.55 * dt;
    this.bgB.x -= scrollSpeed * 0.55 * dt;
    if (this.bgA.x + dispW <= 0) this.bgA.x = this.bgB.x + dispW;
    if (this.bgB.x + dispW <= 0) this.bgB.x = this.bgA.x + dispW;

    // Foreground flowers scroll at full running speed
    this.groundFlowers.forEach((fl) => {
      fl.x -= scrollSpeed * dt;
      if (fl.x < -20) fl.x = W + 20;
    });

    // Running & jumping physics
    const gravity = 1220;
    this.velY += gravity * dt;
    this.dinoY += this.velY * dt;

    const isOnGround = this.dinoY >= this.groundY;
    if (isOnGround) {
      this.dinoY = this.groundY;
      this.velY = 0;
      this.jumpsUsed = 0;

      // Real multi-frame running animation + lively stride bounce & forward lean!
      this.frameTimer += dt;
      if (this.frameTimer >= 0.16) {
        this.frameTimer = 0;
        this.runFrameIdx = 1 - this.runFrameIdx;
        this.dinoSprite.setTexture(this.runFrameIdx === 0 ? 'runner_run1' : 'runner_run2');
        this.fitSpriteHeight(this.dinoSprite, 118);
      }

      this.bobPhase += dt * 15;
      const bounceOffset = Math.abs(Math.sin(this.bobPhase)) * 10;
      this.dinoSprite.y = this.dinoY - bounceOffset;
      this.dinoSprite.angle = 3 + Math.sin(this.bobPhase) * 6;

      // Rhythmic running footstep dust puffs!
      this.dustTimer += dt;
      if (this.dustTimer >= 0.24) {
        this.dustTimer = 0;
        this.spawnFootDust(this.dinoX - 24, this.groundY + 26, 2);
      }
    } else {
      this.dinoSprite.y = this.dinoY;
      this.dinoSprite.angle = Phaser.Math.Clamp(this.velY * 0.025, -12, 10);
    }

    // Dynamic ground shadow scales with height!
    const heightAboveGround = Math.max(0, this.groundY - this.dinoY);
    const shadowScale = Phaser.Math.Clamp(1 - heightAboveGround / 280, 0.35, 1);
    this.dinoShadow.setScale(shadowScale, shadowScale);
    this.dinoShadow.setAlpha(0.34 * shadowScale);

    // Spawn dinosaur eggs & golden stars
    this.spawnTimer += dt;
    if (this.spawnTimer >= 1.45) {
      this.spawnTimer = 0;
      this.spawnCollectible(W + 44);
    }

    // Spawn harmless cute meadow obstacles (stumps & berry bushes)
    this.obstacleTimer += dt;
    if (this.obstacleTimer >= 2.85) {
      this.obstacleTimer = 0;
      this.spawnHarmlessObstacle(W + 52);
    }

    // Collectibles collision
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const item = this.collectibles[i];
      item.container.x -= scrollSpeed * dt;

      if (!item.collected) {
        const d = Phaser.Math.Distance.Between(
          this.dinoSprite.x,
          this.dinoSprite.y - 24,
          item.container.x,
          item.container.y
        );
        if (d < 74) {
          item.collected = true;
          this.spawnPopEffect(
            item.container.x,
            item.container.y,
            item.kind === 'star' ? 0xffd449 : 0x38bdf8
          );
          item.container.destroy();
          this.collectibles.splice(i, 1);

          if (item.kind === 'egg') {
            this.eggsCollected++;
            audioManager.playSfx('egg');
          } else {
            this.starsCollected++;
            audioManager.playSfx('star');
          }
          const total = this.eggsCollected + this.starsCollected;
          this.onScoreUpdate(this.eggsCollected, this.starsCollected);
          if (total > 0 && total % 10 === 0) {
            audioManager.playSfx('celebrate');
            audioManager.speakTr(
              `Harikasın Kuzey! ${this.runner.nameTr} ile ${total} yumurta ve yıldız topladın!`
            );
            this.onMilestone(total);
          }
          continue;
        }
      }

      if (item.container.x < -80) {
        item.container.destroy();
        this.collectibles.splice(i, 1);
      }
    }

    // Harmless cute obstacles (auto giggle-hop if touched — ZERO game over!)
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const ob = this.obstacles[i];
      ob.gfx.x -= scrollSpeed * dt;

      if (!ob.passed) {
        const dx = Math.abs(this.dinoSprite.x - ob.gfx.x);
        const dy = Math.abs(this.dinoY - this.groundY);
        if (dx < 48 && dy < 38) {
          ob.passed = true;
          this.velY = -410;
          this.dinoSprite.setTexture('runner_jump');
          this.fitSpriteHeight(this.dinoSprite, 126);
          audioManager.playSfx('bounce');
          this.spawnPopEffect(ob.gfx.x, ob.gfx.y - 12, 0x86efac);
        }
      }

      if (ob.gfx.x < -80) {
        ob.gfx.destroy();
        this.obstacles.splice(i, 1);
      }
    }
  }

  private spawnFootDust(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const puff = this.add.circle(
        x + Phaser.Math.Between(-8, 6),
        y + Phaser.Math.Between(-4, 6),
        Phaser.Math.Between(5, 9),
        0xfffdf5,
        0.78
      );
      puff.setDepth(42);
      this.tweens.add({
        targets: puff,
        x: puff.x - Phaser.Math.Between(22, 42),
        y: puff.y - Phaser.Math.Between(8, 22),
        alpha: 0,
        scale: 1.7,
        duration: 360,
        onComplete: () => puff.destroy(),
      });
    }
  }

  private spawnCollectible(x: number) {
    const kind: 'egg' | 'star' = Math.random() < 0.6 ? 'egg' : 'star';
    const y = this.groundY - Phaser.Math.Between(64, 178);
    const c = this.add.container(x, y);

    if (kind === 'egg') {
      const g = this.add.graphics();
      g.fillStyle(0xfffdf5, 1);
      g.fillEllipse(0, 0, 38, 48);
      g.lineStyle(4, 0xfb7185, 1);
      g.strokeEllipse(0, 0, 38, 48);
      g.fillStyle(0x38bdf8, 1);
      g.fillCircle(-7, -6, 6);
      g.fillStyle(0xffd449, 1);
      g.fillCircle(8, 5, 6);
      g.fillStyle(0x4ade80, 1);
      g.fillCircle(-4, 12, 5);
      c.add(g);
    } else {
      const star = this.add.star(0, 0, 5, 12, 24, 0xffd449);
      star.setStrokeStyle(3, 0xffffff);
      c.add(star);
    }

    this.tweens.add({
      targets: c,
      y: y - 10,
      duration: 720,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    c.setDepth(40);
    this.collectibles.push({ container: c, kind, collected: false });
  }

  private spawnHarmlessObstacle(x: number) {
    const c = this.add.container(x, this.groundY + 14);
    const g = this.add.graphics();
    if (Math.random() < 0.5) {
      // Cute berry bush
      g.fillStyle(0x22c55e, 1);
      g.fillCircle(-16, 4, 20);
      g.fillCircle(16, 4, 20);
      g.fillCircle(0, -6, 24);
      g.fillStyle(0xfb7185, 1);
      g.fillCircle(-9, -4, 5);
      g.fillCircle(10, 0, 5);
      g.fillCircle(1, -14, 5);
    } else {
      // Friendly wooden tree stump with sprout
      g.fillStyle(0x9c6234, 1);
      g.fillRoundedRect(-22, -16, 44, 34, 10);
      g.fillStyle(0xd9a76a, 1);
      g.fillEllipse(0, -14, 42, 14);
      g.fillStyle(0x4ade80, 1);
      g.fillCircle(18, -18, 9);
    }
    c.add(g);
    c.setDepth(35);
    this.obstacles.push({ gfx: c, passed: false });
  }

  private spawnPopEffect(x: number, y: number, color: number) {
    for (let i = 0; i < 8; i++) {
      const p = this.add.star(x, y, 5, 5, 11, color);
      p.setDepth(90);
      const a = (Math.PI * 2 * i) / 8;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(a) * 52,
        y: y + Math.sin(a) * 52,
        alpha: 0,
        scale: 0.2,
        duration: 420,
        onComplete: () => p.destroy(),
      });
    }
  }
}

export const JumpAdventureGame: React.FC<JumpAdventureGameProps> = ({
  stars,
  onHome,
  onCollectReward,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<DinoJumpScene | null>(null);
  const [runnerIdx, setRunnerIdx] = useState(0);
  const [eggs, setEggs] = useState(0);
  const [collectedStars, setCollectedStars] = useState(0);
  const [milestone, setMilestone] = useState<number | null>(null);

  const runner = RUNNERS[runnerIdx];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = Math.max(320, el.clientWidth);
    const height = Math.max(340, el.clientHeight);

    const scene = new DinoJumpScene(
      runner,
      (e, s) => {
        setEggs(e);
        setCollectedStars(s);
        onCollectReward(1);
      },
      (total) => setMilestone(total)
    );
    sceneRef.current = scene;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: el,
      width,
      height,
      backgroundColor: '#bae6fd',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
    });

    return () => {
      sceneRef.current = null;
      game.destroy(true);
    };
  }, [runner, onCollectReward]);

  return (
    <div className="app-shell" style={{ background: 'linear-gradient(180deg, #bae6fd 0%, #dcfce7 100%)' }}>
      <TopBar
        title="Zıplama Macerası"
        stars={stars}
        onHome={onHome}
        voicePrompt={`Ekrana veya Zıpla düğmesine dokun, ${runner.nameTr} koşup engellerden atlasın!`}
      />

      <div className="game-stage-wrapper">
        <div ref={containerRef} className="phaser-canvas-box" />

        <div className="control-strip" style={{ gap: 8 }}>
          {/* Pick Running Dinosaur Character */}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {RUNNERS.map((r, idx) => (
              <button
                key={r.id}
                type="button"
                aria-label={`${r.nameTr} seç`}
                onClick={() => {
                  audioManager.playSfx('pop');
                  audioManager.speakTr(`${r.nameTr} koşmaya hazır!`);
                  setRunnerIdx(idx);
                }}
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: '50%',
                  padding: 3,
                  background: '#ffffff',
                  border: runnerIdx === idx ? '4px solid #f59e0b' : '3px solid #ffffff',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.16)',
                  overflow: 'hidden',
                }}
              >
                <img
                  src={r.portrait}
                  alt={r.nameTr}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                />
              </button>
            ))}
          </div>

          <div className="title-pill" style={{ flex: '0 0 auto', fontSize: '0.95rem', padding: '8px 12px' }}>
            🥚 {eggs} • ⭐ {collectedStars}
          </div>

          <button
            type="button"
            className="pill-btn"
            style={{
              minWidth: 156,
              minHeight: 58,
              fontSize: '1.22rem',
              background: 'linear-gradient(180deg, #4ade80 0%, #16a34a 100%)',
            }}
            onClick={() => sceneRef.current?.triggerJump()}
          >
            <ArrowUp size={26} strokeWidth={3} />
            ZIPLA!
          </button>
        </div>
      </div>

      <CelebrationModal
        open={milestone !== null}
        title="Süper Koşucu Kuzey!"
        subtitle={`${runner.nameTr} ile tam ${milestone} yumurta ve yıldız topladın!`}
        imageSrc={runner.portrait}
        buttonLabel="Koşmaya Devam!"
        onContinue={() => setMilestone(null)}
      />
    </div>
  );
};
