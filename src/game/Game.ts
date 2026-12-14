import * as THREE from 'three';
import { PLAY_RADIUS, SPAWN_HEIGHT, Terrain, WATER_LEVEL } from './terrain';
import { SkySystem } from './sky';
import { World } from './world';
import { Minifig } from './character';
import type { ToolKind } from './character';
import { CROPS, FarmSystem } from './farming';
import type { Plot } from './farming';
import { BuildSystem, buildCost } from './building';
import type { BuildMaterial, BuildPiece, PieceType } from './building';
import { Particles } from './particles';
import { Sfx } from './audio';
import { UIStore } from './store';
import type { Stats } from './store';
import { QUESTS, UPGRADES } from './quests';
import type { SaveData } from './save';
import { writeSave } from './save';
import { angleLerp, clamp } from './noise';

export interface GameOptions {
  save: SaveData | null;
  quality: 'high' | 'low';
  sound: boolean;
}

interface Target {
  kind: 'none' | 'till' | 'plant' | 'water' | 'harvest' | 'chop' | 'mine' | 'build' | 'demolish';
  label: string;
  icon: string;
  enabled: boolean;
  point: THREE.Vector3;
  plot?: Plot;
  treeIndex?: number;
  rockIndex?: number;
  piece?: BuildPiece;
  distance: number;
}

const EMPTY_TARGET: Target = {
  kind: 'none',
  label: '',
  icon: '',
  enabled: false,
  point: new THREE.Vector3(),
  distance: 0,
};

export class Game {
  readonly store: UIStore;
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  readonly sky: SkySystem;
  readonly terrain: Terrain;
  readonly world: World;
  readonly farm: FarmSystem;
  readonly build: BuildSystem;
  readonly player: Minifig;
  readonly particles: Particles;
  readonly sfx: Sfx;
  readonly minimapBase: HTMLCanvasElement;

  coins = 0;
  wood = 0;
  stone = 0;
  level = 1;
  xp = 0;
  xpNext = 60;
  inventory: Record<string, number> = {};
  seeds: Record<string, number> = { wheat: 6 };
  stats: Stats = { tilled: 0, planted: 0, watered: 0, harvested: 0, built: 0, wood: 0, stone: 0, sold: 0 };
  claimed = new Set<string>();
  upgrades: Record<string, boolean> = {};
  seed = 'wheat';
  buildMode = false;
  buildPiece: PieceType = 'wall';
  buildMaterial: BuildMaterial = 'wood';
  buildRotation = 0;
  hintSeen = false;
  quality: 'high' | 'low';

  private pos = new THREE.Vector3(0, SPAWN_HEIGHT, 5);
  private vel = new THREE.Vector3();
  private velY = 0;
  private yaw = 0;
  private grounded = true;
  private moveInput: { x: number; y: number; sprint?: boolean } = { x: 0, y: 0 };
  private keys = new Set<string>();
  private camYaw = 0;
  private camPitch = 0.36;
  private camDist = 9.5;
  private camTarget = new THREE.Vector3();
  private pointers = new Map<number, { x: number; y: number }>();
  private lastPointer = { x: 0, y: 0 };
  private pinchDist = 0;
  private target: Target = { ...EMPTY_TARGET };
  private reticle: THREE.Mesh;
  private clock = new THREE.Clock();
  private raf = 0;
  private running = false;
  private started = false;
  private lastUiSync = 0;
  private saveTimer = 0;
  private fps = 60;
  private frames = 0;
  private fpsTimer = 0;
  private hintText = '';
  private hintUntil = 0;
  private tmpV = new THREE.Vector3();
  private tmpV2 = new THREE.Vector3();
  private tmpRay = new THREE.Raycaster();

  constructor(private canvas: HTMLCanvasElement, store: UIStore, opts: GameOptions) {
    this.store = store;
    this.quality = opts.quality;
    this.sfx = new Sfx();
    this.sfx.enabled = opts.sound;
    const save = opts.save;
    const seed = save?.seed ?? Math.floor(Math.random() * 1_000_000_000);
    this.seedValue = seed;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality === 'high' ? 2 : 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 1900);
    this.sky = new SkySystem(this.scene, this.quality === 'high' ? 2048 : 1024);
    this.terrain = new Terrain(this.scene, seed);
    this.world = new World(this.scene, this.terrain, seed, this.quality === 'low');
    this.farm = new FarmSystem(this.scene, this.terrain);
    this.build = new BuildSystem(this.scene, this.terrain);
    this.player = new Minifig();
    this.scene.add(this.player.root);
    this.particles = new Particles(this.scene);
    this.minimapBase = this.terrain.buildMinimap(168);

