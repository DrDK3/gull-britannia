/**
 * File 1's trouble, drawn (O-129, src/gull/game/m1trouble.ts): the wet kerb Private Lapin is whitewashing, his bucket,
 * the board that goes up when it has been spoilt three times, the notice on the courier's table and Mrs Pascoe's
 * colander. Drawing only: nothing here is solid. Every prop's frame: +x is its yaw's right, −z ahead, y up from `pos`.
 */
import * as THREE from 'three';
import type { Prop } from '../game/mission';
import { Pile } from '../../render/period/smallShapes';

export const TROUBLE_PROPS = new Set(['wet_kerb', 'bucket', 'wet_paint', 'no_gulls', 'colander']);

const MATT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
/** Whitewash with the water still on it. */
const WET = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 });
const ENAMEL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.1, side: THREE.DoubleSide });

function mesh(p: Pile, m: THREE.Material, name = ''): THREE.Mesh {
  const o = new THREE.Mesh(p.build(), m);
  o.castShadow = o.receiveShadow = true;
  o.name = name;
  return o;
}

/** A board with words on it, facing −z. */
function sign(lines: [string, number][], w: number, h: number, ink: string): THREE.Mesh {
  // (A test's view has no page to letter it on.)
  if (typeof document === 'undefined') return new THREE.Mesh(new THREE.PlaneGeometry(w, h), MATT);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = Math.round((512 * h) / w);
  const x = c.getContext('2d')!;
  x.fillStyle = '#efe9d6';
  x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = ink;
  x.lineWidth = 10;
  x.strokeRect(12, 12, c.width - 24, c.height - 24);
  x.fillStyle = ink;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  lines.forEach(([t, size], i) => {
    x.font = `bold ${size}px Arial, sans-serif`;
    x.fillText(t, c.width / 2, (c.height * (i + 0.5)) / lines.length, c.width - 60);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  o.rotation.y = PI;
  return o;
}
const PI = Math.PI;

export function buildTroubleProp(p: Prop): THREE.Object3D {
  const g = new THREE.Group();
  switch (p.kind) {
    case 'wet_kerb': {
      // Five granite kerb stones along the lane, whitewashed; the last is not done yet.
      const q = new Pile();
      for (let i = 0; i < 5; i++) q.box(0.3, 0.17 + (i % 2) * 0.012, 0.6, 0, 0.08, -1.3 + i * 0.64, i === 4 ? 0x8b8880 : 0xf1efe6, (i % 3) * 0.02 - 0.02);
      g.add(mesh(q, WET));
      // What the drop does to it: a grey-green splash across two stones, and down the face.
      const s = new Pile();
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4;
        const r = 0.05 + (i % 4) * 0.075;
        s.lump(0.05 + ((i * 7) % 5) * 0.013, Math.cos(a) * r * 0.55, 0.172, Math.sin(a) * r * 1.6, i % 3 ? 0x6f7355 : 0x3d4030, 0x565a44, [1.3, 0.16, 1.3]);
      }
      const spoilt = mesh(s, MATT, 'spoilt');
      g.add(spoilt);
      // Webbed feet, eight of them, along the whole row.
      const f = new Pile();
      for (let i = 0; i < 9; i++) for (const t of [-0.45, 0, 0.45]) f.box(0.016, 0.006, 0.09, (i % 2 ? 0.07 : -0.07) + Math.sin(t) * 0.04, 0.176, -1.35 + i * 0.27 - Math.cos(t) * 0.04, 0x4a4d3e, -t);
      const feet = mesh(f, MATT, 'feet');
      g.add(feet);
      break;
    }
    case 'bucket': {
      const q = new Pile();
      q.cyl(0.16, 0.115, 0.27, 14, 0, 0.135, 0, 0x7e8a8c, true).cyl(0.113, 0.113, 0.01, 14, 0, 0.006, 0, 0x5d6769).cyl(0.147, 0.147, 0.008, 14, 0, 0.21, 0, 0xe9e8df);
      g.add(mesh(q, ENAMEL));
      const h = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.007, 5, 14, PI), MATT_IRON);
      h.position.y = 0.27;
      g.add(h);
      break;
    }
    case 'wet_paint': {
      const q = new Pile();
      for (const s of [-1, 1]) q.box(0.04, 0.95, 0.04, s * 0.27, 0.47, 0.03, 0x6b4e30);
      q.box(0.66, 0.44, 0.02, 0, 0.72, 0.012, 0x6b4e30);
      g.add(mesh(q, MATT));
      const b = sign([['ОКРАШЕНО', 92], ['WET PAINT', 72]], 0.62, 0.4, '#a3271d');
      b.position.set(0, 0.72, -0.002);
      g.add(b);
      break;
    }
    case 'no_gulls': {
      // Card on a stick in a tin of sand, written on in the field.
      const q = new Pile();
      q.cyl(0.05, 0.05, 0.09, 10, 0, 0.045, 0, 0x9a8a5a).box(0.014, 0.26, 0.014, 0, 0.15, 0, 0x6b4e30);
      g.add(mesh(q, MATT));
      for (const back of [0, PI]) {
        const b = sign([['ЧАЙКАМ', 84], ['САДИТЬСЯ', 84], ['ВОСПРЕЩАЕТСЯ', 62], ['NO GULLS', 66]], 0.46, 0.34, '#22262e');
        b.position.set(0, 0.36, back ? 0.006 : -0.006);
        b.rotation.y += back;
        g.add(b);
      }
      break;
    }
    case 'colander': {
      const q = new Pile();
      q.add(new THREE.SphereGeometry(0.19, 18, 9, 0, PI * 2, 0, PI / 2), (x, y, z) => (Math.sin(Math.atan2(z, x) * 14) > 0.72 && Math.sin(y * 95) > 0.3 ? 0x2b3134 : 0xdfe4df));
      q.cyl(0.075, 0.075, 0.02, 12, 0, 0.195, 0, 0xdfe4df).cyl(0.2, 0.2, 0.012, 18, 0, 0.006, 0, 0x2f4f7a, true);
      for (const s of [-1, 1]) q.box(0.07, 0.015, 0.09, s * 0.22, 0.02, 0, 0x2f4f7a);
      g.add(mesh(q, ENAMEL));
      break;
    }
  }
  syncTroubleProp(g, p);
  return g;
}
const MATT_IRON = new THREE.MeshStandardMaterial({ color: 0x33383a, roughness: 0.9 });

/** What the mission has done to it since the last frame. */
export function syncTroubleProp(o: THREE.Object3D, p: Prop): void {
  if (p.kind === 'wet_kerb') {
    const s = o.getObjectByName('spoilt');
    const f = o.getObjectByName('feet');
    if (s) s.visible = p.data?.['spoilt'] === true && p.data['feet'] !== true;
    if (f) f.visible = p.data?.['spoilt'] === true && p.data['feet'] === true;
  } else if (p.kind === 'colander') o.rotation.z = p.data?.['fallen'] === true ? 2.3 : 0;
}
