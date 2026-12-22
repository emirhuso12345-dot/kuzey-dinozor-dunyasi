import React from 'react';
import { Settings, Star, Volume2, Film, Puzzle, Boxes, Sparkles, Bone, Grid2X2, BookOpen } from 'lucide-react';
import { DINOSAURS, SCENES, CARTOON_VIDEOS } from '../data/assets';
import { ScreenId } from '../types';
import { audioManager } from '../services/audioManager';

interface HomeIslandScreenProps {
  stars: number;
  onNavigate: (screen: ScreenId) => void;
  onOpenParentSettings: () => void;
}

interface MenuCard {
  id: ScreenId;
  titleTr: string;
  subTr: string;
  image: string;
  gradient: string;
  voiceTr: string;
  featured?: boolean;
  icon: React.ReactNode;
}

const MENU_CARDS: MenuCard[] = [
  {
    id: 'cartoons',
    titleTr: 'Dinozor Çizgi Filmleri',
    subTr: `${CARTOON_VIDEOS.length} kısa + YouTube uzun videolar!`,
    image: CARTOON_VIDEOS[1].thumbnail,
    gradient: 'linear-gradient(135deg, #fb7185 0%, #f43f5e 100%)',
    voiceTr: 'Dinozor çizgi filmleri! Kısa ve uzun YouTube çizgi filmlerini seçip izleyebilirsin!',
    featured: true,
    icon: <Film size={22} />,
  },
  {
    id: 'puzzle',
    titleTr: 'Dinozor Yapboz',
    subTr: 'Parçaları birleştir',
    image: SCENES.puzzlePreview.src,
    gradient: 'linear-gradient(145deg, #38bdf8 0%, #0284c7 100%)',
    voiceTr: 'Dinozor yapbozu! Parçaları yerine sürükle!',
    icon: <Puzzle size={20} />,
  },
  {
    id: 'blocks',
    titleTr: 'Dinozor Blokları',
    subTr: 'Kule yap ve diz',
    image: SCENES.blocksScene.src,
    gradient: 'linear-gradient(145deg, #fbbf24 0%, #ea580c 100%)',
    voiceTr: 'Dinozor blokları! Büyük bloklarla kule yapalım!',
    icon: <Boxes size={20} />,
  },
  {
    id: 'jump',
    titleTr: 'Zıplama Macerası',
    subTr: 'Yumurta ve yıldız topla',
    image: SCENES.jumpMeadow.src,
    gradient: 'linear-gradient(145deg, #4ade80 0%, #16a34a 100%)',
    voiceTr: 'Zıplama macerası! Ekrana dokun, Bebek T-Reks zıplasın!',
    icon: <Sparkles size={20} />,
  },
  {
    id: 'fossil',
    titleTr: 'Fosil Macerası',
    subTr: 'Kemikleri birleştir',
    image: SCENES.fossilDig.src,
    gradient: 'linear-gradient(145deg, #fb923c 0%, #b45309 100%)',
    voiceTr: 'Fosil macerası! Dinozor kemiklerini yerine koy!',
    icon: <Bone size={20} />,
  },
  {
    id: 'matching',
    titleTr: 'Dinozor Eşleştirme',
    subTr: 'Aynı dinozoru bul',
    image: SCENES.matchingPreview.src,
    gradient: 'linear-gradient(145deg, #c084fc 0%, #7c3aed 100%)',
    voiceTr: 'Dinozor eşleştirme! Aynı dinozor kartlarını bulalım!',
    icon: <Grid2X2 size={20} />,
  },
  {
    id: 'discovery',
    titleTr: 'Dinozorları Tanıyalım',
    subTr: `${DINOSAURS.length} dinozor • 10 sn simülasyon`,
    image: SCENES.friendsGroup.src,
    gradient: 'linear-gradient(145deg, #2dd4bf 0%, #0d9488 100%)',
    voiceTr: 'Dinozorları tanıyalım! Her dinozorun 10 saniyelik canlı tanıtımını izleyebilirsin!',
    icon: <BookOpen size={20} />,
  },
];

