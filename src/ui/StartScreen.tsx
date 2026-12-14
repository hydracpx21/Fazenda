import { useState } from 'react';
import { BrickIcon, MapIcon, MinifigIcon, MoonIcon, PhoneIcon, PlayIcon, SparkleIcon, SpeakerIcon, SunflowerIcon } from './icons';

interface Props {
  hasSave: boolean;
  settings: { sound: boolean; quality: 'high' | 'low' };
  onPlay: (mode: 'new' | 'continue') => void;
  onSettings: (settings: { sound: boolean; quality: 'high' | 'low' }) => void;
}

function MinifigHero() {
  return (
    <svg className="start-hero" viewBox="0 0 240 340" aria-hidden="true">
      <ellipse cx="120" cy="322" rx="74" ry="13" fill="rgba(30,60,30,0.22)" />
      {/* legs */}
      <g stroke="#20364f" strokeWidth="3" strokeLinejoin="round">
        <rect x="83" y="222" width="31" height="76" rx="8" fill="#3a6cb0" />
        <rect x="126" y="222" width="31" height="76" rx="8" fill="#3a6cb0" />
        <rect x="81" y="288" width="35" height="17" rx="5" fill="#2f5f9e" />
        <rect x="124" y="288" width="35" height="17" rx="5" fill="#2f5f9e" />
        <rect x="79" y="204" width="82" height="28" rx="8" fill="#2f5f9e" />
      </g>
      {/* arms */}
      <g stroke="#b98a14" strokeWidth="3" strokeLinejoin="round">
        <rect x="46" y="140" width="26" height="72" rx="11" fill="#ffd93b" transform="rotate(13 59 145)" />
        <rect x="168" y="140" width="26" height="72" rx="11" fill="#ffd93b" transform="rotate(-13 181 145)" />
        <circle cx="51" cy="218" r="14" fill="#ffd93b" />
        <circle cx="51" cy="218" r="6.5" fill="#f2c94c" />
        <circle cx="189" cy="218" r="14" fill="#ffd93b" />
        <circle cx="189" cy="218" r="6.5" fill="#f2c94c" />
      </g>
      {/* wheat in hand */}
      <g strokeLinecap="round">
        <path d="M189 206 L196 168" stroke="#c9a03f" strokeWidth="4" />
        <g fill="#f2c94c" stroke="#b98520" strokeWidth="1.6">
          <ellipse cx="191" cy="170" rx="5" ry="8" transform="rotate(-25 191 170)" />
          <ellipse cx="197" cy="164" rx="5" ry="8" transform="rotate(15 197 164)" />
          <ellipse cx="188" cy="160" rx="5" ry="8" transform="rotate(-40 188 160)" />
          <ellipse cx="199" cy="154" rx="5" ry="8" transform="rotate(25 199 154)" />
          <ellipse cx="193" cy="150" rx="4.5" ry="7" transform="rotate(-15 193 150)" />
        </g>
      </g>
      {/* torso */}
      <g stroke="#20364f" strokeWidth="3" strokeLinejoin="round">
        <path d="M80 206 L80 138 Q80 128 90 128 L150 128 Q160 128 160 138 L160 206 Z" fill="#f6e8cc" />
        <path d="M80 206 L80 172 L160 172 L160 206 Z" fill="#3f74b8" />
        <rect x="87" y="130" width="15" height="46" rx="3" fill="#3a6cb0" />
        <rect x="138" y="130" width="15" height="46" rx="3" fill="#3a6cb0" />
        <rect x="99" y="156" width="42" height="34" rx="7" fill="#3f74b8" />
        <rect x="107" y="168" width="26" height="15" rx="4" fill="#356aa9" />
      </g>
      <circle cx="94.5" cy="150" r="5.5" fill="#f5c542" stroke="#b98a14" strokeWidth="2" />
      <circle cx="145.5" cy="150" r="5.5" fill="#f5c542" stroke="#b98a14" strokeWidth="2" />
      <g stroke="#f2c94c" strokeWidth="3" strokeLinecap="round">
        <path d="M120 190 L120 176" />
        <path d="M114 180 L120 176 L126 180" />
      </g>
      {/* neck + head */}
      <rect x="107" y="118" width="26" height="16" rx="4" fill="#ffd93b" stroke="#b98a14" strokeWidth="2.5" />
      <g stroke="#c79a12" strokeWidth="3">
        <rect x="88" y="62" width="64" height="60" rx="11" fill="#ffd93b" />
      </g>
      {/* hair sides */}
      <g fill="#6b4226">
        <path d="M86 74 Q82 92 86 108 L94 108 Q90 90 93 74 Z" />
        <path d="M154 74 Q158 92 154 108 L146 108 Q150 90 147 74 Z" />
      </g>
      {/* face */}
      <g>
        <g>
          <ellipse cx="107" cy="94" rx="9" ry="11" fill="#fffdf7" />
          <ellipse cx="107" cy="95" rx="6" ry="8.5" fill="#33b7b0" />
          <ellipse cx="107" cy="96" rx="3" ry="4.5" fill="#10222c" />
          <circle cx="104.5" cy="91" r="2.2" fill="#fff" />
          <ellipse cx="133" cy="94" rx="9" ry="11" fill="#fffdf7" />
          <ellipse cx="133" cy="95" rx="6" ry="8.5" fill="#33b7b0" />
          <ellipse cx="133" cy="96" rx="3" ry="4.5" fill="#10222c" />
          <circle cx="130.5" cy="91" r="2.2" fill="#fff" />
        </g>
        <path d="M99 78 Q107 74 115 78" stroke="#6b4526" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M125 78 Q133 74 141 78" stroke="#6b4526" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <circle cx="99" cy="106" r="4.6" fill="rgba(255,120,90,0.35)" />
        <circle cx="141" cy="106" r="4.6" fill="rgba(255,120,90,0.35)" />
        <path d="M112 108 Q120 115 128 108" stroke="#2a1c12" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>
      {/* straw hat */}
      <g stroke="#b98a2e" strokeWidth="3" strokeLinejoin="round">
        <ellipse cx="120" cy="62" rx="60" ry="14" fill="#ecc35c" />
        <path d="M94 60 Q92 24 120 24 Q148 24 146 60 Z" fill="#ecc35c" />
        <path d="M94 52 Q120 60 146 52 L146 60 Q120 68 94 60 Z" fill="#b5502f" stroke="#8a3a22" />
      </g>
      <path d="M100 30 Q112 22 126 26" stroke="rgba(255,255,255,0.55)" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function StartScreen({ hasSave, settings, onPlay, onSettings }: Props) {
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="start-screen">
      <div className="sky-sun" />
      <div className="cloud c1" />
      <div className="cloud c2" />
      <div className="cloud c3" />
      <svg className="hills" viewBox="0 0 1440 420" preserveAspectRatio="none">
        <path d="M0,286 C210,208 352,258 520,238 C700,216 812,150 1010,192 C1198,232 1316,268 1440,238 L1440,420 L0,420 Z" fill="#8ed05e" />
        <path d="M0,330 C182,272 356,324 540,296 C760,260 902,318 1102,288 C1252,266 1362,298 1440,282 L1440,420 L0,420 Z" fill="#67b947" />
        <path d="M0,376 C240,342 420,388 660,366 C900,344 1082,390 1440,356 L1440,420 L0,420 Z" fill="#4a9c36" />
      </svg>
      <div className="field-lines" />
      <MinifigHero />

      <div className="start-content">
        <div className="logo-lockup">
          <div className="logo-kicker">Aventura 3D na fazenda</div>
          <h1 className="logo">
            BRICK <span>FARM</span>
          </h1>
          <div className="logo-sub"><SunflowerIcon /> Plante · Construa · Colha · Evolua</div>
        </div>

        <div className="start-features">
          <span className="feature-pill"><MapIcon /> Mapa 1000×1000</span>
          <span className="feature-pill"><MoonIcon /> Dia e noite</span>
          <span className="feature-pill"><BrickIcon /> Construção rápida</span>
          <span className="feature-pill"><MinifigIcon /> Minifigura LEGO</span>
          <span className="feature-pill"><PhoneIcon /> Mobile 3D</span>
        </div>

        <div className="start-actions">
          <button className="btn" onClick={() => (hasSave ? onPlay('continue') : onPlay('new'))}>
            <PlayIcon /> {hasSave ? 'Continuar' : 'Jogar'}
          </button>
          {hasSave && (
            <button className="btn ghost" onClick={() => setConfirm(true)}>
              Novo jogo
            </button>
          )}
        </div>

        <div className="start-settings">
          <span className="setting-pill">
            <SpeakerIcon /> Som
            <button
              className={settings.sound ? 'on' : ''}
              onClick={() => onSettings({ ...settings, sound: !settings.sound })}
            >
              {settings.sound ? 'Ligado' : 'Desligado'}
            </button>
          </span>
          <span className="setting-pill">
            <SparkleIcon /> Gráficos
            <button
              className={settings.quality === 'high' ? 'on' : ''}
              onClick={() => onSettings({ ...settings, quality: 'high' })}
            >
              Alta
            </button>
            <button
              className={settings.quality === 'low' ? 'on' : ''}
              onClick={() => onSettings({ ...settings, quality: 'low' })}
            >
              Baixa
            </button>
          </span>
        </div>
      </div>

      <div className="start-footer">Grátis no navegador · Progresso salvo automaticamente</div>

      {confirm && (
        <div className="modal-backdrop" onPointerDown={(e) => e.target === e.currentTarget && setConfirm(false)}>
          <div className="confirm-box">
            <h3>Começar um novo jogo?</h3>
            <p>O progresso atual será apagado e uma nova fazenda será gerada.</p>
            <div className="confirm-actions">
              <button className="btn small danger" onClick={() => onPlay('new')}>
                Sim, começar
              </button>
              <button className="btn small ghost" onClick={() => setConfirm(false)}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
