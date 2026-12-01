import {
  component$,
  useSignal,
  useVisibleTask$,
  type QRL,
} from "@builder.io/qwik";

type Props = {
  /** `true` dès que l'utilisateur a cliqué sur la flèche : le rideau glisse vers la gauche. */
  glissement: boolean;
  /** Déclenché UNIQUEMENT au clic sur la flèche latérale. */
  onEntrer$: QRL<() => void>;
};

const GLYPHES_ETOILES = [
  "·",
  ".",
  "+",
  "*",
  "✦",
  "✧",
  "°",
  "×",
  ":",
  "~",
  "0",
  "1",
];
const COULEURS_ETOILES = [
  "238 243 251", // blanc glacé
  "255 110 64", // corail
  "236 92 214", // magenta
  "154 120 255", // violet
  "86 178 255", // azur
  "46 226 196", // menthe
  "255 210 102", // or
];

type Etoile = {
  x: number;
  y: number;
  ch: string;
  taille: number;
  couleur: string;
  vitesse: number;
  phase: number;
  baseAlpha: number;
  brillante: boolean;
};

/**
 * Écran d'introduction plein écran :
 *  - fond noir cosmique + nébuleuses colorées ;
 *  - champ d'étoiles ASCII multicolores scintillant en canvas ;
 *  - la voiture 3D (`CarModel`) tourne devant (z-[41]) ;
 *  - la flèche latérale à droite (z-[45]) est le SEUL déclencheur de la
 *    transition de glissement vers le portfolio.
 */
