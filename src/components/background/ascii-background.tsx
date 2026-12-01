import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

const CHARS = "01<>/\\|[]{}+-=_:;.~^%$#@x*?!";
const CELL = 16;

/** Les caractères empruntent les teintes des accents du site. */
const HUES = [18, 268, 216, 310, 168, 42];

/**
 * Fond plein écran : une grille de caractères qui changent doucement.
 * Le canvas est derrière tout (-z-10) et ne capte pas la souris.
 */
export const AsciiBackground = component$(() => {
  const canvas = useSignal<HTMLCanvasElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- le canvas n'existe que côté navigateur
  useVisibleTask$(({ cleanup }) => {
    const el = canvas.value;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let cols = 0;
    let rows = 0;
    let grid: { ch: string; a: number; h: number }[] = [];
    let raf = 0;
    let last = 0;

    const randomCell = () => ({
      ch: Math.random() < 0.4 ? " " : CHARS[(Math.random() * CHARS.length) | 0],
      a: 0.16 + Math.random() * 0.26,
      h: HUES[(Math.random() * HUES.length) | 0],
    });

    let isDark = document.documentElement.classList.contains("dark");

    const drawCell = (i: number) => {
      const x = (i % cols) * CELL;
      const y = Math.floor(i / cols) * CELL;
      ctx.clearRect(x, y, CELL, CELL);
      const c = grid[i];
      if (c.ch === " ") return;
      ctx.fillStyle = isDark
        ? `hsl(${c.h} 78% 66% / ${c.a * 0.95})`
        : `hsl(${c.h} 68% 38% / ${c.a})`;
      ctx.fillText(c.ch, x + CELL / 2, y + CELL / 2);
    };

    const redrawAll = () => {
      isDark = document.documentElement.classList.contains("dark");
      for (let i = 0; i < grid.length; i++) drawCell(i);
    };

    const setup = () => {
      el.width = window.innerWidth * dpr;
      el.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `12px "JetBrains Mono Variable", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      cols = Math.ceil(window.innerWidth / CELL);
      rows = Math.ceil(window.innerHeight / CELL);
      grid = Array.from({ length: cols * rows }, randomCell);
      for (let i = 0; i < grid.length; i++) drawCell(i);
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 90) return; // ~11 images/s suffisent, ça économise la batterie
      last = t;
      const changes = Math.max(4, (grid.length * 0.012) | 0);
      for (let n = 0; n < changes; n++) {
        const i = (Math.random() * grid.length) | 0;
        grid[i] = randomCell();
        drawCell(i);
      }
    };

    setup();
    if (!reduce) raf = requestAnimationFrame(loop);

    window.addEventListener("resize", setup);
    window.addEventListener("theme-change", redrawAll);
    cleanup(() => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", setup);
      window.removeEventListener("theme-change", redrawAll);
    });
  });

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-10 h-full w-full"
    />
  );
});
