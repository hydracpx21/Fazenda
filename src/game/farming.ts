import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toon } from './materials';
import { soilTexture } from './textures';
import { clamp, RNG } from './noise';
import { WATER_LEVEL, Terrain } from './terrain';

export const TILE = 2;

export interface CropDef {
  id: string;
  name: string;
  emoji: string;
  seedCost: number;
  sellPrice: number;
  growTime: number;
  xp: number;
  unlockLevel: number;
  color: string;
}

export const CROPS: Record<string, CropDef> = {
  wheat: { id: 'wheat', name: 'Trigo', emoji: '🌾', seedCost: 6, sellPrice: 14, growTime: 24, xp: 10, unlockLevel: 1, color: '#e8c15a' },
  corn: { id: 'corn', name: 'Milho', emoji: '🌽', seedCost: 12, sellPrice: 26, growTime: 38, xp: 16, unlockLevel: 1, color: '#f2c94c' },
  strawberry: { id: 'strawberry', name: 'Morango', emoji: '🍓', seedCost: 24, sellPrice: 52, growTime: 52, xp: 24, unlockLevel: 2, color: '#ff5b6e' },
  pumpkin: { id: 'pumpkin', name: 'Abóbora', emoji: '🎃', seedCost: 44, sellPrice: 96, growTime: 70, xp: 36, unlockLevel: 3, color: '#ff9a3d' },
  sunflower: { id: 'sunflower', name: 'Girassol', emoji: '🌻', seedCost: 78, sellPrice: 170, growTime: 88, xp: 50, unlockLevel: 4, color: '#ffd93b' },
};

export const CROP_LIST = Object.values(CROPS);

export interface Plot {
  gx: number;
  gz: number;
  x: number;
  z: number;
  y: number;
  watered: boolean;
  crop: string | null;
  growth: number;
  ready: boolean;
  group: THREE.Group;
  soil: THREE.Mesh;
  cropGroup: THREE.Group | null;
  ring: THREE.Mesh | null;
  seed: number;
}

const plotKey = (gx: number, gz: number) => `${gx},${gz}`;

