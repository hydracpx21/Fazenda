import * as THREE from 'three';
import { cloudTexture } from './textures';
import { clamp, lerp, smoothstep } from './noise';

interface SkyKey {
  t: number;
  top: string;
  horizon: string;
  bottom: string;
  sun: string;
  hemiSky: string;
  hemiGround: string;
  fog: string;
  light: string;
  lightIntensity: number;
  hemiIntensity: number;
  stars: number;
  glow: number;
}

const KEYS: SkyKey[] = [
  { t: 0, top: '#0a1029', horizon: '#16224a', bottom: '#0a0e1e', sun: '#b9c9ff', hemiSky: '#2c3f74', hemiGround: '#151a2b', fog: '#131d3a', light: '#a8bcff', lightIntensity: 0.8, hemiIntensity: 0.7, stars: 1, glow: 0.18 },
  { t: 4.6, top: '#121a40', horizon: '#3c3a66', bottom: '#101426', sun: '#9aa8e8', hemiSky: '#38406e', hemiGround: '#1a1e30', fog: '#2a2c50', light: '#a3b0f0', lightIntensity: 0.8, hemiIntensity: 0.7, stars: 0.75, glow: 0.3 },
  { t: 6.2, top: '#5a7fc9', horizon: '#ffb27a', bottom: '#4a4a6a', sun: '#ffcf8a', hemiSky: '#9db4e0', hemiGround: '#4a4038', fog: '#e8a888', light: '#ffc27a', lightIntensity: 1.5, hemiIntensity: 0.7, stars: 0.12, glow: 1 },
  { t: 8.5, top: '#58a8f5', horizon: '#d6ecff', bottom: '#8fb8d8', sun: '#fff4d8', hemiSky: '#a8d4ff', hemiGround: '#5a7040', fog: '#cfe8f8', light: '#fff1cf', lightIntensity: 2.5, hemiIntensity: 0.95, stars: 0, glow: 1 },
  { t: 12, top: '#3f9bf0', horizon: '#dff4ff', bottom: '#9cc8e8', sun: '#ffffff', hemiSky: '#bfe4ff', hemiGround: '#5f7a44', fog: '#d9f1ff', light: '#ffffff', lightIntensity: 2.9, hemiIntensity: 1, stars: 0, glow: 1 },
  { t: 16, top: '#4a9cf0', horizon: '#ffe6bd', bottom: '#a0c0d0', sun: '#fff0c8', hemiSky: '#c8e0f8', hemiGround: '#6a7048', fog: '#ffe8c8', light: '#ffedc0', lightIntensity: 2.5, hemiIntensity: 0.95, stars: 0, glow: 1 },
  { t: 18.6, top: '#5c4fa8', horizon: '#ff9a5a', bottom: '#7a5a70', sun: '#ffb066', hemiSky: '#a98ac8', hemiGround: '#5a4038', fog: '#e89078', light: '#ff9e5e', lightIntensity: 1.6, hemiIntensity: 0.75, stars: 0.08, glow: 1 },
  { t: 20.2, top: '#242a5e', horizon: '#7a4f7e', bottom: '#2a2a48', sun: '#c98bff', hemiSky: '#5c4f8a', hemiGround: '#2a2438', fog: '#4a3a62', light: '#8f7bd8', lightIntensity: 0.95, hemiIntensity: 0.7, stars: 0.55, glow: 0.7 },
  { t: 22, top: '#0a1029', horizon: '#16224a', bottom: '#0a0e1e', sun: '#b9c9ff', hemiSky: '#2c3f74', hemiGround: '#151a2b', fog: '#131d3a', light: '#a8bcff', lightIntensity: 0.8, hemiIntensity: 0.7, stars: 1, glow: 0.18 },
  { t: 24, top: '#0a1029', horizon: '#16224a', bottom: '#0a0e1e', sun: '#b9c9ff', hemiSky: '#2c3f74', hemiGround: '#151a2b', fog: '#131d3a', light: '#a8bcff', lightIntensity: 0.8, hemiIntensity: 0.7, stars: 1, glow: 0.18 },
];

const cA = new THREE.Color();
const cB = new THREE.Color();
const lerpHex = (a: string, b: string, t: number, out: THREE.Color) => {
  cA.set(a);
  cB.set(b);
  return out.copy(cA).lerp(cB, t);
};

