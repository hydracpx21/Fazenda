import * as THREE from 'three';
import { addOutline, toon } from './materials';
import { brickTexture } from './textures';
import { Terrain, WATER_LEVEL } from './terrain';

export type PieceType = 'wall' | 'floor' | 'ramp';
export type BuildMaterial = 'wood' | 'stone';

export interface BuildPiece {
  id: number;
  type: PieceType;
  x: number;
  z: number;
  y: number;
  rot: number;
  mat: BuildMaterial;
  group: THREE.Group;
  anim: number;
}

export const GRID = 4;
export const MAX_PIECES = 180;

const COSTS: Record<PieceType, Record<BuildMaterial, { wood: number; stone: number }>> = {
  wall: { wood: { wood: 10, stone: 0 }, stone: { wood: 0, stone: 14 } },
  floor: { wood: { wood: 8, stone: 0 }, stone: { wood: 0, stone: 11 } },
  ramp: { wood: { wood: 12, stone: 0 }, stone: { wood: 0, stone: 16 } },
};

export function buildCost(type: PieceType, mat: BuildMaterial): { wood: number; stone: number } {
  return COSTS[type][mat];
}

const wallGeo = new THREE.BoxGeometry(GRID, 3.4, 0.3);
const floorGeo = new THREE.BoxGeometry(GRID, 0.24, GRID);
const rampGeo = new THREE.BoxGeometry(GRID, 0.24, 4.65);
const studGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.13, 10);

const wallMats: Record<BuildMaterial, THREE.Material> = {
  wood: toon('#ffffff', { map: brickTexture('#b57f49', '#8a5c30', 'wood') }),
  stone: toon('#ffffff', { map: brickTexture('#aeb5bd', '#7c838c', 'stone') }),
};
const sideMats: Record<BuildMaterial, THREE.Material> = {
  wood: toon('#9a6a3d'),
  stone: toon('#8e959d'),
};
const ghostMat = new THREE.MeshBasicMaterial({
  color: '#8ef2a5',
  transparent: true,
  opacity: 0.4,
  depthWrite: false,
  toneMapped: false,
});

export class BuildSystem {
  readonly group = new THREE.Group();
  readonly pieces: BuildPiece[] = [];
  private ghost = new THREE.Group();
  private ghostWall: THREE.Mesh;
  private ghostFloor: THREE.Mesh;
  private ghostRamp: THREE.Mesh;
  private ghostBase: THREE.Mesh;
  private nextId = 1;
  ghostX = 0;
  ghostZ = 0;
  ghostY = 0;
  ghostRot = 0;
  ghostValid = false;
  ghostActive = false;

