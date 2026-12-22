import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { RefreshCw, Sparkles } from 'lucide-react';
import { DINOSAURS, SCENES } from '../../data/assets';
import { TopBar } from '../../components/TopBar';
import { CelebrationModal } from '../../components/CelebrationModal';
import { audioManager } from '../../services/audioManager';

interface BlockStackGameProps {
  stars: number;
  highestTower: number;
  onHome: () => void;
  onTowerMilestone: (height: number) => void;
}

const BLOCK_DINOS = DINOSAURS.slice(0, 6);
const BLOCK_COLORS = [0x4ade80, 0xc084fc, 0xfbbf24, 0x38bdf8, 0xfb7185, 0xfb923c];

class DinoBlockScene extends Phaser.Scene {
  private onStackChange: (count: number) => void;
  private onGoalReached: (count: number) => void;
  private stackedContainers: Phaser.GameObjects.Container[] = [];
  private trayItems: Phaser.GameObjects.Container[] = [];
  private dropZoneGlow!: Phaser.GameObjects.Graphics;
  private baseY = 0;
  private blockW = 136;
  private blockH = 58;
  private nextColorIdx = 0;

  constructor(onStackChange: (count: number) => void, onGoalReached: (count: number) => void) {
    super({ key: 'DinoBlockScene' });
    this.onStackChange = onStackChange;
    this.onGoalReached = onGoalReached;
  }

  preload() {
    this.load.image('blocksBg', SCENES.blocksScene.src);
    BLOCK_DINOS.forEach((d) => {
      this.load.image(`dino_${d.id}`, d.image);
    });
  }

  create() {
    const W = this.scale.width;
    const H = this.scale.height;

    // Real Google Flow backdrop softly blended
    const bg = this.add.image(W / 2, H / 2, 'blocksBg');
    const scale = Math.max(W / bg.width, H / bg.height);
    bg.setScale(scale).setAlpha(0.42);

    const overlay = this.add.graphics();
    overlay.fillGradientStyle(0xe0f7ff, 0xe0f7ff, 0xfefce8, 0xdcfce7, 0.55);
    overlay.fillRect(0, 0, W, H);

    this.blockW = Math.min(156, Math.max(114, W * 0.34));
    this.blockH = Math.min(62, Math.max(46, H * 0.1));
    this.baseY = H * 0.72;

    // Sturdy wooden platform for the tower
    const platW = Math.min(W * 0.72, 260);
    const plat = this.add.graphics();
    plat.fillStyle(0xc6823a, 1);
    plat.fillRoundedRect(W / 2 - platW / 2, this.baseY, platW, 24, 12);
    plat.lineStyle(4, 0xfff8e7, 1);
    plat.strokeRoundedRect(W / 2 - platW / 2, this.baseY, platW, 24, 12);

    // Bottom tray background
    const trayBg = this.add.graphics();
    trayBg.fillStyle(0xffffff, 0.85);
    trayBg.fillRoundedRect(14, H - 102, W - 28, 90, 24);
    trayBg.lineStyle(3, 0xffd449, 1);
    trayBg.strokeRoundedRect(14, H - 102, W - 28, 90, 24);

    this.dropZoneGlow = this.add.graphics();
    this.updateDropGlow();

    // Create 3 big tappable/draggable dinosaur blocks in tray
    this.refillTray();
  }

  private getNextTargetY(): number {
    return this.baseY - this.blockH / 2 - this.stackedContainers.length * (this.blockH - 2);
  }

  private updateDropGlow() {
    const W = this.scale.width;
    const ty = this.getNextTargetY();
    this.dropZoneGlow.clear();
    if (ty < 46) return;
    this.dropZoneGlow.lineStyle(4, 0xf59e0b, 0.85);
    this.dropZoneGlow.fillStyle(0xffd449, 0.22);
    this.dropZoneGlow.fillRoundedRect(
      W / 2 - this.blockW / 2,
      ty - this.blockH / 2,
      this.blockW,
      this.blockH,
      16
    );
    this.dropZoneGlow.strokeRoundedRect(
      W / 2 - this.blockW / 2,
      ty - this.blockH / 2,
      this.blockW,
      this.blockH,
      16
    );
  }

