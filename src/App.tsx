import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Game } from './game/Game';
import { UIStore, createInitialSnapshot } from './game/store';
import { clearSave, hasSave, loadSave, loadSettings, storeSettings } from './game/save';
import { StartScreen } from './ui/StartScreen';
import { Hud } from './ui/Hud';
import { QuestsPanel, SellPanel, SettingsPanel, ShopPanel } from './ui/Panels';

const TIPS = [
  'Dica: regue as plantações para elas crescerem mais rápido.',
  'Dica: corte árvores para conseguir madeira e minere pedras para construir.',
  'Dica: venda a colheita no Mercado para comprar sementes melhores.',
  'Dica: o mapa tem 1000×1000 — explore o lago, as florestas e as colinas.',
  'Dica: à noite os vagalumes iluminam a fazenda. Construa lanternas!',
  'Dica: use rampas para subir em cima das suas construções.',
  'Dica: complete missões para ganhar moedas extras.',
];

export default function App() {
  const [store] = useState(() => {
    const settings = loadSettings();
    const snap = createInitialSnapshot(hasSave());
    snap.settings = settings;
    return new UIStore(snap);
  });
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tip, setTip] = useState(0);
  const [isTouch] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 || window.innerWidth < 900;
  });

  useEffect(() => {
    if (snap.phase !== 'loading') return;
    const id = window.setInterval(() => setTip((t) => (t + 1) % TIPS.length), 1700);
    return () => window.clearInterval(id);
  }, [snap.phase]);

  useEffect(() => {
    const save = () => gameRef.current?.save();
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') save();
    };
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onVisibility);
      gameRef.current?.destroy();
      gameRef.current = null;
    };
  }, []);

  const startGame = (mode: 'new' | 'continue') => {
    if (mode === 'new') clearSave();
    const save = mode === 'continue' ? loadSave() : null;
    const settings = store.getSnapshot().settings;
    store.set({ phase: 'loading', canContinue: hasSave() });
    setTip(0);
    window.setTimeout(() => {
      try {
        if (!canvasRef.current) throw new Error('Canvas não encontrado');
        const g = new Game(canvasRef.current, store, { save, quality: settings.quality, sound: settings.sound });
        gameRef.current = g;
        (window as unknown as { __brickFarm?: Game }).__brickFarm = g;
        setGame(g);
        g.start();
      } catch (e) {
        console.error(e);
        setError(e instanceof Error ? e.message : String(e));
        store.set({ phase: 'menu' });
      }
    }, 80);
  };

  const updateSettings = (settings: { sound: boolean; quality: 'high' | 'low' }) => {
    store.set({ settings });
    storeSettings(settings);
    if (gameRef.current) {
      gameRef.current.setSound(settings.sound);
      gameRef.current.setQuality(settings.quality);
    }
  };

  const newGame = () => {
    clearSave();
    window.location.reload();
  };

  return (
    <div className="app">
      <canvas ref={canvasRef} className="game-canvas" />

      {snap.phase === 'playing' && game && (
        <>
          <div className="vignette" />
          <Hud game={game} snap={snap} isTouch={isTouch} />
          {snap.showShop && <ShopPanel game={game} snap={snap} />}
          {snap.showQuests && <QuestsPanel game={game} snap={snap} />}
          {snap.showSell && <SellPanel game={game} snap={snap} />}
          {snap.showSettings && <SettingsPanel game={game} snap={snap} onNewGame={newGame} />}
        </>
      )}

      {snap.phase === 'menu' && (
        <StartScreen
          hasSave={snap.canContinue}
          settings={snap.settings}
          onPlay={startGame}
          onSettings={updateSettings}
        />
      )}

      {snap.phase === 'loading' && (
        <div className="loading-screen">
          <div className="loading-box">
            <div className="loading-brick" />
            <div className="loading-title">Preparando a fazenda…</div>
            <div className="loading-bar">
              <span />
            </div>
            <div className="loading-tip">{TIPS[tip]}</div>
          </div>
        </div>
      )}

      {error && (
        <div className="boot-error">
          <div>
            <h2>Não foi possível iniciar o jogo 3D</h2>
            <p style={{ color: '#a9c9d6', maxWidth: 520, lineHeight: 1.5 }}>{error}</p>
            <button className="btn" onClick={() => window.location.reload()}>
              Recarregar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
