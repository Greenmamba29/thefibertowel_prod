import { useEffect, useRef } from 'react';
import {
  Color, DirectionalLight, Group, InstancedMesh, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, Quaternion, Raycaster, Scene, ShadowMaterial, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { TOWELS, byId } from '@/lib/range';

// Where the camera stands for each towel: turn, height, distance and what it looks at.
const VIEWS = {
  paint: { turn: 0.78, rise: 0.27, zoom: 0.9, at: [0, 0.6, 0] },
  dry: { turn: 0.5, rise: 0.6, zoom: 0.88, at: [0, 0.62, 0] },
  glass: { turn: 1.02, rise: 0.36, zoom: 0.86, at: [0.1, 0.86, 0] },
  interior: { turn: 0.12, rise: 0.34, zoom: 0.92, at: [0, 0.66, 0] },
  wheel: { turn: 0.5, rise: 0.12, zoom: 0.86, at: [0.05, 0.55, 0] },
};
// Which parts of the car light up for each towel.
const LIT = { paint: ['paint'], dry: ['paint'], glass: ['glass'], interior: ['seat'], wheel: ['wheel', 'tyre'] };
const PART_TOWEL = { paint: 'paint', glass: 'glass', seat: 'interior', wheel: 'wheel', tyre: 'wheel', lamp: 'glass', tail: 'paint' };
const DROPS = 900;

export default function CarScene({ towel, onPick, onFail, onReady }) {
  const host = useRef(null);
  const api = useRef(null);
  const wanted = useRef(towel);
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    const el = host.current;
    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      onFail?.();
      return undefined;
    }
    let gone = false;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const pmrem = new PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.42;
    const camera = new PerspectiveCamera(24, 1, 0.5, 60);
    const sun = new DirectionalLight('#ffffff', 1.35);
    sun.position.set(2.5, 7, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 9;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, far: 16 });
    scene.add(sun);
    const shade = new ShadowMaterial({ opacity: 0.42 });
    const floor = new Mesh(new PlaneGeometry(40, 40), shade);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const car = new Group();
    scene.add(car);

    const mats = {
      paint: new MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06, transparent: true }),
      glass: new MeshPhysicalMaterial({ roughness: 0.06, transparent: true, opacity: 0.55 }),
      seat: new MeshStandardMaterial({ roughness: 0.75 }),
      wheel: new MeshStandardMaterial({ roughness: 0.3, metalness: 0.15 }),
      tyre: new MeshStandardMaterial({ roughness: 0.85 }),
      trim: new MeshStandardMaterial({ roughness: 0.7 }),
      lamp: new MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1 }),
      tail: new MeshPhysicalMaterial({ roughness: 0.12, clearcoat: 1 }),
    };
    const dropMat = new MeshPhysicalMaterial({ roughness: 0.02, transparent: true, opacity: 0, clearcoat: 1, envMapIntensity: 1.7 });
    let drops = null;
    const parts = [];

    // Everything that moves is a number easing towards its goal.
    const now = { turn: 1.5, rise: 0.25, zoom: 1.12, x: 0, y: 0.6, z: 0, body: 1, glass: 0.55, drop: 0, drag: 0 };
    const goal = { ...now };
    const tint = Object.fromEntries(Object.keys(mats).map((k) => [k, { now: new Color(), goal: new Color() }]));
    let frame = 0;
    let started = false;
    let last = 0;

    const place = () => {
      const fit = Math.max(1, 1.62 / camera.aspect);
      const dist = 9.6 * now.zoom * fit;
      const t = now.turn + now.drag;
      camera.position.set(now.x + Math.sin(t) * Math.cos(now.rise) * dist, now.y + Math.sin(now.rise) * dist, now.z + Math.cos(t) * Math.cos(now.rise) * dist);
      camera.lookAt(now.x, now.y, now.z);
    };
    const tick = (time) => {
      frame = 0;
      // Ease by elapsed time, so slow phones finish the move as quickly as fast ones.
      const step = last ? Math.min(0.1, (time - last) / 1000) : 0.016;
      last = time;
      const move = still ? 1 : 1 - Math.exp(-step * 5.2);
      const fade = still ? 1 : 1 - Math.exp(-step * 8);
      let moving = false;
      Object.keys(now).forEach((k) => {
        const gap = goal[k] - now[k];
        if (Math.abs(gap) > 0.0006) { now[k] += gap * move; moving = !still; } else now[k] = goal[k];
      });
      Object.entries(tint).forEach(([k, c]) => {
        const far = Math.abs(c.goal.r - c.now.r) + Math.abs(c.goal.g - c.now.g) + Math.abs(c.goal.b - c.now.b);
        if (far > 0.002) { c.now.lerp(c.goal, fade); moving = !still; }
        mats[k].color.copy(c.now);
      });
      mats.paint.opacity = now.body;
      mats.paint.depthWrite = now.body > 0.9;
      mats.glass.opacity = now.glass;
      dropMat.opacity = now.drop;
      if (drops) drops.visible = now.drop > 0.01;
      place();
      renderer.render(scene, camera);
      if (moving) wake(); else last = 0;
    };
    const wake = () => { if (!frame && !gone) frame = requestAnimationFrame(tick); };

    const show = (id, first) => {
      const t = byId(TOWELS, id);
      const v = VIEWS[id];
      Object.assign(goal, { turn: v.turn, rise: v.rise, zoom: v.zoom, x: v.at[0], y: v.at[1], z: v.at[2], drag: 0 });
      goal.body = id === 'interior' ? 0.2 : 1;
      goal.glass = id === 'glass' ? 0.96 : id === 'interior' ? 0.12 : 0.6;
      goal.drop = id === 'dry' ? 0.8 : 0;
      const field = new Color(t.field);
      const deep = new Color(t.deep);
      const dark = deep.clone().multiplyScalar(0.35);
      const base = { paint: field.clone().lerp(deep, 0.35), glass: dark, seat: deep, wheel: field.clone().lerp(new Color('#ffffff'), 0.25), tyre: dark, trim: dark, lamp: dark, tail: deep };
      Object.keys(base).forEach((k) => tint[k].goal.copy(LIT[id].includes(k) ? new Color(k === 'tyre' ? '#c9ccd4' : '#f6f8fc') : base[k]));
      dropMat.color.copy(new Color('#e8f1f7').lerp(deep, 0.12).multiplyScalar(0.62));
      shade.color.copy(dark).multiplyScalar(0.5);
      if (first || still) {
        Object.values(tint).forEach((c) => c.now.copy(c.goal));
        if (still) Object.assign(now, goal);
      }
      wake();
    };

    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (started) wake();
    });
    resize.observe(el);

    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(`${process.env.PUBLIC_URL}/car.glb`, (gltf) => {
      if (gone) return;
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        const name = o.material.name;
        o.material = mats[name] || mats.trim;
        o.userData.part = name;
        o.castShadow = name !== 'glass';
        o.receiveShadow = name !== 'glass';
        if (name === 'glass') o.renderOrder = 2;
        if (name === 'paint') o.renderOrder = 1;
        parts.push(o);
      });
      car.add(gltf.scene);

      // Water beads on every surface that faces up.
      const shell = parts.find((o) => o.userData.part === 'paint');
      const sampler = new MeshSurfaceSampler(shell).build();
      drops = new InstancedMesh(new SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), dropMat, DROPS);
      const p = new Vector3(); const n = new Vector3(); const up = new Vector3(0, 1, 0); const m = new Matrix4(); const q = new Quaternion(); const s = new Vector3();
      const normalMatrix = shell.matrixWorld;
      let i = 0;
      for (let tries = 0; i < DROPS && tries < 40000; tries++) {
        sampler.sample(p, n);
        p.applyMatrix4(shell.matrixWorld);
        n.transformDirection(normalMatrix);
        if (n.y < 0.3 || p.y < 0.55) continue;
        const r = 0.008 + Math.random() ** 3 * 0.028;
        q.setFromUnitVectors(up, n);
        s.set(r * (0.9 + Math.random() * 0.4), r * 0.55, r);
        drops.setMatrixAt(i, m.compose(p, q, s));
        i += 1;
      }
      drops.count = i;
      drops.renderOrder = 3;
      car.add(drops);
      started = true;
      show(wanted.current, true);
      onReady?.();
    }, undefined, (error) => { console.error('The car model did not load', error); if (!gone) onFail?.(); });

    const ray = new Raycaster();
    const partAt = (e) => {
      const box = el.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
      return PART_TOWEL[ray.intersectObjects(parts, false)[0]?.object.userData.part];
    };
    let from = null;
    const down = (e) => { from = { x: e.clientX, y: e.clientY, drag: goal.drag, id: e.pointerId, moved: false }; };
    const move = (e) => {
      if (!from) { if (e.target === renderer.domElement && e.pointerType === 'mouse') el.style.cursor = partAt(e) ? 'pointer' : 'grab'; return; }
      if (e.pointerId !== from.id) return;
      if (Math.hypot(e.clientX - from.x, e.clientY - from.y) > 6) from.moved = true;
      if (from.moved) { el.style.cursor = 'grabbing'; goal.drag = from.drag - (e.clientX - from.x) * 0.008; wake(); }
    };
    const up = (e) => {
      if (from && !from.moved && e.type === 'pointerup') { const hit = partAt(e); if (hit) pick.current?.(hit); }
      from = null;
      el.style.cursor = '';
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    api.current = { show: (id) => { if (started) show(id); } };
    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.removeEventListener('pointerdown', down);
      parts.forEach((o) => o.geometry.dispose());
      drops?.geometry.dispose();
      Object.values(mats).forEach((mat) => mat.dispose());
      dropMat.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
  }, [onFail, onReady]);

  useEffect(() => { wanted.current = towel; api.current?.show(towel); }, [towel]);

  return <div ref={host} className="h-full w-full cursor-grab touch-pan-y [&>canvas]:block" />;
}
