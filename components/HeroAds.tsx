"use client";

import { useEffect, useRef, useState } from "react";

// A wall of 3D ads in the three ad sizes. Every few seconds one turns over and becomes a different ad.
// A plain solid stands in for whatever the business sells.
const DEPTH = 0.34;
const TURN = 1.7;
const GAP = 2.4;

type Solid = "sphere" | "ring" | "cone" | "gem" | "drum" | "pill" | "cube";
type Theme = { base: string; pic: string; solid: string; ink: string };

const blue: Theme = { base: "#1f46e5", pic: "#1636b8", solid: "#f2f4ff", ink: "#ffffff" };
const white: Theme = { base: "#e9ecf7", pic: "#cfd6ee", solid: "#1f46e5", ink: "#1a2450" };
const night: Theme = { base: "#14182b", pic: "#1f2747", solid: "#4f74ff", ink: "#c9d3ff" };
const steel: Theme = { base: "#1b1f2e", pic: "#2a3048", solid: "#dfe5f7", ink: "#eef1ff" };

const wall: { x: number; y: number; h: number; sides: [[Theme, Solid], [Theme, Solid]] }[] = [
  { x: -2.14, y: 1.32, h: 2, sides: [[steel, "ring"], [white, "cube"]] },
  { x: -2.14, y: -1.07, h: 2.5, sides: [[night, "sphere"], [blue, "cone"]] },
  { x: 0, y: 0, h: 3.56, sides: [[blue, "gem"], [steel, "pill"]] },
  { x: 2.14, y: 1.07, h: 2.5, sides: [[white, "drum"], [night, "ring"]] },
  { x: 2.14, y: -1.32, h: 2, sides: [[night, "cone"], [steel, "sphere"]] },
];