    const ringGeo = new THREE.RingGeometry(0.48, 0.7, 32);
    ringGeo.rotateX(-Math.PI / 2);
    this.reticle = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }),
    );
    this.reticle.visible = false;
    this.scene.add(this.reticle);

    if (save) {
      this.applySave(save);
    } else {
      this.pos.set(0, SPAWN_HEIGHT, 5);
      this.yaw = 0;
      this.seeds = { wheat: 6 };
      this.showHint('Mova-se com o joystick e mire na grama para cultivar!', 14);
    }

    this.player.root.position.copy(this.pos);
    this.player.root.rotation.y = this.yaw;
    this.sky.time = save?.clock ?? 7.6;
    this.sky.day = save?.day ?? 1;
    this.camTarget.set(this.pos.x, this.pos.y + 1.55, this.pos.z);
    this.updateCamera(0, true);

    window.addEventListener('resize', this.onResize);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerUp);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    this.syncUI(true);
    this.startLoop();
  }

  seedValue = 0;

  private applySave(s: SaveData) {
    this.coins = s.coins ?? 0;
    this.wood = s.wood ?? 0;
    this.stone = s.stone ?? 0;
    this.level = s.level ?? 1;
    this.xp = s.xp ?? 0;
    this.xpNext = s.xpNext ?? 60;
    this.inventory = { ...(s.inventory ?? {}) };
    this.seeds = { ...(s.seeds ?? { wheat: 6 }) };
    this.stats = { ...(s.stats ?? this.stats) };
    this.claimed = new Set(s.claimed ?? []);
    this.upgrades = { ...(s.upgrades ?? {}) };
    this.hintSeen = s.hintSeen ?? false;
    const px = s.player?.x ?? 0;
    const pz = s.player?.z ?? 5;
    this.pos.set(px, this.terrain.heightAt(px, pz), pz);
    this.yaw = s.player?.yaw ?? 0;
    this.world.restore(s.world?.deadTrees ?? [], s.world?.deadRocks ?? []);
    this.farm.restore(s.farm ?? []);
    this.build.restore(s.builds ?? []);
  }

  private onResize = () => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
  };

  private onContextMenu = (e: Event) => e.preventDefault();

  private onPointerDown = (e: PointerEvent) => {
    this.canvas.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;
    if (this.pointers.size === 2) {
      const pts = [...this.pointers.values()];
      this.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    const prev = this.pointers.get(e.pointerId);
    if (!prev) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.pointers.size >= 2) {
      const pts = [...this.pointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.pinchDist > 0) {
        this.camDist = clamp(this.camDist * (this.pinchDist / Math.max(1, d)), 4.5, 18);
      }
      this.pinchDist = d;
      return;
    }
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    this.camYaw += dx * 0.005;
    this.camPitch = clamp(this.camPitch + dy * 0.004, 0.08, 1.18);
  };

  private onPointerUp = (e: PointerEvent) => {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size < 2) this.pinchDist = 0;
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.camDist = clamp(this.camDist + e.deltaY * 0.012, 4.5, 18);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const snap = this.store.getSnapshot();
    if (snap.locked) {
      if (e.code === 'Escape') this.closePanels();
      return;
    }
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    this.keys.add(e.code);
    if (e.repeat) return;
    switch (e.code) {
      case 'KeyE':
      case 'KeyF':
        this.action();
        break;
      case 'Space':
        this.jump();
        break;
      case 'KeyB':
        this.toggleBuild();
        break;
      case 'KeyQ':
      case 'KeyR':
        this.rotateBuild();
        break;
      case 'Digit1':
      case 'Digit2':
      case 'Digit3':
      case 'Digit4':
      case 'Digit5':
        this.selectSeedByIndex(Number(e.code.slice(5)) - 1);
        break;
      case 'KeyP':
        this.openPanel('shop', true);
        break;
      case 'KeyJ':
        this.openPanel('quests', true);
        break;
      case 'KeyM':
        this.openPanel('sell', true);
        break;
      case 'Escape':
        this.closePanels();
        break;
      default:
        break;
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  setMoveInput(x: number, y: number, sprint = false) {
    this.moveInput.x = clamp(x, -1, 1);
    this.moveInput.y = clamp(y, -1, 1);
    this.moveInput.sprint = sprint;
  }

  start() {
    this.sfx.unlock();
    this.started = true;
    this.store.set({ phase: 'playing' });
    this.store.toast('Bem-vindo à Brick Farm!', 'success', '🌻');
  }

  action() {
    const snap = this.store.getSnapshot();
    if (snap.phase !== 'playing' || snap.locked) return;
    if (this.buildMode) {
      this.placeBuild();
      return;
    }
    const t = this.target;
    const point = t.point;
    switch (t.kind) {
      case 'till': {
        const plot = this.farm.till(point.x, point.z);
        if (!plot) {
          this.sfx.error();
          this.store.toast('Não é possível cultivar aqui', 'warn', '🚫');
          return;
        }
        this.stats.tilled++;
        this.addXp(4);
        this.sfx.till();
        this.player.startAction(0.55);
        this.particles.burst(new THREE.Vector3(plot.x, plot.y + 0.25, plot.z), ['#6b4a30', '#8a5c30', '#4a3520'], 12, { speed: 2.6, up: 3.2 });
        this.showHint('Escolha uma semente na barra e toque em Plantar', 10);
        this.checkQuests();
        break;
      }
      case 'plant': {
        const plot = t.plot!;
        const def = CROPS[this.seed];
        if (!def) return;
        if (this.level < def.unlockLevel) {
          this.sfx.error();
          this.store.toast(`${def.name} desbloqueia no nível ${def.unlockLevel}`, 'warn', '🔒');
          return;
        }
        if ((this.seeds[this.seed] ?? 0) <= 0) {
          this.sfx.error();
          this.store.toast(`Sem sementes de ${def.name}. Compre na loja!`, 'warn', def.emoji);
          return;
        }
        if (!this.farm.plant(plot, this.seed)) return;
        this.seeds[this.seed] = (this.seeds[this.seed] ?? 1) - 1;
        if (this.upgrades.sprinkler) this.farm.water(plot);
        this.stats.planted++;
        this.addXp(Math.max(3, Math.round(def.xp / 3)));
        this.sfx.plant();
        this.player.startAction(0.45);
        this.particles.burst(new THREE.Vector3(plot.x, plot.y + 0.4, plot.z), ['#7ad14a', '#a6e06a', '#4e9c3a'], 10, { speed: 2, up: 3 });
        this.showHint('Regue a plantação para ela crescer', 10);
        this.checkQuests();
        break;
      }
      case 'water': {
        const plot = t.plot!;
        if (!this.farm.water(plot)) {
          this.store.toast('Essa plantação já está regada', 'info', '💧');
          return;
        }
        this.stats.watered++;
        this.addXp(3);
        this.sfx.water();
        this.player.startAction(0.5);
        this.particles.burst(new THREE.Vector3(plot.x, plot.y + 0.6, plot.z), ['#7ad4ff', '#bfe9ff', '#4aa8e8'], 14, { speed: 1.8, up: 2.4, gravity: 9 });
        this.checkQuests();
        break;
      }
      case 'harvest': {
        const plot = t.plot!;
        const res = this.farm.harvest(plot, this.upgrades.gloves ? 1 : 0);
        if (!res) return;
        const def = CROPS[res.crop];
        this.inventory[res.crop] = (this.inventory[res.crop] ?? 0) + res.amount;
        this.stats.harvested += res.amount;
        this.addXp(def?.xp ?? 10);
        this.sfx.harvest();
        this.player.startAction(0.5);
        this.particles.burst(new THREE.Vector3(plot.x, plot.y + 0.8, plot.z), [def?.color ?? '#ffd93b', '#ffe066', '#ffffff'], 18, { speed: 3.4, up: 4.4 });
        this.store.toast(`+${res.amount} ${def?.name ?? 'colheita'}`, 'success', def?.emoji ?? '🌾');
        this.showHint('Venda sua colheita no Mercado para ganhar moedas', 10);
        this.checkQuests();
        break;
      }
      case 'chop': {
        const res = this.world.chopTree(t.treeIndex!);
        if (!res.hit) return;
        this.player.startAction(0.5);
        this.sfx.chop();
        const tree = this.world.trees[t.treeIndex!];
        this.particles.burst(new THREE.Vector3(tree.x, tree.y + 2.4, tree.z), ['#5fae3e', '#7ecb52', '#8a5d38'], 12, { speed: 3, up: 3.6 });
        if (res.felled) {
          const wood = Math.round(res.wood * (this.upgrades.axe ? 1.6 : 1));
          this.wood += wood;
          this.stats.wood += wood;
          this.addXp(5);
          this.sfx.coin();
          this.store.toast(`+${wood} madeira`, 'success', '🪵');
          this.checkQuests();
        }
        break;
      }
      case 'mine': {
        const res = this.world.mineRock(t.rockIndex!);
        if (!res.hit) return;
        this.player.startAction(0.5);
        this.sfx.mine();
        const rock = this.world.rocks[t.rockIndex!];
        this.particles.burst(new THREE.Vector3(rock.x, rock.y + 0.6, rock.z), ['#a8a29a', '#918b83', '#d8d2c8'], 12, { speed: 3, up: 3.2 });
        if (res.destroyed) {
          const stone = Math.round(res.stone * (this.upgrades.axe ? 1.5 : 1));
          this.stone += stone;
          this.stats.stone += stone;
          this.addXp(5);
          this.sfx.coin();
          this.store.toast(`+${stone} pedra`, 'success', '🪨');
          this.checkQuests();
        }
        break;
      }
      case 'demolish': {
        const piece = this.build.removeAt(point);
        if (!piece) return;
        const cost = buildCost(piece.type, piece.mat);
        const refund = Math.floor((cost.wood + cost.stone) / 2);
        if (cost.wood > 0) this.wood += refund;
        else this.stone += refund;
        this.sfx.build();
        this.particles.burst(new THREE.Vector3(piece.x, piece.y + 1.2, piece.z), ['#b57f49', '#8a5c30', '#f5e6c8'], 14, { speed: 3, up: 3 });
        this.store.toast(`Peça demolida (+${refund} ${cost.wood > 0 ? 'madeira' : 'pedra'})`, 'info', '🔨');
        break;
      }
      default:
        break;
    }
    this.syncUI(true);
  }

  private placeBuild() {
    if (!this.build.ghostActive) {
      this.store.toast('Mire no chão para construir', 'info', '🧱');
      return;
    }
    const cost = buildCost(this.buildPiece, this.buildMaterial);
    if (!this.build.canPlace(this.buildPiece, this.buildMaterial, this.build.ghostX, this.build.ghostZ, this.resources())) {
      this.sfx.error();
      this.store.toast(
        this.wood < cost.wood || this.stone < cost.stone ? 'Recursos insuficientes' : 'Local inválido ou ocupado',
        'warn',
        '⚠️',
      );
      return;
    }
    const piece = this.build.place(this.buildPiece, this.buildMaterial);
    if (!piece) return;
    this.wood -= cost.wood;
    this.stone -= cost.stone;
    this.stats.built++;
    this.addXp(4);
    this.sfx.build();
    this.player.startAction(0.4);
    this.particles.burst(new THREE.Vector3(piece.x, piece.y + 1.2, piece.z), ['#ffffff', '#ffe9b8', '#c9a06a'], 12, { speed: 2.6, up: 3 });
    this.checkQuests();
    this.syncUI(true);
  }

  jump() {
    const snap = this.store.getSnapshot();
    if (snap.locked || snap.phase !== 'playing') return;
    if (!this.grounded) return;
    this.velY = 8.4;
    this.grounded = false;
    this.sfx.pop();
  }

  toggleBuild() {
    const snap = this.store.getSnapshot();
    if (snap.locked || snap.phase !== 'playing') return;
    this.buildMode = !this.buildMode;
    this.sfx.click();
    if (this.buildMode) {
      this.showHint('Mire no chão, gire com o botão e toque em Construir', 10);
      this.store.toast('Modo construção ativado', 'info', '🧱');
    }
    this.syncUI(true);
  }

  rotateBuild() {
    this.buildRotation += Math.PI / 2;
    this.sfx.click();
    this.syncUI(true);
  }

  setBuildPiece(type: PieceType) {
    this.buildPiece = type;
    this.sfx.click();
    this.syncUI(true);
  }

  setBuildMaterial(mat: BuildMaterial) {
    this.buildMaterial = mat;
    this.sfx.click();
    this.syncUI(true);
  }

  selectSeed(id: string) {
    const def = CROPS[id];
    if (!def) return;
    if (this.level < def.unlockLevel) {
      this.store.toast(`${def.name} desbloqueia no nível ${def.unlockLevel}`, 'warn', '🔒');
      this.sfx.error();
      return;
    }
    this.seed = id;
    this.buildMode = false;
    this.sfx.click();
    this.syncUI(true);
  }

  selectSeedByIndex(index: number) {
    const ids = Object.keys(CROPS);
    if (ids[index]) this.selectSeed(ids[index]);
  }

  buySeed(id: string) {
    const def = CROPS[id];
    if (!def) return;
    if (this.level < def.unlockLevel) {
      this.store.toast(`${def.name} desbloqueia no nível ${def.unlockLevel}`, 'warn', '🔒');
      this.sfx.error();
      return;
    }
    if (this.coins < def.seedCost) {
      this.store.toast('Moedas insuficientes', 'warn', '🪙');
      this.sfx.error();
      return;
    }
    this.coins -= def.seedCost;
    this.seeds[id] = (this.seeds[id] ?? 0) + 1;
    this.sfx.coin();
    this.store.toast(`+1 semente de ${def.name}`, 'success', def.emoji);
    this.syncUI(true);
  }

  buyUpgrade(id: string) {
    const up = UPGRADES.find((u) => u.id === id);
    if (!up || this.upgrades[id]) return;
    if (this.coins < up.cost) {
      this.store.toast('Moedas insuficientes', 'warn', '🪙');
      this.sfx.error();
      return;
    }
    this.coins -= up.cost;
    this.upgrades[id] = true;
    this.sfx.level();
    this.store.toast(`Melhoria: ${up.name}`, 'reward', up.icon);
    this.checkQuests();
    this.syncUI(true);
  }

  sellAll() {
    let total = 0;
    let count = 0;
    const mult = this.upgrades.backpack ? 1.2 : 1;
    for (const [id, qty] of Object.entries(this.inventory)) {
      if (!qty || qty <= 0) continue;
      const def = CROPS[id];
      if (!def) continue;
      total += Math.round(def.sellPrice * mult) * qty;
      count += qty;
      this.inventory[id] = 0;
    }
    if (count === 0) {
      this.store.toast('Você não tem nada para vender', 'info', '🧺');
      this.sfx.error();
      return;
    }
    this.coins += total;
    this.stats.sold += count;
    this.sfx.coin();
    this.store.toast(`Vendeu ${count} itens por ${total} moedas!`, 'reward', '💰');
    this.checkQuests();
    this.syncUI(true);
  }

  openPanel(panel: 'shop' | 'quests' | 'sell' | 'settings', open: boolean) {
    const flags = { showShop: false, showQuests: false, showSell: false, showSettings: false };
    if (open) {
      if (panel === 'shop') flags.showShop = true;
      else if (panel === 'quests') flags.showQuests = true;
      else if (panel === 'sell') flags.showSell = true;
      else flags.showSettings = true;
    }
    this.store.set({ ...flags, locked: open });
    this.sfx.click();
  }

  closePanels() {
    this.store.set({ showShop: false, showQuests: false, showSell: false, showSettings: false, locked: false });
    this.sfx.click();
  }

  setSound(on: boolean) {
    this.sfx.enabled = on;
    this.store.set({ settings: { ...this.store.getSnapshot().settings, sound: on } });
    if (on) {
      this.sfx.unlock();
      this.sfx.click();
    }
    this.save();
  }

  setQuality(q: 'high' | 'low') {
    this.store.set({ settings: { ...this.store.getSnapshot().settings, quality: q } });
    this.store.toast('Qualidade será aplicada ao recarregar', 'info', '⚙️');
    this.save();
  }

  private resources() {
    return { wood: this.wood, stone: this.stone };
  }

  private applyTool(kind: string) {
    const map: Record<string, ToolKind> = {
      till: 'hoe',
      plant: 'seeds',
      water: 'water',
      harvest: 'harvest',
      chop: 'axe',
      mine: 'axe',
      build: 'axe',
      demolish: 'axe',
      none: 'hoe',
    };
    const tool = map[kind] ?? 'hoe';
    if (this.player.tool !== tool) this.player.setTool(tool);
  }

  private findPropAlongRay(origin: THREE.Vector3, dir: THREE.Vector3) {
    let best: { kind: 'chop' | 'mine'; index: number; t: number; distance: number; point: THREE.Vector3 } | null = null;
    for (let i = 0; i < this.world.trees.length; i++) {
      const tr = this.world.trees[i];
      if (!tr.alive) continue;
      const pd = Math.hypot(tr.x - this.pos.x, tr.z - this.pos.z);
      if (pd > 24) continue;
      const tx = tr.x;
      const ty = tr.y + 2.6 * tr.s;
      const tz = tr.z;
      const proj = (tx - origin.x) * dir.x + (ty - origin.y) * dir.y + (tz - origin.z) * dir.z;
      if (proj < 0 || proj > 34) continue;
      const cx = origin.x + dir.x * proj;
      const cy = origin.y + dir.y * proj;
      const cz = origin.z + dir.z * proj;
      const d = Math.hypot(cx - tx, cy - ty, cz - tz);
      if (d < 1.8 * tr.s && (!best || proj < best.t)) {
        best = { kind: 'chop', index: i, t: proj, distance: pd, point: new THREE.Vector3(tr.x, tr.y + 0.1, tr.z) };
      }
    }
    for (let i = 0; i < this.world.rocks.length; i++) {
      const rk = this.world.rocks[i];
      if (!rk.alive) continue;
      const pd = Math.hypot(rk.x - this.pos.x, rk.z - this.pos.z);
      if (pd > 22) continue;
      const ty = rk.y + 0.4 * rk.s;
      const proj = (rk.x - origin.x) * dir.x + (ty - origin.y) * dir.y + (rk.z - origin.z) * dir.z;
      if (proj < 0 || proj > 30) continue;
      const cx = origin.x + dir.x * proj;
      const cy = origin.y + dir.y * proj;
      const cz = origin.z + dir.z * proj;
      const d = Math.hypot(cx - rk.x, cy - ty, cz - rk.z);
      if (d < 1.05 * rk.s && (!best || proj < best.t)) {
        best = { kind: 'mine', index: i, t: proj, distance: pd, point: new THREE.Vector3(rk.x, rk.y + 0.1, rk.z) };
      }
    }
    return best;
  }

  private showReticle(point: THREE.Vector3, valid: boolean) {
    this.reticle.visible = true;
    const y = Math.max(point.y, this.terrain.heightAt(point.x, point.z));
    this.reticle.position.set(point.x, y + 0.1, point.z);
    (this.reticle.material as THREE.MeshBasicMaterial).color.set(valid ? '#8ef2a5' : '#ffd166');
  }

  private resolveTarget() {
    const dir = this.camera.getWorldDirection(this.tmpV).clone();
    const origin = new THREE.Vector3(this.pos.x, this.pos.y + 1.7, this.pos.z);
    const hit = this.terrain.raycast(origin, dir, 90);
    const point = hit ?? origin.clone().addScaledVector(dir, 30);
    const distPlayer = Math.hypot(point.x - this.pos.x, point.z - this.pos.z);

    if (this.buildMode) {
      if (distPlayer > 17) {
        this.build.updateGhost(null, this.camYaw, this.buildPiece, this.buildMaterial, this.resources());
        this.target = { ...EMPTY_TARGET, point, distance: distPlayer };
        this.reticle.visible = false;
        return;
      }
      this.build.updateGhost(point, this.camYaw + this.buildRotation, this.buildPiece, this.buildMaterial, this.resources());
      const labels: Record<PieceType, string> = { wall: 'Parede', floor: 'Piso', ramp: 'Rampa' };
      this.target = {
        kind: 'build',
        label: `Construir ${labels[this.buildPiece]}`,
        icon: '🧱',
        enabled: this.build.ghostValid,
        point,
        distance: distPlayer,
      };
      this.applyTool('build');
      this.reticle.visible = false;
      return;
    }
    this.build.updateGhost(null, 0, this.buildPiece, this.buildMaterial, this.resources());

    const plot = this.farm.getPlotAt(point.x, point.z);
    if (plot && distPlayer < 11) {
      const pp = new THREE.Vector3(plot.x, plot.y + 0.15, plot.z);
      if (!plot.crop) {
        this.target = { kind: 'plant', label: 'Plantar', icon: CROPS[this.seed]?.emoji ?? '🌱', enabled: true, point: pp, plot, distance: distPlayer };
        this.applyTool('plant');
        this.showReticle(pp, true);
        return;
      }
      if (plot.ready) {
        this.target = { kind: 'harvest', label: 'Colher', icon: '🧺', enabled: true, point: pp, plot, distance: distPlayer };
        this.applyTool('harvest');
        this.showReticle(pp, true);
        return;
      }
      if (!plot.watered) {
        this.target = { kind: 'water', label: 'Regar', icon: '💧', enabled: true, point: pp, plot, distance: distPlayer };
        this.applyTool('water');
        this.showReticle(pp, true);
        return;
      }
      const def = CROPS[plot.crop];
      this.target = {
        kind: 'none',
        label: `${def?.name ?? ''} crescendo`,
        icon: '🌿',
        enabled: false,
        point: pp,
        plot,
        distance: distPlayer,
      };
      this.applyTool('none');
      this.showReticle(pp, false);
      return;
    }

    const piece = this.build.findAt(point, 2.6);
    if (piece && distPlayer < 11) {
      this.target = { kind: 'demolish', label: 'Demolir', icon: '🔨', enabled: true, point, piece, distance: distPlayer };
      this.applyTool('demolish');
      this.showReticle(point, true);
      return;
    }

    const prop = this.findPropAlongRay(origin, dir);
    if (prop && prop.distance < 10.5) {
      if (prop.kind === 'chop') {
        this.target = { kind: 'chop', label: 'Cortar', icon: '🪓', enabled: true, point: prop.point, treeIndex: prop.index, distance: prop.distance };
      } else {
        this.target = { kind: 'mine', label: 'Minerar', icon: '⛏️', enabled: true, point: prop.point, rockIndex: prop.index, distance: prop.distance };
      }
      this.applyTool(prop.kind);
      this.showReticle(prop.point, true);
      return;
    }

    if (distPlayer < 11 && this.farm.canTill(point.x, point.z)) {
      this.target = { kind: 'till', label: 'Cultivar', icon: '⛏️', enabled: true, point, distance: distPlayer };
      this.applyTool('till');
      this.showReticle(point, true);
      return;
    }

    this.target = { ...EMPTY_TARGET, point, distance: distPlayer };
    this.applyTool('none');
    this.reticle.visible = false;
  }

  private tryMove(dx: number, dz: number) {
    if (dx === 0 && dz === 0) return;
    const nx = this.pos.x + dx;
    const nz = this.pos.z + dz;
    const support = this.build.supportHeight(nx, nz, this.pos.y);
    if (this.terrain.heightAt(nx, nz) < WATER_LEVEL + 0.15 && support < WATER_LEVEL) return;

    const p = this.tmpV.set(nx, this.pos.y, nz);
    const radius = 0.45;
    for (const c of this.world.colliders) {
      if (c.kind === 'circle') {
        const d = Math.hypot(p.x - c.x, p.z - c.z);
        const min = c.r + radius;
        if (d < min && d > 0.0001) {
          p.x = c.x + ((p.x - c.x) / d) * min;
          p.z = c.z + ((p.z - c.z) / d) * min;
        }
      } else {
        const hx = c.hx + radius;
        const hz = c.hz + radius;
        const ddx = p.x - c.x;
        const ddz = p.z - c.z;
        if (Math.abs(ddx) < hx && Math.abs(ddz) < hz) {
          const ox = hx - Math.abs(ddx);
          const oz = hz - Math.abs(ddz);
          if (ox < oz) p.x = c.x + Math.sign(ddx || 1) * hx;
          else p.z = c.z + Math.sign(ddz || 1) * hz;
        }
      }
    }
    for (const t of this.world.trees) {
      if (!t.alive) continue;
      const min = 0.62 * t.s + radius;
      const d = Math.hypot(p.x - t.x, p.z - t.z);
      if (d < min && d > 0.0001) {
        p.x = t.x + ((p.x - t.x) / d) * min;
        p.z = t.z + ((p.z - t.z) / d) * min;
      }
    }
    for (const r of this.world.rocks) {
      if (!r.alive) continue;
      const min = 0.85 * r.s + radius;
      const d = Math.hypot(p.x - r.x, p.z - r.z);
      if (d < min && d > 0.0001) {
        p.x = r.x + ((p.x - r.x) / d) * min;
        p.z = r.z + ((p.z - r.z) / d) * min;
      }
    }
    this.build.resolveCollision(p, radius);
    this.pos.x = p.x;
    this.pos.z = p.z;
  }

  private updatePlayer(dt: number) {
    const snap = this.store.getSnapshot();
    const locked = snap.locked || snap.phase !== 'playing';
    let ix = locked ? 0 : this.moveInput.x;
    let iy = locked ? 0 : this.moveInput.y;
    if (!locked) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iy += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iy -= 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    }
    const len = Math.hypot(ix, iy);
    if (len > 1) {
      ix /= len;
      iy /= len;
    }
    const fwdX = Math.sin(this.camYaw);
    const fwdZ = Math.cos(this.camYaw);
    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);
    let wishX = fwdX * iy + rightX * ix;
    let wishZ = fwdZ * iy + rightZ * ix;
    const wl = Math.hypot(wishX, wishZ);
    if (wl > 1) {
      wishX /= wl;
      wishZ /= wl;
    }
    const sprint = !locked && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.moveInput.sprint === true);
    const speed = 5.6 * (this.upgrades.boots ? 1.18 : 1) * (sprint ? 1.45 : 1);
    const accel = Math.min(1, dt * (this.grounded ? 12 : 4));
    this.vel.x += (wishX * speed - this.vel.x) * accel;
    this.vel.z += (wishZ * speed - this.vel.z) * accel;

    const horizontal = Math.hypot(this.vel.x, this.vel.z);
    const moving = horizontal > 0.4;
    if (moving) {
      const desiredYaw = Math.atan2(this.vel.x, this.vel.z);
      this.yaw = angleLerp(this.yaw, desiredYaw, Math.min(1, dt * 12));
    }

    this.tryMove(this.vel.x * dt, 0);
    this.tryMove(0, this.vel.z * dt);

    this.velY -= 24 * dt;
    this.pos.y += this.velY * dt;

    const support = this.build.supportHeight(this.pos.x, this.pos.z, this.pos.y);
    const ground = Math.max(this.terrain.heightAt(this.pos.x, this.pos.z), support);
    if (this.velY <= 0 && (this.pos.y <= ground + 0.001 || (this.grounded && this.pos.y - ground < 0.6))) {
      this.pos.y = ground;
      this.velY = 0;
      this.grounded = true;
    } else {
      this.grounded = false;
    }

    const r = Math.hypot(this.pos.x, this.pos.z);
    if (r > PLAY_RADIUS) {
      this.pos.x *= PLAY_RADIUS / r;
      this.pos.z *= PLAY_RADIUS / r;
    }

    this.player.root.position.copy(this.pos);
    this.player.root.rotation.y = this.yaw;
    this.player.update(dt, { moving, speed: horizontal, grounded: this.grounded });
  }

  private updateCamera(dt: number, snap: boolean) {
    this.tmpV.set(this.pos.x, this.pos.y + 1.55, this.pos.z);
    if (snap) this.camTarget.copy(this.tmpV);
    else this.camTarget.lerp(this.tmpV, Math.min(1, dt * 10));
    const cp = Math.cos(this.camPitch);
    this.tmpV2.set(
      this.camTarget.x - Math.sin(this.camYaw) * cp * this.camDist,
      this.camTarget.y + Math.sin(this.camPitch) * this.camDist,
      this.camTarget.z - Math.cos(this.camYaw) * cp * this.camDist,
    );
    const minY = this.terrain.heightAt(this.tmpV2.x, this.tmpV2.z) + 0.9;
    if (this.tmpV2.y < minY) this.tmpV2.y = minY;
    this.camera.position.copy(this.tmpV2);
    this.camera.lookAt(this.camTarget);
  }

  private currentHint(): string {
    return performance.now() / 1000 < this.hintUntil ? this.hintText : '';
  }

  private showHint(text: string, seconds: number) {
    this.hintText = text;
    this.hintUntil = performance.now() / 1000 + seconds;
    this.store.set({ hint: text });
  }

  private questStates() {
    return QUESTS.map((q) => {
      const value = q.stat === 'level' ? this.level : this.stats[q.stat];
      return {
        id: q.id,
        title: q.title,
        icon: q.icon,
        progress: Math.min(value, q.target),
        target: q.target,
        reward: q.reward,
        claimed: this.claimed.has(q.id),
      };
    });
  }

  private addXp(amount: number) {
    this.xp += amount;
    while (this.xp >= this.xpNext) {
      this.xp -= this.xpNext;
      this.level += 1;
      this.xpNext = Math.round(this.xpNext * 1.35 + 20);
      this.sfx.level();
      this.store.toast(`Nível ${this.level}!`, 'reward', '⭐');
      this.particles.burst(new THREE.Vector3(this.pos.x, this.pos.y + 1.2, this.pos.z), ['#ffd93b', '#ff9a3d', '#8ef2a5', '#7ad4ff'], 26, {
        speed: 5,
        up: 6,
        life: 1.1,
        size: 1.3,
      });
      this.checkQuests();
    }
  }

  private checkQuests() {
    let awarded = 0;
    for (const q of QUESTS) {
      if (this.claimed.has(q.id)) continue;
      const value = q.stat === 'level' ? this.level : this.stats[q.stat];
      if (value >= q.target) {
        this.claimed.add(q.id);
        this.coins += q.reward;
        awarded += q.reward;
        this.store.toast(`Missão concluída: ${q.title} (+${q.reward} moedas)`, 'reward', q.icon);
      }
    }
    if (awarded > 0) {
      this.sfx.coin();
      this.syncUI(true);
    }
  }

  private syncUI(force = false) {
    const now = performance.now() / 1000;
    if (!force && now - this.lastUiSync < 0.12) return;
    this.lastUiSync = now;
    const snap = this.store.getSnapshot();
    this.store.set({
      coins: Math.round(this.coins),
      wood: Math.round(this.wood),
      stone: Math.round(this.stone),
      level: this.level,
      xp: Math.round(this.xp),
      xpNext: this.xpNext,
      inventory: { ...this.inventory },
      seeds: { ...this.seeds },
      tool: this.player.tool,
      seed: this.seed,
      buildMode: this.buildMode,
      buildPiece: this.buildPiece,
      buildMaterial: this.buildMaterial,
      buildRotation: this.buildRotation,
      clock: this.sky.clockString,
      day: this.sky.day,
      night: this.sky.isNight,
      actionLabel: this.target.label,
      actionIcon: this.target.icon,
      actionEnabled: this.target.enabled,
      targetKind: this.target.kind,
      quests: this.questStates(),
      stats: { ...this.stats },
      upgrades: { ...this.upgrades },
      hint: this.currentHint(),
      fps: Math.round(this.fps),
      canContinue: true,
      settings: { ...snap.settings, sound: this.sfx.enabled },
    });
  }

  private update(dt: number) {
    const snap = this.store.getSnapshot();
    this.updatePlayer(dt);
    this.updateCamera(dt, false);
    this.sky.update(dt, this.camera, this.pos);
    this.world.update(dt, this.sky.nightFactor);
    this.farm.update(dt, this.upgrades.can ? 1.25 : 1);
    this.terrain.updateWater(dt, this.sky.sunDir, this.sky.palette.sun, this.sky.palette.horizon, this.sky.nightFactor);
    if (snap.phase === 'playing') {
      this.resolveTarget();
    } else {
      this.target = { ...EMPTY_TARGET };
      this.reticle.visible = false;
      this.build.updateGhost(null, 0, this.buildPiece, this.buildMaterial, this.resources());
    }
    this.build.update(dt);
    this.particles.update(dt);
    if (this.reticle.visible) {
      const s = 1 + Math.sin(performance.now() * 0.006) * 0.08;
      this.reticle.scale.set(s, 1, s);
    }
    this.frames += 1;
    this.fpsTimer += dt;
    if (this.fpsTimer >= 0.5) {
      this.fps = this.frames / this.fpsTimer;
      this.frames = 0;
      this.fpsTimer = 0;
    }
    if (snap.phase === 'playing') {
      this.saveTimer += dt;
      if (this.saveTimer > 8) {
        this.saveTimer = 0;
        this.save();
      }
    }
    this.syncUI();
  }

  private loop = () => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private startLoop() {
    this.clock.start();
    this.running = true;
    this.raf = requestAnimationFrame(this.loop);
  }

  save() {
    if (!this.started) return;
    const data: SaveData = {
      v: 1,
      seed: this.seedValue,
      player: { x: this.pos.x, z: this.pos.z, yaw: this.yaw },
      coins: Math.round(this.coins),
      wood: Math.round(this.wood),
      stone: Math.round(this.stone),
      level: this.level,
      xp: this.xp,
      xpNext: this.xpNext,
      inventory: this.inventory,
      seeds: this.seeds,
      stats: this.stats,
      claimed: [...this.claimed],
      upgrades: this.upgrades,
      farm: this.farm.serialize(),
      builds: this.build.serialize(),
      world: this.world.serialize(),
      clock: this.sky.time,
      day: this.sky.day,
      settings: { ...this.store.getSnapshot().settings },
      hintSeen: true,
    };
    writeSave(data);
  }

  getMinimapData() {
    return {
      player: { x: this.pos.x, z: this.pos.z, yaw: this.yaw },
      plots: [...this.farm.plots.values()].map((p) => ({ x: p.x, z: p.z, ready: p.ready, crop: p.crop })),
      builds: this.build.pieces.map((p) => ({ x: p.x, z: p.z })),
      trees: this.world.trees.filter((t) => t.alive).map((t) => ({ x: t.x, z: t.z })),
      market: { x: this.world.marketPos.x, z: this.world.marketPos.z },
      radius: PLAY_RADIUS,
      night: this.sky.isNight,
    };
  }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.world.dispose();
    this.farm.dispose();
    this.build.dispose();
    this.terrain.dispose(this.scene);
    this.player.dispose();
    this.renderer.dispose();
  }
}
