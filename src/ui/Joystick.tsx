import { useRef } from 'react';
import type { Game } from '../game/Game';

export function Joystick({ game }: { game: Game }) {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<number | null>(null);

  const setKnob = (x: number, y: number) => {
    if (knobRef.current) knobRef.current.style.transform = `translate(${x}px, ${y}px)`;
  };

  const update = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const max = rect.width / 2 - 8;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    setKnob(dx, dy);
    const nx = dx / max;
    const ny = -dy / max;
    game.setMoveInput(nx, ny, Math.hypot(nx, ny) > 0.94);
  };

  const release = () => {
    pointerRef.current = null;
    setKnob(0, 0);
    game.setMoveInput(0, 0);
  };

  return (
    <div className="joystick-wrap" aria-label="Controle de movimento">
      <div
        className="joystick-base"
        ref={baseRef}
        onPointerDown={(e) => {
          e.preventDefault();
          pointerRef.current = e.pointerId;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          update(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerRef.current !== e.pointerId) return;
          e.preventDefault();
          update(e.clientX, e.clientY);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}
      />
      <div className="joystick-knob" ref={knobRef} />
      <div className="joystick-label">mover</div>
    </div>
  );
}
