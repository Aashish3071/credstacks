"use client";

import { useEffect, useRef, useState } from "react";

// The homepage's 3D picture. A phone shows an everyday photo from a business, the finished story ad wipes over it,
// and the feed and square ads made from the same photo slide out beside the phone. Then it all goes back and the
// next business takes its turn.
const LOOP = 11;
export const samples = [
  { id: "bag", offer: "Gift wrapping", type: "Shop", name: "Maru Leather" },
  { id: "car", offer: "Showroom arrival", type: "Car dealer", name: "Northlane Motors" },
  { id: "salon", offer: "New client offer", type: "Salon", name: "Kesh Studio" },
  { id: "cafe", offer: "Opening day", type: "Café", name: "Ground Floor Café" },
];
const parts = ["photo", "story", "feed", "square"] as const;
type Set = Record<(typeof parts)[number], HTMLImageElement>;
// The phone's screen in canvas pixels: a story ad, with a band below it for the caption.
const [SW, SH, AD] = [810, 1733, 1440];

type Control = { setPaused: (p: boolean) => void; show: (n: number) => void };

export function HeroPhone({ paused, shown, onShow }: { paused: boolean; shown: number; onShow: (n: number) => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const control = useRef<Control | null>(null);
  const start = useRef({ paused, shown, onShow });
  start.current = { paused, shown, onShow };
  const [state, setState] = useState<"loading" | "on" | "flat">("loading");

  useEffect(() => control.current?.setPaused(paused), [paused]);
  useEffect(() => control.current?.show(shown), [shown]);

  useEffect(() => {
    const el = holder.current!;
    let stop = () => {};
    let cancelled = false;

    (async () => {
      const load = async (src: string) => {
        const i = new Image();
        i.src = src;
        await i.decode();
        return i;
      };
      const sets: Promise<Set>[] = [];
      const setOf = (n: number) =>
        (sets[n] ??= Promise.all(parts.map((p) => load(`/home/${samples[n].id}/${p}.jpg`))).then((l) => Object.fromEntries(parts.map((p, i) => [p, l[i]])) as Set));
      let at = start.current.shown;
      const [T, { RoundedBoxGeometry }, { RoomEnvironment }, first] = await Promise.all([
        import("three"),
        import("three/examples/jsm/geometries/RoundedBoxGeometry.js"),
        import("three/examples/jsm/environments/RoomEnvironment.js"),
        setOf(at),
        document.fonts.ready,
      ]);
      let now = first;
      // The rest load while the first one plays.
      samples.forEach((_, n) => setOf(n).catch(() => {}));
      if (cancelled) return;

      const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      // Keeps the ads' own colours.
      renderer.toneMapping = T.NeutralToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = T.PCFShadowMap;
      el.appendChild(renderer.domElement);

      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(24, 1, 0.1, 60);
      const pmrem = new T.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      const env = pmrem.fromScene(room, 0.03);
      scene.environment = env.texture;
      scene.environmentIntensity = 0.7;
      const sun = new T.DirectionalLight("#ffffff", 2.5);
      sun.position.set(-4, 7, 9);
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.radius = 7;
      sun.shadow.normalBias = 0.03;
      sun.shadow.bias = -0.0008;
      Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 1, far: 24 });
      scene.add(sun);

      const trash: { dispose(): void }[] = [env, room, pmrem, renderer];
      const keep = <X extends { dispose(): void }>(x: X) => (trash.push(x), x);

      // A rounded rectangle, flat or with depth.
      const outline = (w: number, h: number, r: number, e = 0) => {
        const s = new T.Shape();
        const [x, y, q] = [w / 2 - e, h / 2 - e, r - e];
        s.moveTo(-x + q, -y).lineTo(x - q, -y).absarc(x - q, -y + q, q, -Math.PI / 2, 0, false);
        s.lineTo(x, y - q).absarc(x - q, y - q, q, 0, Math.PI / 2, false);
        s.lineTo(-x + q, y).absarc(-x + q, y - q, q, Math.PI / 2, Math.PI, false);
        s.lineTo(-x, -y + q).absarc(-x + q, -y + q, q, Math.PI, Math.PI * 1.5, false);
        return s;
      };
      const plate = (w: number, h: number, r: number) => {
        const g = keep(new T.ShapeGeometry(outline(w, h, r), 16));
        const [at, uv] = [g.attributes.position, g.attributes.uv];
        for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / w + 0.5, at.getY(i) / h + 0.5);
        return g;
      };
      const slab = (w: number, h: number, d: number, r: number, e = 0.05) =>
        keep(new T.ExtrudeGeometry(outline(w, h, r, e), { depth: d - 2 * e, bevelSize: e, bevelThickness: e, bevelSegments: 5, curveSegments: 20 })).translate(0, 0, -d / 2 + e);
      const solid = (g: ConstructorParameters<typeof T.Mesh>[0], m: InstanceType<typeof T.Material>, z = 0) => {
        const o = new T.Mesh(g, m);
        o.position.z = z;
        o.castShadow = o.receiveShadow = true;
        return o;
      };
      const texture = (c: HTMLCanvasElement | HTMLImageElement) => {
        const t = keep(new T.CanvasTexture(c as HTMLCanvasElement));
        t.colorSpace = T.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      };

      // The screen: the photo, with the finished ad wiping down over it.
      const screenCanvas = document.createElement("canvas");
      screenCanvas.width = SW;
      screenCanvas.height = SH;
      const pen = screenCanvas.getContext("2d")!;
      const screenTexture = texture(screenCanvas);
      let drawn = -1;
      const paintScreen = (k: number) => {
        if (k === drawn) return;
        drawn = k;
        const y = AD * k;
        pen.fillStyle = "#0a0a0b";
        pen.fillRect(0, 0, SW, SH);
        pen.drawImage(now.photo, 0, 0, SW, AD);
        if (k > 0) {
          pen.save();
          pen.beginPath();
          pen.rect(0, 0, SW, y);
          pen.clip();
          pen.drawImage(now.story, 0, 0, SW, AD);
          pen.restore();
        }
        if (k > 0 && k < 1) {
          pen.fillStyle = "#fff";
          pen.fillRect(0, y - 4, SW, 8);
        }
        pen.fillStyle = "#fff";
        pen.font = `600 42px ${getComputedStyle(el).fontFamily}`;
        pen.textAlign = "center";
        pen.fillText(k < 0.5 ? "Your photo" : "Ready to post", SW / 2, 1580);
        // The camera, and the bar at the bottom of a phone's screen.
        pen.fillStyle = "#050506";
        pen.beginPath();
        pen.roundRect(284, 32, 242, 68, 40);
        pen.fill();
        pen.fillStyle = "#ffffffd0";
        pen.beginPath();
        pen.roundRect(267, 1695, 276, 10, 9);
        pen.fill();
        screenTexture.needsUpdate = true;
      };

      const [W, H, D] = [3.05, 6.36, 0.34];
      const metal = keep(new T.MeshStandardMaterial({ metalness: 0.92, roughness: 0.3, color: "#c1c5cc" }));
      const glass = keep(new T.MeshPhysicalMaterial({ color: "#050506", roughness: 0.12, clearcoat: 1 }));
      const screen = keep(new T.MeshPhysicalMaterial({ color: "#000", emissive: "#fff", emissiveMap: screenTexture, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.4 }));
      const phone = new T.Group();
      phone.add(solid(slab(W, H, D, 0.5), metal), solid(plate(W - 0.09, H - 0.09, 0.46), glass, D / 2 + 0.003), solid(plate(W - 0.23, ((W - 0.23) * SH) / SW, 0.39), screen, D / 2 + 0.008));
      const key = solid(keep(new RoundedBoxGeometry(0.07, 0.8, 0.13, 3, 0.03)), metal);
      key.position.set(W / 2 + 0.01, 0.9, 0);
      phone.add(key);

      // The two printed ads
      const edge = keep(new T.MeshPhysicalMaterial({ color: "#f7f8fa", roughness: 0.4, clearcoat: 0.5 }));
      const faces: InstanceType<typeof T.MeshPhysicalMaterial>[] = [];
      const print = (img: HTMLImageElement, w: number, h: number) => {
        const face = keep(new T.MeshPhysicalMaterial({ map: texture(img), roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.8 }));
        faces.push(face);
        const g = new T.Group();
        g.add(solid(slab(w, h, 0.16, 0.13), edge), solid(plate(w - 0.02, h - 0.02, 0.12), face, 0.084));
        return g;
      };
      const feedAd = print(now.feed, 2.7, 3.375);
      const squareAd = print(now.square, 2.35, 2.35);
      // Puts another business's pictures on the phone and the prints. Called only while the prints are hidden.
      const dress = (set: Set) => {
        now = set;
        drawn = -1;
        [set.feed, set.square].forEach((img, i) => {
          const old = faces[i].map!;
          faces[i].map = texture(img);
          old.dispose();
        });
      };
      let wanted = -1;
      async function turnTo(n: number) {
        wanted = n;
        const set = await setOf(n).catch(() => null);
        if (cancelled || wanted !== n) return;
        if (!set) {
          start.current.onShow(at);
          return;
        }
        at = n;
        dress(set);
        clock = userPaused ? 5 : 0;
        sync();
      }
      const all = new T.Group();
      all.add(phone, feedAd, squareAd);
      all.rotation.set(0.04, 0, -0.035);
      scene.add(all);

      const still = matchMedia("(prefers-reduced-motion: reduce)");
      const ease = (n: number) => {
        n = Math.min(1, Math.max(0, n));
        return n * n * n * (n * (n * 6 - 15) + 10);
      };
      const between = (t: number, a: number, b: number) => ease((t - a) / (b - a));
      let clock = 5;
      let last = 0;
      let frame = 0;
      let visible = true;
      let userPaused = start.current.paused;

      function draw() {
        // With reduced motion it stays on the finished ads.
        const t = still.matches ? 6 : clock % LOOP;
        const s = still.matches ? 0 : clock;
        const back = 1 - between(t, 9.7, 10.9);
        paintScreen(Math.min(between(t, 1.8, 3.3), t > 10.3 ? 1 - between(t, 10.3, 10.95) : 1));
        const a = between(t, 2.9, 4.3) * back;
        const b = between(t, 3.3, 4.7) * back;
        phone.position.set(-0.15 - 0.95 * Math.max(a, b), Math.sin(s * 0.8) * 0.05, 0);
        phone.rotation.set(0, 0.1 + 0.2 * a + Math.sin(s * 0.5) * 0.05, 0);
        feedAd.position.set(-0.3 + 1.95 * a, 0.4 + 1.05 * a + Math.sin(s * 0.7 + 1) * 0.05, -0.75);
        feedAd.rotation.set(0, -0.24 * a + Math.sin(s * 0.5 + 1) * 0.05, 0);
        feedAd.scale.setScalar(0.8 + 0.2 * a);
        squareAd.position.set(-0.3 + 1.85 * b, -0.6 - 1.2 * b + Math.sin(s * 0.75 + 2) * 0.05, -0.45 + 1.35 * b);
        squareAd.rotation.set(0, -0.18 * b + Math.sin(s * 0.5 + 2) * 0.05, 0);
        squareAd.scale.setScalar(0.8 + 0.2 * b);
        feedAd.visible = a > 0;
        squareAd.visible = b > 0;
        renderer.render(scene, camera);
      }
      const moves = () => visible && !document.hidden && !still.matches && !userPaused;
      const loop = (time: number) => {
        const before = Math.floor(clock / LOOP);
        clock += Math.max(0, Math.min((time - last) / 1000, 0.05));
        // A new round: the next business, once its pictures are in.
        if (Math.floor(clock / LOOP) > before && sets.length) {
          const next = (at + 1) % samples.length;
          start.current.onShow(next);
        }
        last = time;
        draw();
        if (moves()) frame = requestAnimationFrame(loop);
      };
      const sync = () => {
        cancelAnimationFrame(frame);
        if (moves()) {
          last = performance.now();
          frame = requestAnimationFrame(loop);
        } else draw();
      };

      const size = () => {
        const { width, height } = el.getBoundingClientRect();
        if (!width || !height) return;
        renderer.setSize(width, height);
        camera.aspect = width / height;
        // Everything stays inside the picture, whichever way it is cropped.
        const room = Math.tan((camera.fov * Math.PI) / 360);
        camera.position.set(0.1, 0, Math.max(3.5 / room, 3.2 / (room * camera.aspect)) + 0.6);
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
      document.addEventListener("visibilitychange", sync);
      still.addEventListener("change", sync);

      control.current = {
        setPaused(p) {
          userPaused = p;
          sync();
        },
        show: (n) => { if (n === at) wanted = n; else void turnTo(n); },
      };
      stop = () => {
        cancelAnimationFrame(frame);
        resize.disconnect();
        seen.disconnect();
        document.removeEventListener("visibilitychange", sync);
        still.removeEventListener("change", sync);
        control.current = null;
        for (const x of trash) x.dispose();
        renderer.domElement.remove();
      };
      size();
      sync();
      control.current.show(start.current.shown);
      setState("on");
    })().catch(() => !cancelled && setState("flat"));

    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  useEffect(() => {
    if (state !== "flat" || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => onShow((shown + 1) % samples.length), LOOP * 1000);
    return () => window.clearInterval(timer);
  }, [state, paused, shown, onShow]);

  return (
    <div className="stage" data-state={state} role="img" aria-label={`A phone shows a photo from ${samples[shown].name}, a sample ${samples[shown].type.toLowerCase()}. The photo turns into a finished story ad, and a feed ad and a square ad slide out beside it.`}>
      <div ref={holder} />
      {state !== "on" && <div className="mock-device">
        <img src={`/home/${samples[shown].id}/feed.jpg`} alt="" />
        <span><img src={`/home/${samples[shown].id}/story.jpg`} alt="" /></span>
        <img src={`/home/${samples[shown].id}/square.jpg`} alt="" />
      </div>}
    </div>
  );
}