export const HomeIslandScreen: React.FC<HomeIslandScreenProps> = ({
  stars,
  onNavigate,
  onOpenParentSettings,
}) => {
  return (
    <div className="island-home">
      {/* Real Google Flow Island Panorama Background */}
      <div className="island-bg-layer">
        <img
          src={SCENES.islandHome.src}
          alt="Kuzey'in Dinozor Adası"
          className="island-bg-img"
        />
        <div className="island-bg-overlay" />
      </div>

      {/* Top Controls */}
      <header className="top-bar" style={{ position: 'relative', zIndex: 5 }}>
        <div className="star-badge">
          <Star size={22} fill="#f59e0b" color="#b45309" />
          <span>{stars}</span>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="round-icon-btn voice-btn"
            aria-label="Kuzey'e Hoş Geldin Sesi"
            onClick={() => {
              audioManager.unlockAndStartMusic();
              audioManager.playSfx('pop');
              audioManager.speakTr(
                'Merhaba Kuzey! Dinozor Dünyasına hoş geldin! Bugün hangi oyunu oynamak istersin?'
              );
            }}
          >
            <Volume2 size={26} strokeWidth={2.6} />
          </button>

          <button
            type="button"
            className="round-icon-btn parent-btn"
            aria-label="Ebeveyn Ayarları"
            onClick={() => {
              audioManager.playSfx('tap');
              onOpenParentSettings();
            }}
          >
            <Settings size={24} strokeWidth={2.5} />
          </button>
        </div>
      </header>

      <main className="home-content">
        {/* Hero Greeting Banner */}
        <section
          className="hero-banner"
          onClick={() => {
            audioManager.unlockAndStartMusic();
            audioManager.playSfx('roar');
            audioManager.speakTr('Merhaba Kuzey! Haydi dinozor arkadaşlarla oynayalım!');
          }}
        >
          <img
            src={DINOSAURS[0].image}
            alt="Bebek T-Reks"
            className="hero-dino-avatar"
          />
          <div className="hero-text">
            <h1>Kuzey&apos;in Dinozor Dünyası</h1>
            <p>Sevimli dinozorlarla oyna, keşfet ve çizgi film izle!</p>
          </div>
        </section>

        {/* Interactive Tap-a-Dino Friends Row */}
        <div className="floating-friends" aria-label="Dinozor Arkadaşlar">
          {DINOSAURS.slice(0, 10).map((dino, idx) => (
            <button
              key={dino.id}
              type="button"
              className="friend-bubble"
              style={{
                animationDelay: `${idx * 0.25}s`,
                borderColor: dino.color,
              }}
              aria-label={dino.nameTr}
              onClick={() => {
                audioManager.unlockAndStartMusic();
                audioManager.playSfx('pop');
                audioManager.speakTr(`Merhaba! Ben ${dino.nameTr}!`);
              }}
            >
              <img src={dino.image} alt={dino.nameTr} />
            </button>
          ))}
        </div>

        {/* All Game & Video Sections */}
        <section className="section-grid" aria-label="Oyunlar ve Çizgi Filmler">
          {MENU_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              className={`island-card ${card.featured ? 'featured-wide' : ''}`}
              style={{ background: card.gradient }}
              onClick={() => {
                audioManager.unlockAndStartMusic();
                audioManager.playSfx('tap');
                audioManager.speakTr(card.voiceTr);
                onNavigate(card.id);
              }}
            >
              <div className="island-card-img-wrap">
                <img src={card.image} alt={card.titleTr} className="island-card-img" />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div
                  className="island-card-title"
                  style={{ display: 'flex', alignItems: 'center', gap: 6, justifyContent: card.featured ? 'flex-start' : 'center' }}
                >
                  {card.icon}
                  <span>{card.titleTr}</span>
                </div>
                <div className="island-card-sub">{card.subTr}</div>
              </div>
            </button>
          ))}
        </section>
      </main>
    </div>
  );
};