const skyVert = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const skyFrag = `
varying vec3 vDir;
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uBottom;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uMoonDir;
uniform float uSunGlow;
uniform float uMoonGlow;
uniform float uStars;
uniform float uTime;

float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec3 dir = normalize(vDir);
  float y = dir.y;
  vec3 col = mix(uHorizon, uTop, smoothstep(-0.04, 0.55, y));
  col = mix(uBottom, col, smoothstep(-0.55, -0.02, y));

  float sd = max(dot(dir, uSunDir), 0.0);
  float disc = smoothstep(0.99935, 0.99965, sd);
  float glow = pow(sd, 64.0) * 0.6 + pow(sd, 8.0) * 0.16;
  col += uSunColor * (disc * 2.6 + glow) * uSunGlow;

  float md = max(dot(dir, uMoonDir), 0.0);
  float moonDisc = smoothstep(0.9990, 0.99945, md);
  float moonShade = 0.82 + 0.18 * sin(dir.x * 130.0) * sin(dir.z * 120.0);
  col += vec3(0.88, 0.92, 1.0) * moonDisc * 2.0 * uMoonGlow * moonShade;
  col += vec3(0.35, 0.45, 0.75) * pow(md, 80.0) * 0.3 * uMoonGlow;

  vec3 p = dir * 120.0;
  vec3 id = floor(p);
  vec3 f = fract(p) - 0.5;
  float h = hash13(id);
  float star = smoothstep(0.32, 0.0, length(f)) * step(0.993, h);
  float twinkle = 0.6 + 0.4 * sin(uTime * 1.7 + h * 60.0);
  col += vec3(1.0, 0.98, 0.9) * star * twinkle * uStars * smoothstep(0.0, 0.12, y);

  gl_FragColor = vec4(col, 1.0);
}
`;

export interface SkyPalette {
  top: THREE.Color;
  horizon: THREE.Color;
  bottom: THREE.Color;
  sun: THREE.Color;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  fog: THREE.Color;
  light: THREE.Color;
  lightIntensity: number;
  hemiIntensity: number;
  stars: number;
  glow: number;
}

export class SkySystem {
  time = 7.6;
  day = 1;
  dayLength = 540;
  sunDir = new THREE.Vector3(0.5, 0.7, 0.3).normalize();
  moonDir = new THREE.Vector3(-0.5, -0.7, -0.3).normalize();
  nightFactor = 0;
  palette: SkyPalette = {
    top: new THREE.Color('#58a8f5'),
    horizon: new THREE.Color('#d6ecff'),
    bottom: new THREE.Color('#8fb8d8'),
    sun: new THREE.Color('#fff4d8'),
    hemiSky: new THREE.Color('#a8d4ff'),
    hemiGround: new THREE.Color('#5a7040'),
    fog: new THREE.Color('#cfe8f8'),
    light: new THREE.Color('#fff1cf'),
    lightIntensity: 2.5,
    hemiIntensity: 0.95,
    stars: 0,
    glow: 1,
  };
  readonly sunLight: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  private sky: THREE.Mesh;
  private uniforms: Record<string, THREE.IUniform>;
  private clouds: THREE.Sprite[] = [];
  private cloudSpeed: number[] = [];

