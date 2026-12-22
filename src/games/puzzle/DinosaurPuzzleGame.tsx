import React, { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { RefreshCw, ChevronRight } from 'lucide-react';
import { PUZZLE_IMAGES } from '../../data/assets';
import { TopBar } from '../../components/TopBar';
import { CelebrationModal } from '../../components/CelebrationModal';
import { audioManager } from '../../services/audioManager';

interface DinosaurPuzzleGameProps {
  stars: number;
  onHome: () => void;
  onComplete: (puzzleId: string) => void;
}

class DinoPuzzleScene extends Phaser.Scene {
  private imageSrc: string;
  private cols: number;
  private rows: number;
  private onSolved: () => void;
  private snappedCount = 0;
  private totalPieces = 2;

  constructor(imageSrc: string, pieceCount: 2 | 4, onSolved: () => void) {
    super({ key: 'DinoPuzzleScene' });
    this.imageSrc = imageSrc;
    this.cols = 2;
    this.rows = pieceCount === 2 ? 1 : 2;
    this.totalPieces = pieceCount;
    this.onSolved = onSolved;
  }

  preload() {
    this.load.image('puzzleSrc', this.imageSrc);
  }

  create() {
    const W = this.scale.width;
    const H = this.scale.height;

    const bg = this.add.graphics();
    bg.fillGradientStyle(0xc9f2ff, 0xc9f2ff, 0xd9f9cf, 0xd9f9cf, 1);
    bg.fillRect(0, 0, W, H);

    const isPortrait = H > W * 1.05;
    const boardW = isPortrait ? Math.min(W * 0.88, 420) : Math.min(W * 0.54, 480);
    const boardH = Math.min(boardW * 0.64, isPortrait ? H * 0.44 : H * 0.72);
    const boardX = isPortrait ? W / 2 : W * 0.34;
    const boardY = isPortrait ? H * 0.31 : H * 0.5;

    const framePad = 14;
    const frameGfx = this.add.graphics();
    frameGfx.fillStyle(0xd99b52, 1);
    frameGfx.fillRoundedRect(
      boardX - boardW / 2 - framePad,
      boardY - boardH / 2 - framePad,
      boardW + framePad * 2,
      boardH + framePad * 2,
      24
    );
    frameGfx.lineStyle(5, 0xfff8e7, 1);
    frameGfx.strokeRoundedRect(
      boardX - boardW / 2 - framePad,
      boardY - boardH / 2 - framePad,
      boardW + framePad * 2,
      boardH + framePad * 2,
      24
    );
    frameGfx.fillStyle(0xf5e2c0, 1);
    frameGfx.fillRoundedRect(
      boardX - boardW / 2,
      boardY - boardH / 2,
      boardW,
      boardH,
      14
    );

    const ghost = this.add.image(boardX, boardY, 'puzzleSrc');
    ghost.setDisplaySize(boardW, boardH);
    ghost.setAlpha(0.28);

    const gridGfx = this.add.graphics();
    gridGfx.lineStyle(3, 0xffffff, 0.75);
    const pieceW = boardW / this.cols;
    const pieceH = boardH / this.rows;
    for (let c = 1; c < this.cols; c++) {
      gridGfx.lineBetween(
        boardX - boardW / 2 + c * pieceW,
        boardY - boardH / 2,
        boardX - boardW / 2 + c * pieceW,
        boardY + boardH / 2
      );
    }
    for (let r = 1; r < this.rows; r++) {
      gridGfx.lineBetween(
        boardX - boardW / 2,
        boardY - boardH / 2 + r * pieceH,
        boardX + boardW / 2,
        boardY - boardH / 2 + r * pieceH
      );
    }

    const srcTex = this.textures.get('puzzleSrc').getSourceImage() as HTMLImageElement;
    const srcW = srcTex.width;
    const srcH = srcTex.height;
    const cellSrcW = srcW / this.cols;
    const cellSrcH = srcH / this.rows;

    const traySlots: { x: number; y: number }[] = [];
    if (isPortrait) {
      const trayTop = boardY + boardH / 2 + 40;
      const trayH = Math.max(116, H - trayTop - 18);
      for (let i = 0; i < this.totalPieces; i++) {
        const colIdx = i % 2;
        const rowIdx = Math.floor(i / 2);
        const rowsInTray = Math.ceil(this.totalPieces / 2);
        traySlots.push({
          x: W * (colIdx === 0 ? 0.28 : 0.72),
          y: trayTop + ((rowIdx + 0.5) / rowsInTray) * trayH,
        });
      }
    } else {
      const trayLeft = boardX + boardW / 2 + 46;
      const trayW = Math.max(140, W - trayLeft - 24);
      for (let i = 0; i < this.totalPieces; i++) {
        const colIdx = this.totalPieces === 2 ? 0 : i % 2;
        const rowIdx = this.totalPieces === 2 ? i : Math.floor(i / 2);
        const colsInTray = this.totalPieces === 2 ? 1 : 2;
        traySlots.push({
          x: trayLeft + ((colIdx + 0.5) / colsInTray) * trayW,
          y: H * (0.28 + rowIdx * 0.44),
        });
      }
    }
    Phaser.Utils.Array.Shuffle(traySlots);

    const trayScale = isPortrait ? 0.76 : 0.72;
    let slotIdx = 0;

    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const key = `piece_${r}_${c}_${Date.now()}`;
        const canvasTex = this.textures.createCanvas(
          key,
          Math.max(2, Math.round(pieceW)),
          Math.max(2, Math.round(pieceH))
        );
        if (canvasTex) {
          const ctx = canvasTex.getContext();
          ctx.save();
          const rad = 12;
          const pw = canvasTex.width;
          const ph = canvasTex.height;
          ctx.beginPath();
          ctx.moveTo(rad, 0);
          ctx.lineTo(pw - rad, 0);
          ctx.quadraticCurveTo(pw, 0, pw, rad);
          ctx.lineTo(pw, ph - rad);
          ctx.quadraticCurveTo(pw, ph, pw - rad, ph);
          ctx.lineTo(rad, ph);
          ctx.quadraticCurveTo(0, ph, 0, ph - rad);
          ctx.lineTo(0, rad);
          ctx.quadraticCurveTo(0, 0, rad, 0);
          ctx.closePath();
          ctx.clip();
          ctx.drawImage(srcTex, c * cellSrcW, r * cellSrcH, cellSrcW, cellSrcH, 0, 0, pw, ph);
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 6;
          ctx.stroke();
          ctx.restore();
          canvasTex.refresh();
        }

        const targetX = boardX - boardW / 2 + (c + 0.5) * pieceW;
        const targetY = boardY - boardH / 2 + (r + 0.5) * pieceH;
        const startPos = traySlots[slotIdx++];

        const piece = this.add.image(startPos.x, startPos.y, key);
        piece.setScale(trayScale);
        piece.setInteractive({ draggable: true, useHandCursor: true });
        piece.setDepth(10 + slotIdx);
        piece.setData('targetX', targetX);
        piece.setData('targetY', targetY);
        piece.setData('startX', startPos.x);
        piece.setData('startY', startPos.y);
        piece.setData('snapped', false);

        this.input.setDraggable(piece);
      }
    }

    this.input.on('dragstart', (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image) => {
      if (obj.getData('snapped')) return;
      audioManager.playSfx('tap');
      obj.setDepth(100);
      this.tweens.add({ targets: obj, scale: 1.04, duration: 120, ease: 'Back.easeOut' });
    });

    this.input.on(
      'drag',
      (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image, dragX: number, dragY: number) => {
        if (obj.getData('snapped')) return;
        obj.x = dragX;
        obj.y = dragY;
      }
    );

    this.input.on('dragend', (_pointer: Phaser.Input.Pointer, obj: Phaser.GameObjects.Image) => {
      if (obj.getData('snapped')) return;
      const tx = obj.getData('targetX') as number;
      const ty = obj.getData('targetY') as number;
      const dist = Phaser.Math.Distance.Between(obj.x, obj.y, tx, ty);
      const snapRadius = Math.max(pieceW * 0.62, 88);

      if (dist <= snapRadius) {
        obj.setData('snapped', true);
        obj.disableInteractive();
        obj.setDepth(5);
        audioManager.playSfx('snap');
        this.tweens.add({
          targets: obj,
          x: tx,
          y: ty,
          scale: 1,
          duration: 180,
          ease: 'Back.easeOut',
          onComplete: () => {
            this.spawnStarBurst(tx, ty);
            this.snappedCount++;
            if (this.snappedCount >= this.totalPieces) {
              audioManager.playSfx('celebrate');
              this.spawnStarBurst(boardX, boardY, 18);
              this.time.delayedCall(450, () => this.onSolved());
            }
          },
        });
      } else {
        this.tweens.add({
          targets: obj,
          x: obj.getData('startX') as number,
          y: obj.getData('startY') as number,
          scale: trayScale,
          duration: 240,
          ease: 'Cubic.easeOut',
        });
      }
    });
  }

  private spawnStarBurst(x: number, y: number, count = 8) {
    const colors = [0xffd449, 0x4ade80, 0x38bdf8, 0xfb7185, 0xc084fc];
    for (let i = 0; i < count; i++) {
      const star = this.add.star(x, y, 5, 6, 14, colors[i % colors.length]);
      star.setDepth(200);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
      const dist = 42 + Math.random() * 68;
      this.tweens.add({
        targets: star,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        angle: 180,
        duration: 620,
        ease: 'Cubic.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }
}

export const DinosaurPuzzleGame: React.FC<DinosaurPuzzleGameProps> = ({
  stars,
  onHome,
  onComplete,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const [pieceCount, setPieceCount] = useState<2 | 4>(2);
  const [seed, setSeed] = useState(0);
  const [solved, setSolved] = useState(false);

  const currentPuzzle = PUZZLE_IMAGES[puzzleIdx % PUZZLE_IMAGES.length];

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    setSolved(false);
    const width = Math.max(320, el.clientWidth);
    const height = Math.max(300, el.clientHeight);

    const scene = new DinoPuzzleScene(currentPuzzle.src, pieceCount, () => {
      setSolved(true);
      onComplete(currentPuzzle.id);
      audioManager.speakTr(`Aferin Kuzey! ${currentPuzzle.titleTr} yapbozunu tamamladın!`);
    });

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: el,
      width,
      height,
      transparent: false,
      backgroundColor: '#d9f9cf',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
    });

    return () => {
      game.destroy(true);
    };
  }, [currentPuzzle.id, currentPuzzle.src, currentPuzzle.titleTr, pieceCount, seed, onComplete]);

  const goNextPuzzle = () => {
    setSolved(false);
    setPuzzleIdx((idx) => (idx + 1) % PUZZLE_IMAGES.length);
  };

  return (
    <div className="app-shell" style={{ background: 'linear-gradient(180deg, #bae6fd 0%, #e0f7fa 50%, #dcfce7 100%)' }}>
      <TopBar
        title={`Yapboz: ${currentPuzzle.titleTr}`}
        stars={stars}
        onHome={onHome}
        voicePrompt="Dinozor parçalarını parmağınla tutup resmin üzerine sürükle Kuzey!"
      />

      <div className="game-stage-wrapper" style={{ gap: 8 }}>
        {/* Direct Visual Dinosaur Picker Strip (All 18 Flow Dinosaurs & Scenes!) */}
        <div
          className="floating-friends"
          style={{ padding: '2px 2px 4px', flexShrink: 0 }}
          aria-label="Yapboz Dinozoru Seç"
        >
          {PUZZLE_IMAGES.map((item, idx) => {
            const active = idx === puzzleIdx;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.titleTr}
                onClick={() => {
                  audioManager.playSfx('pop');
                  audioManager.speakTr(`${item.titleTr} yapbozu!`);
                  setSolved(false);
                  setPuzzleIdx(idx);
                }}
                style={{
                  flexShrink: 0,
                  width: 62,
                  height: 52,
                  borderRadius: 16,
                  padding: 3,
                  background: '#ffffff',
                  border: active ? '4px solid #f59e0b' : '3px solid #ffffff',
                  boxShadow: active ? '0 4px 12px rgba(245,158,11,0.38)' : '0 3px 8px rgba(0,0,0,0.12)',
                  overflow: 'hidden',
                }}
              >
                <img
                  src={item.src}
                  alt={item.titleTr}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 11 }}
                />
              </button>
            );
          })}
        </div>

        <div ref={containerRef} className="phaser-canvas-box" />

        <div className="control-strip">
          <button
            type="button"
            className={`pill-btn ${pieceCount === 2 ? 'active' : 'secondary'}`}
            style={{ minHeight: 48, padding: '8px 14px', fontSize: '0.95rem' }}
            onClick={() => {
              audioManager.playSfx('tap');
              setPieceCount(2);
            }}
          >
            2 Parça
          </button>

          <button
            type="button"
            className={`pill-btn ${pieceCount === 4 ? 'active' : 'secondary'}`}
            style={{ minHeight: 48, padding: '8px 14px', fontSize: '0.95rem' }}
            onClick={() => {
              audioManager.playSfx('tap');
              setPieceCount(4);
            }}
          >
            4 Parça
          </button>

          <button
            type="button"
            className="pill-btn secondary"
            style={{ minHeight: 48, padding: '8px 14px', fontSize: '0.95rem' }}
            onClick={() => {
              audioManager.playSfx('tap');
              setSeed((s) => s + 1);
            }}
          >
            <RefreshCw size={18} />
            Karıştır
          </button>

          <button
            type="button"
            className="pill-btn"
            style={{ minHeight: 48, padding: '8px 14px', fontSize: '0.95rem' }}
            onClick={() => {
              audioManager.playSfx('pop');
              goNextPuzzle();
            }}
          >
            Sonraki
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <CelebrationModal
        open={solved}
        title="Harikasın Kuzey!"
        subtitle={`${currentPuzzle.titleTr} yapbozunu tamamladın! ⭐`}
        imageSrc={currentPuzzle.src}
        buttonLabel="Sonraki Yapboz!"
        onContinue={goNextPuzzle}
      />
    </div>
  );
};
