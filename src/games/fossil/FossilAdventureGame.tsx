import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { ChevronRight, RefreshCw, Sparkles, CheckCircle2 } from 'lucide-react';
import { DINOSAURS, SCENES } from '../../data/assets';
import { TopBar } from '../../components/TopBar';
import { CelebrationModal } from '../../components/CelebrationModal';
import { audioManager } from '../../services/audioManager';

interface FossilAdventureGameProps {
  stars: number;
  completedFossilIds?: string[];
  onHome: () => void;
  onFossilComplete: (fossilId: string) => void;
}

type BoneShape =
  | 'trex_skull'
  | 'tricera_skull'
  | 'brachio_neck'
  | 'stego_plates'
  | 'ptera_skull'
  | 'ptera_wing_l'
  | 'ptera_wing_r'
  | 'ankylo_shell'
  | 'ankylo_club'
  | 'styra_crown'
  | 'ribs'
  | 'legs'
  | 'long_legs'
  | 'tail'
  | 'whip_tail';

interface BoneSpec {
  id: string;
  labelTr: string;
  relX: number;
  relY: number;
  shape: BoneShape;
}

interface SkeletonDef {
  id: string;
  nameTr: string;
  dinoImage: string;
  accentColor: string;
  factTr: string;
  bones: BoneSpec[];
}