  constructor(private scene: THREE.Scene, private terrain: Terrain) {
    scene.add(this.group);
    this.group.name = 'builds';

    this.ghostWall = new THREE.Mesh(wallGeo, ghostMat);
    this.ghostFloor = new THREE.Mesh(floorGeo, ghostMat);
    this.ghostRamp = new THREE.Mesh(rampGeo, ghostMat);
    this.ghostWall.position.y = 1.7;
    this.ghostFloor.position.y = 0.12;
    this.ghostRamp.position.y = 1.18;
    this.ghostRamp.rotation.x = -0.54;
    this.ghost.add(this.ghostWall, this.ghostFloor, this.ghostRamp);

    const baseGeo = new THREE.RingGeometry(1.5, 1.7, 32);
    baseGeo.rotateX(-Math.PI / 2);
    this.ghostBase = new THREE.Mesh(baseGeo, new THREE.MeshBasicMaterial({ color: '#8ef2a5', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
    this.ghostBase.position.y = 0.15;
    this.ghost.add(this.ghostBase);
    this.ghost.visible = false;
    scene.add(this.ghost);
  }

  private buildPieceMesh(type: PieceType, mat: BuildMaterial): THREE.Group {
    const g = new THREE.Group();
    if (type === 'wall') {
      const m = new THREE.Mesh(wallGeo, [wallMats[mat], wallMats[mat], sideMats[mat], sideMats[mat], wallMats[mat], wallMats[mat]]);
      m.castShadow = true;
      m.receiveShadow = true;
      addOutline(m, 0.02);
      m.position.y = 1.7;
      g.add(m);
      for (let i = 0; i < 4; i++) {
        const stud = new THREE.Mesh(studGeo, sideMats[mat]);
        stud.position.set(-1.5 + i, 3.47, 0);
        stud.castShadow = true;
        g.add(stud);
      }
    } else if (type === 'floor') {
      const m = new THREE.Mesh(floorGeo, [sideMats[mat], sideMats[mat], wallMats[mat], sideMats[mat], sideMats[mat], sideMats[mat]]);
      m.castShadow = true;
      m.receiveShadow = true;
      addOutline(m, 0.02);
      m.position.y = 0.12;
      g.add(m);
      for (const sx of [-1.55, 1.55]) {
        for (const sz of [-1.55, 1.55]) {
          const stud = new THREE.Mesh(studGeo, sideMats[mat]);
          stud.position.set(sx, 0.3, sz);
          g.add(stud);
        }
      }
    } else {
      const m = new THREE.Mesh(rampGeo, wallMats[mat]);
      m.castShadow = true;
      m.receiveShadow = true;
      addOutline(m, 0.02);
      m.rotation.x = -0.54;
      m.position.y = 1.18;
      g.add(m);
      for (const sx of [-1.9, 1.9]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 4.65), sideMats[mat]);
        rail.rotation.x = -0.54;
        rail.position.set(sx, 1.2, 0);
        rail.castShadow = true;
        g.add(rail);
      }
    }
    return g;
  }

  canPlace(type: PieceType, mat: BuildMaterial, cx: number, cz: number, resources: { wood: number; stone: number }): boolean {
    const cost = buildCost(type, mat);
    if (resources.wood < cost.wood || resources.stone < cost.stone) return false;
    if (this.pieces.length >= MAX_PIECES) return false;
    if (this.terrain.heightAt(cx, cz) < WATER_LEVEL + 0.2) return false;
    for (const p of this.pieces) {
      if (Math.abs(p.x - cx) < 0.5 && Math.abs(p.z - cz) < 0.5 && p.type === type) return false;
    }
    return true;
  }

  updateGhost(point: THREE.Vector3 | null, rot: number, type: PieceType, mat: BuildMaterial, resources: { wood: number; stone: number }) {
    if (!point) {
      this.ghost.visible = false;
      this.ghostActive = false;
      return;
    }
    const cx = Math.round(point.x / GRID) * GRID;
    const cz = Math.round(point.z / GRID) * GRID;
    const y = this.terrain.heightAt(cx, cz);
    const snapped = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2);
    this.ghostX = cx;
    this.ghostZ = cz;
    this.ghostY = y;
    this.ghostRot = snapped;
    this.ghostActive = true;
    this.ghostValid = this.canPlace(type, mat, cx, cz, resources);
    this.ghost.visible = true;
    this.ghost.position.set(cx, y, cz);
    this.ghost.rotation.y = snapped;
    this.ghostWall.visible = type === 'wall';
    this.ghostFloor.visible = type === 'floor';
    this.ghostRamp.visible = type === 'ramp';
    const col = this.ghostValid ? '#8ef2a5' : '#ff6b6b';
    ghostMat.color.set(col);
    (this.ghostBase.material as THREE.MeshBasicMaterial).color.set(col);
  }

  place(type: PieceType, mat: BuildMaterial): BuildPiece | null {
    if (!this.ghostActive || !this.ghostValid) return null;
    const g = this.buildPieceMesh(type, mat);
    g.position.set(this.ghostX, this.ghostY, this.ghostZ);
    g.rotation.y = this.ghostRot;
    g.scale.setScalar(0.55);
    this.group.add(g);
    const piece: BuildPiece = {
      id: this.nextId++,
      type,
      x: this.ghostX,
      z: this.ghostZ,
      y: this.ghostY,
      rot: this.ghostRot,
      mat,
      group: g,
      anim: 0,
    };
    this.pieces.push(piece);
    return piece;
  }

