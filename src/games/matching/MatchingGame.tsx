import React, { useMemo, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { DINOSAURS } from '../../data/assets';
import { DinosaurAsset } from '../../types';
import { TopBar } from '../../components/TopBar';
import { CelebrationModal } from '../../components/CelebrationModal';
import { audioManager } from '../../services/audioManager';

interface MatchingGameProps {
  stars: number;
  onHome: () => void;
  onWinRound: () => void;
}

interface CardItem {
  uid: string;
  dino: DinosaurAsset;
}

function buildDeck(pairCount: number, roundSeed: number): CardItem[] {
  const rotated = [
    ...DINOSAURS.slice((roundSeed * 2) % DINOSAURS.length),
    ...DINOSAURS.slice(0, (roundSeed * 2) % DINOSAURS.length),
  ];
  const chosen = rotated.slice(0, pairCount);
  const deck: CardItem[] = [];
  chosen.forEach((dino) => {
    deck.push({ uid: `${dino.id}-a-${roundSeed}`, dino });
    deck.push({ uid: `${dino.id}-b-${roundSeed}`, dino });
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const MatchingGame: React.FC<MatchingGameProps> = ({ stars, onHome, onWinRound }) => {
  const [pairCount, setPairCount] = useState<2 | 3 | 4>(2);
  const [roundSeed, setRoundSeed] = useState(0);
  const [flippedUids, setFlippedUids] = useState<string[]>([]);
  const [matchedDinoIds, setMatchedDinoIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [won, setWon] = useState(false);

  const deck = useMemo(() => buildDeck(pairCount, roundSeed), [pairCount, roundSeed]);

  const startRound = (nextPairs: 2 | 3 | 4, nextSeed: number) => {
    setPairCount(nextPairs);
    setRoundSeed(nextSeed);
    setFlippedUids([]);
    setMatchedDinoIds([]);
    setBusy(false);
    setWon(false);
  };

  const handleCardTap = (card: CardItem) => {
    if (busy || won) return;
    if (flippedUids.includes(card.uid) || matchedDinoIds.includes(card.dino.id)) return;

    audioManager.playSfx('pop');
    const nextFlipped = [...flippedUids, card.uid];
    setFlippedUids(nextFlipped);

    if (nextFlipped.length === 2) {
      const first = deck.find((c) => c.uid === nextFlipped[0]);
      const second = card;
      if (first && first.dino.id === second.dino.id) {
        const nextMatched = [...matchedDinoIds, second.dino.id];
        setMatchedDinoIds(nextMatched);
        setFlippedUids([]);
        audioManager.playSfx('match');
        audioManager.speakTr(`Harika! İki ${second.dino.nameTr} buldun!`);

        if (nextMatched.length >= pairCount) {
          setTimeout(() => {
            setWon(true);
            audioManager.playSfx('celebrate');
            audioManager.speakTr('Aferin Kuzey! Bütün dinozorları eşleştirdin!');
            onWinRound();
          }, 550);
        }
      } else {
        // Gentle calm pause, NO penalties!
        setBusy(true);
        setTimeout(() => {
          setFlippedUids([]);
          setBusy(false);
        }, 900);
      }
    }
  };

  const handleNextLevel = () => {
    const nextPairs: 2 | 3 | 4 = pairCount === 2 ? 3 : pairCount === 3 ? 4 : 4;
    startRound(nextPairs, roundSeed + 1);
  };

  const cols = pairCount === 2 ? 2 : pairCount === 3 ? 3 : 4;

  return (
    <div
      className="app-shell"
      style={{ background: 'linear-gradient(180deg, #f3e8ff 0%, #fce7f3 55%, #dcfce7 100%)' }}
    >
      <TopBar
        title="Dinozor Eşleştirme"
        stars={stars}
        onHome={onHome}
        voicePrompt="Kartlara dokun ve aynı sevimli dinozorları bul Kuzey!"
      />

      <div
        className="game-stage-wrapper"
        style={{ justifyContent: 'space-between', alignItems: 'center' }}
      >
        {/* Cards Grid */}
        <div
          style={{
            flex: 1,
            width: '100%',
            maxWidth: 680,
            display: 'grid',
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            gap: 14,
            alignContent: 'center',
            padding: '8px 4px',
          }}
        >
          {deck.map((card) => {
            const isMatched = matchedDinoIds.includes(card.dino.id);
            const isFaceUp = isMatched || flippedUids.includes(card.uid);

            return (
              <button
                key={card.uid}
                type="button"
                onClick={() => handleCardTap(card)}
                aria-label={isFaceUp ? card.dino.nameTr : 'Kapalı Dinozor Kartı'}
                style={{
                  aspectRatio: '1 / 1.08',
                  borderRadius: 24,
                  padding: 8,
                  border: isMatched
                    ? `5px solid #22c55e`
                    : isFaceUp
                      ? `5px solid ${card.dino.color}`
                      : '5px solid #ffffff',
                  background: isFaceUp
                    ? '#ffffff'
                    : 'linear-gradient(145deg, #c084fc 0%, #8b5cf6 100%)',
                  boxShadow: isMatched
                    ? '0 0 0 4px rgba(34,197,94,0.28), 0 10px 20px rgba(0,0,0,0.14)'
                    : '0 8px 0 rgba(0,0,0,0.14), 0 12px 22px rgba(0,0,0,0.14)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  transform: isFaceUp ? 'scale(1.02)' : 'scale(1)',
                  transition: 'transform 0.22s ease, background 0.22s ease',
                  overflow: 'hidden',
                }}
              >
                {isFaceUp ? (
                  <>
                    <img
                      src={card.dino.image}
                      alt={card.dino.nameTr}
                      style={{
                        width: '100%',
                        flex: 1,
                        minHeight: 0,
                        objectFit: 'cover',
                        borderRadius: 16,
                      }}
                    />
                    <span
                      style={{
                        fontWeight: 900,
                        fontSize: 'clamp(0.8rem, 3vw, 1rem)',
                        color: card.dino.color,
                      }}
                    >
                      {card.dino.nameTr}
                    </span>
                  </>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 6,
                      color: '#ffffff',
                    }}
                  >
                    <Sparkles size={40} color="#ffd449" />
                    <span style={{ fontWeight: 900, fontSize: '1.3rem' }}>?</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Difficulty / Restart Strip */}
        <div className="control-strip">
          {([2, 3, 4] as const).map((cnt) => (
            <button
              key={cnt}
              type="button"
              className={`pill-btn ${pairCount === cnt ? 'active' : 'secondary'}`}
              onClick={() => {
                audioManager.playSfx('tap');
                startRound(cnt, roundSeed + 1);
              }}
            >
              {cnt} Çift
            </button>
          ))}

          <button
            type="button"
            className="pill-btn secondary"
            onClick={() => {
              audioManager.playSfx('pop');
              startRound(pairCount, roundSeed + 1);
            }}
          >
            <RefreshCw size={20} />
            Yeni Oyun
          </button>
        </div>
      </div>

      <CelebrationModal
        open={won}
        title="Harikasın Kuzey!"
        subtitle="Bütün sevimli dinozor çiftlerini buldun! ⭐"
        imageSrc={deck[0]?.dino.image || DINOSAURS[0].image}
        buttonLabel={pairCount < 4 ? 'Biraz Daha Zorunu Dene!' : 'Tekrar Oyna!'}
        onContinue={handleNextLevel}
      />
    </div>
  );
};
