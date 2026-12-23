"use client";

import { useEffect, useRef, useState } from "react";
import type { Business } from "@/lib/samples";
import { newDoc, type Layout, type Size } from "@/lib/studio/doc";
import { draw as drawAd, loadFonts } from "@/lib/studio/draw";
import { Ad } from "./Ad";

// The homepage's 3D picture: a phone showing a business's story ad, with the same campaign's feed and square
// ads standing beside it. When the business changes, all three turn round and come back with the new ads.
type Face = { size: Size; goal: 0 | 1 | 2; layout: Layout; hindi?: boolean; px: number };
const faces: Face[] = [
  { size: "9:16", goal: 0, layout: "overlay", px: 720 },
  { size: "4:5", goal: 1, layout: "panel", hindi: true, px: 640 },
  { size: "1:1", goal: 2, layout: "frame", px: 560 },
];
// Height over width of each face. The phone's screen is taller than a story, so it has a band below the ad.
const tall = [2.14, 1.25, 1];
const TURN = 1.3;

type Control = { setPaused: (p: boolean) => void; show: () => void };

async function paint(b: Business, into: HTMLCanvasElement[]) {
  const photo = new Image();
  photo.src = b.photo;
  await Promise.all([photo.decode(), loadFonts()]);
  const [x, y] = b.focus.split(" ").map(parseFloat);
  faces.forEach((f, i) => {
    const g = b.goals[f.goal];
    const lang = f.hindi ? "hi" : "en";
    const doc = newDoc({ layout: f.layout, font: b.font, main: b.color, on: b.onColor, logo: null, media: null, name: b.name, headline: g.headline[lang], detail: g.detail, cta: g.cta[lang] });
    doc.crop = { [f.size]: { x, y, zoom: 1 } };
    const c = into[i];
    c.width = f.px;
    c.height = Math.round(f.px * tall[i]);
    const pen = c.getContext("2d")!;
    drawAd(pen, f.px, doc, f.size, { media: { source: photo, w: photo.naturalWidth, h: photo.naturalHeight }, logo: null });
    if (i) return;
    // The camera, and the bar at the bottom of a phone's screen.
    const end = (f.px * 16) / 9;
    pen.fillStyle = "#050506";
    pen.fillRect(0, end, f.px, c.height - end);
    pen.beginPath();
    pen.roundRect(f.px * 0.35, f.px * 0.04, f.px * 0.3, f.px * 0.085, f.px * 0.05);
    pen.fill();
    pen.fillStyle = "#ffffffd0";
    pen.beginPath();
    pen.roundRect(f.px * 0.33, c.height - f.px * 0.045, f.px * 0.34, f.px * 0.013, 9);
    pen.fill();
  });
}

