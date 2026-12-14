import { useState } from 'react';
import type { ReactNode } from 'react';
import type { Game } from '../game/Game';
import type { Snapshot } from '../game/store';
import { CROPS } from '../game/farming';
import { UPGRADES } from '../game/quests';
import {
  BasketIcon,
  BoltIcon,
  CheckIcon,
  CartIcon,
  ChartIcon,
  CloseIcon,
  CoinBagIcon,
  CoinIcon,
  CropIcon,
  GamepadIcon,
  GearIcon,
  LockIcon,
  QuestIcon,
  ScrollIcon,
  SeedlingIcon,
  SpeakerIcon,
  SparkleIcon,
  UpgradeIcon,
} from './icons';

function Modal({
  icon,
  title,
  subtitle,
  onClose,
  children,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="modal-backdrop"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <div className="m-icon">{icon}</div>
          <div>
            <div className="modal-title">{title}</div>
            <div className="modal-subtitle">{subtitle}</div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Fechar">
            <CloseIcon />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ShopPanel({ game, snap }: { game: Game; snap: Snapshot }) {
  const [tab, setTab] = useState<'seeds' | 'upgrades'>('seeds');
  return (
    <Modal icon={<CartIcon />} title="Loja da Fazenda" subtitle="Sementes, ferramentas e melhorias" onClose={() => game.closePanels()}>
      <div className="shop-wallet">
        <CoinIcon /> {snap.coins} moedas
      </div>
      <div className="tabs">
        <button className={`tab ${tab === 'seeds' ? 'active' : ''}`} onClick={() => setTab('seeds')}>
          <SeedlingIcon /> Sementes
        </button>
        <button className={`tab ${tab === 'upgrades' ? 'active' : ''}`} onClick={() => setTab('upgrades')}>
          <BoltIcon /> Melhorias
        </button>
      </div>

      {tab === 'seeds' && (
        <div className="seed-grid">
          {Object.values(CROPS).map((c) => {
            const locked = snap.level < c.unlockLevel;
            return (
              <div
                key={c.id}
                className={`seed-card ${locked ? 'locked' : ''}`}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (!locked) game.buySeed(c.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !locked) game.buySeed(c.id);
                }}
              >
                <div className="sc-top">
                  <span className="sc-emoji"><CropIcon id={c.id} /></span>
                  <div>
                    <div className="sc-name">{c.name}</div>
                    <div className="sc-owned">Você tem {snap.seeds[c.id] ?? 0}</div>
                  </div>
                </div>
                <div className="sc-stats">
                  <span className="sc-stat">Vende por {c.sellPrice}</span>
                  <span className="sc-stat">{c.growTime}s</span>
                  <span className="sc-stat">+{c.xp} XP</span>
                </div>
                <div className="sc-buy">
                  <span className="price">
                    <CoinIcon /> {c.seedCost}
                  </span>
                  <span className="btn small">Comprar</span>
                </div>
                {locked && (
                  <div className="sc-lock">
                    <span className="lock-emoji"><LockIcon /></span>
                    Nível {c.unlockLevel}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'upgrades' && (
        <div className="upgrade-list">
          {UPGRADES.map((u) => {
            const owned = snap.upgrades[u.id];
            return (
              <div className="upgrade-row" key={u.id}>
                <div className="u-icon"><UpgradeIcon id={u.id} /></div>
                <div className="u-info">
                  <div className="u-name">{u.name}</div>
                  <div className="u-desc">{u.desc}</div>
                </div>
                <div className="u-action">
                  {owned ? (
                    <span className="owned-badge"><CheckIcon /> Ativo</span>
                  ) : (
                    <button
                      className="btn small"
                      onClick={() => game.buyUpgrade(u.id)}
                      disabled={snap.coins < u.cost}
                    >
                      <CoinIcon /> {u.cost}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

export function QuestsPanel({ game, snap }: { game: Game; snap: Snapshot }) {
  const done = snap.quests.filter((q) => q.claimed).length;
  return (
    <Modal icon={<ScrollIcon />} title="Missões" subtitle={`${done} de ${snap.quests.length} concluídas`} onClose={() => game.closePanels()}>
      <div className="quest-list">
        {snap.quests.map((q) => (
          <div className={`quest-item ${q.claimed ? 'claimed' : ''}`} key={q.id}>
            <div className="qi-icon"><QuestIcon id={q.id} /></div>
            <div className="qi-info">
              <div className="qi-title">{q.title}</div>
              <div className="qi-track">
                <div className="qi-fill" style={{ width: `${Math.min(100, (q.progress / q.target) * 100)}%` }} />
              </div>
              <div className="qi-meta">
                {q.claimed ? 'Concluída' : `${q.progress} de ${q.target}`} · +{q.reward} moedas
              </div>
            </div>
            <div className="qi-reward">
              {q.claimed ? <CheckIcon /> : <CoinIcon />}
              {!q.claimed && q.reward}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export function SellPanel({ game, snap }: { game: Game; snap: Snapshot }) {
  const mult = snap.upgrades.backpack ? 1.2 : 1;
  const items = Object.entries(snap.inventory).filter(([, qty]) => qty > 0);
  const total = items.reduce((sum, [id, qty]) => sum + Math.round((CROPS[id]?.sellPrice ?? 0) * mult) * qty, 0);
  const count = items.reduce((sum, [, qty]) => sum + qty, 0);

  return (
    <Modal icon={<CoinBagIcon />} title="Mercado" subtitle="Venda sua colheita e ganhe moedas" onClose={() => game.closePanels()}>
      {items.length === 0 ? (
        <div className="empty-state">
          <span className="es-emoji"><BasketIcon /></span>
          Sua cesta está vazia. Plante, regue e colha para conseguir produtos!
        </div>
      ) : (
        <>
          <div className="sell-list">
            {items.map(([id, qty]) => {
              const def = CROPS[id];
              if (!def) return null;
              return (
                <div className="sell-row" key={id}>
                  <span className="s-emoji"><CropIcon id={id} /></span>
                  <span className="s-name">{def.name}</span>
                  <span className="s-qty">x{qty}</span>
                  <span className="s-value">{Math.round(def.sellPrice * mult) * qty}</span>
                </div>
              );
            })}
          </div>
          <div className="sell-total">
            <span>Total ({count} itens)</span>
            <strong>{total} moedas</strong>
          </div>
          <button className="btn" style={{ width: '100%' }} onClick={() => game.sellAll()}>
            <CoinIcon /> Vender tudo
          </button>
        </>
      )}
    </Modal>
  );
}

export function SettingsPanel({
  game,
  snap,
  onNewGame,
}: {
  game: Game;
  snap: Snapshot;
  onNewGame: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  return (
    <Modal icon={<GearIcon />} title="Ajustes" subtitle="Preferências e controles" onClose={() => game.closePanels()}>
      <div className="settings-list">
        <div className="setting-row">
          <div className="sr-icon"><SpeakerIcon /></div>
          <div className="sr-info">
            <div className="sr-name">Som</div>
            <div className="sr-desc">Efeitos sonoros do jogo</div>
          </div>
          <button
            className={`switch ${snap.settings.sound ? 'on' : ''}`}
            onClick={() => game.setSound(!snap.settings.sound)}
            aria-label="Alternar som"
          />
        </div>
        <div className="setting-row">
          <div className="sr-icon"><SparkleIcon /></div>
          <div className="sr-info">
            <div className="sr-name">Qualidade gráfica</div>
            <div className="sr-desc">Aplicada ao recarregar o jogo</div>
          </div>
          <div className="seg">
            <button
              className={snap.settings.quality === 'high' ? 'active' : ''}
              onClick={() => game.setQuality('high')}
            >
              Alta
            </button>
            <button
              className={snap.settings.quality === 'low' ? 'active' : ''}
              onClick={() => game.setQuality('low')}
            >
              Baixa
            </button>
          </div>
        </div>
        <div className="setting-row">
          <div className="sr-icon"><GamepadIcon /></div>
          <div className="sr-info">
            <div className="sr-name">Controles</div>
            <div className="sr-desc">
              Joystick / WASD para andar · arraste para olhar · botão de ação para cultivar, plantar, regar e colher
            </div>
          </div>
        </div>
        <div className="setting-row">
          <div className="sr-icon"><ChartIcon /></div>
          <div className="sr-info">
            <div className="sr-name">Desempenho</div>
            <div className="sr-desc">FPS atual: {snap.fps}</div>
          </div>
        </div>
      </div>

      <div className="danger-zone">
        <h5>Começar de novo</h5>
        <p>Apaga o progresso, as construções e a fazenda salva neste navegador.</p>
        {!confirm ? (
          <button className="btn small danger" onClick={() => setConfirm(true)}>
            Novo jogo
          </button>
        ) : (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn small danger" onClick={onNewGame}>
              Sim, apagar
            </button>
            <button className="btn small ghost" onClick={() => setConfirm(false)}>
              Cancelar
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
