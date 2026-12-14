import * as THREE from 'three';

function makeCanvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  return canvas;
}

function toTexture(canvas: HTMLCanvasElement, repeat?: [number, number], srgb = true): THREE.Texture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

const cache = new Map<string, THREE.Texture>();
function cached(key: string, make: () => THREE.Texture): THREE.Texture {
  let t = cache.get(key);
  if (!t) {
    t = make();
    cache.set(key, t);
  }
  return t;
}

/** Big anime eyes printed on a classic minifigure head. Front of the head sits at u = 0.5. */
export function faceTexture(): THREE.Texture {
  return cached('face', () =>
    toTexture(
      makeCanvas(512, 256, (ctx, w, h) => {
        ctx.fillStyle = '#ffd93b';
        ctx.fillRect(0, 0, w, h);
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(255,255,255,0.12)');
        g.addColorStop(0.5, 'rgba(255,255,255,0)');
        g.addColorStop(1, 'rgba(160,110,0,0.10)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);

        const cx = w / 2;
        const eyeY = h * 0.47;
        const eyeDX = 62;
        for (const sign of [-1, 1]) {
          const ex = cx + sign * eyeDX;
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, 26, 34, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#fffdf7';
          ctx.fill();
          const ig = ctx.createLinearGradient(ex, eyeY - 28, ex, eyeY + 30);
          ig.addColorStop(0, '#1c7f8c');
          ig.addColorStop(0.55, '#33b7b0');
          ig.addColorStop(1, '#8fe3cf');
          ctx.beginPath();
          ctx.ellipse(ex, eyeY + 3, 17, 24, 0, 0, Math.PI * 2);
          ctx.fillStyle = ig;
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(ex, eyeY + 4, 8.5, 13, 0, 0, Math.PI * 2);
          ctx.fillStyle = '#10222c';
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(ex - 6, eyeY - 7, 5.5, 7.5, -0.4, 0, Math.PI * 2);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(ex + 6, eyeY + 12, 3, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(ex, eyeY - 3, 27, 35, 0, Math.PI * 1.06, Math.PI * 1.94);
          ctx.strokeStyle = '#2a1c12';
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(ex - 18, eyeY - 52);
          ctx.quadraticCurveTo(ex, eyeY - 61, ex + 18, eyeY - 52);
          ctx.strokeStyle = '#6b4526';
          ctx.lineWidth = 5;
          ctx.lineCap = 'round';
          ctx.stroke();
          const bg = ctx.createRadialGradient(ex + sign * 6, eyeY + 44, 2, ex + sign * 6, eyeY + 44, 26);
          bg.addColorStop(0, 'rgba(255,120,90,0.35)');
          bg.addColorStop(1, 'rgba(255,120,90,0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.ellipse(ex + sign * 6, eyeY + 44, 28, 16, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(cx, eyeY + 44, 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(180,120,10,0.35)';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx - 24, eyeY + 58);
        ctx.quadraticCurveTo(cx, eyeY + 78, cx + 24, eyeY + 58);
        ctx.strokeStyle = '#2a1c12';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.stroke();
      }),
    ),
  );
}

export function overallsTexture(back = false): THREE.Texture {
  return cached(back ? 'overalls-back' : 'overalls-front', () =>
    toTexture(
      makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#f6e8cc';
        ctx.fillRect(0, 0, w, h);
        const shade = ctx.createLinearGradient(0, 0, w, 0);
        shade.addColorStop(0, 'rgba(120,90,50,0.10)');
        shade.addColorStop(0.5, 'rgba(255,255,255,0.10)');
        shade.addColorStop(1, 'rgba(120,90,50,0.12)');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, w, h);

        const denim = ctx.createLinearGradient(0, h * 0.38, 0, h);
        denim.addColorStop(0, '#4d86c9');
        denim.addColorStop(1, '#2f5f9e');
        ctx.fillStyle = denim;
        ctx.fillRect(0, h * 0.4, w, h * 0.6);

        ctx.fillStyle = '#3a6cb0';
        ctx.fillRect(w * 0.16, h * 0.12, 34, h * 0.32);
        ctx.fillRect(w * 0.68, h * 0.12, 34, h * 0.32);
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(w * 0.2, h * 0.13);
        ctx.lineTo(w * 0.2, h * 0.42);
        ctx.moveTo(w * 0.72, h * 0.13);
        ctx.lineTo(w * 0.72, h * 0.42);
        ctx.stroke();

        if (!back) {
          ctx.fillStyle = '#3f74b8';
          roundRect(ctx, w * 0.28, h * 0.34, w * 0.44, h * 0.3, 10);
          ctx.fill();
          ctx.fillStyle = '#356aa9';
          roundRect(ctx, w * 0.36, h * 0.46, w * 0.28, h * 0.16, 6);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.25)';
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(w * 0.36, h * 0.46, w * 0.28, h * 0.16);
          ctx.setLineDash([]);
          ctx.strokeStyle = '#f2c94c';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(w * 0.5, h * 0.56);
          ctx.lineTo(w * 0.5, h * 0.44);
          ctx.stroke();
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.ellipse(w * 0.47, h * 0.45 + i * 4, 4, 2.6, -0.6, 0, Math.PI * 2);
            ctx.ellipse(w * 0.53, h * 0.45 + i * 4, 4, 2.6, 0.6, 0, Math.PI * 2);
            ctx.fillStyle = '#f2c94c';
            ctx.fill();
          }
          for (const bx of [w * 0.17, w * 0.69]) {
            ctx.beginPath();
            ctx.arc(bx + 17, h * 0.44, 8, 0, Math.PI * 2);
            ctx.fillStyle = '#f5c542';
            ctx.fill();
            ctx.strokeStyle = '#b98a14';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        } else {
          ctx.strokeStyle = '#3a6cb0';
          ctx.lineWidth = 26;
          ctx.beginPath();
          ctx.moveTo(w * 0.25, h * 0.2);
          ctx.lineTo(w * 0.75, h * 0.5);
          ctx.moveTo(w * 0.75, h * 0.2);
          ctx.lineTo(w * 0.25, h * 0.5);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.35, 9, 0, Math.PI * 2);
          ctx.fillStyle = '#f5c542';
          ctx.fill();
        }

        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(0, h * 0.4);
        ctx.lineTo(w, h * 0.4);
        ctx.stroke();
        ctx.setLineDash([]);
      }),
    ),
  );
}