const SKELETONS: SkeletonDef[] = [
  {
    id: 'fossil-trex',
    nameTr: 'Bebek T-Reks',
    dinoImage: DINOSAURS[0].image,
    accentColor: '#34b358',
    factTr: 'Kocaman gülümseyen T-Reks fosili canlandı!',
    bones: [
      { id: 'skull', labelTr: 'Kafatası', relX: -0.44, relY: -0.30, shape: 'trex_skull' },
      { id: 'ribs', labelTr: 'Kaburga', relX: 0.0, relY: -0.06, shape: 'ribs' },
      { id: 'legs', labelTr: 'Bacaklar', relX: -0.04, relY: 0.36, shape: 'legs' },
      { id: 'tail', labelTr: 'Kuyruk', relX: 0.48, relY: 0.02, shape: 'tail' },
    ],
  },
  {
    id: 'fossil-triceratops',
    nameTr: 'Triseratops',
    dinoImage: DINOSAURS[1].image,
    accentColor: '#9333ea',
    factTr: 'Üç boynuzlu sevimli Triseratops fosili tamamlandı!',
    bones: [
      { id: 'skull', labelTr: '3 Boynuz', relX: -0.46, relY: -0.14, shape: 'tricera_skull' },
      { id: 'ribs', labelTr: 'Gövde', relX: 0.04, relY: -0.08, shape: 'ribs' },
      { id: 'legs', labelTr: 'Ayaklar', relX: 0.02, relY: 0.36, shape: 'legs' },
      { id: 'tail', labelTr: 'Kuyruk', relX: 0.50, relY: 0.06, shape: 'tail' },
    ],
  },
  {
    id: 'fossil-brachio',
    nameTr: 'Brakiyozor',
    dinoImage: DINOSAURS[2].image,
    accentColor: '#f59e0b',
    factTr: 'Uzun boyunlu Brakiyozor iskeletini ortaya çıkardın!',
    bones: [
      { id: 'neck', labelTr: 'Uzun Boyun', relX: -0.45, relY: -0.26, shape: 'brachio_neck' },
      { id: 'ribs', labelTr: 'Gövde', relX: 0.04, relY: -0.06, shape: 'ribs' },
      { id: 'legs', labelTr: 'Uzun Bacak', relX: 0.02, relY: 0.36, shape: 'long_legs' },
      { id: 'tail', labelTr: 'Kuyruk', relX: 0.48, relY: 0.10, shape: 'tail' },
    ],
  },
  {
    id: 'fossil-stego',
    nameTr: 'Stegozor',
    dinoImage: DINOSAURS[3].image,
    accentColor: '#0ea5e9',
    factTr: 'Sırt plakalı Stegozor fosilini birleştirdin!',
    bones: [
      { id: 'skull', labelTr: 'Baş', relX: -0.48, relY: 0.04, shape: 'trex_skull' },
      { id: 'plates', labelTr: 'Plakalar', relX: 0.0, relY: -0.28, shape: 'stego_plates' },
      { id: 'legs', labelTr: 'Bacaklar', relX: 0.0, relY: 0.28, shape: 'legs' },
      { id: 'tail', labelTr: 'Kuyruk', relX: 0.48, relY: 0.04, shape: 'tail' },
    ],
  },
  {
    id: 'fossil-ptera',
    nameTr: 'Pteranodon',
    dinoImage: DINOSAURS[4].image,
    accentColor: '#ec4899',
    factTr: 'Dev kanatlı uçan Pteranodon gökyüzüne hazır!',
    bones: [
      { id: 'skull', labelTr: 'Gaga & Baş', relX: 0.0, relY: -0.34, shape: 'ptera_skull' },
      { id: 'wingL', labelTr: 'Sol Kanat', relX: -0.44, relY: -0.02, shape: 'ptera_wing_l' },
      { id: 'wingR', labelTr: 'Sağ Kanat', relX: 0.44, relY: -0.02, shape: 'ptera_wing_r' },
      { id: 'legs', labelTr: 'Gövde', relX: 0.0, relY: 0.28, shape: 'legs' },
    ],
  },
  {
    id: 'fossil-ankylo',
    nameTr: 'Ankilozor',
    dinoImage: DINOSAURS[6].image,
    accentColor: '#10b981',
    factTr: 'Zırhlı Ankilozor ve topuzlu kuyruğu tamamlandı!',
    bones: [
      { id: 'skull', labelTr: 'Baş', relX: -0.48, relY: 0.02, shape: 'trex_skull' },
      { id: 'shell', labelTr: 'Zırh', relX: 0.0, relY: -0.14, shape: 'ankylo_shell' },
      { id: 'legs', labelTr: 'Ayaklar', relX: -0.02, relY: 0.34, shape: 'legs' },
      { id: 'club', labelTr: 'Topuz Kuyruk', relX: 0.48, relY: 0.04, shape: 'ankylo_club' },
    ],
  },
  {
    id: 'fossil-styra',
    nameTr: 'Stirakozor',
    dinoImage: DINOSAURS[7].image,
    accentColor: '#14b8a6',
    factTr: 'Taçlı Stirakozor iskeletini harika birleştirdin!',
    bones: [
      { id: 'crown', labelTr: 'Taç Baş', relX: -0.46, relY: -0.16, shape: 'styra_crown' },
      { id: 'ribs', labelTr: 'Kaburga', relX: 0.04, relY: -0.06, shape: 'ribs' },
      { id: 'legs', labelTr: 'Bacaklar', relX: 0.02, relY: 0.36, shape: 'legs' },
      { id: 'tail', labelTr: 'Kuyruk', relX: 0.48, relY: 0.06, shape: 'tail' },
    ],
  },
  {
    id: 'fossil-diplo',
    nameTr: 'Diplodokus',
    dinoImage: DINOSAURS[10].image,
    accentColor: '#8b5cf6',
    factTr: 'Uzun kuyruklu Diplodokus fosili canlandı!',
    bones: [
      { id: 'neck', labelTr: 'Boyun', relX: -0.46, relY: -0.22, shape: 'brachio_neck' },
      { id: 'ribs', labelTr: 'Sırt', relX: 0.0, relY: -0.06, shape: 'ribs' },
      { id: 'legs', labelTr: 'Ayaklar', relX: -0.02, relY: 0.36, shape: 'long_legs' },
      { id: 'whip', labelTr: 'Uzun Kuyruk', relX: 0.48, relY: 0.04, shape: 'whip_tail' },
    ],
  },
];