  constructor(private scene: THREE.Scene, shadowSize = 2048) {
    const geo = new THREE.SphereGeometry(900, 40, 24);
    this.uniforms = {
      uTop: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() },
      uBottom: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3() },
      uSunColor: { value: new THREE.Color() },
      uMoonDir: { value: new THREE.Vector3() },
      uSunGlow: { value: 1 },
      uMoonGlow: { value: 0 },
      uStars: { value: 0 },
      uTime: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: skyVert,
      fragmentShader: skyFrag,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.sky = new THREE.Mesh(geo, mat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1000;
    scene.add(this.sky);

    this.hemi = new THREE.HemisphereLight(0xa8d4ff, 0x5a7040, 0.95);
    scene.add(this.hemi);

    this.sunLight = new THREE.DirectionalLight(0xffffff, 2.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 360;
    this.sunLight.shadow.camera.left = -60;
    this.sunLight.shadow.camera.right = 60;
    this.sunLight.shadow.camera.top = 60;
    this.sunLight.shadow.camera.bottom = -60;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.04;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    scene.fog = new THREE.Fog(0xcfe8f8, 80, 470);

    const tex = cloudTexture();
    for (let i = 0; i < 20; i++) {
      const matC = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        opacity: 0.9,
        fog: false,
      });
      const s = new THREE.Sprite(matC);
      const ang = Math.random() * Math.PI * 2;
      const rad = 120 + Math.random() * 560;
      s.position.set(Math.cos(ang) * rad, 78 + Math.random() * 48, Math.sin(ang) * rad);
      const sc = 70 + Math.random() * 110;
      s.scale.set(sc, sc * 0.5, 1);
      s.userData.baseY = s.position.y;
      this.clouds.push(s);
      this.cloudSpeed.push(0.5 + Math.random() * 1.1);
      scene.add(s);
    }
  }

  get clockString(): string {
    const h = Math.floor(this.time);
    const m = Math.floor((this.time - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  get isNight(): boolean {
    return this.nightFactor > 0.5;
  }

  update(dt: number, camera: THREE.Camera, focus: THREE.Vector3) {
    const prev = this.time;
    this.time += (dt * 24) / this.dayLength;
    while (this.time >= 24) {
      this.time -= 24;
      this.day += 1;
    }

    let i = 0;
    for (let k = 0; k < KEYS.length - 1; k++) {
      if (this.time >= KEYS[k].t && this.time <= KEYS[k + 1].t) {
        i = k;
        break;
      }
    }
    const a = KEYS[i];
    const b = KEYS[i + 1] ?? KEYS[KEYS.length - 1];
    const span = Math.max(0.0001, b.t - a.t);
    const t = clamp((this.time - a.t) / span, 0, 1);
    const p = this.palette;
    lerpHex(a.top, b.top, t, p.top);
    lerpHex(a.horizon, b.horizon, t, p.horizon);
    lerpHex(a.bottom, b.bottom, t, p.bottom);
    lerpHex(a.sun, b.sun, t, p.sun);
    lerpHex(a.hemiSky, b.hemiSky, t, p.hemiSky);
    lerpHex(a.hemiGround, b.hemiGround, t, p.hemiGround);
    lerpHex(a.fog, b.fog, t, p.fog);
    lerpHex(a.light, b.light, t, p.light);
    p.lightIntensity = lerp(a.lightIntensity, b.lightIntensity, t);
    p.hemiIntensity = lerp(a.hemiIntensity, b.hemiIntensity, t);
    p.stars = lerp(a.stars, b.stars, t);
    p.glow = lerp(a.glow, b.glow, t);

    const el = Math.sin(((this.time - 6) / 12) * Math.PI) * 1.12;
    const az = ((this.time - 6) / 12) * Math.PI;
    this.sunDir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)).normalize();
    this.moonDir.copy(this.sunDir).multiplyScalar(-1);
    this.nightFactor = smoothstep(0.06, -0.2, this.sunDir.y);

    const u = this.uniforms;
    (u.uTop.value as THREE.Color).copy(p.top);
    (u.uHorizon.value as THREE.Color).copy(p.horizon);
    (u.uBottom.value as THREE.Color).copy(p.bottom);
    (u.uSunDir.value as THREE.Vector3).copy(this.sunDir);
    (u.uMoonDir.value as THREE.Vector3).copy(this.moonDir);
    (u.uSunColor.value as THREE.Color).copy(p.sun);
    u.uSunGlow.value = p.glow * smoothstep(-0.16, 0.04, this.sunDir.y);
    u.uMoonGlow.value = this.nightFactor;
    u.uStars.value = p.stars;
    u.uTime.value += dt;

    const lightDir = this.sunDir.y > -0.04 ? this.sunDir : this.moonDir;
    this.sunLight.position.copy(focus).addScaledVector(lightDir, 140);
    this.sunLight.target.position.copy(focus);
    this.sunLight.target.updateMatrixWorld();
    this.sunLight.color.copy(p.light);
    this.sunLight.intensity = p.lightIntensity * (this.sunDir.y > -0.04 ? 1 : 0.75);
    this.hemi.color.copy(p.hemiSky);
    this.hemi.groundColor.copy(p.hemiGround);
    this.hemi.intensity = p.hemiIntensity;

    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(p.fog);
    fog.near = lerp(70, 45, this.nightFactor);
    fog.far = lerp(470, 360, this.nightFactor);

    this.sky.position.copy(camera.position);

    const cloudTint = p.horizon.clone().lerp(new THREE.Color('#ffffff'), 0.55);
    for (let ci = 0; ci < this.clouds.length; ci++) {
      const c = this.clouds[ci];
      c.position.x += this.cloudSpeed[ci] * dt;
      if (c.position.x > 760) c.position.x = -760;
      (c.material as THREE.SpriteMaterial).color.copy(cloudTint);
      (c.material as THREE.SpriteMaterial).opacity = 0.55 + 0.4 * (1 - this.nightFactor);
      c.position.y = (c.userData.baseY as number) + Math.sin(this.time * 0.3 + ci) * 2;
    }
  }
}