export function HeroPhone({ business, paused = false }: { business: Business; paused?: boolean }) {
  const holder = useRef<HTMLDivElement>(null);
  const control = useRef<Control | null>(null);
  const now = useRef({ business, paused });
  now.current = { business, paused };
  const [state, setState] = useState<"loading" | "on" | "flat">("loading");

  useEffect(() => {
    control.current?.show();
  }, [business]);
  useEffect(() => control.current?.setPaused(paused), [paused]);

  useEffect(() => {
    const el = holder.current!;
    let stop = () => {};
    let cancelled = false;

    (async () => {
      // Two sets, so the next ads are ready before the turn starts.
      const sets = [0, 1].map(() => faces.map(() => document.createElement("canvas")));
      let shown = now.current.business;
      const [THREE, { RoundedBoxGeometry }, { RoomEnvironment }] = await Promise.all([
        import("three"),
        import("three/examples/jsm/geometries/RoundedBoxGeometry.js"),
        import("three/examples/jsm/environments/RoomEnvironment.js"),
        paint(shown, sets[0]),
      ]);
      if (cancelled) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      // Keeps the ads' own colours.
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      const env = pmrem.fromScene(room, 0.03);
      scene.environment = env.texture;
      scene.environmentIntensity = 0.7;
      const sun = new THREE.DirectionalLight("#ffffff", 2.4);
      sun.position.set(-5, 7, 9);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.radius = 6;
      sun.shadow.bias = -0.0008;
      sun.shadow.normalBias = 0.03;
      Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 24 });
      scene.add(sun);
      const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);

      const textures = sets.map((set) => set.map((c) => {
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      }));
      const trash: { dispose(): void }[] = [env, room, pmrem, renderer, ...textures.flat()];
      const keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);

      // A flat shape with round corners, with the picture fitted to it.
      const plate = (w: number, h: number, r: number) => {
        const s = new THREE.Shape();
        const [x, y] = [w / 2, h / 2];
        s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
        s.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false);
        s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
        s.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
        const g = keep(new THREE.ShapeGeometry(s, 16));
        const at = g.attributes.position;
        const uv = g.attributes.uv;
        for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / w + 0.5, at.getY(i) / h + 0.5);
        return g;
      };
      const slab = (w: number, h: number, d: number, r: number) => {
        const s = new THREE.Shape();
        const [x, y, e] = [w / 2, h / 2, 0.05];
        s.moveTo(-x + r, -y + e).lineTo(x - r, -y + e).absarc(x - r, -y + r, r - e, -Math.PI / 2, 0, false);
        s.lineTo(x - e, y - r).absarc(x - r, y - r, r - e, 0, Math.PI / 2, false);
        s.lineTo(-x + r, y - e).absarc(-x + r, y - r, r - e, Math.PI / 2, Math.PI, false);
        s.lineTo(-x + e, -y + r).absarc(-x + r, -y + r, r - e, Math.PI, Math.PI * 1.5, false);
        const g = keep(new THREE.ExtrudeGeometry(s, { depth: d - e * 2, bevelSize: e, bevelThickness: e, bevelSegments: 5, curveSegments: 20 }));
        g.translate(0, 0, -d / 2 + e);
        return g;
      };
      const solid = (geometry: ConstructorParameters<typeof THREE.Mesh>[0], material: InstanceType<typeof THREE.Material>, z = 0) => {
        const m = new THREE.Mesh(geometry, material);
        m.position.z = z;
        m.castShadow = m.receiveShadow = true;
        return m;
      };

      // The phone
      const metal = keep(new THREE.MeshStandardMaterial({ metalness: 0.92, roughness: 0.3 }));
      const back = keep(new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.5 }));
      const glass = keep(new THREE.MeshPhysicalMaterial({ color: "#050506", roughness: 0.12, clearcoat: 1 }));
      const lens = keep(new THREE.MeshPhysicalMaterial({ color: "#0b0c12", roughness: 0.05, clearcoat: 1 }));
      const screen = keep(new THREE.MeshPhysicalMaterial({ color: "#000", emissive: "#fff", emissiveMap: textures[0][0], roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.55 }));
      const [W, H, D] = [3.05, 6.36, 0.34];
      const phone = new THREE.Group();
      phone.add(solid(slab(W, H, D, 0.5), metal), solid(plate(W - 0.09, H - 0.09, 0.46), glass, D / 2 + 0.003), solid(plate(W - 0.23, (W - 0.23) * tall[0], 0.39), screen, D / 2 + 0.008));
      const rear = new THREE.Group();
      rear.rotation.y = Math.PI;
      rear.add(solid(plate(W - 0.09, H - 0.09, 0.46), back, D / 2 + 0.003));
      const bump = solid(keep(new RoundedBoxGeometry(1.36, 1.42, 0.16, 5, 0.075)), back, D / 2 + 0.05);
      bump.position.set(-0.66, 2.3, D / 2 + 0.05);
      rear.add(bump);
      const ring = keep(new THREE.CylinderGeometry(0.29, 0.29, 0.08, 40).rotateX(Math.PI / 2));
      const eye = keep(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 40).rotateX(Math.PI / 2));
      for (const [x, y] of [[-0.98, 2.62], [-0.98, 1.98], [-0.36, 2.3]]) {
        const a = solid(ring, metal);
        const b = solid(eye, lens);
        a.position.set(x, y, D / 2 + 0.15);
        b.position.set(x, y, D / 2 + 0.19);
        rear.add(a, b);
      }
      // The Credstacks mark, pressed into the back
      for (const [i, x] of [0.16, 0, -0.16].entries()) {
        const bar = solid(plate(0.72, 0.29, 0.09), metal, D / 2 + 0.006);
        bar.position.set(x, 0.36 - i * 0.36, D / 2 + 0.006);
        rear.add(bar);
      }
      phone.add(rear);
      const key = solid(keep(new RoundedBoxGeometry(0.07, 0.8, 0.13, 3, 0.03)), metal);
      key.position.set(W / 2 + 0.01, 0.9, 0);
      phone.add(key);

      // The two printed ads
      const edge = keep(new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.6 }));
      const prints = [1, 2].map((i) => {
        const w = i === 1 ? 2.75 : 2.15;
        const print = keep(new THREE.MeshPhysicalMaterial({ map: textures[0][i], roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.9 }));
        const g = new THREE.Group();
        g.add(solid(slab(w, w * tall[i], 0.2, 0.17), edge), solid(plate(w - 0.02, w * tall[i] - 0.02, 0.16), print, 0.104));
        return { g, print };
      });

      const parts = [
        { g: phone, at: [-0.42, 0, 0], turn: 0.34, sway: 0.09, swap: (t: number) => (screen.emissiveMap = textures[t][0]) },
        { g: prints[0].g, at: [1.85, 1.5, -1.05], turn: -0.26, sway: 0.12, swap: (t: number) => (prints[0].print.map = textures[t][1]) },
        { g: prints[1].g, at: [1.5, -1.86, 1.05], turn: -0.2, sway: 0.13, swap: (t: number) => (prints[1].print.map = textures[t][2]) },
      ].map((p) => ({ ...p, swapped: true }));
      const all = new THREE.Group();
      all.add(...parts.map((p) => p.g));
      scene.add(all);

      const dress = (b: Business) => {
        metal.color.set(b.ramp[1]).lerp(new THREE.Color("#d8d6d2"), 0.55);
        back.color.set(b.ramp[2]);
        edge.color.set(b.ramp[1]);
      };
      dress(shown);

      let set = 0;
      let turning = 1; // 0 to 1 through the turn
      let busy = false;
      let clock = 0;
      let last = 0;
      let frame = 0;
      let visible = true;
      let userPaused = now.current.paused;
      const still = matchMedia("(prefers-reduced-motion: reduce)");
      const pointer = { x: 0, y: 0 };
      const lean = { x: 0, y: 0 };
      const smooth = (n: number) => n * n * n * (n * (n * 6 - 15) + 10);

      function draw() {
        parts.forEach((p, i) => {
          const n = Math.min(1, Math.max(0, (turning * (TURN + 0.3) - i * 0.15) / TURN));
          const round = smooth(n);
          // Its back is to the viewer halfway round, so that is when the picture changes.
          if (round >= 0.5 && !p.swapped) {
            p.swap(set);
            p.swapped = true;
            if (!i) dress(shown);
          }
          p.g.position.set(p.at[0], p.at[1] + Math.sin(clock * 0.8 + i * 1.9) * 0.07, p.at[2]);
          p.g.rotation.set(Math.sin(clock * 0.5 + i) * 0.025, p.turn + Math.sin(clock * 0.55 + i * 1.3) * p.sway + round * Math.PI * 2, 0);
        });
        lean.x += (pointer.x - lean.x) * 0.06;
        lean.y += (pointer.y - lean.y) * 0.06;
        all.rotation.set(0.05 + lean.y * 0.08, lean.x * 0.16, -0.045);
        renderer.render(scene, camera);
      }
      const moves = () => visible && !document.hidden && !still.matches && (!userPaused || turning < 1);
      const loop = (time: number) => {
        const dt = Math.min((time - last) / 1000, 0.05);
        last = time;
        if (!userPaused) clock += dt;
        if (turning < 1) turning = Math.min(1, turning + dt / (TURN + 0.3));
        draw();
        if (moves()) frame = requestAnimationFrame(loop);
        if (turning === 1) next();
      };
      const sync = () => {
        cancelAnimationFrame(frame);
        if (moves()) {
          last = performance.now();
          frame = requestAnimationFrame(loop);
        } else draw();
      };
      // Turns to the business now chosen, one turn at a time.
      async function next() {
        const b = now.current.business;
        if (busy || b === shown || turning < 1) return;
        busy = true;
        const to = 1 - set;
        try {
          await paint(b, sets[to]);
        } catch {
          busy = false; // The photo didn't load, so the ads on show stay.
          return;
        }
        busy = false;
        if (cancelled) return;
        for (const t of textures[to]) t.needsUpdate = true;
        set = to;
        shown = b;
        parts.forEach((p) => (p.swapped = false));
        turning = still.matches ? 1 : 0;
        sync();
        // With reduced motion there is no turn, so check here whether another choice was made meanwhile.
        if (turning === 1) next();
      }

      const size = () => {
        const { width, height } = el.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height);
        camera.aspect = width / height;
        // Everything stays inside the picture, whichever way it is cropped.
        const room = Math.tan((camera.fov * Math.PI) / 360);
        camera.position.z = Math.max(3.5 / room, 2.85 / (room * camera.aspect)) + 0.5;
        camera.position.x = 0.5;
        camera.updateProjectionMatrix();
        draw();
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
        show: () => void next(),
      };
      stop = () => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        seen.disconnect();
        removeEventListener("pointermove", point);
        document.removeEventListener("visibilitychange", sync);
        still.removeEventListener("change", sync);
        control.current = null;
        for (const t of trash) t.dispose();
        renderer.domElement.remove();
      };
      size();
      sync();
      next();
      setState("on");
    })().catch(() => !cancelled && setState("flat")); // No 3D in this browser: the ad is shown flat.

    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  return (
    <div className="stage" data-state={state} role="img" aria-label={`A phone showing an ad for ${business.name}, a made-up ${business.type.toLowerCase()} business, beside the same campaign in two other sizes.`}>
      <div ref={holder} />
      {state === "flat" && <Ad business={business} goal={0} size="9:16" />}
    </div>
  );
}