export const IntroOverlay = component$<Props>(({ glissement, onEntrer$ }) => {
  const canvasRef = useSignal<HTMLCanvasElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- champ d'étoiles ASCII sur canvas navigateur
  useVisibleTask$(({ cleanup }) => {
    const el = canvasRef.value;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let etoiles: Etoile[] = [];
    let raf = 0;

    const peupler = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      el.width = w * dpr;
      el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const nb = Math.min(460, Math.max(180, Math.floor((w * h) / 4200)));
      etoiles = Array.from({ length: nb }, () => {
        const brillante = Math.random() < 0.24;
        // Biais léger vers les couleurs vives tout en gardant des étoiles blanches
        const c =
          Math.random() < 0.34
            ? COULEURS_ETOILES[0]
            : COULEURS_ETOILES[
                1 + Math.floor(Math.random() * (COULEURS_ETOILES.length - 1))
              ];
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          ch: GLYPHES_ETOILES[
            Math.floor(Math.random() * GLYPHES_ETOILES.length)
          ],
          taille: brillante
            ? 12 + Math.floor(Math.random() * 8)
            : 9 + Math.floor(Math.random() * 5),
          couleur: c,
          vitesse: 0.0012 + Math.random() * 0.0032,
          phase: Math.random() * Math.PI * 2,
          baseAlpha: brillante
            ? 0.55 + Math.random() * 0.4
            : 0.22 + Math.random() * 0.45,
          brillante,
        };
      });
    };

    const dessiner = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < etoiles.length; i++) {
        const s = etoiles[i];
        const onde = reduce
          ? 1
          : 0.45 + 0.55 * Math.sin(t * s.vitesse + s.phase);
        const alpha = Math.min(1, s.baseAlpha * onde);

        ctx.font = `${s.brillante ? "700" : "500"} ${s.taille}px "JetBrains Mono Variable", monospace`;
        if (s.brillante) {
          ctx.shadowColor = `rgb(${s.couleur} / ${alpha * 0.85})`;
          ctx.shadowBlur = 10;
        } else {
          ctx.shadowBlur = 0;
        }
        ctx.fillStyle = `rgb(${s.couleur} / ${alpha.toFixed(3)})`;
        ctx.fillText(s.ch, s.x, s.y);
      }
      ctx.shadowBlur = 0;
    };

    let dernier = 0;
    const boucle = (t: number) => {
      raf = requestAnimationFrame(boucle);
      if (t - dernier < 33) return; // ~30 images/s fluides et légères
      dernier = t;
      dessiner(t);
    };

    peupler();
    dessiner(0);
    if (!reduce) raf = requestAnimationFrame(boucle);

    window.addEventListener("resize", peupler);
    cleanup(() => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", peupler);
    });
  });

  return (
    <>
      {/* Fond noir cosmique + nébuleuses colorées (derrière la voiture z-[41]) */}
      <div
        aria-hidden="true"
        class={[
          "pointer-events-none fixed inset-0 z-[40] overflow-hidden bg-[#04060b] transition-transform duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          glissement ? "-translate-x-full" : "translate-x-0",
        ]}
      >
        {/* Nébuleuses colorées sur fond noir */}
        <div class="drift absolute -top-32 -left-24 size-[46rem] rounded-full bg-[radial-gradient(circle,rgba(255,90,31,0.36),transparent_68%)] blur-[90px]" />
        <div
          class="drift absolute -right-24 -bottom-28 size-[48rem] rounded-full bg-[radial-gradient(circle,rgba(106,53,242,0.42),transparent_68%)] blur-[95px]"
          style={{ animationDelay: "-8s" }}
        />
        <div
          class="drift absolute top-[20%] right-[14%] size-[34rem] rounded-full bg-[radial-gradient(circle,rgba(226,61,196,0.28),transparent_68%)] blur-[85px]"
          style={{ animationDelay: "-15s" }}
        />
        <div
          class="drift absolute bottom-[12%] left-[12%] size-[36rem] rounded-full bg-[radial-gradient(circle,rgba(17,199,168,0.28),transparent_68%)] blur-[90px]"
          style={{ animationDelay: "-5s" }}
        />
      </div>

      {/* Filtre verre fumé / flou juste AU-DESSUS de la 3D (z-[42]) + étoiles ASCII nettes */}
      <div
        aria-hidden="true"
        class={[
          "pointer-events-none fixed inset-0 z-[42] overflow-hidden backdrop-blur-[9px] backdrop-saturate-150 transition-transform duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          glissement ? "-translate-x-full" : "translate-x-0",
        ]}
      >
        {/* Voile sombre semi-transparent + vignettage doux pour fondre la silhouette 3D */}
        <div class="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(4,6,11,0.28),rgba(4,6,11,0.72)_72%)]" />
        {/* Grain discret façon film */}
        <div class="grain absolute inset-0 opacity-[0.18] mix-blend-overlay" />
        {/* Étoiles ASCII colorées bien nettes par-dessus le voile flouté */}
        <canvas ref={canvasRef} class="absolute inset-0 h-full w-full" />
      </div>

      {/* Bouton flèche sur le côté droit : SEUL déclencheur de l'entrée */}
      <div
        class={[
          "pointer-events-none fixed inset-y-0 right-0 z-[45] flex items-center pr-5 transition-[transform,opacity] duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:pr-10",
          glissement
            ? "-translate-x-[100vw] opacity-0"
            : "translate-x-0 opacity-100",
        ]}
      >
        <button
          type="button"
          aria-label="Entrer sur le portfolio"
          disabled={glissement}
          onClick$={onEntrer$}
          class="group pointer-events-auto relative flex size-14 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 text-white shadow-[0_0_40px_rgba(226,61,196,0.32),inset_0_1px_0_rgba(255,255,255,0.4)] backdrop-blur-xl transition duration-300 hover:scale-110 hover:border-white/55 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:scale-95 motion-reduce:transition-none sm:size-16"
        >
          {/* Halo pulsant discret */}
          <span
            aria-hidden="true"
            class="pointer-events-none absolute -inset-1.5 animate-ping rounded-full border border-white/25 opacity-40 [animation-duration:2.8s] motion-reduce:hidden"
          />
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="size-6 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none sm:size-7"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
          </svg>
        </button>
      </div>
    </>
  );
});
