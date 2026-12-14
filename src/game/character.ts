import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { addOutline, taperBoxGeometry, toon } from './materials';
import { faceTexture, overallsTexture } from './textures';

export type ToolKind = 'hoe' | 'seeds' | 'water' | 'harvest' | 'axe';

const YELLOW = '#ffd93b';
const DENIM = '#3a6cb0';
const DENIM_DARK = '#2f5f9e';
const CREAM = '#f6e8cc';
const HAIR = '#6b4226';
const STRAW = '#ecc35c';
const BAND = '#b5502f';
const WOOD = '#a9744a';
const METAL = '#8d99a6';

function mk(geo: THREE.BufferGeometry, mat: THREE.Material, outline = 0.045): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (outline > 0) addOutline(mesh, outline);
  return mesh;
}

export class Minifig {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private legL = new THREE.Group();
  private legR = new THREE.Group();
  private armL = new THREE.Group();
  private armR = new THREE.Group();
  private head = new THREE.Group();
  private handAnchor = new THREE.Group();
  private tools = new Map<ToolKind, THREE.Object3D>();
  private phase = 0;
  private actionTime = -1;
  private actionDuration = 0.5;
  private t = 0;
  private activeTool: ToolKind = 'hoe';
  private moving = 0;
  private grounded = true;

  constructor() {
    this.root.add(this.body);
    this.buildLegs();
    this.buildTorso();
    this.buildArms();
    this.buildHead();
    this.buildTools();
    this.setTool('hoe');
  }

  private buildLegs() {
    const legGeo = new RoundedBoxGeometry(0.26, 0.68, 0.3, 2, 0.035);
    const footGeo = new RoundedBoxGeometry(0.27, 0.14, 0.36, 2, 0.04);
    const hipGeo = new RoundedBoxGeometry(0.58, 0.2, 0.34, 2, 0.045);
    const jointGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.29, 14);

    const hip = mk(hipGeo, toon(DENIM_DARK));
    hip.position.y = 0.8;
    this.body.add(hip);