export function HeroAds() {
  const holder = useRef<HTMLDivElement>(null);
  const control = useRef<{ setPaused: (p: boolean) => void } | null>(null);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = holder.current!;
    let stop = () => {};
    let cancelled = false;

    (async () => {
      const THREE = await import("three");
      const { RoundedBoxGeometry } = await import("three/examples/jsm/geometries/RoundedBoxGeometry.js");
      const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
      if (cancelled) return;

      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        return; // No WebGL: the hero stays a plain background.
      }
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      const env = pmrem.fromScene(room, 0.04);
      scene.environment = env.texture;
      scene.environmentIntensity = 0.7;

      const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 100);
      const sun = new THREE.DirectionalLight("#ffffff", 2.6);
      sun.position.set(-7, 7, 8);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.radius = 6;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.02;
      Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
      scene.add(sun);

      const materials = new Map<string, InstanceType<typeof THREE.MeshPhysicalMaterial>>();
      const paint = (color: string, metal: boolean) => {
        const key = color + metal;
        let m = materials.get(key);
        if (!m) {
          m = new THREE.MeshPhysicalMaterial(
            metal
              ? { color, metalness: 0.85, roughness: 0.2, envMapIntensity: 2.6 }
              : { color, metalness: 0.25, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.18 },
          );
          materials.set(key, m);
        }
        return m;
      };
      const geometries: { dispose(): void }[] = [];
      const mesh = (geometry: import("three").BufferGeometry, color: string, metal = false) => {
        geometries.push(geometry);
        const m = new THREE.Mesh(geometry, paint(color, metal));
        m.castShadow = m.receiveShadow = true;
        return m;
      };
      // A rounded plate with softened edges, centred on its own middle.
      const plate = (w: number, h: number, r: number, d: number) => {
        const soft = Math.min(0.035, d * 0.3);
        const [x, y, q] = [w / 2 - soft, h / 2 - soft, Math.max(r - soft, 0.01)];
        const shape = new THREE.Shape();
        shape.moveTo(-x + q, -y).lineTo(x - q, -y).absarc(x - q, -y + q, q, -Math.PI / 2, 0, false);
        shape.lineTo(x, y - q).absarc(x - q, y - q, q, 0, Math.PI / 2, false);
        shape.lineTo(-x + q, y).absarc(-x + q, y - q, q, Math.PI / 2, Math.PI, false);
        shape.lineTo(-x, -y + q).absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5, false);
        const g = new THREE.ExtrudeGeometry(shape, { depth: d - soft * 2, bevelSize: soft, bevelThickness: soft, bevelSegments: 4, curveSegments: 14 });
        g.center();
        return g;
      };
      const solids: Record<Solid, () => import("three").BufferGeometry> = {
        sphere: () => new THREE.SphereGeometry(0.46, 48, 32),
        ring: () => new THREE.TorusGeometry(0.36, 0.15, 28, 64),
        cone: () => new THREE.ConeGeometry(0.46, 0.86, 56),
        gem: () => new THREE.IcosahedronGeometry(0.62, 0),
        drum: () => new THREE.CylinderGeometry(0.4, 0.4, 0.62, 56),
        pill: () => new THREE.CapsuleGeometry(0.32, 0.62, 16, 36),
        cube: () => new RoundedBoxGeometry(0.66, 0.66, 0.66, 5, 0.07),
      };

      const cluster = new THREE.Group();
      scene.add(cluster);
      const spinners: InstanceType<typeof THREE.Mesh>[] = [];
      const ads = wall.map((ad) => {
        const card = new THREE.Group();
        card.position.set(ad.x, ad.y, 0);
        cluster.add(card);
        ad.sides.forEach(([theme, solid], side) => {
          const face = new THREE.Group();
          face.rotation.y = side * Math.PI;
          card.add(face);
          const top = DEPTH / 2;
          const base = mesh(plate(2, ad.h, 0.16, DEPTH / 2), theme.base);
          base.position.z = DEPTH / 4;
          face.add(base);

          const picH = ad.h - 0.98;
          const pic = mesh(plate(1.76, picH, 0.1, 0.05), theme.pic);
          pic.position.set(0, ad.h / 2 - 0.12 - picH / 2, top + 0.02);
          face.add(pic);
          const thing = mesh(solids[solid](), theme.solid, true);
          thing.scale.setScalar(ad.h > 3 ? 1.12 : ad.h > 2.2 ? 0.92 : 0.74);
          thing.position.set(0, pic.position.y, top + 0.42);
          spinners.push(thing);
          face.add(thing);

          const low = -ad.h / 2;
          const line = mesh(plate(1.5, 0.15, 0.07, 0.05), theme.ink);
          line.position.set(-0.13, low + 0.63, top + 0.02);
          const line2 = mesh(plate(0.72, 0.1, 0.05, 0.05), theme.ink);
          line2.position.set(-0.52, low + 0.27, top + 0.02);
          const button = mesh(plate(0.62, 0.25, 0.12, 0.08), theme.solid);
          button.position.set(0.57, low + 0.27, top + 0.03);
          face.add(line, line2, button);
        });
        return card;
      });

      const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
      const order = [2, 0, 4, 1, 3];
      const pointer = { x: 0, y: 0 };
      const lean = { x: 0, y: 0 };
      function draw(t: number) {
        ads.forEach((card, i) => {
          const local = t - order[i] * GAP;
          const cycle = GAP * ads.length;
          const turns = Math.floor(local / cycle);
          const e = ease(Math.min((local - turns * cycle) / TURN, 1));
          card.rotation.y = (turns + e) * Math.PI;
          card.position.z = Math.sin(t * 0.6 + i * 1.7) * 0.16 + Math.sin(e * Math.PI) * 0.7;
        });
        spinners.forEach((m, i) => m.rotation.set(0.35 + Math.sin(t * 0.4 + i) * 0.25, t * 0.5 + i, 0));
        lean.x += (pointer.x - lean.x) * 0.04;
        lean.y += (pointer.y - lean.y) * 0.04;
        cluster.rotation.set(0.24 + lean.y * 0.07, -0.62 + Math.sin(t * 0.22) * 0.1 + lean.x * 0.14, 0.12);
        renderer.render(scene, camera);
      }

      let clock = 4.6;
      let last = 0;
      let frame = 0;
      let visible = true;
      const still = matchMedia("(prefers-reduced-motion: reduce)");
      let userPaused = false;

      const loop = (now: number) => {
        clock += Math.min((now - last) / 1000, 0.05);
        last = now;
        draw(clock);
        frame = requestAnimationFrame(loop);
      };
      const sync = () => {
        cancelAnimationFrame(frame);
        if (visible && !document.hidden && !userPaused && !still.matches) {
          last = performance.now();
          frame = requestAnimationFrame(loop);
        } else draw(clock);
      };

      const size = () => {
        const { width, height } = el.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height);
        camera.aspect = width / height;
        // Keep the whole wall in view: in the right half on wide screens, centred in its own space on phones.
        const wide = width > 760;
        const tall = wide ? Math.max(6.5, 14.4 / camera.aspect) : Math.max(6, 7.2 / camera.aspect);
        camera.position.z = tall / 2 / Math.tan((camera.fov * Math.PI) / 360);
        cluster.position.x = wide ? tall * camera.aspect * 0.25 : 0;
        camera.updateProjectionMatrix();
        draw(clock);
      };
      const resize = new ResizeObserver(size);
      resize.observe(el);
      const seen = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        sync();
      });
      seen.observe(el);
      const point = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        pointer.x = (e.clientX / innerWidth) * 2 - 1;
        pointer.y = (e.clientY / innerHeight) * 2 - 1;
      };
      addEventListener("pointermove", point, { passive: true });
      document.addEventListener("visibilitychange", sync);
      still.addEventListener("change", sync);

      control.current = {
        setPaused(p) {
          userPaused = p;
          sync();
        },
      };
      size();
      sync();
      setReady(true);

      stop = () => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        seen.disconnect();
        removeEventListener("pointermove", point);
        document.removeEventListener("visibilitychange", sync);
        still.removeEventListener("change", sync);
        control.current = null;
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        env.dispose();
        room.dispose();
        pmrem.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })().catch(() => {});

    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  return (
    <>
      <div className={ready ? "ads3d on" : "ads3d"} ref={holder} aria-hidden="true" />
      {ready && (
        <button
          type="button"
          className="pause"
          onClick={() => {
            control.current?.setPaused(!paused);
            setPaused(!paused);
          }}
        >
          {paused ? "Play motion" : "Pause motion"}
        </button>
      )}
    </>
  );
}