  private createBlockVisual(dinoIdx: number, color: number, w: number, h: number): Phaser.GameObjects.Container {
    const container = this.add.container(0, 0);
    const dino = BLOCK_DINOS[dinoIdx % BLOCK_DINOS.length];

    const g = this.add.graphics();
    g.fillStyle(color, 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    g.lineStyle(4, 0xffffff, 1);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
    container.add(g);

    // Real Google Flow baby dinosaur badge cleanly inside left side of block
    const imgH = h - 14;
    const imgW = Math.min(imgH * 1.15, w * 0.36);
    const img = this.add.image(-w * 0.28, 0, `dino_${dino.id}`);
    img.setDisplaySize(imgW, imgH);
    container.add(img);

    // Auto-fitted rounded label so long names like Pteranodon never overflow
    const maxTxtW = w * 0.52;
    const txt = this.add.text(w * 0.16, 0, dino.nameTr, {
      fontSize: `${Math.max(11, Math.round(h * 0.24))}px`,
      fontStyle: 'bold',
      color: '#ffffff',
      fontFamily: 'Nunito, Segoe UI, sans-serif',
      stroke: '#1f452b',
      strokeThickness: 3,
    });
    txt.setOrigin(0.5);
    if (txt.width > maxTxtW) {
      txt.setScale(maxTxtW / txt.width);
    }
    container.add(txt);

    container.setSize(w, h);
    return container;
  }

  private refillTray() {
    this.trayItems.forEach((c) => c.destroy());
    this.trayItems = [];

    const W = this.scale.width;
    const H = this.scale.height;
    const trayY = H - 57;
    const slotW = Math.min(112, (W - 56) / 3);
    const slotH = 56;

    for (let i = 0; i < 3; i++) {
      const dinoIdx = (this.nextColorIdx + i) % BLOCK_DINOS.length;
      const color = BLOCK_COLORS[dinoIdx % BLOCK_COLORS.length];
      const sx = W * (0.2 + i * 0.3);

      const block = this.createBlockVisual(dinoIdx, color, slotW, slotH);
      block.setPosition(sx, trayY);
      block.setData('dinoIdx', dinoIdx);
      block.setData('color', color);
      block.setData('startX', sx);
      block.setData('startY', trayY);
      block.setData('dragMoved', false);
      block.setInteractive({ draggable: true, useHandCursor: true });
      this.input.setDraggable(block);

      block.on('pointerdown', () => {
        block.setData('dragMoved', false);
        audioManager.playSfx('tap');
      });

      block.on('drag', (_p: Phaser.Input.Pointer, dragX: number, dragY: number) => {
        if (Phaser.Math.Distance.Between(sx, trayY, dragX, dragY) > 12) {
          block.setData('dragMoved', true);
        }
        block.setDepth(100);
        block.x = dragX;
        block.y = dragY;
      });

      block.on('pointerup', () => {
        const moved = block.getData('dragMoved') as boolean;
        const targetY = this.getNextTargetY();
        const dist = Phaser.Math.Distance.Between(block.x, block.y, W / 2, targetY);
        // Toddler friendly: EITHER tap OR drag near the tower stacks it gently!
        if (!moved || dist < 170 || block.y < H - 120) {
          this.stackBlockFromTray(block);
        } else {
          this.tweens.add({
            targets: block,
            x: sx,
            y: trayY,
            duration: 200,
            ease: 'Back.easeOut',
          });
        }
      });

      this.trayItems.push(block);
    }
  }

  private stackBlockFromTray(trayBlock: Phaser.GameObjects.Container) {
    const W = this.scale.width;
    const dinoIdx = trayBlock.getData('dinoIdx') as number;
    const color = trayBlock.getData('color') as number;
    const dino = BLOCK_DINOS[dinoIdx % BLOCK_DINOS.length];

    // If tower gets super tall, gently slide tower down a bit so Kuzey can keep stacking endlessly
    const maxVisible = 6;
    if (this.stackedContainers.length >= maxVisible) {
      const oldest = this.stackedContainers.shift();
      if (oldest) oldest.destroy();
      this.stackedContainers.forEach((b, idx) => {
        this.tweens.add({
          targets: b,
          y: this.baseY - this.blockH / 2 - idx * (this.blockH - 2),
          duration: 240,
          ease: 'Cubic.easeOut',
        });
      });
    }

    const startX = trayBlock.x;
    const startY = trayBlock.y;
    const targetX = W / 2 + Phaser.Math.Between(-8, 8);
    const targetY = this.getNextTargetY();

    const placed = this.createBlockVisual(dinoIdx, color, this.blockW, this.blockH);
    placed.setPosition(startX, startY);
    placed.setDepth(20 + this.stackedContainers.length);
    this.stackedContainers.push(placed);

    audioManager.playSfx('block');

    this.tweens.add({
      targets: placed,
      x: targetX,
      y: targetY,
      duration: 320,
      ease: 'Bounce.easeOut',
      onComplete: () => {
        this.spawnSparkles(targetX, targetY);
      },
    });

    this.nextColorIdx++;
    const count = this.nextColorIdx;
    this.onStackChange(count);
    this.updateDropGlow();

    if (count % 5 === 0) {
      audioManager.playSfx('celebrate');
      audioManager.speakTr(`Harika kule Kuzey! ${count} blok dizdin! Yaşasın!`);
      this.time.delayedCall(380, () => this.onGoalReached(count));
    } else if (count % 2 === 1) {
      audioManager.speakTr(`${dino.nameTr} bloğu!`);
    }

    this.refillTray();
  }

  private spawnSparkles(x: number, y: number) {
    const colors = [0xffd449, 0x4ade80, 0x38bdf8, 0xfb7185];
    for (let i = 0; i < 8; i++) {
      const s = this.add.star(x, y, 5, 5, 11, colors[i % colors.length]);
      s.setDepth(150);
      const a = (Math.PI * 2 * i) / 8;
      this.tweens.add({
        targets: s,
        x: x + Math.cos(a) * 58,
        y: y + Math.sin(a) * 44,
        alpha: 0,
        scale: 0.2,
        duration: 500,
        onComplete: () => s.destroy(),
      });
    }
  }
}

export const BlockStackGame: React.FC<BlockStackGameProps> = ({
  stars,
  highestTower,
  onHome,
  onTowerMilestone,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stackedCount, setStackedCount] = useState(0);
  const [celebrateCount, setCelebrateCount] = useState<number | null>(null);
  const [resetSeed, setResetSeed] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    setStackedCount(0);
    const width = Math.max(320, el.clientWidth);
    const height = Math.max(380, el.clientHeight);

    const scene = new DinoBlockScene(
      (count) => setStackedCount(count),
      (count) => {
        setCelebrateCount(count);
        onTowerMilestone(count);
      }
    );

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: el,
      width,
      height,
      backgroundColor: '#fef9c3',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
    });

    return () => {
      game.destroy(true);
    };
  }, [resetSeed, onTowerMilestone]);

  return (
    <div className="app-shell" style={{ background: 'linear-gradient(180deg, #fef08a 0%, #ffedd5 55%, #dcfce7 100%)' }}>
      <TopBar
        title={`Dinozor Blokları (${stackedCount})`}
        stars={stars}
        onHome={onHome}
        voicePrompt="Aşağıdaki dinozor bloklarına dokun veya yukarı sürükle, kocaman kule yapalım!"
      />

      <div className="game-stage-wrapper">
        <div ref={containerRef} className="phaser-canvas-box" />

        <div className="control-strip">
          <div className="title-pill" style={{ fontSize: '0.95rem' }}>
            <Sparkles size={16} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Kule: {stackedCount} • Rekor: {Math.max(highestTower, stackedCount)}
          </div>

          <button
            type="button"
            className="pill-btn secondary"
            onClick={() => {
              audioManager.playSfx('pop');
              setCelebrateCount(null);
              setResetSeed((s) => s + 1);
            }}
          >
            <RefreshCw size={20} />
            Yeni Kule
          </button>
        </div>
      </div>

      <CelebrationModal
        open={celebrateCount !== null}
        title="Süper Kule Kuzey!"
        subtitle={`Tam ${celebrateCount} tane sevimli dinozor bloğu dizdin! ⭐`}
        imageSrc={SCENES.blocksScene.src}
        buttonLabel="Dizmeye Devam Et!"
        onContinue={() => setCelebrateCount(null)}
      />
    </div>
  );
};
