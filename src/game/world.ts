import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addOutline, crossPlaneGeometry, glowSprite, prismGeometry, toon } from './materials';
import { awningTexture, brickTexture, flowerTexture, grassBladeTexture, lanternTexture, plankTexture, roofTexture, signTexture } from './textures';
import { RNG, clamp, dist2, lerp, smoothstep } from './noise';
import { PLAY_RADIUS, Terrain, WATER_LEVEL } from './terrain';

export type Collider =
  | { kind: 'circle'; x: number; z: number; r: number }
  | { kind: 'box'; x: number; z: number; hx: number; hz: number };

export interface TreeData {
  x: number;
  z: number;
  y: number;
  s: number;
  type: number;
  hp: number;
  alive: boolean;
}

export interface RockData {
  x: number;
  z: number;
  y: number;
  s: number;
  hp: number;
  alive: boolean;
}

const dummy = new THREE.Object3D();
const tmpColor = new THREE.Color();

export class World {
  readonly group = new THREE.Group();
  readonly trees: TreeData[] = [];
  readonly rocks: RockData[] = [];
  readonly colliders: Collider[] = [];
  readonly lanterns: THREE.PointLight[] = [];
  private treeTrunks!: THREE.InstancedMesh;
  private treeLeaves!: THREE.InstancedMesh;
  private treePines!: THREE.InstancedMesh;
  private stumps!: THREE.InstancedMesh;
  private rockMesh!: THREE.InstancedMesh;
  private windowMats: THREE.MeshBasicMaterial[] = [];
  private windmillBlades = new THREE.Group();
  private fireflies!: THREE.Points;
  private fireflyData: Float32Array = new Float32Array(0);
  private grassUniform = { value: 0 };
  private time = 0;
  private lanternGlow: THREE.Sprite[] = [];
  readonly marketPos = new THREE.Vector3(17, 0, 13);

  constructor(private scene: THREE.Scene, private terrain: Terrain, private seed: number, private lowQuality = false) {
    scene.add(this.group);
    this.buildVegetation();
    this.buildBuildings();
    this.buildFireflies();
  }

  private isBlocked(x: number, z: number, margin = 0): boolean {
    if (Math.hypot(x, z) < 26 + margin) return true;
    const zones: Array<[number, number, number]> = [
      [-26, -6, 10],
      [4, -28, 12],
      [33, -17, 8],
      [17, 13, 7],
      [14, -27, 6],
      [0, 42, 0],
    ];
    for (const [zx, zz, r] of zones) {
      if (r > 0 && dist2(x, z, zx, zz) < r + margin) return true;
    }
    if (Math.abs(x) < 20 + margin && z > 28 - margin && z < 57 + margin) return true;
    return false;
  }