function drawBoneGraphic(
  g: Phaser.GameObjects.Graphics,
  shape: BoneShape,
  fillColor: number,
  strokeColor: number,
  alpha = 1
) {
  g.clear();
  g.fillStyle(fillColor, alpha);
  g.lineStyle(4, strokeColor, alpha);

  switch (shape) {
    case 'trex_skull':
      g.fillRoundedRect(-40, -24, 78, 44, 18);
      g.strokeRoundedRect(-40, -24, 78, 44, 18);
      g.fillRoundedRect(-28, 12, 52, 16, 8);
      g.strokeRoundedRect(-28, 12, 52, 16, 8);
      g.fillStyle(strokeColor, alpha * 0.78);
      g.fillCircle(-12, -4, 9);
      break;
    case 'tricera_skull':
      // Iconic frill + 3 cute horns!
      g.fillCircle(14, -8, 28);
      g.strokeCircle(14, -8, 28);
      g.fillRoundedRect(-38, -12, 54, 34, 15);
      g.strokeRoundedRect(-38, -12, 54, 34, 15);
      g.fillTriangle(-24, -10, -46, -28, -12, -18);
      g.strokeTriangle(-24, -10, -46, -28, -12, -18);
      g.fillTriangle(-36, 2, -52, -4, -34, 12);
      g.strokeTriangle(-36, 2, -52, -4, -34, 12);
      g.fillStyle(strokeColor, alpha * 0.78);
      g.fillCircle(-8, 2, 7);
      break;
    case 'styra_crown':
      // Crown spikes around frill!
      for (let a = -2.4; a <= -0.4; a += 0.5) {
        const px = 8 + Math.cos(a) * 38;
        const py = -6 + Math.sin(a) * 38;
        g.fillCircle(px, py, 7);
        g.strokeCircle(px, py, 7);
      }
      g.fillCircle(8, -6, 26);
      g.strokeCircle(8, -6, 26);
      g.fillRoundedRect(-36, -6, 48, 28, 13);
      g.strokeRoundedRect(-36, -6, 48, 28, 13);
      g.fillStyle(strokeColor, alpha * 0.78);
      g.fillCircle(-10, 6, 7);
      break;
    case 'brachio_neck':
      // Long graceful arched neck + small cute head!
      g.fillRoundedRect(-10, -42, 22, 82, 11);
      g.strokeRoundedRect(-10, -42, 22, 82, 11);
      g.fillRoundedRect(-34, -48, 42, 26, 13);
      g.strokeRoundedRect(-34, -48, 42, 26, 13);
      g.fillStyle(strokeColor, alpha * 0.78);
      g.fillCircle(-18, -36, 6);
      break;
    case 'stego_plates':
      // 4 diamond fossil back plates along spine!
      g.fillRoundedRect(-52, 8, 104, 16, 8);
      g.strokeRoundedRect(-52, 8, 104, 16, 8);
      [-34, -12, 12, 34].forEach((px, idx) => {
        const h = idx === 1 || idx === 2 ? 32 : 24;
        g.fillTriangle(px - 12, 10, px, 10 - h, px + 12, 10);
        g.strokeTriangle(px - 12, 10, px, 10 - h, px + 12, 10);
      });
      break;
    case 'ptera_skull':
      g.fillTriangle(-44, 4, 24, -16, 24, 16);
      g.strokeTriangle(-44, 4, 24, -16, 24, 16);
      g.fillTriangle(12, -14, 44, -28, 24, 4);
      g.strokeTriangle(12, -14, 44, -28, 24, 4);
      g.fillStyle(strokeColor, alpha * 0.78);
      g.fillCircle(6, 0, 6);
      break;
    case 'ptera_wing_l':
      g.fillTriangle(-48, -22, 36, -6, 16, 24);
      g.strokeTriangle(-48, -22, 36, -6, 16, 24);
      g.lineBetween(-44, -20, 26, 8);
      break;
    case 'ptera_wing_r':
      g.fillTriangle(48, -22, -36, -6, -16, 24);
      g.strokeTriangle(48, -22, -36, -6, -16, 24);
      g.lineBetween(44, -20, -26, 8);
      break;
    case 'ankylo_shell':
      g.fillRoundedRect(-50, -20, 100, 38, 20);
      g.strokeRoundedRect(-50, -20, 100, 38, 20);
      [-30, -10, 10, 30].forEach((bx) => {
        g.fillCircle(bx, -22, 8);
        g.strokeCircle(bx, -22, 8);
      });
      break;
    case 'ankylo_club':
      g.fillRoundedRect(-44, -8, 66, 16, 8);
      g.strokeRoundedRect(-44, -8, 66, 16, 8);
      g.fillCircle(30, 0, 18);
      g.strokeCircle(30, 0, 18);
      break;
    case 'ribs':
      g.fillRoundedRect(-50, -10, 100, 18, 9);
      g.strokeRoundedRect(-50, -10, 100, 18, 9);
      for (let i = -30; i <= 30; i += 20) {
        g.fillRoundedRect(i - 6, -4, 12, 40, 6);
        g.strokeRoundedRect(i - 6, -4, 12, 40, 6);
      }
      break;
    case 'legs':
      g.fillRoundedRect(-36, -24, 20, 46, 10);
      g.strokeRoundedRect(-36, -24, 20, 46, 10);
      g.fillRoundedRect(-44, 12, 34, 14, 7);
      g.strokeRoundedRect(-44, 12, 34, 14, 7);
      g.fillRoundedRect(14, -24, 20, 46, 10);
      g.strokeRoundedRect(14, -24, 20, 46, 10);
      g.fillRoundedRect(6, 12, 34, 14, 7);
      g.strokeRoundedRect(6, 12, 34, 14, 7);
      break;
    case 'long_legs':
      g.fillRoundedRect(-34, -30, 18, 58, 9);
      g.strokeRoundedRect(-34, -30, 18, 58, 9);
      g.fillRoundedRect(16, -30, 18, 58, 9);
      g.strokeRoundedRect(16, -30, 18, 58, 9);
      g.fillRoundedRect(-40, 20, 30, 12, 6);
      g.strokeRoundedRect(-40, 20, 30, 12, 6);
      g.fillRoundedRect(10, 20, 30, 12, 6);
      g.strokeRoundedRect(10, 20, 30, 12, 6);
      break;
    case 'whip_tail':
      g.fillRoundedRect(-48, -10, 30, 20, 9);
      g.strokeRoundedRect(-48, -10, 30, 20, 9);
      g.fillRoundedRect(-18, -8, 28, 16, 8);
      g.strokeRoundedRect(-18, -8, 28, 16, 8);
      g.fillRoundedRect(10, -6, 26, 12, 6);
      g.strokeRoundedRect(10, -6, 26, 12, 6);
      g.fillRoundedRect(34, -4, 20, 8, 4);
      g.strokeRoundedRect(34, -4, 20, 8, 4);
      break;
    default:
      g.fillRoundedRect(-44, -12, 32, 24, 10);
      g.strokeRoundedRect(-44, -12, 32, 24, 10);
      g.fillRoundedRect(-10, -10, 28, 20, 9);
      g.strokeRoundedRect(-10, -10, 28, 20, 9);
      g.fillRoundedRect(20, -7, 24, 14, 7);
      g.strokeRoundedRect(20, -7, 24, 14, 7);
      break;
  }
}