function cropMesh(geo: THREE.BufferGeometry, color: string, emissive?: string): THREE.Mesh {
  const mat = emissive ? toon(color, { emissive, emissiveIntensity: 0.35 }) : toon(color);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

function buildWheat(): THREE.Group {
  const g = new THREE.Group();
  const rng = new RNG(11);
  for (let i = 0; i < 7; i++) {
    const x = rng.range(-0.32, 0.32);
    const z = rng.range(-0.32, 0.32);
    const h = rng.range(0.62, 0.82);
    const stem = cropMesh(new THREE.BoxGeometry(0.035, h, 0.035), '#7aa83e');
    stem.position.set(x, h / 2, z);
    stem.rotation.z = rng.range(-0.08, 0.08);
    g.add(stem);
    const head = cropMesh(new THREE.CylinderGeometry(0.045, 0.06, 0.22, 6), '#e8c15a');
    head.position.set(x, h + 0.05, z);
    g.add(head);
    for (let k = 0; k < 3; k++) {
      const grain = cropMesh(new THREE.SphereGeometry(0.035, 5, 4), '#f4d47a');
      grain.position.set(x + (k % 2 === 0 ? 0.05 : -0.05), h + 0.02 + k * 0.05, z);
      g.add(grain);
    }
  }
  return g;
}

function buildCorn(): THREE.Group {
  const g = new THREE.Group();
  const stalk = cropMesh(new THREE.CylinderGeometry(0.05, 0.07, 1.15, 7), '#5f9e3a');
  stalk.position.y = 0.575;
  g.add(stalk);
  for (let i = 0; i < 4; i++) {
    const leaf = cropMesh(new THREE.ConeGeometry(0.11, 0.62, 4), '#6cb045');
    leaf.scale.z = 0.35;
    leaf.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.9;
    leaf.rotation.y = i * 1.6;
    leaf.position.set(0, 0.5 + i * 0.16, 0);
    g.add(leaf);
  }
  for (const side of [-1, 1]) {
    const cob = cropMesh(new THREE.CylinderGeometry(0.075, 0.06, 0.26, 7), '#f2c94c');
    cob.rotation.z = side * 0.5;
    cob.position.set(side * 0.12, 0.72, 0);
    g.add(cob);
    const husk = cropMesh(new THREE.ConeGeometry(0.1, 0.3, 4), '#8cc152');
    husk.position.set(side * 0.16, 0.6, 0);
    husk.rotation.z = side * 0.5;
    g.add(husk);
  }
  return g;
}

function buildStrawberry(): THREE.Group {
  const g = new THREE.Group();
  const rng = new RNG(23);
  for (let i = 0; i < 4; i++) {
    const leaf = cropMesh(new THREE.IcosahedronGeometry(0.17, 0), '#4e9c3a');
    leaf.scale.set(1.2, 0.55, 1.2);
    leaf.position.set(rng.range(-0.22, 0.22), 0.12 + rng.range(0, 0.1), rng.range(-0.22, 0.22));
    leaf.rotation.y = rng.range(0, 3);
    g.add(leaf);
  }
  for (let i = 0; i < 5; i++) {
    const berry = cropMesh(new THREE.SphereGeometry(0.075, 8, 6), '#ff4d64');
    berry.scale.set(1, 1.15, 1);
    berry.position.set(rng.range(-0.3, 0.3), 0.1, rng.range(-0.3, 0.3));
    g.add(berry);
  }
  return g;
}

function buildPumpkin(): THREE.Group {
  const g = new THREE.Group();
  const rng = new RNG(31);
  const body = cropMesh(new THREE.SphereGeometry(0.3, 14, 10), '#ff8c1a');
  body.scale.set(1, 0.72, 1);
  body.position.y = 0.22;
  g.add(body);
  for (let i = 0; i < 4; i++) {
    const rib = cropMesh(new THREE.TorusGeometry(0.29, 0.03, 5, 14, Math.PI), '#f07a12');
    rib.rotation.y = (i / 4) * Math.PI;
    rib.rotation.x = Math.PI / 2;
    rib.position.y = 0.22;
    g.add(rib);
  }
  const stem = cropMesh(new THREE.CylinderGeometry(0.04, 0.055, 0.14, 6), '#5f7d2a');
  stem.position.y = 0.44;
  g.add(stem);
  for (let i = 0; i < 3; i++) {
    const leaf = cropMesh(new THREE.IcosahedronGeometry(0.13, 0), '#4e9c3a');
    leaf.scale.set(1.3, 0.4, 1.3);
    leaf.position.set(rng.range(-0.34, 0.34), 0.05, rng.range(-0.34, 0.34));
    g.add(leaf);
  }
  return g;
}

function buildSunflower(): THREE.Group {
  const g = new THREE.Group();
  const stem = cropMesh(new THREE.CylinderGeometry(0.045, 0.06, 1.35, 7), '#5f9e3a');
  stem.position.y = 0.675;
  g.add(stem);
  for (const side of [-1, 1]) {
    const leaf = cropMesh(new THREE.ConeGeometry(0.12, 0.42, 4), '#6cb045');
    leaf.scale.z = 0.3;
    leaf.rotation.z = side * 1.1;
    leaf.position.set(side * 0.12, 0.6, 0);
    g.add(leaf);
  }
  const flower = new THREE.Group();
  flower.position.y = 1.36;
  const center = cropMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.09, 14), '#6b4526');
  center.rotation.x = Math.PI / 2;
  flower.add(center);
  for (let i = 0; i < 10; i++) {
    const petal = cropMesh(new THREE.ConeGeometry(0.075, 0.26, 5), '#ffd93b');
    const a = (i / 10) * Math.PI * 2;
    petal.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0);
    petal.rotation.z = a - Math.PI / 2;
    flower.add(petal);
  }
  g.add(flower);
  return g;
}

const CROP_BUILDERS: Record<string, () => THREE.Group> = {
  wheat: buildWheat,
  corn: buildCorn,
  strawberry: buildStrawberry,
  pumpkin: buildPumpkin,
  sunflower: buildSunflower,
};

