import { useEffect, useRef } from 'react';
import {
  Color, DirectionalLight, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PCFSoftShadowMap,
  PerspectiveCamera, PlaneGeometry, DataTexture, RepeatWrapping, Scene, ShadowMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { foldGeometry } from './towelGeometry';

const SHELLS = 12;
const MAX_FOLDS = 32;
const noise = (n) => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); };

// Loop heights: each texel cluster is one terry loop, tallest in the middle.
function pileTexture() {
  const size = 256;
  const cell = 8;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const row = Math.floor(y / cell);
      const sx = (x + (row % 2) * (cell / 2)) % size;
      const id = Math.floor(sx / cell) + row * 64;
      const dx = (sx % cell) / cell - 0.5 + (noise(id) - 0.5) * 0.3;
      const dy = (y % cell) / cell - 0.5 + (noise(id + 7) - 0.5) * 0.3;
      const h = Math.max(0, 1 - Math.hypot(dx, dy) * 1.55) * (0.65 + noise(id + 3) * 0.35);
      data.set([h * 255, h * 255, h * 255, 255], (y * size + x) * 4);
    }
  }
  const t = new DataTexture(data, size, size);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.generateMipmaps = true;
  t.magFilter = 1006;
  t.minFilter = 1008;
  t.repeat.set(0.16, 0.16);
  t.needsUpdate = true;
  return t;
}

export default function TowelScene({ kind, gsm, color, stripe, onFail }) {
  const host = useRef(null);
  const api = useRef(null);

  useEffect(() => {
    const el = host.current;
    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onFail?.();
      return undefined;
    }
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const camera = new PerspectiveCamera(26, 1, 1, 200);
    scene.add(new HemisphereLight('#ffffff', '#a9b8ee', 2.7));
    const sun = new DirectionalLight('#fff8ee', 3.7);
    sun.position.set(-7, 26, 15);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 6;
    sun.shadow.bias = -0.002;
    sun.shadow.normalBias = 0.12;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 70 });
    scene.add(sun);
    const floor = new Mesh(new PlaneGeometry(200, 200), new ShadowMaterial({ opacity: 0.32, color: '#061547' }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const pile = new Group();
    scene.add(pile);

    const shared = { uStripe: { value: new Color('#ffffff') }, uStripeOn: { value: 0 }, uHalf: { value: 1 }, uPile: { value: 0.2 } };
    const texture = pileTexture();
    const materials = Array.from({ length: SHELLS }, (_, i) => {
      const k = i / (SHELLS - 1);
      const m = new MeshStandardMaterial({ roughness: 1, alphaMap: i ? texture : null, alphaTest: i ? 0.08 + k * 0.72 : 0 });
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, shared, { uShell: { value: k } });
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float uShell; uniform float uPile; varying float vAcross;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += objectNormal * uShell * uPile; vAcross = position.x;');
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform vec3 uStripe; uniform float uStripeOn; uniform float uHalf; uniform float uShell; varying float vAcross;')
          .replace('#include <color_fragment>', '#include <color_fragment>\nfloat band = uStripeOn * (1.0 - smoothstep(uHalf - 0.06, uHalf + 0.06, abs(vAcross)));\ndiffuseColor.rgb = mix(diffuseColor.rgb, uStripe, band) * mix(0.74, 1.0, uShell);');
      };
      m.customProgramCacheKey = () => (i ? 'shell' : 'base');
      return m;
    });
    const meshes = materials.map((m, i) => {
      const mesh = new InstancedMesh(foldGeometry(10, 10, 0.2), m, MAX_FOLDS);
      mesh.frustumCulled = false;
      mesh.castShadow = i === 0;
      mesh.receiveShadow = true;
      pile.add(mesh);
      return mesh;
    });

    const now = {};
    let goal = null;
    let folds = 8;
    let stack = 4;
    let frame = 0;
    let turn = -0.42;
    let turnGoal = -0.42;
    const matrix = new Matrix4();
    const spin = new Matrix4();

    const shape = () => {
      const { w, d, t } = now;
      const geometry = foldGeometry(w, d, t);
      meshes[0].geometry.dispose();
      let n = 0;
      let y = shared.uPile.value + 0.05;
      const last = (goal?.stack ?? stack) * folds;
      for (let i = 0; i < last && n < MAX_FOLDS; i++) {
        const towel = Math.floor(i / folds);
        spin.makeRotationY((noise(towel + 1) - 0.5) * 0.09);
        matrix.makeTranslation((noise(towel + 5) - 0.5) * 0.5 + (noise(i + 9) - 0.5) * 0.14, y, (noise(towel + 8) - 0.5) * 0.4 + (noise(i + 2) - 0.5) * 0.18).premultiply(spin);
        meshes.forEach((m) => m.setMatrixAt(n, matrix));
        n += 1;
        y += 2 * t * 0.97 + shared.uPile.value * 0.9 + ((i + 1) % folds === 0 ? t * 0.5 : 0);
      }
      meshes.forEach((m) => { m.geometry = geometry; m.count = n; m.instanceMatrix.needsUpdate = true; });
      const size = Math.max(y * 1.15, w * 0.98, d * 0.8);
      const aspect = camera.aspect;
      const dist = (size * 0.66) / Math.tan((camera.fov * Math.PI) / 360) / Math.min(1, aspect * 0.92) + d / 2;
      const eye = new Vector3(0, 0.46, 1).normalize().multiplyScalar(dist);
      camera.position.set(0, y * 0.45 + eye.y, eye.z);
      camera.lookAt(0, y * 0.45, 0);
    };

    const tick = () => {
      frame = 0;
      let moving = false;
      if (goal) {
        ['w', 'd', 't'].forEach((key) => {
          const gap = goal[key] - now[key];
          if (Math.abs(gap) > goal[key] * 0.002) { now[key] += gap * 0.16; moving = true; } else now[key] = goal[key];
        });
        shape();
        if (!moving) goal = null;
      }
      if (Math.abs(turnGoal - turn) > 0.001) { turn += (turnGoal - turn) * 0.1; moving = true; }
      pile.rotation.y = turn;
      renderer.render(scene, camera);
      if (moving) wake();
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };

    api.current = {
      set(next) {
        const { kind: k, gsm: g, color: c, stripe: s } = next;
        const target = { w: k.w / k.across, d: k.l / k.along, t: (g / 600) * 0.4, stack: k.stack };
        folds = Math.max(1, Math.round((k.across * k.along) / 2));
        stack = k.stack;
        materials.forEach((m) => m.color.set(c));
        shared.uStripeOn.value = s ? 1 : 0;
        if (s) shared.uStripe.value.set(s);
        shared.uHalf.value = target.w * 0.075;
        shared.uPile.value = 0.09 + (g / 800) * 0.16;
        if (still || now.w === undefined) Object.assign(now, target);
        goal = target;
        wake();
      },
    };

    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (now.w) shape();
      wake();
    });
    resize.observe(el);

    let from = null;
    const down = (e) => { from = { x: e.clientX, turn: turnGoal }; };
    const move = (e) => {
      if (!from) return;
      turnGoal = Math.min(0.9, Math.max(-0.9, from.turn + (e.clientX - from.x) * 0.006));
      if (still) turn = turnGoal;
      wake();
    };
    const up = () => { from = null; };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.removeEventListener('pointerdown', down);
      meshes[0].geometry.dispose();
      materials.forEach((m) => m.dispose());
      texture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
  }, [onFail]);

  useEffect(() => { api.current?.set({ kind, gsm, color, stripe }); }, [kind, gsm, color, stripe]);

  return <div ref={host} className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing [&>canvas]:block" />;
}