class FossilDigScene extends Phaser.Scene {
  private skeleton: SkeletonDef;
  private onSolved: () => void;
  private onStageChange: (stage: 'brush' | 'assemble') => void;
  private snapped = 0;
  private sandPiles: Phaser.GameObjects.Arc[] = [];
  private boardX = 0;
  private boardY = 0;
  private boardW = 0;
  private boardH = 0;
  private stage: 'brush' | 'assemble' = 'brush';
  private trayContainers: Phaser.GameObjects.Container[] = [];

  constructor(
    skeleton: SkeletonDef,
    onSolved: () => void,
    onStageChange: (stage: 'brush' | 'assemble') => void
  ) {
    super({ key: 'FossilDigScene' });
    this.skeleton = skeleton;
    this.onSolved = onSolved;
    this.onStageChange = onStageChange;
  }

  preload() {
    this.load.image('fossilBg', SCENES.fossilDig.src);
    this.load.image('revealDino', this.skeleton.dinoImage);
  }

  create() {
    const W = this.scale.width;
    const H = this.scale.height;

    const bg = this.add.image(W / 2, H / 2, 'fossilBg');
    const sc = Math.max(W / bg.width, H / bg.height);
    bg.setScale(sc).setAlpha(0.32);

    const wash = this.add.graphics();
    wash.fillGradientStyle(0xfef3c7, 0xfef3c7, 0xfde68a, 0xfed7aa, 0.56);
    wash.fillRect(0, 0, W, H);

    const isPortrait = H > W * 1.05;
    this.boardW = isPortrait ? Math.min(W * 0.88, 380) : Math.min(W * 0.56, 440);
    this.boardH = isPortrait ? Math.min(H * 0.44, 235) : Math.min(H * 0.68, 290);
    this.boardX = isPortrait ? W / 2 : W * 0.35;
    this.boardY = isPortrait ? H * 0.30 : H * 0.5;

    // Wooden sandy excavation pit
    const tray = this.add.graphics();
    tray.fillStyle(0xb4692c, 1);
    tray.fillRoundedRect(
      this.boardX - this.boardW / 2 - 12,
      this.boardY - this.boardH / 2 - 12,
      this.boardW + 24,
      this.boardH + 24,
      26
    );
    tray.lineStyle(4, 0xfff8e7, 1);
    tray.strokeRoundedRect(
      this.boardX - this.boardW / 2 - 12,
      this.boardY - this.boardH / 2 - 12,
      this.boardW + 24,
      this.boardH + 24,
      26
    );
    tray.fillStyle(0xe8c798, 1);
    tray.fillRoundedRect(
      this.boardX - this.boardW / 2,
      this.boardY - this.boardH / 2,
      this.boardW,
      this.boardH,
      18
    );

    const boneScale = Math.min(0.95, this.boardW / 380);

    // Draw target fossil bone silhouettes
    const targets: { x: number; y: number; bone: BoneSpec }[] = [];
    this.skeleton.bones.forEach((bone) => {
      const tx = this.boardX + bone.relX * (this.boardW * 0.41);
      const ty = this.boardY + bone.relY * (this.boardH * 0.41);
      targets.push({ x: tx, y: ty, bone });

      const slotG = this.add.graphics();
      slotG.setPosition(tx, ty);
      slotG.setScale(boneScale);
      drawBoneGraphic(slotG, bone.shape, 0xc49c68, 0x8c6239, 0.72);
    });

    // STAGE 1: Interactive golden sand mounds covering the excavation pit!
    this.sandPiles = [];
    for (let gx = -2; gx <= 2; gx++) {
      for (let gy = -1; gy <= 1; gy++) {
        const px = this.boardX + gx * (this.boardW * 0.19) + Phaser.Math.Between(-8, 8);
        const py = this.boardY + gy * (this.boardH * 0.25) + Phaser.Math.Between(-6, 6);
        const mound = this.add.circle(px, py, Phaser.Math.Between(34, 46), 0xd8a862, 0.94);
        mound.setStrokeStyle(3, 0xecc482, 0.85);
        mound.setDepth(60);
        this.sandPiles.push(mound);
      }
    }

    // Swiping/touching the pit brushes away sand mounds!
    const brushAt = (x: number, y: number) => {
      if (this.stage !== 'brush') return;
      let brushedAny = false;
      for (let i = this.sandPiles.length - 1; i >= 0; i--) {
        const m = this.sandPiles[i];
        if (Phaser.Math.Distance.Between(x, y, m.x, m.y) < 58) {
          brushedAny = true;
          this.sandPiles.splice(i, 1);
          this.spawnSandPuff(m.x, m.y);
          this.tweens.add({
            targets: m,
            scale: 0.1,
            alpha: 0,
            duration: 220,
            onComplete: () => m.destroy(),
          });
        }
      }
      if (brushedAny) {
        audioManager.playSfx('tap');
        if (this.sandPiles.length <= 2) {
          this.finishBrushing();
        }
      }
    };

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => brushAt(p.x, p.y));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown) brushAt(p.x, p.y);
    });

    // Prepare Stage 2 draggable bone pieces (dimmed slightly until sand is brushed!)
    this.trayContainers = [];
    const trayOrder = Phaser.Utils.Array.Shuffle([...targets]);
    trayOrder.forEach((entry, idx) => {
      let sx: number;
      let sy: number;
      if (isPortrait) {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        sx = W * (col === 0 ? 0.28 : 0.72);
        sy = this.boardY + this.boardH / 2 + 68 + row * 102;
      } else {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        sx = this.boardX + this.boardW / 2 + 92 + col * 124;
        sy = H * (0.33 + row * 0.35);
      }

      const container = this.add.container(sx, sy);
      const badge = this.add.circle(0, -6, 42 * boneScale, 0xfffdf5, 0.94);
      badge.setStrokeStyle(4, 0xf59e0b);
      const boneG = this.add.graphics();
      boneG.setPosition(0, -6);
      boneG.setScale(boneScale * 0.74);
      drawBoneGraphic(boneG, entry.bone.shape, 0xfffdf7, 0x926334, 1);
      const label = this.add.text(0, 46 * boneScale, entry.bone.labelTr, {
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#5c3200',
        backgroundColor: '#fffdf5',
        padding: { x: 8, y: 2 },
        fontFamily: 'Nunito, Segoe UI, sans-serif',
      });
      label.setOrigin(0.5);

      container.add([badge, boneG, label]);
      container.setSize(106, 106);
      container.setDepth(20 + idx);
      container.setAlpha(0.45);
      container.setData('tx', entry.x);
      container.setData('ty', entry.y);
      container.setData('sx', sx);
      container.setData('sy', sy);
      container.setData('snapped', false);
      container.setData('badge', badge);
      container.setData('label', label);
      container.setData('boneG', boneG);
      container.setData('boneScale', boneScale);
      this.trayContainers.push(container);
    });

    this.input.on('dragstart', (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Container) => {
      if (obj.getData('snapped')) return;
      audioManager.playSfx('tap');
      obj.setDepth(100);
      this.tweens.add({ targets: obj, scale: 1.12, duration: 120 });
    });

    this.input.on(
      'drag',
      (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Container, dragX: number, dragY: number) => {
        if (obj.getData('snapped')) return;
        obj.x = dragX;
        obj.y = dragY;
      }
    );

    this.input.on('dragend', (_p: Phaser.Input.Pointer, obj: Phaser.GameObjects.Container) => {
      if (obj.getData('snapped')) return;
      const tx = obj.getData('tx') as number;
      const ty = obj.getData('ty') as number;
      const dist = Phaser.Math.Distance.Between(obj.x, obj.y, tx, ty);

      if (dist <= 95) {
        obj.setData('snapped', true);
        obj.disableInteractive();
        obj.setDepth(15);
        const badge = obj.getData('badge') as Phaser.GameObjects.Arc;
        const label = obj.getData('label') as Phaser.GameObjects.Text;
        const boneG = obj.getData('boneG') as Phaser.GameObjects.Graphics;
        const bScale = obj.getData('boneScale') as number;
        badge.setVisible(false);
        label.setVisible(false);
        boneG.setPosition(0, 0);
        boneG.setScale(bScale);

        audioManager.playSfx('snap');
        this.tweens.add({
          targets: obj,
          x: tx,
          y: ty,
          scale: 1,
          duration: 180,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.spawnStars(tx, ty, 8);
            this.snapped++;
            if (this.snapped >= this.skeleton.bones.length) {
              this.revealLivingDinosaur();
            }
          },
        });
      } else {
        this.tweens.add({
          targets: obj,
          x: obj.getData('sx') as number,
          y: obj.getData('sy') as number,
          scale: 1,
          duration: 240,
          ease: 'Cubic.easeOut',
        });
      }
    });
  }

  public finishBrushing() {
    if (this.stage === 'assemble') return;
    this.stage = 'assemble';
    this.sandPiles.forEach((m) => {
      this.spawnSandPuff(m.x, m.y);
      m.destroy();
    });
    this.sandPiles = [];
    this.spawnStars(this.boardX, this.boardY, 12);
    audioManager.playSfx('match');
    audioManager.playVoice('fossil-brushed');
    this.onStageChange('assemble');

    // Activate draggable fossil bones with a cheerful pop!
    this.trayContainers.forEach((c, idx) => {
      c.setInteractive({ draggable: true, useHandCursor: true });
      this.input.setDraggable(c);
      this.tweens.add({
        targets: c,
        alpha: 1,
        scale: { from: 0.85, to: 1 },
        delay: idx * 70,
        duration: 240,
        ease: 'Back.easeOut',
      });
    });
  }

  private revealLivingDinosaur() {
    audioManager.playSfx('celebrate');
    this.spawnStars(this.boardX, this.boardY, 22);

    // Magical glowing living Google Flow dinosaur reveal right inside the dig pit!
    const reveal = this.add.image(this.boardX, this.boardY, 'revealDino');
    reveal.setDisplaySize(this.boardW - 14, this.boardH - 14);
    reveal.setAlpha(0).setScale(0.6).setDepth(140);

    this.tweens.add({
      targets: reveal,
      alpha: 1,
      scale: 1,
      duration: 550,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.time.delayedCall(650, () => this.onSolved());
      },
    });
  }

  private spawnSandPuff(x: number, y: number) {
    for (let i = 0; i < 5; i++) {
      const grain = this.add.circle(x, y, Phaser.Math.Between(4, 8), 0xf6d38b, 0.9);
      grain.setDepth(80);
      const a = Math.random() * Math.PI * 2;
      this.tweens.add({
        targets: grain,
        x: x + Math.cos(a) * Phaser.Math.Between(22, 48),
        y: y + Math.sin(a) * Phaser.Math.Between(22, 48),
        alpha: 0,
        duration: 320,
        onComplete: () => grain.destroy(),
      });
    }
  }

  private spawnStars(x: number, y: number, count: number) {
    const colors = [0xffd449, 0xfb923c, 0x4ade80, 0x38bdf8];
    for (let i = 0; i < count; i++) {
      const st = this.add.star(x, y, 5, 6, 14, colors[i % colors.length]);
      st.setDepth(200);
      const a = (Math.PI * 2 * i) / count;
      this.tweens.add({
        targets: st,
        x: x + Math.cos(a) * (46 + Math.random() * 58),
        y: y + Math.sin(a) * (46 + Math.random() * 58),
        alpha: 0,
        scale: 0.2,
        duration: 580,
        onComplete: () => st.destroy(),
      });
    }
  }
}