export class FarmSystem {
  readonly group = new THREE.Group();
  readonly plots = new Map<string, Plot>();
  private soilMat: THREE.Material;
  private soilTopMat: THREE.Material;
  private wetMat: THREE.Material;
  private time = 0;
  private ringGeo = new THREE.TorusGeometry(0.42, 0.035, 6, 20);
  private ringMat = new THREE.MeshBasicMaterial({ color: '#ffe066', toneMapped: false });
  private terrain: Terrain;

  constructor(private scene: THREE.Scene, terrain: Terrain) {
    this.terrain = terrain;
    scene.add(this.group);
    const tex = soilTexture();
    this.soilTopMat = toon('#ffffff', { map: tex });
    this.soilMat = toon('#6b4a30');
    this.wetMat = toon('#3f2a1a');
  }

  private makeSoil(x: number, y: number, z: number, wet = false): THREE.Mesh {
    const geo = new RoundedBoxGeometry(TILE - 0.1, 0.18, TILE - 0.1, 2, 0.07);
    const mesh = new THREE.Mesh(geo, [this.soilMat, this.soilMat, wet ? this.wetMat : this.soilTopMat, this.soilMat, this.soilMat, this.soilMat]);
    mesh.position.set(x, y + 0.05, z);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    return mesh;
  }

  getPlotAt(x: number, z: number): Plot | undefined {
    const gx = Math.round(x / TILE);
    const gz = Math.round(z / TILE);
    return this.plots.get(plotKey(gx, gz));
  }

  getPlotByCell(gx: number, gz: number): Plot | undefined {
    return this.plots.get(plotKey(gx, gz));
  }

  canTill(x: number, z: number): boolean {
    if (!this.terrain.isBuildable(x, z)) return false;
    const gx = Math.round(x / TILE);
    const gz = Math.round(z / TILE);
    if (this.plots.has(plotKey(gx, gz))) return false;
    const cx = gx * TILE;
    const cz = gz * TILE;
    if (this.terrain.heightAt(cx, cz) < WATER_LEVEL + 0.4) return false;
    return true;
  }

  till(x: number, z: number): Plot | null {
    if (!this.canTill(x, z)) return null;
    const gx = Math.round(x / TILE);
    const gz = Math.round(z / TILE);
    const cx = gx * TILE;
    const cz = gz * TILE;
    const y = this.terrain.heightAt(cx, cz);
    const group = new THREE.Group();
    const soil = this.makeSoil(cx, y, cz);
    group.add(soil);
    this.group.add(group);
    const plot: Plot = {
      gx,
      gz,
      x: cx,
      z: cz,
      y,
      watered: false,
      crop: null,
      growth: 0,
      ready: false,
      group,
      soil,
      cropGroup: null,
      ring: null,
      seed: Math.random() * 10,
    };
    this.plots.set(plotKey(gx, gz), plot);
    return plot;
  }

  plant(plot: Plot, cropId: string): boolean {
    if (plot.crop) return false;
    const def = CROPS[cropId];
    if (!def) return false;
    const crop = CROP_BUILDERS[cropId]();
    crop.position.y = 0.12;
    crop.scale.setScalar(0.4);
    plot.cropGroup = crop;
    plot.group.add(crop);
    plot.crop = cropId;
    plot.growth = 0;
    plot.ready = false;
    plot.watered = false;
    (plot.soil.material as THREE.Material[])[2] = this.soilTopMat;
    return true;
  }

  water(plot: Plot): boolean {
    if (!plot.crop || plot.watered) return false;
    plot.watered = true;
    (plot.soil.material as THREE.Material[])[2] = this.wetMat;
    return true;
  }

