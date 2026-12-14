import * as THREE from 'three';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  spin: number;
  baseScale: number;
  active: boolean;
}

const geo = new THREE.BoxGeometry(0.12, 0.12, 0.12);

export class Particles {
  private pool: Particle[] = [];
  private group = new THREE.Group();
  private cursor = 0;

  constructor(scene: THREE.Scene, count = 150) {
    scene.add(this.group);
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1, toneMapped: false });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.pool.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        gravity: 12,
        spin: 0,
        baseScale: 1,
        active: false,
      });
    }
  }

  burst(
    pos: THREE.Vector3,
    color: THREE.ColorRepresentation | THREE.ColorRepresentation[],
    count = 10,
    opts: { speed?: number; up?: number; gravity?: number; life?: number; size?: number } = {},
  ) {
    const speed = opts.speed ?? 3.5;
    const up = opts.up ?? 3.5;
    const life = opts.life ?? 0.7;
    for (let i = 0; i < count; i++) {
      const p = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.pool.length;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      if (Array.isArray(color)) mat.color.set(color[i % color.length]);
      else mat.color.set(color);
      mat.opacity = 1;
      const s = (opts.size ?? 1) * (0.7 + Math.random() * 0.8);
      p.baseScale = s;
      p.mesh.scale.setScalar(s);
      p.mesh.position.copy(pos);
      p.mesh.position.x += (Math.random() - 0.5) * 0.4;
      p.mesh.position.z += (Math.random() - 0.5) * 0.4;
      p.vel.set((Math.random() - 0.5) * speed, up * (0.5 + Math.random() * 0.8), (Math.random() - 0.5) * speed);
      p.life = 0;
      p.maxLife = life * (0.7 + Math.random() * 0.6);
      p.gravity = opts.gravity ?? 11;
      p.spin = (Math.random() - 0.5) * 12;
      p.active = true;
      p.mesh.visible = true;
    }
  }

  update(dt: number) {
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life += dt;
      const t = p.life / p.maxLife;
      if (t >= 1) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * 0.7 * dt;
      const fade = 1 - t * t;
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = fade;
      p.mesh.scale.setScalar(p.baseScale * (0.5 + fade * 0.6));
    }
  }
}