export const FossilAdventureGame: React.FC<FossilAdventureGameProps> = ({
  stars,
  completedFossilIds = [],
  onHome,
  onFossilComplete,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<FossilDigScene | null>(null);
  const [skeletonIdx, setSkeletonIdx] = useState(0);
  const [seed, setSeed] = useState(0);
  const [stage, setStage] = useState<'brush' | 'assemble'>('brush');
  const [solved, setSolved] = useState(false);

  const current = SKELETONS[skeletonIdx % SKELETONS.length];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    setSolved(false);
    setStage('brush');
    const width = Math.max(320, el.clientWidth);
    const height = Math.max(320, el.clientHeight);

    const scene = new FossilDigScene(
      current,
      () => {
        setSolved(true);
        onFossilComplete(current.id);
        audioManager.playVoice('fossil-done');
      },
      (nextStage) => setStage(nextStage)
    );
    sceneRef.current = scene;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: el,
      width,
      height,
      backgroundColor: '#fef3c7',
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
  }, [current, seed, onFossilComplete]);

  const nextFossil = () => {
    setSolved(false);
    setSkeletonIdx((i) => (i + 1) % SKELETONS.length);
  };

  return (
    <div className="app-shell" style={{ background: 'linear-gradient(180deg, #fed7aa 0%, #fef3c7 100%)' }}>
      <TopBar
        title={`Fosil: ${current.nameTr}`}
        stars={stars}
        onHome={onHome}
        voicePrompt={stage === 'brush' ? 'menu-fossil' : 'fossil-brushed'}
      />

      <div className="game-stage-wrapper" style={{ gap: 8 }}>
        {/* 8-Dinosaur Fossil Picker Strip */}
        <div className="floating-friends" style={{ padding: '2px 2px 4px', flexShrink: 0 }} aria-label="Fosil Dinozoru Seç">
          {SKELETONS.map((sk, idx) => {
            const active = idx === skeletonIdx;
            const done = completedFossilIds.includes(sk.id);
            return (
              <button
                key={sk.id}
                type="button"
                aria-label={sk.nameTr}
                onClick={() => {
                  audioManager.playSfx('pop');
                  const dinoMap: Record<string, string> = {
                    'fossil-trex': 'trex',
                    'fossil-triceratops': 'triceratops',
                    'fossil-brachio': 'brachiosaurus',
                    'fossil-stego': 'stegosaurus',
                    'fossil-ptera': 'pteranodon',
                    'fossil-ankylo': 'ankylosaurus',
                    'fossil-styra': 'styracosaurus',
                    'fossil-diplo': 'diplodocus',
                  };
                  audioManager.playVoice(`dino-${dinoMap[sk.id] || 'trex'}-hi`);
                  setSkeletonIdx(idx);
                }}
                style={{
                  position: 'relative',
                  flexShrink: 0,
                  width: 58,
                  height: 52,
                  borderRadius: 16,
                  padding: 3,
                  background: '#ffffff',
                  border: active ? `4px solid ${sk.accentColor}` : '3px solid #ffffff',
                  boxShadow: '0 3px 8px rgba(0,0,0,0.12)',
                  overflow: 'hidden',
                }}
              >
                <img
                  src={sk.dinoImage}
                  alt={sk.nameTr}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 11 }}
                />
                {done && (
                  <CheckCircle2
                    size={16}
                    color="#fff"
                    fill="#22c55e"
                    style={{ position: 'absolute', top: 3, right: 3 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div ref={containerRef} className="phaser-canvas-box" />

        <div className="control-strip">
          {stage === 'brush' ? (
            <button
              type="button"
              className="pill-btn active"
              style={{ minHeight: 48, padding: '8px 16px' }}
              onClick={() => sceneRef.current?.finishBrushing()}
            >
              <Sparkles size={20} />
              Kumları Fırçala!
            </button>
          ) : (
            <div className="title-pill" style={{ flex: '0 0 auto', fontSize: '0.9rem' }}>
              🦴 Kemikleri gölgelere sürükle!
            </div>
          )}

          <button
            type="button"
            className="pill-btn secondary"
            style={{ minHeight: 48, padding: '8px 14px' }}
            onClick={() => {
              audioManager.playSfx('tap');
              setSeed((s) => s + 1);
            }}
          >
            <RefreshCw size={18} />
            Tekrar
          </button>

          <button
            type="button"
            className="pill-btn"
            style={{
              minHeight: 48,
              padding: '8px 14px',
              background: 'linear-gradient(180deg, #fb923c 0%, #ea580c 100%)',
            }}
            onClick={() => {
              audioManager.playSfx('pop');
              nextFossil();
            }}
          >
            Sonraki
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <CelebrationModal
        open={solved}
        title="Harika Keşif Kuzey!"
        subtitle={`${current.factTr} 🦴⭐`}
        imageSrc={current.dinoImage}
        buttonLabel="Sonraki Fosili Kaz!"
        onContinue={nextFossil}
      />
    </div>
  );
};