  private buildVegetation() {
    const rng = new RNG(this.seed ^ 0x9e3779b9);
    const quality = this.lowQuality;
    const treeCount = quality ? 240 : 430;
    const rockCount = quality ? 70 : 140;
    const bushCount = quality ? 60 : 120;
    const flowerCount = quality ? 160 : 360;
    const grassCount = quality ? 2600 : 6800;

    const trunkGeo = new THREE.CylinderGeometry(0.62, 0.95, 1, 7);
    trunkGeo.translate(0, 0.5, 0);
    this.treeTrunks = new THREE.InstancedMesh(trunkGeo, toon('#7d5433'), treeCount);
    this.treeTrunks.castShadow = true;
    this.treeTrunks.receiveShadow = true;
    this.group.add(this.treeTrunks);

    const leafGeo = new THREE.IcosahedronGeometry(1, 1);
    this.treeLeaves = new THREE.InstancedMesh(leafGeo, toon('#ffffff', { flatShading: true }), treeCount * 3);
    this.treeLeaves.castShadow = true;
    this.group.add(this.treeLeaves);

    const coneGeo = new THREE.ConeGeometry(1, 1, 8);
    coneGeo.translate(0, 0.5, 0);
    this.treePines = new THREE.InstancedMesh(coneGeo, toon('#ffffff', { flatShading: true }), treeCount * 3);
    this.treePines.castShadow = true;
    this.group.add(this.treePines);

    const stumpGeo = new THREE.CylinderGeometry(0.55, 0.66, 0.7, 8);
    stumpGeo.translate(0, 0.35, 0);
    this.stumps = new THREE.InstancedMesh(stumpGeo, toon('#8a5d38'), treeCount);
    this.stumps.castShadow = true;
    this.stumps.receiveShadow = true;
    this.group.add(this.stumps);

    const leafColors = ['#5fae3e', '#71c047', '#4f9c36', '#7ecb52', '#64b53f'];
    const pineColors = ['#2f7d4a', '#3b8f52', '#276b40', '#357f4a'];

    const clusters: Array<[number, number]> = [];
    for (let i = 0; i < 9; i++) {
      const a = rng.range(0, Math.PI * 2);
      const r = rng.range(55, 390);
      const cx = Math.cos(a) * r;
      const cz = Math.sin(a) * r;
      if (!this.isBlocked(cx, cz)) clusters.push([cx, cz]);
    }

    for (let i = 0; i < treeCount; i++) {
      let x = 0;
      let z = 0;
      let ok = false;
      for (let attempt = 0; attempt < 40 && !ok; attempt++) {
        if (clusters.length && rng.next() < 0.62) {
          const c = clusters[rng.int(0, clusters.length - 1)];
          x = c[0] + rng.range(-34, 34);
          z = c[1] + rng.range(-34, 34);
        } else {
          const a = rng.range(0, Math.PI * 2);
          const r = Math.sqrt(rng.next()) * PLAY_RADIUS * 0.96;
          x = Math.cos(a) * r;
          z = Math.sin(a) * r;
        }
        if (this.isBlocked(x, z)) continue;
        if (this.terrain.heightAt(x, z) < WATER_LEVEL + 0.9) continue;
        if (this.terrain.slopeAt(x, z) < 0.8) continue;
        ok = true;
      }
      if (!ok) {
        x = rng.range(-PLAY_RADIUS, PLAY_RADIUS);
        z = rng.range(-PLAY_RADIUS, PLAY_RADIUS);
      }
      const y = this.terrain.heightAt(x, z);
      const s = rng.range(0.78, 1.35);
      const type = rng.next() < 0.35 ? 1 : 0;
      this.trees.push({ x, z, y, s, type, hp: 3, alive: true });

      dummy.position.set(x, y - 0.1, z);
      dummy.rotation.set(0, rng.range(0, Math.PI * 2), 0);
      dummy.scale.set(0.6 * s, (type === 1 ? 3.3 : 3.7) * s, 0.6 * s);
      dummy.updateMatrix();
      this.treeTrunks.setMatrixAt(i, dummy.matrix);

      for (let k = 0; k < 3; k++) {
        const idx = i * 3 + k;
        if (type === 0) {
          const offs = [
            [0, 4.05, 0, 2.1],
            [0.95, 3.35, 0.35, 1.35],
            [-0.85, 3.5, -0.45, 1.25],
          ][k];
          dummy.position.set(x + offs[0] * s, y + offs[1] * s, z + offs[2] * s);
          dummy.rotation.set(rng.range(0, 3), rng.range(0, 3), rng.range(0, 3));
          dummy.scale.setScalar(offs[3] * s);
          dummy.updateMatrix();
          this.treeLeaves.setMatrixAt(idx, dummy.matrix);
          tmpColor.set(leafColors[rng.int(0, leafColors.length - 1)]);
          this.treeLeaves.setColorAt(idx, tmpColor);
          dummy.position.set(x, y - 50, z);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          this.treePines.setMatrixAt(idx, dummy.matrix);
          this.treePines.setColorAt(idx, tmpColor);
        } else {
          const offs = [
            [2.0, 2.2, 2.1],
            [1.55, 3.45, 1.9],
            [1.05, 4.6, 1.6],
          ][k];
          dummy.position.set(x, y + offs[1] * s, z);
          dummy.rotation.set(0, rng.range(0, 3), 0);
          dummy.scale.set(offs[0] * s, offs[2] * s, offs[0] * s);
          dummy.updateMatrix();
          this.treePines.setMatrixAt(idx, dummy.matrix);
          tmpColor.set(pineColors[rng.int(0, pineColors.length - 1)]);
          this.treePines.setColorAt(idx, tmpColor);
          dummy.position.set(x, y - 50, z);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          this.treeLeaves.setMatrixAt(idx, dummy.matrix);
          this.treeLeaves.setColorAt(idx, tmpColor);
        }
      }

      dummy.position.set(x, y - 50, z);
      dummy.scale.setScalar(0.001);
      dummy.updateMatrix();
      this.stumps.setMatrixAt(i, dummy.matrix);
    }
    this.treeTrunks.instanceMatrix.needsUpdate = true;
    this.treeLeaves.instanceMatrix.needsUpdate = true;
    this.treePines.instanceMatrix.needsUpdate = true;
    this.stumps.instanceMatrix.needsUpdate = true;
    if (this.treeLeaves.instanceColor) this.treeLeaves.instanceColor.needsUpdate = true;
    if (this.treePines.instanceColor) this.treePines.instanceColor.needsUpdate = true;
    this.treeTrunks.computeBoundingSphere();
    this.treeLeaves.computeBoundingSphere();
    this.treePines.computeBoundingSphere();
    this.stumps.computeBoundingSphere();

    // rocks
    const rockGeo = new THREE.IcosahedronGeometry(1, 1);
    this.rockMesh = new THREE.InstancedMesh(rockGeo, toon('#ffffff', { flatShading: true }), rockCount);
    this.rockMesh.castShadow = true;
    this.rockMesh.receiveShadow = true;
    this.group.add(this.rockMesh);
    const rockColors = ['#a8a29a', '#918b83', '#b6b0a6', '#8a857e'];
    for (let i = 0; i < rockCount; i++) {
      let x = 0;
      let z = 0;
      let ok = false;
      for (let attempt = 0; attempt < 30 && !ok; attempt++) {
        const a = rng.range(0, Math.PI * 2);
        const r = Math.sqrt(rng.next()) * PLAY_RADIUS * 0.95;
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
        if (this.isBlocked(x, z, 2)) continue;
        if (this.terrain.heightAt(x, z) < WATER_LEVEL + 0.2) continue;
        ok = true;
      }
      const y = this.terrain.heightAt(x, z);
      const s = rng.range(0.55, 1.75);
      this.rocks.push({ x, z, y, s, hp: 3, alive: true });
      dummy.position.set(x, y + s * 0.18, z);
      dummy.rotation.set(rng.range(0, 3), rng.range(0, 6), rng.range(0, 3));
      dummy.scale.set(s * 1.15, s * 0.72, s * 0.95);
      dummy.updateMatrix();
      this.rockMesh.setMatrixAt(i, dummy.matrix);
      tmpColor.set(rockColors[rng.int(0, rockColors.length - 1)]);
      this.rockMesh.setColorAt(i, tmpColor);
    }
    this.rockMesh.instanceMatrix.needsUpdate = true;
    if (this.rockMesh.instanceColor) this.rockMesh.instanceColor.needsUpdate = true;
    this.rockMesh.computeBoundingSphere();

    // bushes
    const bushGeo = new THREE.IcosahedronGeometry(1, 1);
    const bushes = new THREE.InstancedMesh(bushGeo, toon('#ffffff', { flatShading: true }), bushCount);
    bushes.castShadow = true;
    bushes.receiveShadow = true;
    this.group.add(bushes);
    const bushColors = ['#4e9c3a', '#5fb045', '#468a33'];
    for (let i = 0; i < bushCount; i++) {
      let x = 0;
      let z = 0;
      for (let attempt = 0; attempt < 30; attempt++) {
        const a = rng.range(0, Math.PI * 2);
        const r = Math.sqrt(rng.next()) * PLAY_RADIUS * 0.94;
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
        if (this.isBlocked(x, z, 1)) continue;
        if (this.terrain.heightAt(x, z) < WATER_LEVEL + 0.6) continue;
        if (this.terrain.slopeAt(x, z) < 0.8) continue;
        break;
      }
      const y = this.terrain.heightAt(x, z);
      const s = rng.range(0.45, 0.95);
      dummy.position.set(x, y + s * 0.35, z);
      dummy.rotation.set(rng.range(0, 3), rng.range(0, 6), rng.range(0, 3));
      dummy.scale.set(s, s * 0.75, s);
      dummy.updateMatrix();
      bushes.setMatrixAt(i, dummy.matrix);
      tmpColor.set(bushColors[rng.int(0, bushColors.length - 1)]);
      bushes.setColorAt(i, tmpColor);
    }
    bushes.instanceMatrix.needsUpdate = true;
    if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
    bushes.computeBoundingSphere();

    // flowers
    const flowerGeo = crossPlaneGeometry();
    const flowerMats = [
      toon('#ffffff', { map: flowerTexture('#ff7bac', 'pink'), alphaTest: 0.4, side: THREE.DoubleSide }),
      toon('#ffffff', { map: flowerTexture('#ffd93b', 'yellow'), alphaTest: 0.4, side: THREE.DoubleSide }),
      toon('#ffffff', { map: flowerTexture('#b98cff', 'violet'), alphaTest: 0.4, side: THREE.DoubleSide }),
    ];
    const perFlower = Math.floor(flowerCount / 3);
    flowerMats.forEach((mat, mi) => {
      const mesh = new THREE.InstancedMesh(flowerGeo, mat, perFlower);
      mesh.receiveShadow = true;
      this.group.add(mesh);
      for (let i = 0; i < perFlower; i++) {
        let x = 0;
        let z = 0;
        for (let attempt = 0; attempt < 24; attempt++) {
          if (rng.next() < 0.72) {
            const a = rng.range(0, Math.PI * 2);
            const r = Math.sqrt(rng.next()) * 145;
            x = Math.cos(a) * r;
            z = Math.sin(a) * r;
          } else {
            const a = rng.range(0, Math.PI * 2);
            const r = Math.sqrt(rng.next()) * PLAY_RADIUS * 0.92;
            x = Math.cos(a) * r;
            z = Math.sin(a) * r;
          }
          if (this.isBlocked(x, z, 1)) continue;
          if (this.terrain.heightAt(x, z) < WATER_LEVEL + 0.7) continue;
          if (this.terrain.slopeAt(x, z) < 0.82) continue;
          break;
        }
        const y = this.terrain.heightAt(x, z);
        const s = rng.range(0.42, 0.85);
        dummy.position.set(x, y - 0.02, z);
        dummy.rotation.set(0, rng.range(0, Math.PI), 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
      void mi;
    });

    // grass
    const grassMat = toon('#ffffff', { map: grassBladeTexture(), alphaTest: 0.42, side: THREE.DoubleSide });
    grassMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.grassUniform;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        '#include <common>\nuniform float uTime;',
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float windSway = sin(uTime * 1.7 + instanceMatrix[3][0] * 0.55 + instanceMatrix[3][2] * 0.4);
        transformed.x += windSway * 0.085 * position.y;
        transformed.z += cos(uTime * 1.25 + instanceMatrix[3][2] * 0.5) * 0.055 * position.y;`,
      );
    };
    grassMat.customProgramCacheKey = () => 'grass-wind';
    const grassGeo = crossPlaneGeometry();
    const grass = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
    grass.receiveShadow = false;
    this.group.add(grass);
    for (let i = 0; i < grassCount; i++) {
      let x = 0;
      let z = 0;
      for (let attempt = 0; attempt < 20; attempt++) {
        if (rng.next() < 0.75) {
          const a = rng.range(0, Math.PI * 2);
          const r = Math.sqrt(rng.next()) * 150;
          x = Math.cos(a) * r;
          z = Math.sin(a) * r;
        } else {
          const a = rng.range(0, Math.PI * 2);
          const r = Math.sqrt(rng.next()) * PLAY_RADIUS * 0.9;
          x = Math.cos(a) * r;
          z = Math.sin(a) * r;
        }
        if (this.isBlocked(x, z, 0.5)) continue;
        if (this.terrain.heightAt(x, z) < WATER_LEVEL + 0.4) continue;
        break;
      }
      const y = this.terrain.heightAt(x, z);
      dummy.position.set(x, y - 0.03, z);
      dummy.rotation.set(0, rng.range(0, Math.PI), 0);
      const sc = rng.range(0.65, 1.25);
      dummy.scale.set(sc, rng.range(0.5, 1.0), sc);
      dummy.updateMatrix();
      grass.setMatrixAt(i, dummy.matrix);
    }
    grass.instanceMatrix.needsUpdate = true;
    grass.computeBoundingSphere();
  }

  private addBox(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    outline = 0.025,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(0.09, Math.min(w, h, d) * 0.18)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (outline > 0) addOutline(mesh, outline);
    parent.add(mesh);
    return mesh;
  }

  private addWindow(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, rotY = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const frameMat = toon('#f3ead6');
    const paneMat = new THREE.MeshBasicMaterial({ color: '#7c8a9c', toneMapped: false });
    this.windowMats.push(paneMat);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paneMat);
    pane.position.z = 0.06;
    g.add(pane);
    this.addBox(g, w + 0.22, 0.12, 0.12, 0, h / 2 + 0.06, 0.02, frameMat, 0);
    this.addBox(g, w + 0.22, 0.12, 0.12, 0, -h / 2 - 0.06, 0.02, frameMat, 0);
    this.addBox(g, 0.12, h + 0.24, 0.12, -w / 2 - 0.05, 0, 0.02, frameMat, 0);
    this.addBox(g, 0.12, h + 0.24, 0.12, w / 2 + 0.05, 0, 0.02, frameMat, 0);
    this.addBox(g, 0.07, h, 0.07, 0, 0, 0.06, frameMat, 0);
    this.addBox(g, w, 0.07, 0.07, 0, 0, 0.06, frameMat, 0);
    parent.add(g);
  }

  private addCollider(x: number, z: number, w: number, d: number, rot = 0) {
    const c = Math.abs(Math.cos(rot));
    const s = Math.abs(Math.sin(rot));
    this.colliders.push({
      kind: 'box',
      x,
      z,
      hx: (w / 2) * c + (d / 2) * s,
      hz: (w / 2) * s + (d / 2) * c,
    });
  }

  private buildBuildings() {
    const creamPlank = toon('#ffffff', { map: plankTexture('#eadfc6', '#c9b28c', 'cream') });
    const barnPlank = toon('#ffffff', { map: plankTexture('#c25c46', '#8f3d2e', 'barn') });
    const redRoof = toon('#ffffff', { map: roofTexture('#b5483a', 'red') });
    redRoof.emissive = new THREE.Color('#3a120a');
    redRoof.emissiveIntensity = 0.35;
    const darkRoof = toon('#ffffff', { map: roofTexture('#7c3b33', 'dark') });
    const stoneMat = toon('#ffffff', { map: brickTexture('#c4bbaa', '#968d7d', 'stone') });
    const woodMat = toon('#9a6a42');
    const whiteTrim = toon('#f6efdf');
    const darkWood = toon('#6b4a2e');

    // --- farmhouse ---
    {
      const hx = -27;
      const hz = -5;
      const y = this.terrain.heightAt(hx, hz);
      const rot = 1.32;
      const g = new THREE.Group();
      g.position.set(hx, y, hz);
      g.rotation.y = rot;
      this.group.add(g);
      this.addBox(g, 8, 4.2, 6.4, 0, 2.1, 0, creamPlank);
      const roof = new THREE.Mesh(prismGeometry(9.4, 7.8, 3.1), redRoof);
      roof.position.y = 4.2;
      roof.castShadow = true;
      roof.receiveShadow = true;
      addOutline(roof, 0.02);
      g.add(roof);
      this.addBox(g, 1.05, 2.6, 1.05, 2.6, 5.3, -1.6, stoneMat, 0.02);
      this.addBox(g, 1.3, 0.3, 1.3, 2.6, 6.65, -1.6, stoneMat, 0);
      this.addBox(g, 1.7, 2.7, 0.18, -2.1, 1.35, 3.24, woodMat);
      this.addBox(g, 0.5, 0.5, 0.2, -1.55, 1.55, 3.36, toon('#e8c15a'), 0);
      this.addBox(g, 2.4, 0.22, 1.1, -2.1, 0.11, 3.6, stoneMat, 0);
      this.addWindow(g, 1.6, 2.7, 3.22, 1.3, 1.3);
      this.addWindow(g, -2.1, 3.5, 3.22, 0.9, 0.8);
      this.addWindow(g, 4.02, 2.6, -0.4, 1.2, 1.3, Math.PI / 2);
      this.addWindow(g, -4.02, 2.6, -0.4, 1.2, 1.3, -Math.PI / 2);
      this.addBox(g, 8.6, 0.25, 7, 0, 0.12, 0, stoneMat, 0);
      this.addCollider(hx, hz, 8.2, 6.6, rot);
    }

    // --- barn ---
    {
      const bx = 4;
      const bz = -29;
      const y = this.terrain.heightAt(bx, bz);
      const g = new THREE.Group();
      g.position.set(bx, y, bz);
      this.group.add(g);
      this.addBox(g, 11, 5.6, 8, 0, 2.8, 0, barnPlank);
      const roof = new THREE.Mesh(prismGeometry(12.4, 9.4, 4.1), darkRoof);
      roof.position.y = 5.6;
      roof.castShadow = true;
      roof.receiveShadow = true;
      addOutline(roof, 0.02);
      g.add(roof);
      // big doors
      this.addBox(g, 4.4, 4, 0.2, 0, 2, 4.02, toon('#a8452f'), 0.02);
      this.addBox(g, 2.1, 3.8, 0.12, -1.05, 2, 4.14, toon('#b9523a'), 0);
      this.addBox(g, 2.1, 3.8, 0.12, 1.05, 2, 4.14, toon('#b9523a'), 0);
      this.addBox(g, 0.16, 3.9, 0.1, 0, 2, 4.2, whiteTrim, 0);
      this.addBox(g, 4.3, 0.16, 0.1, 0, 3.85, 4.2, whiteTrim, 0);
      this.addBox(g, 0.16, 0.16, 0.1, -2.05, 0.2, 4.2, whiteTrim, 0);
      this.addBox(g, 0.16, 0.16, 0.1, 2.05, 0.2, 4.2, whiteTrim, 0);
      // hay loft window + cupola
      this.addWindow(g, 0, 5.1, 4.03, 1.4, 1.1);
      this.addBox(g, 1.7, 1.3, 1.7, 0, 9.5, 0, whiteTrim, 0.02);
      const cupolaRoof = new THREE.Mesh(prismGeometry(2.1, 2.1, 1), redRoof);
      cupolaRoof.position.y = 10.15;
      cupolaRoof.castShadow = true;
      g.add(cupolaRoof);
      this.addWindow(g, 5.52, 3.2, 0, 1.1, 1.2, Math.PI / 2);
      this.addWindow(g, -5.52, 3.2, 0, 1.1, 1.2, -Math.PI / 2);
      this.addCollider(bx, bz, 11.2, 8.2);
    }

    // --- windmill ---
    {
      const wx = 34;
      const wz = -18;
      const y = this.terrain.heightAt(wx, wz);
      const rot = -1.1;
      const g = new THREE.Group();
      g.position.set(wx, y, wz);
      g.rotation.y = rot;
      this.group.add(g);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.75, 9, 10), stoneMat);
      tower.position.y = 4.5;
      tower.castShadow = true;
      tower.receiveShadow = true;
      addOutline(tower, 0.02);
      g.add(tower);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(2.35, 2.8, 10), redRoof);
      cap.position.y = 10.4;
      cap.castShadow = true;
      addOutline(cap, 0.02);
      g.add(cap);
      this.addBox(g, 1.3, 2.2, 0.25, 0, 1.1, 2.55, darkWood, 0.02);
      this.addWindow(g, 0, 5.4, 2.18, 0.8, 0.9);
      this.addWindow(g, 0, 7.6, 1.95, 0.7, 0.8);

      this.windmillBlades = new THREE.Group();
      this.windmillBlades.position.set(0, 8.6, 2.5);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.5, 12), darkWood);
      hub.rotation.x = Math.PI / 2;
      this.windmillBlades.add(hub);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Group();
        const sail = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.6, 0.1), toon('#f0e4c8'));
        sail.position.y = 2.55;
        sail.castShadow = true;
        addOutline(sail, 0.02);
        blade.add(sail);
        const spar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.8, 0.16), darkWood);
        spar.position.y = 2.6;
        blade.add(spar);
        for (let k = 1; k < 5; k++) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.14), darkWood);
          bar.position.y = 0.6 + k * 0.85;
          blade.add(bar);
        }
        blade.rotation.z = (b * Math.PI) / 2;
        this.windmillBlades.add(blade);
      }
      g.add(this.windmillBlades);
      this.colliders.push({ kind: 'circle', x: wx, z: wz, r: 2.9 });
    }

    // --- silo ---
    {
      const sx = 14.5;
      const sz = -27.5;
      const y = this.terrain.heightAt(sx, sz);
      const g = new THREE.Group();
      g.position.set(sx, y, sz);
      this.group.add(g);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 7, 18), toon('#cfc8b6'));
      body.position.y = 3.5;
      body.castShadow = true;
      body.receiveShadow = true;
      addOutline(body, 0.02);
      g.add(body);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.87, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon('#b7ae9a'));
      dome.position.y = 7;
      dome.castShadow = true;
      g.add(dome);
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.88, 0.14, 18), toon('#a9a08c'));
        ring.position.y = 1.6 + i * 2.1;
        g.add(ring);
      }
      this.addBox(g, 0.9, 1.7, 0.15, 0, 0.85, 1.85, darkWood, 0);
      this.colliders.push({ kind: 'circle', x: sx, z: sz, r: 2.05 });
    }

    // --- fountain ---
    {
      const fx = 7;
      const fz = 14;
      const y = this.terrain.heightAt(fx, fz);
      const g = new THREE.Group();
      g.position.set(fx, y, fz);
      this.group.add(g);
      const stone = toon('#c9c2b4');
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.7, 20), stone);
      basin.position.y = 0.35;
      basin.castShadow = true;
      basin.receiveShadow = true;
      addOutline(basin, 0.02);
      g.add(basin);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.14, 8, 24), toon('#e2dccd'));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.72;
      g.add(rim);
      const water = new THREE.Mesh(new THREE.CircleGeometry(2.0, 24), toon('#4aa8e0'));
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.66;
      g.add(water);
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 1.6, 12), stone);
      pillar.position.y = 1.4;
      pillar.castShadow = true;
      addOutline(pillar, 0.02);
      g.add(pillar);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.5, 0.28, 16), toon('#e2dccd'));
      bowl.position.y = 2.2;
      bowl.castShadow = true;
      g.add(bowl);
      const topWater = new THREE.Mesh(new THREE.CircleGeometry(0.78, 16), toon('#4aa8e0'));
      topWater.rotation.x = -Math.PI / 2;
      topWater.position.y = 2.36;
      g.add(topWater);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), toon('#7ad4ff'));
      orb.position.y = 2.55;
      g.add(orb);
      this.colliders.push({ kind: 'circle', x: fx, z: fz, r: 2.5 });
    }

    // --- market stall ---
    {
      const mx = 17;
      const mz = 13;
      const y = this.terrain.heightAt(mx, mz);
      const rot = -2.2;
      const g = new THREE.Group();
      g.position.set(mx, y, mz);
      g.rotation.y = rot;
      this.group.add(g);
      this.marketPos.set(mx, y, mz);
      for (const sx of [-1.7, 1.7]) {
        for (const sz of [-1.1, 1.1]) {
          this.addBox(g, 0.18, 2.7, 0.18, sx, 1.35, sz, darkWood, 0.01);
        }
      }
      const awningMat = toon('#ffffff', { map: awningTexture() });
      awningMat.emissive = new THREE.Color('#5a2a12');
      awningMat.emissiveIntensity = 0.4;
      this.addBox(g, 3.9, 0.16, 2.5, 0, 2.72, 0, awningMat, 0);
      const awningFront = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.9, 0.08), awningMat);
      awningFront.position.set(0, 2.35, 1.28);
      g.add(awningFront);
      this.addBox(g, 3.5, 0.95, 1.0, 0, 0.95, 0.55, woodMat);
      this.addBox(g, 3.6, 0.12, 1.1, 0, 1.48, 0.55, toon('#b98a52'), 0);
      // crates of produce
      const crateMat = toon('#c9a06a');
      const produceColors = ['#ff6b5a', '#ffb23f', '#7ac74f', '#ff8bb0'];
      for (let i = 0; i < 3; i++) {
        const cx = -1.1 + i * 1.1;
        this.addBox(g, 0.9, 0.5, 0.7, cx, 1.75, 0.55, crateMat, 0.01);
        for (let p = 0; p < 5; p++) {
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), toon(produceColors[(i + p) % produceColors.length]));
          fruit.position.set(cx - 0.28 + (p % 3) * 0.28, 2.05, 0.55 - 0.18 + Math.floor(p / 3) * 0.26);
          fruit.castShadow = true;
          g.add(fruit);
        }
      }
      const sign = new THREE.Group();
      sign.position.set(0, 3.25, 1.15);
      this.addBox(sign, 2.4, 0.75, 0.1, 0, 0, 0, toon('#8a5a33'), 0.02);
      const marketPlate = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.5), toon('#ffffff', { map: signTexture('MERCADO'), side: THREE.DoubleSide }));
      marketPlate.position.set(0, 0, 0.075);
      sign.add(marketPlate);
      g.add(sign);
      this.colliders.push({ kind: 'box', x: mx, z: mz, hx: 2.1, hz: 1.6 });
    }

    // --- fenced starter field ---
    {
      const fx0 = -17;
      const fx1 = 17;
      const fz0 = 30;
      const fz1 = 54;
      const postMat = toon('#b98a52');
      const postGeo = new THREE.BoxGeometry(0.2, 1.35, 0.2);
      const railGeo = new THREE.BoxGeometry(1, 0.11, 0.1);
      const points: Array<[number, number]> = [];
      const segments: Array<[number, number, number, number]> = [];
      const addSide = (x0: number, z0: number, x1: number, z1: number) => {
        const len = Math.hypot(x1 - x0, z1 - z0);
        const n = Math.max(1, Math.round(len / 2.9));
        let prev: [number, number] | null = null;
        for (let i = 0; i <= n; i++) {
          const x = x0 + ((x1 - x0) * i) / n;
          const z = z0 + ((z1 - z0) * i) / n;
          const inGate = z > 29.4 && z < 30.6 && Math.abs(x) < 2.8;
          if (inGate) {
            prev = null;
            continue;
          }
          points.push([x, z]);
          if (prev) segments.push([prev[0], prev[1], x, z]);
          prev = [x, z];
        }
      };
      addSide(fx0, fz0, fx1, fz0);
      addSide(fx1, fz0, fx1, fz1);
      addSide(fx1, fz1, fx0, fz1);
      addSide(fx0, fz1, fx0, fz0);

      const posts = new THREE.InstancedMesh(postGeo, postMat, points.length);
      posts.castShadow = true;
      posts.receiveShadow = true;
      this.group.add(posts);
      points.forEach((p, i) => {
        const y = this.terrain.heightAt(p[0], p[1]);
        dummy.position.set(p[0], y + 0.65, p[1]);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        posts.setMatrixAt(i, dummy.matrix);
      });
      posts.instanceMatrix.needsUpdate = true;
      posts.computeBoundingSphere();

      const rails = new THREE.InstancedMesh(railGeo, postMat, segments.length * 2);
      rails.castShadow = true;
      this.group.add(rails);
      segments.forEach((s, i) => {
        const [x0, z0, x1, z1] = s;
        const len = Math.hypot(x1 - x0, z1 - z0);
        const y0 = this.terrain.heightAt(x0, z0);
        const y1 = this.terrain.heightAt(x1, z1);
        const yaw = -Math.atan2(z1 - z0, x1 - x0);
        for (let lv = 0; lv < 2; lv++) {
          dummy.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.55 + lv * 0.48, (z0 + z1) / 2);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(len, 1, 1);
          dummy.updateMatrix();
          rails.setMatrixAt(i * 2 + lv, dummy.matrix);
        }
      });
      rails.instanceMatrix.needsUpdate = true;
      rails.computeBoundingSphere();

      // gate arch
      for (const gx of [-2.8, 2.8]) {
        this.addBox(this.group, 0.26, 2.2, 0.26, gx, this.terrain.heightAt(gx, 30) + 1.1, 30, postMat, 0.01);
      }
      const gy = this.terrain.heightAt(0, 30);
      this.addBox(this.group, 6.2, 0.24, 0.3, 0, gy + 2.35, 30, postMat, 0.01);
      this.addBox(this.group, 3.2, 0.85, 0.12, 0, gy + 2.9, 30, toon('#8a5a33'), 0.02);
      const gatePlate = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.6), toon('#ffffff', { map: signTexture('FAZENDA'), side: THREE.DoubleSide }));
      gatePlate.position.set(0, gy + 2.9, 29.93);
      gatePlate.rotation.y = Math.PI;
      this.group.add(gatePlate);
      this.colliders.push({ kind: 'box', x: 0, z: fz0, hx: 17.3, hz: 0.3 });
      this.colliders.push({ kind: 'box', x: fx1, z: (fz0 + fz1) / 2, hx: 0.3, hz: 12.3 });
      this.colliders.push({ kind: 'box', x: fx0, z: (fz0 + fz1) / 2, hx: 0.3, hz: 12.3 });
      this.colliders.push({ kind: 'box', x: 0, z: fz1, hx: 17.3, hz: 0.3 });
    }

    // --- scarecrow ---
    {
      const sx = 0;
      const sz = 44;
      const y = this.terrain.heightAt(sx, sz);
      const g = new THREE.Group();
      g.position.set(sx, y, sz);
      g.rotation.y = 0.5;
      this.group.add(g);
      this.addBox(g, 0.16, 2.9, 0.16, 0, 1.45, 0, toon('#8a5a33'), 0.01);
      this.addBox(g, 2.1, 0.14, 0.14, 0, 2.15, 0, toon('#8a5a33'), 0.01);
      this.addBox(g, 0.9, 0.95, 0.55, 0, 1.85, 0, toon('#c96a4a'), 0.02);
      this.addBox(g, 0.55, 0.32, 0.55, 0, 2.45, 0, toon('#e8c15a'), 0.02);
      for (const side of [-1, 1]) {
        this.addBox(g, 0.6, 0.22, 0.22, side * 0.68, 2.1, 0, toon('#b85c40'), 0.01);
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.03), toon('#2a1c12'));
        eye.position.set(side * 0.13, 2.5, 0.29);
        g.add(eye);
      }
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.42, 10), toon('#8a5a33'));
      hat.position.y = 2.85;
      hat.castShadow = true;
      addOutline(hat, 0.03);
      g.add(hat);
      this.colliders.push({ kind: 'circle', x: sx, z: sz, r: 0.55 });
    }

    // --- hay bales ---
    {
      const spots: Array<[number, number, number]> = [
        [9.5, -25, 0.4],
        [11.2, -26.2, 1.2],
        [8.2, -26.6, 2.1],
        [18, -24, 0.9],
      ];
      for (const [hx, hz, rot] of spots) {
        const y = this.terrain.heightAt(hx, hz);
        const g = new THREE.Group();
        g.position.set(hx, y + 0.82, hz);
        g.rotation.set(0, rot, Math.PI / 2);
        this.group.add(g);
        const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 1.7, 16), toon('#e6c063'));
        bale.castShadow = true;
        bale.receiveShadow = true;
        addOutline(bale, 0.02);
        g.add(bale);
        for (const off of [-0.5, 0, 0.5]) {
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.07, 16), toon('#c9a03f'));
          band.position.y = off;
          g.add(band);
        }
        this.colliders.push({ kind: 'circle', x: hx, z: hz, r: 1.0 });
      }
    }

    // --- lanterns ---
    {
      const spots: Array<[number, number]> = [
        [9, 9],
        [-9, 9],
        [9, -9],
        [-9, -9],
        [15, 10.5],
      ];
      const glassMat = new THREE.MeshBasicMaterial({ color: '#ffe2a0', toneMapped: false });
      const tex = lanternTexture();
      for (const [lx, lz] of spots) {
        const y = this.terrain.heightAt(lx, lz);
        const g = new THREE.Group();
        g.position.set(lx, y, lz);
        this.group.add(g);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 2.9, 8), darkWood);
        post.position.y = 1.45;
        post.castShadow = true;
        addOutline(post, 0.03);
        g.add(post);
        this.addBox(g, 0.62, 0.1, 0.1, 0.24, 2.78, 0, darkWood, 0);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.36), glassMat);
        glass.position.set(0.46, 2.55, 0);
        g.add(glass);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.24, 8), darkWood);
        cap.position.set(0.46, 2.92, 0);
        cap.castShadow = true;
        g.add(cap);
        const light = new THREE.PointLight('#ffb45c', 0, 26, 1.7);
        light.position.set(0.46, 2.55, 0);
        g.add(light);
        this.lanterns.push(light);
        const glow = glowSprite(tex, '#ffd08a', 3.2);
        glow.position.set(0.46, 2.55, 0);
        (glow.material as THREE.SpriteMaterial).opacity = 0;
        g.add(glow);
        this.lanternGlow.push(glow);
      }
    }

    // --- well ---
    {
      const wx = -10;
      const wz = 10;
      const y = this.terrain.heightAt(wx, wz);
      const g = new THREE.Group();
      g.position.set(wx, y, wz);
      this.group.add(g);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 0.95, 16), stoneMat);
      ring.position.y = 0.47;
      ring.castShadow = true;
      ring.receiveShadow = true;
      addOutline(ring, 0.02);
      g.add(ring);
      const water = new THREE.Mesh(new THREE.CircleGeometry(1.02, 16), toon('#2b6f9e'));
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.88;
      g.add(water);
      for (const side of [-1, 1]) {
        this.addBox(g, 0.18, 2.2, 0.18, side * 1.0, 1.55, 0, darkWood, 0.01);
      }
      const roof = new THREE.Mesh(prismGeometry(2.8, 2.4, 0.9), redRoof);
      roof.position.y = 2.65;
      roof.castShadow = true;
      g.add(roof);
      this.addBox(g, 0.42, 0.4, 0.42, 0, 1.9, 0, toon('#a9744a'), 0.01);
      this.colliders.push({ kind: 'circle', x: wx, z: wz, r: 1.35 });
    }

    // --- signpost ---
    {
      const sx = 7.5;
      const sz = -8;
      const y = this.terrain.heightAt(sx, sz);
      const g = new THREE.Group();
      g.position.set(sx, y, sz);
      g.rotation.y = 0.4;
      this.group.add(g);
      this.addBox(g, 0.18, 2.5, 0.18, 0, 1.25, 0, toon('#8a5a33'), 0.01);
      this.addBox(g, 1.7, 0.36, 0.1, 0.5, 2.15, 0, toon('#c9a06a'), 0.02);
      this.addBox(g, 1.4, 0.32, 0.1, -0.35, 1.65, 0, toon('#c9a06a'), 0.02);
      this.colliders.push({ kind: 'circle', x: sx, z: sz, r: 0.4 });
    }
  }

  private buildFireflies() {
    const count = this.lowQuality ? 70 : 150;
    const positions = new Float32Array(count * 3);
    this.fireflyData = new Float32Array(count * 4);
    const rng = new RNG(this.seed ^ 0x51ed270b);
    for (let i = 0; i < count; i++) {
      let cx = 0;
      let cz = 42;
      const roll = rng.next();
      if (roll < 0.22) {
        const a = rng.range(0, Math.PI * 2);
        cx = -178 + Math.cos(a) * 92;
        cz = 148 + Math.sin(a) * 92;
      } else if (roll < 0.4) {
        const a = rng.range(0, Math.PI * 2);
        const r = rng.range(6, 42);
        cx = Math.cos(a) * r;
        cz = Math.sin(a) * r;
      }
      const x = cx + rng.range(-18, 18);
      const z = cz + rng.range(-18, 18);
      const y = Math.max(this.terrain.heightAt(x, z), WATER_LEVEL) + rng.range(0.8, 2.2);
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.fireflyData[i * 4] = x;
      this.fireflyData[i * 4 + 1] = y;
      this.fireflyData[i * 4 + 2] = z;
      this.fireflyData[i * 4 + 3] = rng.range(0, Math.PI * 2);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#ffe58a',
      size: 0.22,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.fireflies = new THREE.Points(geo, mat);
    this.fireflies.frustumCulled = false;
    this.group.add(this.fireflies);
  }

  chopTree(index: number): { hit: boolean; wood: number; felled: boolean } {
    const tree = this.trees[index];
    if (!tree || !tree.alive) return { hit: false, wood: 0, felled: false };
    tree.hp -= 1;
    if (tree.hp > 0) return { hit: true, wood: 0, felled: false };
    this.hideTree(index);
    return { hit: true, wood: Math.round(5 + tree.s * 4), felled: true };
  }

  mineRock(index: number): { hit: boolean; stone: number; destroyed: boolean } {
    const rock = this.rocks[index];
    if (!rock || !rock.alive) return { hit: false, stone: 0, destroyed: false };
    rock.hp -= 1;
    if (rock.hp > 0) return { hit: true, stone: 0, destroyed: false };
    rock.alive = false;
    dummy.position.set(rock.x, rock.y - 60, rock.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    this.rockMesh.setMatrixAt(index, dummy.matrix);
    this.rockMesh.instanceMatrix.needsUpdate = true;
    return { hit: true, stone: Math.round(3 + rock.s * 3), destroyed: true };
  }

  private hideTree(index: number) {
    const tree = this.trees[index];
    tree.alive = false;
    dummy.position.set(tree.x, tree.y - 60, tree.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    this.treeTrunks.setMatrixAt(index, dummy.matrix);
    for (let k = 0; k < 3; k++) {
      this.treeLeaves.setMatrixAt(index * 3 + k, dummy.matrix);
      this.treePines.setMatrixAt(index * 3 + k, dummy.matrix);
    }
    dummy.position.set(tree.x, tree.y - 0.08, tree.z);
    dummy.scale.setScalar(tree.s);
    dummy.updateMatrix();
    this.stumps.setMatrixAt(index, dummy.matrix);
    this.treeTrunks.instanceMatrix.needsUpdate = true;
    this.treeLeaves.instanceMatrix.needsUpdate = true;
    this.treePines.instanceMatrix.needsUpdate = true;
    this.stumps.instanceMatrix.needsUpdate = true;
  }

  restore(deadTrees: number[], deadRocks: number[]) {
    for (const i of deadTrees) {
      if (this.trees[i] && this.trees[i].alive) this.hideTree(i);
    }
    for (const i of deadRocks) {
      const rock = this.rocks[i];
      if (!rock || !rock.alive) continue;
      rock.alive = false;
      dummy.position.set(rock.x, rock.y - 60, rock.z);
      dummy.scale.setScalar(0.001);
      dummy.updateMatrix();
      this.rockMesh.setMatrixAt(i, dummy.matrix);
    }
    this.rockMesh.instanceMatrix.needsUpdate = true;
  }

  serialize(): { deadTrees: number[]; deadRocks: number[] } {
    const deadTrees: number[] = [];
    const deadRocks: number[] = [];
    this.trees.forEach((t, i) => {
      if (!t.alive) deadTrees.push(i);
    });
    this.rocks.forEach((r, i) => {
      if (!r.alive) deadRocks.push(i);
    });
    return { deadTrees, deadRocks };
  }

  update(dt: number, nightFactor: number) {
    this.time += dt;
    this.grassUniform.value = this.time;
    this.windmillBlades.rotation.z -= dt * (0.55 + Math.sin(this.time * 0.17) * 0.18);

    const winColor = new THREE.Color('#7c8a9c').lerp(new THREE.Color('#ffd27a'), nightFactor);
    for (const m of this.windowMats) m.color.copy(winColor);
    for (const l of this.lanterns) l.intensity = nightFactor * 2.6;
    for (const g of this.lanternGlow) {
      const mat = g.material as THREE.SpriteMaterial;
      mat.opacity = nightFactor * 0.85;
      const s = 3.1 + Math.sin(this.time * 3.1) * 0.18;
      g.scale.set(s, s, 1);
    }

    const fireMat = this.fireflies.material as THREE.PointsMaterial;
    fireMat.opacity = nightFactor * 0.95;
    if (nightFactor > 0.02) {
      const attr = this.fireflies.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const data = this.fireflyData;
      const n = arr.length / 3;
      for (let i = 0; i < n; i++) {
        const bx = data[i * 4];
        const by = data[i * 4 + 1];
        const bz = data[i * 4 + 2];
        const ph = data[i * 4 + 3];
        arr[i * 3] = bx + Math.sin(this.time * 0.6 + ph) * 1.4;
        arr[i * 3 + 1] = by + Math.sin(this.time * 1.2 + ph * 2) * 0.5;
        arr[i * 3 + 2] = bz + Math.cos(this.time * 0.5 + ph * 1.3) * 1.4;
      }
      attr.needsUpdate = true;
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh || (obj as THREE.Points).isPoints) {
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) m?.dispose();
      }
    });
    for (const l of this.lanterns) l.dispose();
  }
}