    for (const side of [-1, 1]) {
      const leg = side < 0 ? this.legL : this.legR;
      leg.position.set(side * 0.145, 0.72, 0);
      const mesh = mk(legGeo, toon(DENIM));
      mesh.position.y = -0.34;
      leg.add(mesh);
      const foot = mk(footGeo, toon(DENIM_DARK));
      foot.position.set(0, -0.65, 0.025);
      leg.add(foot);
      const joint = mk(jointGeo, toon(DENIM_DARK), 0);
      joint.rotation.z = Math.PI / 2;
      joint.position.y = -0.01;
      leg.add(joint);
      this.body.add(leg);
    }
  }

  private buildTorso() {
    const geo = taperBoxGeometry(0.6, 0.72, 0.36, 1.06);
    const cream = toon(CREAM);
    const denim = toon(DENIM_DARK);
    const front = toon('#ffffff', { map: overallsTexture(false) });
    const back = toon('#ffffff', { map: overallsTexture(true) });
    const torso = mk(geo, [cream, cream, cream, denim, front, back] as unknown as THREE.Material, 0.04);
    torso.position.y = 1.26;
    this.body.add(torso);

    const neck = mk(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 16), toon(YELLOW), 0);
    neck.position.y = 1.65;
    this.body.add(neck);

    // shoulder studs (classic minifig detail)
    for (const side of [-1, 1]) {
      const stud = mk(new THREE.CylinderGeometry(0.07, 0.07, 0.045, 12), toon(YELLOW), 0);
      stud.position.set(side * 0.24, 1.63, 0);
      this.body.add(stud);
    }
  }

  private buildArms() {
    const upperGeo = new RoundedBoxGeometry(0.17, 0.46, 0.19, 2, 0.035);
    const handGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.13, 14);
    const ringGeo = new THREE.TorusGeometry(0.055, 0.022, 8, 14);

    for (const side of [-1, 1]) {
      const arm = side < 0 ? this.armL : this.armR;
      arm.position.set(side * 0.35, 1.56, 0);
      const shoulder = mk(new THREE.SphereGeometry(0.105, 12, 10), toon(YELLOW), 0);
      shoulder.position.set(0, 0.02, 0);
      arm.add(shoulder);
      const upper = mk(upperGeo, toon(YELLOW));
      upper.position.y = -0.2;
      upper.rotation.z = side * 0.12;
      arm.add(upper);
      const hand = mk(handGeo, toon(YELLOW));
      hand.rotation.x = Math.PI / 2;
      hand.position.set(side * 0.06, -0.47, 0.02);
      arm.add(hand);
      const ring = new THREE.Mesh(ringGeo, toon('#2b2b33'));
      ring.position.set(side * 0.06, -0.47, 0.09);
      ring.castShadow = false;
      arm.add(ring);
      this.body.add(arm);
      if (side > 0) {
        this.handAnchor.position.set(side * 0.06, -0.5, 0.03);
        arm.add(this.handAnchor);
      }
    }
  }

  private buildHead() {
    this.head.position.y = 1.68;
    this.body.add(this.head);

    const faceMat = toon('#ffffff', { map: faceTexture() });
    const plain = toon(YELLOW);
    const headGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.46, 26);
    const headMesh = mk(headGeo, [faceMat, plain, plain] as unknown as THREE.Material, 0.05);
    headMesh.position.y = 0.23;
    headMesh.rotation.y = Math.PI;
    this.head.add(headMesh);

    const stud = mk(new THREE.CylinderGeometry(0.125, 0.125, 0.075, 18), plain, 0.03);
    stud.position.y = 0.5;
    this.head.add(stud);

    // hair
    const hairMat = toon(HAIR);
    const capGeo = new THREE.SphereGeometry(0.315, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const cap = mk(capGeo, hairMat);
    cap.position.y = 0.37;
    cap.scale.set(1.02, 0.95, 1.02);
    this.head.add(cap);
    const backHair = mk(new RoundedBoxGeometry(0.5, 0.28, 0.16, 2, 0.04), hairMat);
    backHair.position.set(0, 0.29, -0.21);
    this.head.add(backHair);
    for (const side of [-1, 1]) {
      const burn = mk(new RoundedBoxGeometry(0.09, 0.24, 0.16, 2, 0.03), hairMat, 0.03);
      burn.position.set(side * 0.27, 0.3, 0.03);
      this.head.add(burn);
    }

    // straw hat
    const hat = new THREE.Group();
    const brim = mk(new THREE.CylinderGeometry(0.53, 0.55, 0.05, 26), toon(STRAW), 0.04);
    brim.position.y = 0.6;
    hat.add(brim);
    const crown = mk(new THREE.CylinderGeometry(0.27, 0.34, 0.22, 20), toon(STRAW), 0.04);
    crown.position.y = 0.71;
    hat.add(crown);
    const band = mk(new THREE.CylinderGeometry(0.345, 0.35, 0.07, 20), toon(BAND), 0);
    band.position.y = 0.63;
    hat.add(band);
    hat.rotation.z = 0.045;
    this.head.add(hat);
  }

  private buildTools() {
    const woodMat = toon(WOOD);
    const metalMat = toon(METAL);
    const tealMat = toon('#3fb6a8');
    const leatherMat = toon('#b98a52');

    const handle = (len: number) => {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, len, 10), woodMat);
      h.castShadow = true;
      addOutline(h, 0.06);
      return h;
    };

    // hoe
    {
      const g = new THREE.Group();
      const h = handle(0.9);
      h.position.y = -0.1;
      g.add(h);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.13), metalMat);
      blade.position.set(0, -0.52, 0.07);
      blade.rotation.x = 0.5;
      blade.castShadow = true;
      addOutline(blade, 0.05);
      g.add(blade);
      this.tools.set('hoe', g);
    }
    // axe
    {
      const g = new THREE.Group();
      const h = handle(0.72);
      h.position.y = -0.06;
      g.add(h);
      const headGeo = new THREE.BoxGeometry(0.22, 0.17, 0.05);
      const head = new THREE.Mesh(headGeo, metalMat);
      head.position.set(0.07, 0.28, 0.02);
      head.castShadow = true;
      addOutline(head, 0.05);
      g.add(head);
      const wedge = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.14, 4), metalMat);
      wedge.rotation.z = -Math.PI / 2;
      wedge.position.set(0.21, 0.28, 0.02);
      wedge.castShadow = true;
      g.add(wedge);
      this.tools.set('axe', g);
    }
    // watering can
    {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.24, 16), tealMat);
      body.position.y = -0.3;
      body.castShadow = true;
      addOutline(body, 0.04);
      g.add(body);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.045, 0.3, 8), tealMat);
      spout.position.set(0.17, -0.26, 0.02);
      spout.rotation.z = -0.95;
      spout.castShadow = true;
      g.add(spout);
      const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.04, 0.05, 10), metalMat);
      rose.position.set(0.28, -0.17, 0.02);
      rose.rotation.z = -0.95;
      g.add(rose);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 14, Math.PI), tealMat);
      handle.position.set(-0.04, -0.17, 0);
      handle.rotation.z = 0;
      g.add(handle);
      this.tools.set('water', g);
    }
    // seed pouch
    {
      const g = new THREE.Group();
      const pouch = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), leatherMat);
      pouch.scale.set(1, 1.15, 0.85);
      pouch.position.y = -0.3;
      pouch.castShadow = true;
      addOutline(pouch, 0.04);
      g.add(pouch);
      const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.08, 10), toon('#8c6334'));
      tie.position.y = -0.16;
      g.add(tie);
      const sprout = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), toon('#6cc24a'));
      sprout.scale.set(1.6, 0.6, 1);
      sprout.position.set(0.05, -0.1, 0);
      g.add(sprout);
      this.tools.set('seeds', g);
    }
    // sickle
    {
      const g = new THREE.Group();
      const h = handle(0.38);
      h.position.y = -0.16;
      g.add(h);
      const blade = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 14, Math.PI * 0.85), metalMat);
      blade.position.set(0, 0.08, 0.02);
      blade.rotation.z = -0.5;
      blade.castShadow = true;
      addOutline(blade, 0.05);
      g.add(blade);
      this.tools.set('harvest', g);
    }

    for (const tool of this.tools.values()) {
      tool.rotation.set(0.25, 0, -0.12);
      tool.visible = false;
      this.handAnchor.add(tool);
    }
  }

  setTool(kind: ToolKind) {
    this.activeTool = kind;
    for (const [k, obj] of this.tools) obj.visible = k === kind;
  }

  get tool(): ToolKind {
    return this.activeTool;
  }

  startAction(duration = 0.48) {
    this.actionTime = 0;
    this.actionDuration = duration;
  }

  update(dt: number, opts: { moving: boolean; speed: number; grounded: boolean }) {
    this.t += dt;
    const target = opts.moving ? Math.min(1, opts.speed / 5.5) : 0;
    this.moving += (target - this.moving) * Math.min(1, dt * 10);
    this.grounded = opts.grounded;
    if (opts.moving) this.phase += dt * (5.2 + opts.speed * 1.1);

    const swing = Math.sin(this.phase) * this.moving;
    const bob = Math.abs(Math.sin(this.phase * 2)) * 0.05 * this.moving;

    this.body.position.y = bob + Math.sin(this.t * 1.7) * 0.012 * (1 - this.moving);
    this.body.rotation.x = this.moving * 0.07;

    if (!this.grounded) {
      this.legL.rotation.x = 0.55;
      this.legR.rotation.x = -0.3;
      this.armL.rotation.x = -2.1;
      this.armR.rotation.x = -1.9;
      this.body.position.y = 0.02;
    } else {
      this.legL.rotation.x = swing * 0.72;
      this.legR.rotation.x = -swing * 0.72;
      this.armL.rotation.x = -swing * 0.55;
      this.armR.rotation.x = swing * 0.55;
    }

    if (this.actionTime >= 0) {
      this.actionTime += dt;
      const p = Math.min(1, this.actionTime / this.actionDuration);
      const a = Math.sin(p * Math.PI);
      this.armR.rotation.x = 0.25 - a * 2.5;
      this.armR.rotation.z = -a * 0.25;
      this.body.rotation.x = this.moving * 0.05 + a * 0.2;
      this.head.rotation.x = -a * 0.12;
      if (p >= 1) {
        this.actionTime = -1;
        this.armR.rotation.z = 0;
      }
    } else {
      this.head.rotation.x = Math.sin(this.t * 0.9) * 0.04;
    }

    this.head.rotation.y = Math.sin(this.t * 0.55) * 0.13 * (1 - this.moving);
  }

  dispose() {
    this.root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) m.dispose();
      }
    });
  }
}
