import * as THREE from 'three';
import { clamp, dist2, fbm2, lerp, smoothstep } from './noise';
import { toon } from './materials';
import { cobbleTexture, groundDetailTexture } from './textures';

export const WATER_LEVEL = 0.6;
export const SPAWN_HEIGHT = 7;
export const WORLD_SIZE = 1500;
export const PLAY_RADIUS = 468;
export const LAKE = { x: -178, z: 148, r: 82 };
const HALF = WORLD_SIZE / 2;

const waterVert = `
varying vec3 vWorld;
varying vec3 vView;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vView = cameraPosition - wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const waterFrag = `
varying vec3 vWorld;
varying vec3 vView;
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uShallow;
uniform vec3 uSky;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uNight;

void main() {
  vec3 V = normalize(vView);
  float w1 = sin(vWorld.x * 0.42 + uTime * 1.15) * 0.055;
  float w2 = sin(vWorld.z * 0.33 - uTime * 0.85) * 0.05;
  float w3 = sin((vWorld.x + vWorld.z) * 0.19 + uTime * 0.6) * 0.04;
  float w4 = cos((vWorld.x - vWorld.z) * 0.26 - uTime * 1.3) * 0.035;
  vec3 n = normalize(vec3(w1 + w3, 1.0, w2 + w4));

  float fres = pow(1.0 - max(dot(V, n), 0.0), 2.4);
  vec3 col = mix(uDeep, uShallow, clamp(fres * 1.1 + 0.12, 0.0, 1.0));
  col = mix(col, uSky, fres * 0.62);

  vec3 H = normalize(uSunDir + V);
  float spec = pow(max(dot(n, H), 0.0), 120.0);
  col += uSunColor * spec * 1.8 * (1.0 - uNight * 0.7);

  float sparkle = pow(max(dot(n, H), 0.0), 24.0) * 0.15;
  col += vec3(0.9, 0.97, 1.0) * sparkle;

  gl_FragColor = vec4(col, 0.86);
}
`;

export class Terrain {
  readonly mesh: THREE.Mesh;
  readonly water: THREE.Mesh;
  readonly plaza: THREE.Mesh;
  private waterUniforms: Record<string, THREE.IUniform>;
  readonly seed: number;

  constructor(scene: THREE.Scene, seed: number) {
    this.seed = seed;
    const seg = 240;
    const size = WORLD_SIZE;
    const positions = new Float32Array((seg + 1) * (seg + 1) * 3);
    const colors = new Float32Array((seg + 1) * (seg + 1) * 3);
    const uvs = new Float32Array((seg + 1) * (seg + 1) * 2);
    const indices: number[] = [];
    const heights = new Float32Array((seg + 1) * (seg + 1));
    const step = size / seg;

    for (let iz = 0; iz <= seg; iz++) {
      for (let ix = 0; ix <= seg; ix++) {
        const idx = iz * (seg + 1) + ix;
        const x = -HALF + ix * step;
        const z = -HALF + iz * step;
        const h = this.heightAt(x, z);
        heights[idx] = h;
        positions[idx * 3] = x;
        positions[idx * 3 + 1] = h;
        positions[idx * 3 + 2] = z;
        uvs[idx * 2] = ix / seg;
        uvs[idx * 2 + 1] = iz / seg;
      }
    }

    const grassA = new THREE.Color('#79c24a');
    const grassB = new THREE.Color('#93d65e');
    const grassDark = new THREE.Color('#5aa03a');
    const sand = new THREE.Color('#e9d3a0');
    const rock = new THREE.Color('#a49e93');
    const rockHigh = new THREE.Color('#c2bcae');
    const tmp = new THREE.Color();
    const tmp2 = new THREE.Color();

    for (let iz = 0; iz <= seg; iz++) {
      for (let ix = 0; ix <= seg; ix++) {
        const idx = iz * (seg + 1) + ix;
        const x = -HALF + ix * step;
        const z = -HALF + iz * step;
        const h = heights[idx];
        const hL = heights[iz * (seg + 1) + Math.max(0, ix - 1)];
        const hR = heights[iz * (seg + 1) + Math.min(seg, ix + 1)];
        const hD = heights[Math.max(0, iz - 1) * (seg + 1) + ix];
        const hU = heights[Math.min(seg, iz + 1) * (seg + 1) + ix];
        const dx = (hR - hL) / (2 * step);
        const dz = (hU - hD) / (2 * step);
        const slope = 1 / Math.sqrt(dx * dx + dz * dz + 1);

        const n = fbm2(x * 0.025, z * 0.025, this.seed + 3, 2) * 0.5 + 0.5;
        tmp.copy(grassA).lerp(grassB, n);
        tmp.lerp(grassDark, smoothstep(10, 3, h) * 0.45);

        const sandT = smoothstep(WATER_LEVEL + 2.2, WATER_LEVEL + 0.4, h);
        tmp.lerp(sand, sandT);

        const rockT = Math.max(smoothstep(0.9, 0.72, slope), smoothstep(26, 44, h) * 0.8);
        tmp2.copy(rock).lerp(rockHigh, smoothstep(30, 60, h));
        tmp.lerp(tmp2, clamp(rockT, 0, 1));

        colors[idx * 3] = tmp.r;
        colors[idx * 3 + 1] = tmp.g;
        colors[idx * 3 + 2] = tmp.b;
      }
    }

    for (let iz = 0; iz < seg; iz++) {
      for (let ix = 0; ix < seg; ix++) {
        const a = iz * (seg + 1) + ix;
        const b = a + 1;
        const c = a + seg + 1;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();

    const mat = toon('#ffffff', { vertexColors: true, map: groundDetailTexture() });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.receiveShadow = true;
    this.mesh.name = 'terrain';
    scene.add(this.mesh);

    this.waterUniforms = {
      uTime: { value: 0 },
      uDeep: { value: new THREE.Color('#1f6fa8') },
      uShallow: { value: new THREE.Color('#5fd0e8') },
      uSky: { value: new THREE.Color('#bfe9ff') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) },
      uSunColor: { value: new THREE.Color('#ffffff') },
      uNight: { value: 0 },
    };
    const wmat = new THREE.ShaderMaterial({
      uniforms: this.waterUniforms,
      vertexShader: waterVert,
      fragmentShader: waterFrag,
      transparent: true,
      depthWrite: false,
    });
    const wgeo = new THREE.PlaneGeometry(WORLD_SIZE + 60, WORLD_SIZE + 60, 1, 1);
    wgeo.rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(wgeo, wmat);
    this.water.position.y = WATER_LEVEL;
    this.water.renderOrder = 2;
    scene.add(this.water);

    const plazaGeo = new THREE.CircleGeometry(17, 56);
    plazaGeo.rotateX(-Math.PI / 2);
    const plazaMat = toon('#ffffff', { map: cobbleTexture() });
    this.plaza = new THREE.Mesh(plazaGeo, plazaMat);
    this.plaza.position.set(0, SPAWN_HEIGHT + 0.05, 0);
    this.plaza.receiveShadow = true;
    scene.add(this.plaza);
  }

  heightAt(x: number, z: number): number {
    const ds = Math.hypot(x, z);
    let h =
      SPAWN_HEIGHT +
      fbm2(x * 0.0052 + 11.3, z * 0.0052 - 7.1, this.seed, 4) * 6.8 +
      Math.max(0, fbm2(x * 0.0014 - 33, z * 0.0014 + 21, this.seed + 17, 3)) * 19;
    const dl = dist2(x, z, LAKE.x, LAKE.z);
    const lake = smoothstep(LAKE.r * 1.7, LAKE.r * 0.4, dl);
    h = lerp(h, -5.5, lake * 0.97);
    h = lerp(h, SPAWN_HEIGHT, smoothstep(90, 28, ds));
    const rim = smoothstep(430, 680, ds);
    h += rim * (38 + Math.max(0, fbm2(x * 0.0035, z * 0.0035, this.seed + 5, 3)) * 90);
    return h;
  }

  normalAt(x: number, z: number, out = new THREE.Vector3()): THREE.Vector3 {
    const e = 0.75;
    const hl = this.heightAt(x - e, z);
    const hr = this.heightAt(x + e, z);
    const hd = this.heightAt(x, z - e);
    const hu = this.heightAt(x, z + e);
    out.set((hl - hr) / (2 * e), 1, (hd - hu) / (2 * e)).normalize();
    return out;
  }

  slopeAt(x: number, z: number): number {
    return this.normalAt(x, z).y;
  }

  isWater(x: number, z: number): boolean {
    return this.heightAt(x, z) < WATER_LEVEL + 0.15;
  }

  isBuildable(x: number, z: number): boolean {
    const h = this.heightAt(x, z);
    if (h < WATER_LEVEL + 0.5) return false;
    if (Math.hypot(x, z) < 18) return false;
    return this.slopeAt(x, z) > 0.86;
  }

  /** Analytic ray march against the height field (cheap, no triangle tests). */
  raycast(origin: THREE.Vector3, dir: THREE.Vector3, maxDist = 60): THREE.Vector3 | null {
    let t = 0.6;
    let prev = 0;
    const p = new THREE.Vector3();
    while (t < maxDist) {
      p.copy(origin).addScaledVector(dir, t);
      if (p.y < this.heightAt(p.x, p.z)) {
        let lo = prev;
        let hi = t;
        for (let i = 0; i < 9; i++) {
          const mid = (lo + hi) / 2;
          p.copy(origin).addScaledVector(dir, mid);
          if (p.y < this.heightAt(p.x, p.z)) hi = mid;
          else lo = mid;
        }
        p.copy(origin).addScaledVector(dir, (lo + hi) / 2);
        return p.clone();
      }
      prev = t;
      t += 0.55;
    }
    return null;
  }

  updateWater(dt: number, sunDir: THREE.Vector3, sunColor: THREE.Color, skyColor: THREE.Color, night: number) {
    this.waterUniforms.uTime.value += dt;
    (this.waterUniforms.uSunDir.value as THREE.Vector3).copy(sunDir);
    (this.waterUniforms.uSunColor.value as THREE.Color).copy(sunColor);
    (this.waterUniforms.uSky.value as THREE.Color).copy(skyColor);
    this.waterUniforms.uNight.value = night;
  }

  buildMinimap(size = 168): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    const grassA = new THREE.Color('#79c24a');
    const grassB = new THREE.Color('#93d65e');
    const sand = new THREE.Color('#e9d3a0');
    const rock = new THREE.Color('#a49e93');
    const water = new THREE.Color('#2f86c8');
    const waterDeep = new THREE.Color('#1b5f96');
    const tmp = new THREE.Color();
    const R = PLAY_RADIUS;
    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const x = -R + ((px + 0.5) / size) * R * 2;
        const z = -R + ((py + 0.5) / size) * R * 2;
        const h = this.heightAt(x, z);
        const slope = this.slopeAt(x, z);
        if (h < WATER_LEVEL) {
          tmp.copy(water).lerp(waterDeep, smoothstep(WATER_LEVEL, -3, h));
        } else {
          const n = fbm2(x * 0.02, z * 0.02, this.seed + 3, 2) * 0.5 + 0.5;
          tmp.copy(grassA).lerp(grassB, n);
          tmp.lerp(sand, smoothstep(WATER_LEVEL + 2, WATER_LEVEL + 0.3, h));
          tmp.lerp(rock, Math.max(smoothstep(0.9, 0.7, slope), smoothstep(30, 55, h) * 0.85));
        }
        const o = (py * size + px) * 4;
        img.data[o] = Math.round(tmp.r * 255);
        img.data[o + 1] = Math.round(tmp.g * 255);
        img.data[o + 2] = Math.round(tmp.b * 255);
        img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    // plaza
    const cx = size / 2;
    const cy = size / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, (17 / (R * 2)) * size, 0, Math.PI * 2);
    ctx.fillStyle = '#c9b898';
    ctx.fill();
    return canvas;
  }

  dispose(scene: THREE.Scene) {
    scene.remove(this.mesh, this.water, this.plaza);
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.water.geometry.dispose();
    (this.water.material as THREE.Material).dispose();
    this.plaza.geometry.dispose();
    (this.plaza.material as THREE.Material).dispose();
  }
}
