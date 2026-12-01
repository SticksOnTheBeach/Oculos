import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

type V3 = [number, number, number];

/**
 * Un drone FPV (châssis en X) en fil de fer qui tourne sur lui-même,
 * dessiné à la main en 2D avec une projection en perspective.
 */
export const DroneWireframe = component$(() => {
  const canvas = useSignal<HTMLCanvasElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- animation canvas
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

    const resize = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      el.width = w * dpr;
      el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // moteurs aux 4 coins du X
    const motors: V3[] = [
      [1, 0, 1],
      [-1, 0, 1],
      [1, 0, -1],
      [-1, 0, -1],
    ];
    // corps central (boîte plate)
    const bw = 0.32;
    const bl = 0.55;
    const bh = 0.12;
    const body: V3[] = [
      [-bw, -bh, -bl],
      [bw, -bh, -bl],
      [bw, -bh, bl],
      [-bw, -bh, bl],
      [-bw, bh, -bl],
      [bw, bh, -bl],
      [bw, bh, bl],
      [-bw, bh, bl],
    ];
    const bodyEdges = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [4, 5],
      [5, 6],
      [6, 7],
      [7, 4],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];

    const project = (
      p: V3,
      ry: number,
      rx: number,
      bob: number,
    ): [number, number] => {
      let [x, y, z] = p;
      // rotation autour de Y
      const cy = Math.cos(ry);
      const sy = Math.sin(ry);
      [x, z] = [x * cy - z * sy, x * sy + z * cy];
      // inclinaison autour de X
      const cx = Math.cos(rx);
      const sx = Math.sin(rx);
      [y, z] = [y * cx - z * sx, y * sx + z * cx];
      y += bob;
      const dist = 4.2;
      const f = Math.min(w * 0.75, h) * 0.95;
      const s = f / (z + dist);
      return [w / 2 + x * s, h * 0.42 + y * s];
    };

    const line = (a: [number, number], b: [number, number]) => {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      const ry = t * 0.00035;
      const rx = -0.5;
      const bob = Math.sin(t * 0.0018) * 0.08;
      const P = (p: V3) => project(p, ry, rx, bob);

      ctx.lineWidth = 1.5;
      ctx.shadowBlur = 10;
      ctx.shadowColor = "rgba(226,61,196,0.45)";
      ctx.strokeStyle = "rgba(255,74,16,0.95)";

      // bras
      for (const m of motors) line(P([0, 0, 0]), P(m));
      // corps
      for (const [a, b] of bodyEdges) line(P(body[a]), P(body[b]));

      // hélices : cercle + 2 pales qui tournent
      for (const [i, m] of motors.entries()) {
        const r = 0.62;
        const dir = i === 0 || i === 3 ? 1 : -1;
        ctx.strokeStyle = "rgba(106,53,242,0.35)";
        ctx.beginPath();
        for (let k = 0; k <= 28; k++) {
          const a = (k / 28) * Math.PI * 2;
          const [x, y] = P([
            m[0] + Math.cos(a) * r,
            -0.08,
            m[2] + Math.sin(a) * r,
          ]);
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.strokeStyle = "rgba(106,53,242,0.85)";
        const spin = t * 0.03 * dir;
        for (const off of [0, Math.PI]) {
          const a = spin + off;
          line(
            P([m[0], -0.08, m[2]]),
            P([
              m[0] + Math.cos(a) * r * 0.9,
              -0.08,
              m[2] + Math.sin(a) * r * 0.9,
            ]),
          );
        }
        // moteur
        ctx.strokeStyle = "rgba(255,74,16,0.95)";
        line(P([m[0], 0, m[2]]), P([m[0], -0.08, m[2]]));
      }

      // caméra FPV à l'avant
      ctx.strokeStyle = "rgba(17,199,168,0.95)";
      ctx.shadowColor = "rgba(17,199,168,0.6)";
      line(P([0, -0.05, bl]), P([0, -0.05, bl + 0.25]));
      ctx.shadowBlur = 0;
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (visible) draw(t);
    };

    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);

    resize();
    if (reduce) draw(1200);
    else raf = requestAnimationFrame(loop);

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
      class="absolute inset-0 h-full w-full"
    />
  );
});