/** LEGO-style studded brick surface for build pieces. */
export function brickTexture(base: string, mortar: string, key: string): THREE.Texture {
  return cached('brick-' + key, () =>
    toTexture(
      makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = mortar;
        ctx.fillRect(0, 0, w, h);
        const cols = 4;
        const rows = 4;
        const bw = w / cols;
        const bh = h / rows;
        for (let r = 0; r < rows; r++) {
          for (let c = -1; c <= cols; c++) {
            const off = r % 2 === 0 ? 0 : bw / 2;
            const x = c * bw + off + 3;
            const y = r * bh + 3;
            const grad = ctx.createLinearGradient(x, y, x, y + bh);
            grad.addColorStop(0, base);
            grad.addColorStop(1, 'rgba(0,0,0,0.18)');
            ctx.fillStyle = grad;
            roundRect(ctx, x, y, bw - 6, bh - 6, 5);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.18)';
            ctx.lineWidth = 2;
            roundRect(ctx, x + 1, y + 1, bw - 8, bh - 8, 5);
            ctx.stroke();
            for (let s = 0; s < 2; s++) {
              const sx = x + bw * (s === 0 ? 0.3 : 0.68);
              const sy = y + bh * 0.5;
              const rad = Math.min(bw, bh) * 0.16;
              const sg = ctx.createRadialGradient(sx - rad * 0.4, sy - rad * 0.5, 1, sx, sy, rad);
              sg.addColorStop(0, 'rgba(255,255,255,0.75)');
              sg.addColorStop(0.55, 'rgba(255,255,255,0.22)');
              sg.addColorStop(1, 'rgba(0,0,0,0.22)');
              ctx.beginPath();
              ctx.arc(sx, sy, rad, 0, Math.PI * 2);
              ctx.fillStyle = sg;
              ctx.fill();
              ctx.strokeStyle = 'rgba(0,0,0,0.16)';
              ctx.lineWidth = 1.5;
              ctx.stroke();
            }
          }
        }
      }),
      [1, 1],
    ),
  );
}

export function soilTexture(): THREE.Texture {
  return cached('soil', () =>
    toTexture(
      makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#5b3a25';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          const r = Math.random() * 2.4 + 0.6;
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.16)' : 'rgba(255,220,180,0.10)';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < 4; i++) {
          const x = 22 + i * 60;
          const g = ctx.createLinearGradient(x - 16, 0, x + 16, 0);
          g.addColorStop(0, 'rgba(255,200,150,0.10)');
          g.addColorStop(0.45, 'rgba(20,10,4,0.45)');
          g.addColorStop(1, 'rgba(255,200,150,0.08)');
          ctx.fillStyle = g;
          ctx.fillRect(x - 16, 0, 32, h);
        }
      }),
      [1, 1],
    ),
  );
}

