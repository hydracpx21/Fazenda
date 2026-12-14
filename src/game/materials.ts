import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let gradientMap: THREE.DataTexture | null = null;

export function getGradientMap(): THREE.DataTexture {
  if (!gradientMap) {
    const steps = new Uint8Array([92, 148, 196, 232, 255]);
    gradientMap = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
    gradientMap.minFilter = THREE.NearestFilter;
    gradientMap.magFilter = THREE.NearestFilter;
    gradientMap.generateMipmaps = false;
    gradientMap.needsUpdate = true;
  }
  return gradientMap;
}

export interface ToonOptions {
  map?: THREE.Texture | null;
  vertexColors?: boolean;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  alphaTest?: number;
  depthWrite?: boolean;
  flatShading?: boolean;
  color?: THREE.ColorRepresentation;
  toneMapped?: boolean;
}

export function toon(color: THREE.ColorRepresentation, opts: ToonOptions = {}): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color,
    gradientMap: getGradientMap(),
    map: opts.map ?? null,
    vertexColors: opts.vertexColors ?? false,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    alphaTest: opts.alphaTest ?? 0,
    depthWrite: opts.depthWrite ?? true,
  });
  if (opts.emissive !== undefined) {
    mat.emissive = new THREE.Color(opts.emissive);
    mat.emissiveIntensity = opts.emissiveIntensity ?? 1;
  }
  if (opts.flatShading) {
    (mat as unknown as { flatShading: boolean }).flatShading = true;
    mat.needsUpdate = true;
  }
  if (opts.toneMapped === false) mat.toneMapped = false;
  return mat;
}

export const outlineMaterial = new THREE.MeshBasicMaterial({
  color: 0x241a2e,
  side: THREE.BackSide,
  toneMapped: false,
});

/** Adds an inverted-hull outline around a mesh, keeping its visual center stable. */
export function addOutline(mesh: THREE.Mesh, thickness = 0.05): THREE.Mesh {
  const geo = mesh.geometry;
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const center = new THREE.Vector3();
  bb.getCenter(center);
  const outline = new THREE.Mesh(geo, outlineMaterial);
  outline.scale.setScalar(1 + thickness);
  outline.position.copy(center).multiplyScalar(-thickness);
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.renderOrder = -1;
  outline.userData.isOutline = true;
  mesh.add(outline);
  return outline;
}

/** Tapered box used for the minifigure torso (wider shoulders, narrow waist). */
export function taperBoxGeometry(width: number, height: number, depth: number, topScale: number): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth, 1, 1, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * topScale);
      pos.setZ(i, pos.getZ(i) * topScale);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Triangular prism (gable roof), ridge running along the X axis. */
export function prismGeometry(width: number, depth: number, height: number): THREE.BufferGeometry {
  const w = width / 2;
  const d = depth / 2;
  const verts: number[] = [];
  const uvs: number[] = [];
  const push = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number,
    ua: number[], ub: number[], uc: number[]) => {
    verts.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    uvs.push(...ua, ...ub, ...uc);
  };
  const slopeLen = Math.hypot(d, height);
  // back slope (z negative side)
  push(-w, 0, -d, w, 0, -d, w, height, 0, [0, 0], [1, 0], [1, 1]);
  push(-w, 0, -d, w, height, 0, -w, height, 0, [0, 0], [1, 1], [0, 1]);
  // front slope (z positive side)
  push(-w, 0, d, -w, height, 0, w, height, 0, [0, 0], [0, 1], [1, 1]);
  push(-w, 0, d, w, height, 0, w, 0, d, [0, 0], [1, 1], [1, 0]);
  // gable ends
  push(-w, 0, -d, -w, 0, d, -w, height, 0, [0, 0], [1, 0], [0.5, 1]);
  push(w, 0, -d, w, height, 0, w, 0, d, [0, 0], [0.5, 1], [1, 0]);
  // bottom
  push(-w, 0, -d, w, 0, d, w, 0, -d, [0, 0], [1, 1], [1, 0]);
  push(-w, 0, -d, -w, 0, d, w, 0, d, [0, 0], [0, 1], [1, 1]);
  void slopeLen;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function crossPlaneGeometry(): THREE.BufferGeometry {
  const p1 = new THREE.PlaneGeometry(1, 1);
  p1.translate(0, 0.5, 0);
  const p2 = p1.clone();
  p2.rotateY(Math.PI / 2);
  const merged = mergeGeometries([p1, p2])!;
  p1.dispose();
  p2.dispose();
  return merged;
}

export function glowSprite(texture: THREE.Texture, color: THREE.ColorRepresentation, size: number): THREE.Sprite {
  const mat = new THREE.SpriteMaterial({
    map: texture,
    color,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(size, size, 1);
  return sprite;
}