  harvest(plot: Plot, yieldBonus = 0): { crop: string; amount: number } | null {
    if (!plot.crop || !plot.ready) return null;
    const crop = plot.crop;
    const amount = 1 + yieldBonus;
    if (plot.cropGroup) {
      plot.group.remove(plot.cropGroup);
      plot.cropGroup.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          for (const mm of mats) mm.dispose();
        }
      });
    }
    if (plot.ring) {
      plot.group.remove(plot.ring);
      plot.ring = null;
    }
    plot.cropGroup = null;
    plot.crop = null;
    plot.ready = false;
    plot.growth = 0;
    plot.watered = false;
    (plot.soil.material as THREE.Material[])[2] = this.soilTopMat;
    return { crop, amount };
  }

  removePlot(plot: Plot) {
    this.plots.delete(plotKey(plot.gx, plot.gz));
    this.group.remove(plot.group);
    plot.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.geometry.dispose();
    });
  }

  update(dt: number, growMultiplier = 1) {
    this.time += dt;
    for (const plot of this.plots.values()) {
      if (!plot.crop || !plot.cropGroup) continue;
      const def = CROPS[plot.crop];
      if (!plot.ready && plot.watered) {
        plot.growth = clamp(plot.growth + (dt / def.growTime) * growMultiplier, 0, 1);
        if (plot.growth >= 1) {
          plot.ready = true;
          const ring = new THREE.Mesh(this.ringGeo, this.ringMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 1.5;
          plot.group.add(ring);
          plot.ring = ring;
        }
      }
      const stage = plot.growth < 0.34 ? 0 : plot.growth < 0.68 ? 1 : 2;
      const targetScale = [0.42, 0.68, 1.0][stage];
      const s = plot.cropGroup.scale.x + (targetScale - plot.cropGroup.scale.x) * Math.min(1, dt * 4);
      plot.cropGroup.scale.setScalar(s);
      const sway = Math.sin(this.time * 1.6 + plot.seed) * 0.035;
      plot.cropGroup.rotation.z = sway;
      plot.cropGroup.rotation.x = Math.cos(this.time * 1.2 + plot.seed) * 0.02;
      if (plot.ring) {
        plot.ring.position.y = 1.45 + Math.sin(this.time * 2.2 + plot.seed) * 0.1;
        plot.ring.rotation.z += dt * 1.2;
        const rs = 1 + Math.sin(this.time * 3 + plot.seed) * 0.08;
        plot.ring.scale.setScalar(rs);
      }
    }
  }

  serialize() {
    const out: Array<{ gx: number; gz: number; watered: boolean; crop: string | null; growth: number; ready: boolean }> = [];
    for (const p of this.plots.values()) {
      out.push({ gx: p.gx, gz: p.gz, watered: p.watered, crop: p.crop, growth: p.growth, ready: p.ready });
    }
    return out;
  }

  restore(data: Array<{ gx: number; gz: number; watered: boolean; crop: string | null; growth: number; ready: boolean }>) {
    for (const d of data) {
      const x = d.gx * TILE;
      const z = d.gz * TILE;
      const y = this.terrain.heightAt(x, z);
      const group = new THREE.Group();
      const soil = this.makeSoil(x, y, z, d.watered);
      group.add(soil);
      this.group.add(group);
      const plot: Plot = {
        gx: d.gx,
        gz: d.gz,
        x,
        z,
        y,
        watered: d.watered,
        crop: null,
        growth: d.growth,
        ready: false,
        group,
        soil,
        cropGroup: null,
        ring: null,
        seed: Math.random() * 10,
      };
      this.plots.set(plotKey(d.gx, d.gz), plot);
      if (d.crop && CROPS[d.crop]) {
        const crop = CROP_BUILDERS[d.crop]();
        crop.position.y = 0.12;
        plot.cropGroup = crop;
        plot.crop = d.crop;
        group.add(crop);
        const stage = d.growth < 0.34 ? 0 : d.growth < 0.68 ? 1 : 2;
        crop.scale.setScalar([0.42, 0.68, 1.0][stage]);
        if (d.ready) {
          plot.ready = true;
          const ring = new THREE.Mesh(this.ringGeo, this.ringMat);
          ring.rotation.x = -Math.PI / 2;
          ring.position.y = 1.5;
          group.add(ring);
          plot.ring = ring;
        }
      }
    }
  }

  countCrop(cropId: string): number {
    let n = 0;
    for (const p of this.plots.values()) if (p.crop === cropId) n++;
    return n;
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.geometry.dispose();
    });
    this.soilTopMat.dispose();
    this.soilMat.dispose();
    this.wetMat.dispose();
    this.ringGeo.dispose();
    this.ringMat.dispose();
  }
}
