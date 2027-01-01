// The hero as the working tree has her, put in the place of a running build's own (agent plumage): her shape and her shader, so that
// a change is seen without a build, and before and after are one instant of one page. Bundled and run in the page by see.cjs (NEW=1).
import { buildGullGeometry } from '../../src/gull/view/gullRig';
import { installFinish } from '../../src/gull/view/finish';
import { PAL } from '../../src/gull/view/palette';
import { GullFlock } from '../../src/gull/view/gullModel';
import { gullMaterial } from '../../src/gull/view/plumage';

/* eslint-disable @typescript-eslint/no-explicit-any */
const w = window as any;
const geo = buildGullGeometry('hero');
installFinish(); // (this bundle's own three.js: the chunks the page's has)
const mine = gullMaterial({ ...PAL, mantle: PAL.mantleHers });

/** Her mesh in the page wears the working tree's look (`spec`: with what it changes; words of the shader for others), or the build's own (undefined). */
w.looks = {};
w.wearNew = (spec?: { swap?: [string, string][]; mantle?: number }) => {
  let mesh: any;
  w.g.model.root.traverse((o: any) => o.isSkinnedMesh && !mesh && (mesh = o));
  const own = (w.ownLook ??= { geometry: mesh.geometry, material: mesh.material });
  if (!spec) return void Object.assign(mesh, own);
  const key = JSON.stringify(spec);
  if (!w.looks[key]) {
    const G = own.geometry.constructor;
    const A = own.geometry.attributes.position.constructor;
    const g = new G();
    for (const [name, data, n] of [['position', geo.position, 3], ['normal', geo.normal, 3], ['color', geo.color, 3], ['skinIndex', new Uint16Array(geo.skinIndex), 4], ['skinWeight', geo.skinWeight, 4], ['aPlume', geo.plume, 4]] as const) g.setAttribute(name, new A(data, n));
    g.setIndex(new A(new Uint32Array(geo.index), 1));
    const m = own.material.clone();
    m.onBeforeCompile = (s: any, r: any) => {
      const fresh: any = { uniforms: {}, vertexShader: s.vertexShader, fragmentShader: s.fragmentShader };
      own.material.onBeforeCompile(s, r); // (the page's own uniforms, the cascades' among them)
      (mine as any).onBeforeCompile(fresh, r);
      s.vertexShader = fresh.vertexShader;
      let f: string = fresh.fragmentShader;
      if (spec.mantle !== undefined) f = f.replace(/#define MANTLE vec3\([^)]*\)/, `#define MANTLE vec3( ${[16, 8, 0].map((k) => (((spec.mantle! >> k) & 255) / 255 <= 0.04045 ? ((spec.mantle! >> k) & 255) / 255 / 12.92 : ((((spec.mantle! >> k) & 255) / 255 + 0.055) / 1.055) ** 2.4).toFixed(4)).join(', ')} )`);
      for (const [a, b] of spec.swap ?? []) {
        if (!f.includes(a)) throw new Error(`not in the shader: ${a}`);
        f = f.replace(a, b);
      }
      s.fragmentShader = f;
      for (const k of Object.keys(fresh.uniforms)) if (!(k in s.uniforms)) s.uniforms[k] = fresh.uniforms[k];
    };
    m.customProgramCacheKey = () => `plumage-${key}`;
    w.looks[key] = { geometry: g, material: m };
  }
  Object.assign(mesh, w.looks[key]);
};

/** (flock) The working tree's other gulls in the place of the page's (flock.js draws whichever is `L.flockNow`), or the page's own. */
let flock: GullFlock | undefined;
w.flockNew = (on: boolean) => {
  if (!on) {
    if (flock) flock.mesh.visible = false;
    w.L.flockNow = undefined;
    return;
  }
  const own = w.L.pages().mesh;
  if (!flock) {
    flock = new GullFlock(24);
    const mine = flock.mesh.material as any;
    const m = own.material.clone();
    m.onBeforeCompile = (s: any, r: any) => {
      const fresh: any = { uniforms: {}, vertexShader: s.vertexShader, fragmentShader: s.fragmentShader };
      own.material.onBeforeCompile(s, r); // (the page's own uniforms, the cascades' among them)
      mine.onBeforeCompile(fresh, r);
      s.vertexShader = fresh.vertexShader;
      s.fragmentShader = fresh.fragmentShader;
      for (const k of Object.keys(fresh.uniforms)) if (!(k in s.uniforms)) s.uniforms[k] = fresh.uniforms[k];
    };
    m.customProgramCacheKey = () => 'flock-new';
    flock.mesh.material = m;
    flock.mesh.frustumCulled = false; // (the page's own list of what is never culled does not know it)
  }
  if (flock.mesh.parent !== own.parent) own.parent.add(flock.mesh);
  if (w.L.flockNow === flock) return;
  w.L.flockNow = flock;
  w.L.settle();
};