  removeAt(point: THREE.Vector3): BuildPiece | null {
    let best: BuildPiece | null = null;
    let bestD = 3.4;
    for (const p of this.pieces) {
      const d = Math.hypot(p.x - point.x, p.z - point.z);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (!best) return null;
    const idx = this.pieces.indexOf(best);
    if (idx >= 0) this.pieces.splice(idx, 1);
    this.group.remove(best.group);
    return best;
  }

  findAt(point: THREE.Vector3, radius = 2.6): BuildPiece | null {
    let best: BuildPiece | null = null;
    let bestD = radius;
    for (const p of this.pieces) {
      const d = Math.hypot(p.x - point.x, p.z - point.z);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  resolveCollision(pos: THREE.Vector3, radius: number) {
    for (const p of this.pieces) {
      if (p.type !== 'wall') continue;
      const cos = Math.cos(p.rot);
      const sin = Math.sin(p.rot);
      const hx = Math.abs(cos) * (GRID / 2) + Math.abs(sin) * 0.15 + radius;
      const hz = Math.abs(sin) * (GRID / 2) + Math.abs(cos) * 0.15 + radius;
      const dx = pos.x - p.x;
      const dz = pos.z - p.z;
      if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
        const ox = hx - Math.abs(dx);
        const oz = hz - Math.abs(dz);
        if (ox < oz) pos.x += Math.sign(dx || 1) * ox;
        else pos.z += Math.sign(dz || 1) * oz;
      }
    }
  }

  /** Highest built surface the player can stand on at this position. */
  supportHeight(x: number, z: number, playerY: number): number {
    let best = -Infinity;
    for (const p of this.pieces) {
      if (p.type === 'wall') continue;
      const dx = x - p.x;
      const dz = z - p.z;
      const cos = Math.cos(-p.rot);
      const sin = Math.sin(-p.rot);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) > GRID / 2 - 0.1 || Math.abs(lz) > GRID / 2 - 0.1) continue;
      let top = p.y + 0.26;
      if (p.type === 'ramp') {
        const t = (lz + GRID / 2) / GRID;
        top = p.y + 0.12 + t * 2.3;
      }
      if (top <= playerY + 0.8 && top > best) best = top;
    }
    return best;
  }

  update(dt: number) {
    for (const p of this.pieces) {
      if (p.anim < 1) {
        p.anim = Math.min(1, p.anim + dt * 7);
        const t = p.anim;
        const overshoot = 1 + Math.sin(t * Math.PI) * 0.12;
        const s = (0.55 + 0.45 * t) * overshoot;
        p.group.scale.setScalar(Math.min(1.05, s));
      }
    }
    if (this.ghost.visible) {
      const pulse = 0.35 + Math.sin(performance.now() * 0.006) * 0.12;
      ghostMat.opacity = pulse;
    }
  }

  serialize() {
    return this.pieces.map((p) => ({ t: p.type, x: p.x, z: p.z, y: p.y, r: p.rot, m: p.mat }));
  }

  restore(data: Array<{ t: PieceType; x: number; z: number; y: number; r: number; m: BuildMaterial }>) {
    for (const d of data) {
      const g = this.buildPieceMesh(d.t, d.m);
      g.position.set(d.x, d.y, d.z);
      g.rotation.y = d.r;
      this.group.add(g);
      this.pieces.push({
        id: this.nextId++,
        type: d.t,
        x: d.x,
        z: d.z,
        y: d.y,
        rot: d.r,
        mat: d.m,
        group: g,
        anim: 1,
      });
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.scene.remove(this.ghost);
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) m.geometry?.dispose();
    });
  }
}
