'use client';

import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { CARD_MM, FINISHES, cardLabel, inkOf, type CardDesign, type Side } from '@/lib/card';
import { composeFace } from '@/lib/card/compose';
import type { Prim } from '@/lib/card/geometry';
import { loadFaces } from '@/lib/card/lettering';
import { drawFace, type Layer } from '@/lib/card/render';
import CardFace from './CardFace';

const TEX_W = 1712;
const TEX_H = 1080;
const LAYERS: Layer[] = ['color', 'rough', 'depth'];

interface Scene {
  engrave: (d: CardDesign, url: string) => void;
  setSide: (s: Side) => void;
  /** One full turn, for changing design mid-spin. */
  twirl: () => void;
  dispose: () => void;
}

/**
 * The card, as real lit metal. Follows the pointer, can be dragged round, and
 * re-engraves itself whenever the design changes. Falls back to a flat drawing
 * where WebGL isn't available.
 */
export default function MetalCard({
  design,
  url,
  side = 'front',
  onSide,
  pose = 'angled',
  twirl = false,
  className,
}: {
  design: CardDesign;
  /** What the QR opens. */
  url: string;
  side?: Side;
  /** Called when someone turns the card over by hand. */
  onSide?: (s: Side) => void;
  pose?: 'angled' | 'flat';
  /** Spin when the design is swapped for another. */
  twirl?: boolean;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const latest = useRef({ design, url, side, onSide });
  latest.current = { design, url, side, onSide };
  const [state, setState] = useState<'loading' | 'ready' | 'flat'>('loading');

  useEffect(() => {
    let gone = false;
    (async () => {
      const [three] = await Promise.all([import('three'), loadFaces(latest.current.design.face).catch(() => {})]);
      if (gone || !host.current) return;
      try {
        scene.current = build(three, host.current, pose, (s) => latest.current.onSide?.(s));
        scene.current.engrave(latest.current.design, latest.current.url);
        scene.current.setSide(latest.current.side);
        setState('ready');
      } catch {
        setState('flat');
      }
    })();
    return () => {
      gone = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, [pose]);

  // Re-engrave on any change, once the lettering it needs has arrived.
  const look = JSON.stringify(design);
  const worn = useRef(design.design);
  useEffect(() => {
    let id = 0;
    let gone = false;
    loadFaces(latest.current.design.face)
      .catch(() => {})
      .then(() => {
        if (gone) return;
        const swap = () => scene.current?.engrave(latest.current.design, latest.current.url);
        if (twirl && scene.current && worn.current !== latest.current.design.design) {
          scene.current.twirl();
          id = window.setTimeout(swap, 130); // while the card is edge-on
        } else id = window.setTimeout(swap, 0);
        worn.current = latest.current.design.design;
      });
    return () => {
      gone = true;
      clearTimeout(id);
    };
  }, [look, url, twirl]);

  useEffect(() => scene.current?.setSide(side), [side]);

  return (
    <div role="img" aria-label={cardLabel(design, side)} className={clsx('relative', className)}>
      <div
        ref={host}
        className={clsx(
          'absolute inset-0 cursor-grab transition-opacity duration-700 active:cursor-grabbing',
          // On the home page a swipe over the card should still scroll. In the designer it tilts.
          pose === 'flat' ? 'touch-none' : 'touch-pan-y',
          state === 'ready' ? 'opacity-100' : 'opacity-0',
        )}
      />
      {state === 'flat' && (
        <div className="absolute inset-0 grid place-items-center">
          <CardFace design={design} url={url} side={side} px={1400} className="w-[82%] max-w-xl shadow-2xl" />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------

type Three = typeof import('three');

function build(T: Three, el: HTMLElement, pose: 'angled' | 'flat', onSide: (s: Side) => void): Scene {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
  el.appendChild(renderer.domElement);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(17, 1, 1, 200);

  // A photo studio for the metal to reflect: a dim room with long softboxes.
  const room = new T.Scene();
  const box = (w: number, h: number, at: [number, number, number], power: number) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color: new T.Color().setScalar(power), side: T.DoubleSide }),
    );
    m.position.set(...at);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.add(
    new T.Mesh(new T.SphereGeometry(40), new T.MeshBasicMaterial({ color: new T.Color().setScalar(0.22), side: T.BackSide })),
  );
  // Two tall, narrow lights to the left of the camera: their blurred reflection
  // is the sheen that slides across the brushing as the card turns.
  box(2.6, 30, [-9, 4, 21], 9);
  box(1.4, 30, [-3.5, 3, 22.5], 9);
  box(30, 6, [4, 22, 8], 5);
  box(5, 26, [19, 2, 13], 4);
  box(26, 5, [0, -20, 12], 1.2);
  const pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.025);
  scene.environment = env.texture;

  // Geometry, in centimetres.
  const W = CARD_MM.w / 10;
  const H = CARD_MM.h / 10;
  const R = CARD_MM.r / 10;
  const D = CARD_MM.depth / 10;
  const outline = (inset: number) => {
    const w = W / 2 - inset;
    const h = H / 2 - inset;
    const r = R - inset;
    const s = new T.Shape();
    s.moveTo(-w + r, -h);
    s.lineTo(w - r, -h).absarc(w - r, -h + r, r, -Math.PI / 2, 0, false);
    s.lineTo(w, h - r).absarc(w - r, h - r, r, 0, Math.PI / 2, false);
    s.lineTo(-w + r, h).absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-w, -h + r).absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  };
  const bevel = 0.018;
  const body = new T.ExtrudeGeometry(outline(bevel), {
    depth: D - bevel * 2,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 24,
  });
  body.translate(0, 0, -D / 2 + bevel);
  const face = new T.ShapeGeometry(outline(bevel), 24);
  const pos = face.attributes.position;
  const uv = face.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / W + 0.5, pos.getY(i) / H + 0.5);

  const edge = new T.MeshStandardMaterial({ metalness: 1, roughness: 0.22, color: '#c9cace' });
  const card = new T.Group();
  card.add(new T.Mesh(body, edge));

  const aniso = renderer.capabilities.getMaxAnisotropy();
  const faces = (['front', 'back'] as Side[]).map((side) => {
    const layers = LAYERS.map((layer) => {
      const canvas = document.createElement('canvas');
      canvas.width = TEX_W;
      canvas.height = TEX_H;
      const tex = new T.CanvasTexture(canvas);
      tex.anisotropy = aniso;
      if (layer === 'color') tex.colorSpace = T.SRGBColorSpace;
      return { layer, ctx: canvas.getContext('2d')!, tex };
    });
    const mat = new T.MeshPhysicalMaterial({
      map: layers[0].tex,
      roughnessMap: layers[1].tex,
      bumpMap: layers[2].tex,
      bumpScale: 0.6,
      metalness: 1,
      roughness: 1,
      anisotropy: 0.3,
    });
    // A dead-flat plane reflects one even tone. Real cards bow by a hair, which is
    // what makes light travel across them, so lean the normals out from the centre.
    mat.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        normal = normalize(normal + tbn[0] * (vMapUv.x - 0.5) * 0.6 + tbn[1] * (vMapUv.y - 0.5) * 0.16);`,
      );
    };
    const mesh = new T.Mesh(face, mat);
    mesh.position.z = (side === 'front' ? 1 : -1) * (D / 2 + 0.001);
    if (side === 'back') mesh.rotation.y = Math.PI;
    card.add(mesh);
    return { side, layers, mat };
  });
  scene.add(card);

  // --- Motion ---------------------------------------------------------------
  const rest = pose === 'angled' ? { x: -0.2, y: -0.42, z: 0.09 } : { x: -0.06, y: -0.14, z: 0 };
  const aim = { x: 0, y: 0 };
  let flip = 0;
  let spin = 0;
  let tilt = 0;
  let held: { id: number; x: number; y: number } | null = null;
  const now = { x: rest.x, y: rest.y + (still ? 0 : -1.1), z: rest.z };

  const onMove = (e: PointerEvent) => {
    if (held) {
      if (e.pointerId !== held.id) return;
      spin += (e.clientX - held.x) * 0.009;
      tilt = Math.max(-1.1, Math.min(1.1, tilt + (e.clientY - held.y) * 0.009));
      held.x = e.clientX;
      held.y = e.clientY;
    } else if (e.pointerType === 'mouse' && !still) {
      const b = el.getBoundingClientRect();
      aim.y = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / (window.innerWidth / 2))) * 0.2;
      aim.x = Math.max(-1, Math.min(1, (e.clientY - b.top - b.height / 2) / (window.innerHeight / 2))) * 0.1;
    }
    wake();
  };
  const onDown = (e: PointerEvent) => {
    if (held) return;
    held = { id: e.pointerId, x: e.clientX, y: e.clientY };
    el.setPointerCapture(e.pointerId);
  };
  /** Rest on one face, forgetting whole turns already made so they never have to unwind. */
  const settle = (halfTurns: number) => {
    const face = Math.abs(halfTurns % 2);
    now.y -= (halfTurns - face) * Math.PI;
    flip = face * Math.PI;
    spin = 0;
    tilt = 0;
    return (face ? 'back' : 'front') as Side;
  };
  const onUp = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return;
    held = null;
    // Settle on whichever face is nearer, and say which one that is.
    onSide(settle(Math.round((flip + spin) / Math.PI)));
    wake();
  };
  window.addEventListener('pointermove', onMove);
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);

  /** What each side shows now, so only a side that changed is drawn again. */
  const shown: Partial<Record<Side, { prims: Prim[]; look: string }>> = {};

  let raf = 0;
  let visible = true;
  let last = 0;
  const frame = (t: number) => {
    raf = 0;
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    const k = still ? 1 : 1 - Math.exp(-dt * 5.5);
    const drift = still ? 0 : Math.sin(t / 2600) * 0.05;
    now.x += (rest.x + aim.x + tilt - now.x) * k;
    now.y += (rest.y + aim.y + drift + flip + spin - now.y) * k;
    card.rotation.set(now.x, now.y, now.z);
    // Edge-on, half the card swings towards the camera. Step back so it stays in frame.
    card.position.z = (-W / 2) * Math.max(0, Math.abs(Math.sin(now.y)) - 0.45) * 1.8;
    renderer.render(scene, camera);
    if (visible && !still) wake();
  };
  function wake() {
    if (!raf && visible) raf = requestAnimationFrame(frame);
  }

  const resize = () => {
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const t = Math.tan((camera.fov * Math.PI) / 360);
    camera.position.z = Math.max((H * 1.34) / 2 / t, (W * 1.12) / 2 / t / camera.aspect);
    camera.updateProjectionMatrix();
    wake();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(el);
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    wake();
  });
  io.observe(el);
  resize();

  return {
    engrave(d, url) {
      // Pale metals return far more light than dark ones, so they are exposed lower.
      scene.environmentIntensity = FINISHES[d.finish].light;
      edge.color.set(FINISHES[d.finish].edge);
      const look = d.finish + inkOf(d);
      for (const f of faces) {
        const prims = composeFace(d, f.side, url);
        if (shown[f.side]?.prims === prims && shown[f.side]?.look === look) continue;
        shown[f.side] = { prims, look };
        for (const l of f.layers) {
          drawFace(l.ctx, f.side, d, url, l.layer);
          l.tex.needsUpdate = true;
        }
      }
      wake();
    },
    twirl() {
      // Tapping quickly shouldn't wind it up: one turn at a time.
      if (still || held || rest.y + flip - now.y > Math.PI) return;
      now.y -= Math.PI * 2;
      wake();
    },
    setSide(s) {
      held = null;
      settle(s === 'back' ? 1 : 0);
      wake();
    },
    dispose() {
      cancelAnimationFrame(raf);
      visible = false;
      window.removeEventListener('pointermove', onMove);
      ro.disconnect();
      io.disconnect();
      for (const f of faces) {
        f.layers.forEach((l) => l.tex.dispose());
        f.mat.dispose();
      }
      body.dispose();
      face.dispose();
      edge.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
