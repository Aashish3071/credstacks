"use client";

import { useEffect, useRef, useState } from "react";

// A tall stack of slabs, taken from the Credstacks mark, that slowly twists.
const COUNT = 34;
const STEP = 0.4;

type Control = { setPaused: (p: boolean) => void; setRamp: (r: string[]) => void };

export function HeroStack({ ramp, paused = false }: { ramp: string[]; paused?: boolean }) {
  const holder = useRef<HTMLDivElement>(null);
  const control = useRef<Control | null>(null);
  const now = useRef({ ramp, paused });
  now.current = { ramp, paused };
  const [ready, setReady] = useState(false);

  useEffect(() => control.current?.setRamp(ramp), [ramp]);
  useEffect(() => control.current?.setPaused(paused), [paused]);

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
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      const env = pmrem.fromScene(room, 0.04);
      scene.environment = env.texture;
      scene.environmentIntensity = 0.55;

      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
      const sun = new THREE.DirectionalLight("#ffffff", 3.2);
      sun.position.set(-7, 9, 9);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.radius = 5;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.03;
      Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 });
      scene.add(sun);

      const geometry = new RoundedBoxGeometry(5.4, STEP * 0.86, 2.1, 5, 0.15);
      const material = new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25 });
      const slabs = new THREE.InstancedMesh(geometry, material, COUNT);
      slabs.castShadow = slabs.receiveShadow = true;
      slabs.frustumCulled = false;
      const stack = new THREE.Group();
      stack.add(slabs);
      scene.add(stack);

      const shown = Array.from({ length: COUNT }, () => new THREE.Color());
      const wanted = shown.map(() => new THREE.Color());
      const aim = (list: string[]) => {
        const ramp = list.map((c) => new THREE.Color(c));
        wanted.forEach((c, i) => {
          // The ends are cropped, so the full range of colours sits in the middle.
          const at = THREE.MathUtils.clamp((i - 6) / (COUNT - 13), 0, 1) * (ramp.length - 1);
          const k = Math.min(Math.floor(at), ramp.length - 2);
          c.lerpColors(ramp[k], ramp[k + 1], at - k);
        });
      };
      aim(now.current.ramp);
      shown.forEach((c, i) => slabs.setColorAt(i, c.copy(wanted[i])));

      const slab = new THREE.Object3D();
      const pointer = { x: 0, y: 0 };
      const lean = { x: 0, y: 0 };
      function draw(t: number, mix = 1) {
        for (let i = 0; i < COUNT; i++) {
          const y = i - (COUNT - 1) / 2;
          slab.position.set(Math.sin(t * 0.32 + i * 0.21) * 0.5, y * STEP, Math.cos(t * 0.27 + i * 0.17) * 0.3);
          slab.rotation.y = t * 0.16 + y * 0.105 + Math.sin(t * 0.4 + i * 0.16) * 0.42;
          const s = 0.86 + 0.14 * Math.sin(t * 0.35 + i * 0.3);
          slab.scale.set(s, 1, s);
          slab.updateMatrix();
          slabs.setMatrixAt(i, slab.matrix);
          slabs.setColorAt(i, shown[i].lerp(wanted[i], mix));
        }
        slabs.instanceMatrix.needsUpdate = true;
        slabs.instanceColor!.needsUpdate = true;
        lean.x += (pointer.x - lean.x) * 0.04;
        lean.y += (pointer.y - lean.y) * 0.04;
        stack.rotation.set(0.34 + lean.y * 0.08, lean.x * 0.1, -0.1);
        renderer.render(scene, camera);
      }

      let clock = 6;
      let last = 0;
      let frame = 0;
      let visible = true;
      const still = matchMedia("(prefers-reduced-motion: reduce)");
      let userPaused = now.current.paused;

      const loop = (time: number) => {
        const dt = Math.min((time - last) / 1000, 0.05);
        clock += dt;
        last = time;
        draw(clock, 1 - Math.exp(-dt * 3));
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
        // Wide screens: the stack stands to the right of the text. Phones: centred in its own space.
        const wide = width > 800;
        camera.position.set(0, 0, wide ? 17 : 19);
        const half = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z * camera.aspect;
        stack.position.x = half * (wide ? (width < 1320 ? 0.72 : 0.58) : 0.15);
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
        setRamp(r) {
          aim(r);
          if (userPaused || still.matches) draw(clock);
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
        geometry.dispose();
        material.dispose();
        slabs.dispose();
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

  return <div className={ready ? "stack3d on" : "stack3d"} ref={holder} aria-hidden="true" />;
}
