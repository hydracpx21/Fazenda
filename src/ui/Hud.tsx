import type { Game } from '../game/Game';
import type { Snapshot } from '../game/store';
import type { PieceType } from '../game/building';
import { buildCost } from '../game/building';
import { CROPS } from '../game/farming';
import { Joystick } from './Joystick';
import { Minimap } from './Minimap';
import {
  ActionIcon,
  AlertIcon,
  ArrowUpIcon,
  BrickIcon,
  CartIcon,
  CheckIcon,
  CloseIcon,
  CoinBagIcon,
  CoinIcon,
  CropIcon,
  GearIcon,
  HammerIcon,
  LockIcon,
  QuestIcon,
  RotateIcon,
  ScrollIcon,
  SparkleIcon,
  StarIcon,
  StoneIcon,
  WoodIcon,
} from './icons';

const PIECES: Array<{ type: PieceType; label: string; icon: 'wall' | 'floor' | 'ramp' }> = [
  { type: 'wall', label: 'Parede', icon: 'wall' },
  { type: 'floor', label: 'Piso', icon: 'floor' },
  { type: 'ramp', label: 'Rampa', icon: 'ramp' },
];

function PieceGlyph({ type }: { type: 'wall' | 'floor' | 'ramp' }) {
  if (type === 'wall') return <BrickIcon />;
  if (type === 'floor') return <span className="glyph">▦</span>;
  return <span className="glyph">◢</span>;
}

function ToastGlyph({ kind }: { kind: string }) {
  if (kind === 'success') return <CheckIcon />;
  if (kind === 'reward') return <StarIcon />;
  if (kind === 'warn') return <AlertIcon />;
  return <SparkleIcon />;
}

