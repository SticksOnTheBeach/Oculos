import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";
import type { Signal } from "@builder.io/qwik";

type Blob = {
  x: number; // position relative (0 → 1)
  y: number;
  r: number; // rayon relatif à la largeur
  palette: [number, number, number][]; // du plus sombre au plus clair
  speed: number;
  phase: number;
};

/* Sur fond clair les paliers vont du pâle au saturé (et non du sombre au clair) :
   un pixel de faible intensité doit rester léger, pas faire une tache noire. */
const FIRE: [number, number, number][] = [
  [255, 196, 140],
  [255, 150, 70],
  [255, 90, 31],
  [226, 54, 72],
];
const MAGENTA: [number, number, number][] = [
  [240, 178, 252],
  [224, 110, 232],
  [200, 62, 214],
  [106, 53, 242],
];
const OCEAN: [number, number, number][] = [
  [160, 208, 255],
  [96, 166, 255],
  [43, 127, 255],
  [17, 199, 168],
];

const BLOBS: Blob[] = [
  { x: 0.5, y: 0.28, r: 0.17, palette: FIRE, speed: 0.00021, phase: 0 },
  { x: 0.3, y: 0.78, r: 0.15, palette: OCEAN, speed: 0.00017, phase: 2 },
  { x: 0.83, y: 0.22, r: 0.11, palette: FIRE, speed: 0.00025, phase: 4 },
  { x: 0.68, y: 0.8, r: 0.12, palette: MAGENTA, speed: 0.0002, phase: 1 },
  { x: 0.12, y: 0.3, r: 0.1, palette: MAGENTA, speed: 0.00023, phase: 3 },
];

const CELL = 11;
const GAP = 2;

/** pseudo-aléatoire stable par case */
const hash = (i: number) => {
  const s = Math.sin(i * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Les "nuages de pixels" façon voxel art. Le canvas remplit son parent
 * (qui doit être en position relative) et se met en pause hors de l'écran.
 */
type Props = {
  /** true = carrés nets, false = nébuleuse continue */
  pixelise: Signal<boolean>;
};

export const PixelBloom = component$<Props>(({ pixelise }) => {
  const canvas = useSignal<HTMLCanvasElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- animation canvas côté navigateur
  useVisibleTask$(({ cleanup }) => {
    const el = canvas.value;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;
    let last = 0;

    const resize = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = w * dpr;
      el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const cols = Math.ceil(w / CELL);
      const rows = Math.ceil(h / CELL);
      const unit = Math.max(w, 600);

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const px = col * CELL;
          const py = row * CELL;
          let best = 0;
          let pal = FIRE;

          for (const b of BLOBS) {
            // le blob "respire" et dérive un peu
            const bx = (b.x + Math.sin(t * b.speed + b.phase) * 0.03) * w;
            const by = (b.y + Math.cos(t * b.speed * 1.3 + b.phase) * 0.05) * h;
            const r =
              b.r * unit * (0.9 + 0.1 * Math.sin(t * b.speed * 2 + b.phase));
            const dx = (px - bx) / r;
            const dy = (py - by) / r;
            const v = Math.exp(-(dx * dx + dy * dy) * 1.6);
            if (v > best) {
              best = v;
              pal = b.palette;
            }
          }

          // texture : chaque case scintille à son rythme
          const id = row * 9973 + col;
          const flicker = 0.55 + 0.45 * Math.sin(t * 0.0016 + hash(id) * 6.28);
          const v = best * (0.6 + 0.4 * flicker) + (hash(id + 7) - 0.5) * 0.22;
          if (v < 0.2) continue;

          const idx = Math.min(pal.length - 1, Math.floor(v * pal.length));
          const [r, g, b] = pal[idx];
          ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, 0.3 + v * 0.85)})`;
          const ecart = pixelise.value ? GAP : 0;
          ctx.fillRect(px, py, CELL - ecart, CELL - ecart);
        }
      }
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || t - last < 50) return;
      last = t;
      draw(t);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    resize();
    if (!reduce) raf = requestAnimationFrame(loop);

    cleanup(() => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    });
  });

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      class={[
        "pointer-events-none absolute inset-0 h-full w-full transition-[filter] duration-500 motion-reduce:transition-none",
        // Le lissage est un filtre CSS, pas un `ctx.filter` : celui-ci
        // s'appliquerait à chacun des milliers de rectangles, un par un.
        pixelise.value ? "" : "blur-[7px]",
      ]}
    />
  );
});
