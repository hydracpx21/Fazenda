import { useEffect, useRef } from 'react';
import type { Game } from '../game/Game';

export function Minimap({ game }: { game: Game }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (t - last < 140) return;
      last = t;
      const canvas = ref.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const size = canvas.width;
      const data = game.getMinimapData();
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(game.minimapBase, 0, 0, size, size);

      if (data.night) {
        ctx.fillStyle = 'rgba(8, 14, 42, 0.42)';
        ctx.fillRect(0, 0, size, size);
      }

      ctx.fillStyle = 'rgba(42,104,38,0.55)';
      for (const t of data.trees) {
        ctx.beginPath();
        ctx.arc((t.x / data.radius) * 0.5 * size + size / 2, (t.z / data.radius) * 0.5 * size + size / 2, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      const R = data.radius;
      const toX = (x: number) => (x / R) * 0.5 * size + size / 2;
      const toY = (z: number) => (z / R) * 0.5 * size + size / 2;

      ctx.fillStyle = '#b98a52';
      for (const p of data.plots) {
        const x = toX(p.x);
        const y = toY(p.z);
        ctx.fillStyle = p.ready ? '#8ef2a5' : '#b98a52';
        ctx.beginPath();
        ctx.arc(x, y, p.ready ? 2.6 : 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#ffcf7a';
      for (const b of data.builds) {
        ctx.fillRect(toX(b.x) - 1.6, toY(b.z) - 1.6, 3.2, 3.2);
      }

      const mx = toX(data.market.x);
      const my = toY(data.market.z);
      ctx.fillStyle = '#ff6b5a';
      ctx.beginPath();
      ctx.arc(mx, my, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      const px = toX(data.player.x);
      const py = toY(data.player.z);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.PI - data.player.yaw);
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(5.4, 5.6);
      ctx.lineTo(0, 2.6);
      ctx.lineTo(-5.4, 5.6);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 4;
      ctx.fill();
      ctx.strokeStyle = '#16313d';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = '800 9px Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(data.player.x)} , ${Math.round(data.player.z)}`, size / 2, size - 7);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [game]);

  return (
    <div className="minimap-frame">
      <canvas ref={ref} width={168} height={168} />
      <span className="compass">N</span>
    </div>
  );
}