export function Hud({ game, snap, isTouch }: { game: Game; snap: Snapshot; isTouch: boolean }) {
  const activeQuests = snap.quests.filter((q) => !q.claimed).slice(0, 2);
  const crops = Object.values(CROPS);
  const seedCount = snap.seeds[snap.seed] ?? 0;
  const actionKind = snap.buildMode ? 'build' : snap.targetKind;
  const actionLabel = snap.buildMode ? 'Construir' : snap.actionLabel || 'Ação';
  const showBadge = !snap.buildMode && snap.targetKind === 'plant';

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="hud-left">
          <div className="player-card glass">
            <div className="level-ring">
              <span>{snap.level}</span>
              <small>NÍVEL</small>
            </div>
            <div className="player-meta">
              <div className="player-name">
                Fazendeiro <em>{snap.day}º dia</em>
              </div>
              <div className="xp-track">
                <div className="xp-fill" style={{ width: `${Math.min(100, (snap.xp / Math.max(1, snap.xpNext)) * 100)}%` }} />
              </div>
              <div className="xp-text">
                {snap.xp} / {snap.xpNext} XP
              </div>
            </div>
          </div>

          <div className="currency-row">
            <span className="currency coins">
              <CoinIcon /> {snap.coins}
            </span>
            <span className="currency wood">
              <WoodIcon /> {snap.wood}
            </span>
            <span className="currency stone">
              <StoneIcon /> {snap.stone}
            </span>
          </div>

          <div className="day-pill-wrap">
            <div className="day-pill">
              <span className={`sun-icon ${snap.night ? 'moon' : ''}`} />
              <span className="clock">{snap.clock}</span>
              <span className="day">Dia {snap.day}</span>
            </div>
          </div>

          {activeQuests.length > 0 && (
            <div className="quest-tracker glass">
              <h4>
                <StarIcon /> Missões
              </h4>
              {activeQuests.map((q) => (
                <div className="quest-row" key={q.id}>
                  <div className="q-head">
                    <span className="q-icon">
                      <QuestIcon id={q.id} />
                    </span>
                    <span>{q.title}</span>
                    <span className="q-progress">
                      {q.progress}/{q.target}
                    </span>
                  </div>
                  <div className="quest-track">
                    <div className="quest-fill" style={{ width: `${Math.min(100, (q.progress / q.target) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="hud-right">
          <Minimap game={game} />
          <div className="panel-buttons">
            <button className="icon-btn" title="Loja" onClick={() => game.openPanel('shop', true)}>
              <CartIcon />
            </button>
            <button className="icon-btn" title="Missões" onClick={() => game.openPanel('quests', true)}>
              <ScrollIcon />
            </button>
            <button className="icon-btn" title="Mercado" onClick={() => game.openPanel('sell', true)}>
              <CoinBagIcon />
            </button>
            <button className="icon-btn" title="Ajustes" onClick={() => game.openPanel('settings', true)}>
              <GearIcon />
            </button>
          </div>
        </div>
      </div>

      <div className="toast-stack">
        {snap.toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            <span className="t-icon">
              <ToastGlyph kind={t.kind} />
            </span>
            <span>{t.text}</span>
          </div>
        ))}
      </div>

      <div className="crosshair">
        <span className="dot" />
      </div>

      {snap.hint && <div className="hint-pill">{isTouch ? snap.hint : snap.hint.replace('o joystick', 'WASD')}</div>}

      {isTouch && <Joystick game={game} />}

      <div className="action-cluster">
        <div className="action-side">
          <button className="round-btn" title="Pular" onClick={() => game.jump()}>
            <ArrowUpIcon />
            <small>Pular</small>
          </button>
          <button
            className={`round-btn ${snap.buildMode ? 'active' : ''}`}
            title="Construir"
            onClick={() => game.toggleBuild()}
          >
            <HammerIcon />
            <small>Construir</small>
          </button>
          {snap.buildMode && (
            <button className="round-btn" title="Girar peça" onClick={() => game.rotateBuild()}>
              <RotateIcon />
              <small>Girar</small>
            </button>
          )}
        </div>
        <button
          className={`action-main ${snap.actionEnabled || snap.buildMode ? '' : 'disabled'} ${snap.buildMode ? 'build' : ''}`}
          onClick={() => game.action()}
          title={actionLabel}
        >
          <span className="a-icon">
            <ActionIcon kind={actionKind} />
          </span>
          <span className="a-label">{actionLabel}</span>
          {showBadge && <span className="a-badge">{seedCount}</span>}
        </button>
      </div>

      {snap.buildMode ? (
        <div className="build-bar">
          {PIECES.map((p) => {
            const cost = buildCost(p.type, snap.buildMaterial);
            return (
              <button
                key={p.type}
                className={`build-piece ${snap.buildPiece === p.type ? 'active' : ''}`}
                onClick={() => game.setBuildPiece(p.type)}
                title={p.label}
              >
                <span className="pname">{p.label}</span>
                <PieceGlyph type={p.icon} />
                <span className="cost">
                  {cost.wood > 0 ? <WoodIcon /> : <StoneIcon />}
                  {cost.wood > 0 ? cost.wood : cost.stone}
                </span>
              </button>
            );
          })}
          <div className="mat-group">
            <button
              className={`mat-btn ${snap.buildMaterial === 'wood' ? 'active' : ''}`}
              onClick={() => game.setBuildMaterial('wood')}
            >
              Madeira
            </button>
            <button
              className={`mat-btn ${snap.buildMaterial === 'stone' ? 'active' : ''}`}
              onClick={() => game.setBuildMaterial('stone')}
            >
              Pedra
            </button>
          </div>
          <button className="build-rotate" title="Girar" onClick={() => game.rotateBuild()}>
            <RotateIcon />
          </button>
          <button className="build-exit" title="Sair do modo construção" onClick={() => game.toggleBuild()}>
            <CloseIcon />
          </button>
        </div>
      ) : (
        <div className="hotbar-wrap">
          {crops.map((c, i) => {
            const locked = snap.level < c.unlockLevel;
            return (
              <button
                key={c.id}
                className={`slot ${snap.seed === c.id ? 'selected' : ''} ${locked ? 'locked' : ''}`}
                onClick={() => game.selectSeed(c.id)}
                title={locked ? `${c.name} — nível ${c.unlockLevel}` : c.name}
              >
                <span className="slot-key">{i + 1}</span>
                <span className="slot-emoji">
                  <CropIcon id={c.id} />
                </span>
                <span className="slot-count">{snap.seeds[c.id] ?? 0}</span>
                {locked && (
                  <span className="slot-lock">
                    <LockIcon />
                  </span>
                )}
                {!isTouch && <span className="slot-name">{c.name}</span>}
              </button>
            );
          })}
          <button className="slot" onClick={() => game.toggleBuild()} title="Modo construção">
            <span className="slot-emoji">
              <BrickIcon />
            </span>
          </button>
        </div>
      )}

      {!isTouch && (
        <div className="key-hints">
          <span>
            <kbd>WASD</kbd>mover
          </span>
          <span>
            <kbd>arrastar</kbd>olhar
          </span>
          <span>
            <kbd>E</kbd>ação
          </span>
          <span>
            <kbd>B</kbd>construir
          </span>
          <span>
            <kbd>Q</kbd>girar
          </span>
          <span>
            <kbd>1-5</kbd>sementes
          </span>
        </div>
      )}
    </div>
  );
}