export function grassBladeTexture(): THREE.Texture {
  return cached('grass-blade', () =>
    toTexture(
      makeCanvas(128, 128, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const blades: Array<[number, number, string]> = [
          [22, 0.5, '#4e9e35'], [40, 0.85, '#63b842'], [58, 0.62, '#3f8a2c'],
          [74, 1.0, '#78cc4d'], [92, 0.72, '#56a83a'], [108, 0.55, '#6cc247'],
        ];
        for (const [x, k, color] of blades) {
          const tipX = x + (x < 64 ? -12 : 12) * k;
          ctx.beginPath();
          ctx.moveTo(x - 6 * k, h);
          ctx.quadraticCurveTo(x + 4, h * 0.55, tipX, h * (1 - 0.92 * k));
          ctx.quadraticCurveTo(x + 10, h * 0.6, x + 6 * k, h);
          ctx.closePath();
          const g = ctx.createLinearGradient(0, h, 0, h * 0.15);
          g.addColorStop(0, '#2f6b22');
          g.addColorStop(0.6, color);
          g.addColorStop(1, '#a6e06a');
          ctx.fillStyle = g;
          ctx.fill();
        }
      }),
    ),
  );
}

export function flowerTexture(color: string, key: string): THREE.Texture {
  return cached('flower-' + key, () =>
    toTexture(
      makeCanvas(128, 128, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        ctx.strokeStyle = '#3f8a2c';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(w / 2, h);
        ctx.quadraticCurveTo(w / 2 - 8, h * 0.7, w / 2, h * 0.46);
        ctx.stroke();
        ctx.fillStyle = '#4e9e35';
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(w / 2 + s * 14, h * 0.72, 12, 6, s * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        const cx = w / 2;
        const cy = h * 0.4;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 14, 9, a, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.10)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fillStyle = '#ffd23f';
        ctx.fill();
        ctx.strokeStyle = 'rgba(140,90,0,0.35)';
        ctx.stroke();
      }),
    ),
  );
}

export function cloudTexture(): THREE.Texture {
  return cached('cloud', () =>
    toTexture(
      makeCanvas(256, 128, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        const blobs: Array<[number, number, number]> = [
          [0.2, 0.62, 0.18], [0.36, 0.48, 0.22], [0.55, 0.42, 0.24],
          [0.74, 0.52, 0.2], [0.87, 0.64, 0.13], [0.48, 0.66, 0.26],
        ];
        for (const [bx, by, br] of blobs) {
          const g = ctx.createRadialGradient(bx * w, by * h, 2, bx * w, by * h, br * w);
          g.addColorStop(0, 'rgba(255,255,255,1)');
          g.addColorStop(0.72, 'rgba(255,255,255,0.95)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(bx * w, by * h, br * w, 0, Math.PI * 2);
          ctx.fill();
        }
        const sh = ctx.createLinearGradient(0, h * 0.55, 0, h * 0.92);
        sh.addColorStop(0, 'rgba(200,220,240,0)');
        sh.addColorStop(1, 'rgba(190,212,235,0.55)');
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = sh;
        ctx.fillRect(0, 0, w, h);
      }),
    ),
  );
}

export function cobbleTexture(): THREE.Texture {
  return cached('cobble', () =>
    toTexture(
      makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#8d8578';
        ctx.fillRect(0, 0, w, h);
        let seed = 7;
        const rnd = () => {
          seed = (seed * 16807) % 2147483647;
          return seed / 2147483647;
        };
        const cols = 7;
        const rows = 7;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = (c + 0.5) * (w / cols) + (rnd() - 0.5) * 10;
            const y = (r + 0.5) * (h / rows) + (rnd() - 0.5) * 10;
            const rx = (w / cols) * (0.4 + rnd() * 0.1);
            const ry = (h / rows) * (0.4 + rnd() * 0.1);
            ctx.beginPath();
            ctx.ellipse(x, y, rx, ry, rnd() * 0.6, 0, Math.PI * 2);
            const g = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.3, 2, x, y, rx);
            g.addColorStop(0, '#c3bbaa');
            g.addColorStop(0.7, '#a79f8f');
            g.addColorStop(1, '#7d7568');
            ctx.fillStyle = g;
            ctx.fill();
            ctx.strokeStyle = 'rgba(60,52,42,0.4)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
      }),
      [18, 18],
    ),
  );
}

export function signTexture(text: string): THREE.Texture {
  return cached(`sign:${text}`, () =>
    toTexture(
      makeCanvas(512, 128, (ctx, w, h) => {
        ctx.fillStyle = '#f3e3c0';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(150,100,50,0.16)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 9; i++) {
          const y = 12 + i * 13;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.bezierCurveTo(w * 0.3, y + 4, w * 0.6, y - 4, w, y + 2);
          ctx.stroke();
        }
        ctx.strokeStyle = '#8a5a33';
        ctx.lineWidth = 10;
        ctx.strokeRect(6, 6, w - 12, h - 12);
        ctx.fillStyle = '#6b3f1e';
        ctx.font = '800 58px Georgia, "Times New Roman", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, w / 2, h / 2 + 4);
      }),
    ),
  );
}

export function awningTexture(): THREE.Texture {
  return cached('awning', () =>
    toTexture(
      makeCanvas(256, 128, (ctx, w, h) => {
        const stripe = 32;
        for (let i = 0; i < w / stripe; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#e8554f' : '#fff6e6';
          ctx.fillRect(i * stripe, 0, stripe, h);
        }
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(255,255,255,0.25)');
        g.addColorStop(0.6, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,0.18)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
      [1, 1],
    ),
  );
}

export function plankTexture(color: string, dark: string, key: string): THREE.Texture {
  return cached('plank-' + key, () =>
    toTexture(
      makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = dark;
        ctx.fillRect(0, 0, w, h);
        const plankW = 42;
        for (let i = 0; i < w / plankW + 1; i++) {
          const x = i * plankW;
          ctx.fillStyle = color;
          ctx.fillRect(x + 2, 0, plankW - 4, h);
          const g = ctx.createLinearGradient(x, 0, x + plankW, 0);
          g.addColorStop(0, 'rgba(255,255,255,0.10)');
          g.addColorStop(0.5, 'rgba(255,255,255,0)');
          g.addColorStop(1, 'rgba(0,0,0,0.16)');
          ctx.fillStyle = g;
          ctx.fillRect(x + 2, 0, plankW - 4, h);
          ctx.strokeStyle = 'rgba(60,35,15,0.16)';
          ctx.lineWidth = 1.5;
          for (let gLine = 0; gLine < 3; gLine++) {
            const gx = x + 8 + gLine * 10;
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            for (let y = 0; y <= h; y += 16) {
              ctx.lineTo(gx + Math.sin(y * 0.05 + i) * 2.5, y);
            }
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(40,25,12,0.55)';
          ctx.beginPath();
          ctx.arc(x + plankW / 2, 12, 2.5, 0, Math.PI * 2);
          ctx.arc(x + plankW / 2, h - 12, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }),
      [1, 1],
    ),
  );
}

export function roofTexture(color: string, key: string): THREE.Texture {
  return cached('roof-' + key, () =>
    toTexture(
      makeCanvas(256, 256, (ctx, w, h) => {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(0, 0, w, h);
        const rowH = 32;
        const tileW = 42;
        for (let r = 0; r < h / rowH + 1; r++) {
          const off = r % 2 === 0 ? 0 : tileW / 2;
          for (let c = -1; c < w / tileW + 1; c++) {
            const x = c * tileW + off;
            const y = r * rowH;
            const g = ctx.createLinearGradient(x, y, x, y + rowH);
            g.addColorStop(0, color);
            g.addColorStop(1, 'rgba(0,0,0,0.30)');
            ctx.fillStyle = g;
            roundRect(ctx, x + 2, y + 2, tileW - 4, rowH + 6, 7);
            ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.18)';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }
      }),
      [4, 2],
    ),
  );
}

export function lanternTexture(): THREE.Texture {
  return cached('lantern', () =>
    toTexture(
      makeCanvas(64, 64, (ctx, w, h) => {
        const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
        g.addColorStop(0, 'rgba(255,240,190,1)');
        g.addColorStop(0.45, 'rgba(255,196,90,0.85)');
        g.addColorStop(1, 'rgba(255,150,40,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }),
    ),
  );
}

export function disposeTextureCache() {
  for (const t of cache.values()) t.dispose();
  cache.clear();
}

export function groundDetailTexture(): THREE.Texture {
  return cached('ground-detail', () =>
    toTexture(
      makeCanvas(128, 128, (ctx, w, h) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) {
          const x = Math.random() * w;
          const y = Math.random() * h;
          ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.10)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.random() * 3 - 1.5, y - 2 - Math.random() * 3);
          ctx.stroke();
        }
        for (let i = 0; i < 500; i++) {
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.08)';
          ctx.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5);
        }
      }),
      [110, 110],
    ),
  );
}
