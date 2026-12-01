import {
  $,
  component$,
  useOnDocument,
  useSignal,
  type QRL,
} from "@builder.io/qwik";
import { ThemeToggle } from "~/components/widgets/theme-toggle";
import { profile } from "~/data/profile";

const LINKS = [
  { href: "#profil", label: "Profil" },
  { href: "#domaines", label: "Domaines" },
  { href: "#projets", label: "Projets" },
  { href: "#parcours", label: "Parcours" },
];

type Props = {
  /** Ouvre la fenêtre de contact. */
  onContact$: QRL<() => void>;
};

export const Nav = component$<Props>(({ onContact$ }) => {
  const open = useSignal(false);
  /** Évite de jouer l'animation de fermeture au premier chargement. */
  const touched = useSignal(false);
  const waveActive = useSignal(false);
  const closeTimer = useSignal<number | undefined>(undefined);
  const rafId = useSignal<number | undefined>(undefined);
  const wrapperRef = useSignal<HTMLElement>();
  const turbulenceRef = useSignal<SVGFETurbulenceElement>();
  const displacementRef = useSignal<SVGFEDisplacementMapElement>();

  /** Fait rouler une onde de distorsion liquide le long de la barre puis retire le filtre. */
  const lancerVague = $((intensite: number, duree: number) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    if (rafId.value !== undefined) {
      window.cancelAnimationFrame(rafId.value);
      rafId.value = undefined;
    }

    const turb = turbulenceRef.value;
    const disp = displacementRef.value;
    if (!turb || !disp) return;

    disp.setAttribute("xChannelSelector", "R");
    disp.setAttribute("yChannelSelector", "G");
    waveActive.value = true;
    const debut = performance.now();

    const frame = (maintenant: number) => {
      const p = Math.min((maintenant - debut) / duree, 1);

      if (p >= 1) {
        disp.setAttribute("scale", "0");
        waveActive.value = false;
        rafId.value = undefined;
        return;
      }

      // Enveloppe douce : monte vite puis s'amortit comme une vague qui retombe
      const env = Math.min(
        1,
        Math.sin(p * Math.PI) * Math.pow(1 - p, 0.55) * 1.45,
      );
      const scale = intensite * env;
      // Faire glisser la fréquence fait voyager les crêtes de la vague sans coupure de bord
      const fx = 0.006 + 0.0095 * p;
      const fy = 0.017 + 0.011 * Math.sin(p * Math.PI);

      turb.setAttribute("baseFrequency", `${fx.toFixed(4)} ${fy.toFixed(4)}`);
      disp.setAttribute("scale", scale.toFixed(2));

      rafId.value = window.requestAnimationFrame(frame);
    };

    rafId.value = window.requestAnimationFrame(frame);
  });

  const ouvrir = $(() => {
    if (closeTimer.value !== undefined) {
      window.clearTimeout(closeTimer.value);
      closeTimer.value = undefined;
    }
    const dejaOuvert = open.value;
    touched.value = true;
    open.value = true;
    if (!dejaOuvert) {
      void lancerVague(26, 760);
    }
  });

  const fermer = $(() => {
    if (!open.value) return;
    open.value = false;
    void lancerVague(16, 520);
  });

  const fermerAvecDelai = $(() => {
    if (closeTimer.value !== undefined) {
      window.clearTimeout(closeTimer.value);
    }
    closeTimer.value = window.setTimeout(() => {
      closeTimer.value = undefined;
      void fermer();
    }, 180);
  });

  useOnDocument(
    "keydown",
    $((e: KeyboardEvent) => {
      if (e.key === "Escape" && open.value) {
        void fermer();
      }
    }),
  );

  useOnDocument(
    "pointerdown",
    $((e: PointerEvent) => {
      if (!open.value) return;
      const target = e.target as Node | null;
      if (wrapperRef.value && target && !wrapperRef.value.contains(target)) {
        void fermer();
      }
    }),
  );

  const state = open.value ? "open" : touched.value ? "closed" : "idle";

  return (
    <header class="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      {/* Filtre SVG liquide : 1 seule octave de bruit de Perlin = courbes de vagues lisses */}
      <svg
        aria-hidden="true"
        class="pointer-events-none absolute size-0 overflow-hidden"
      >
        <defs>
          <filter
            id="nav-wave-filter"
            x="-12%"
            y="-80%"
            width="124%"
            height="260%"
          >
            <feTurbulence
              ref={turbulenceRef}
              type="fractalNoise"
              baseFrequency="0.008 0.022"
              numOctaves={1}
              seed={5}
              result="wave"
            />
            <feDisplacementMap
              ref={displacementRef}
              in="SourceGraphic"
              in2="wave"
              scale={0}
            />
          </filter>
        </defs>
      </svg>

      <div
        ref={wrapperRef}
        data-state={state}
        onMouseEnter$={ouvrir}
        onMouseLeave$={fermerAvecDelai}
        onFocusIn$={ouvrir}
        onFocusOut$={$((e: FocusEvent) => {
          const next = e.relatedTarget as Node | null;
          if (!next || (wrapperRef.value && !wrapperRef.value.contains(next))) {
            void fermer();
          }
        })}
        class="nav-wrapper pointer-events-auto relative inline-flex max-w-full items-center justify-center"
      >
        <nav
          aria-label="Navigation principale"
          data-state={state}
          style={
            waveActive.value ? { filter: "url(#nav-wave-filter)" } : undefined
          }
          class="nav-bubble glass frame relative flex h-12 max-w-full items-center rounded-full [--radius-card:999px]"
        >
          {/* Reflets liquides internes (rogne proprement à la forme de la pilule) */}
          <span
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
          >
            {/* Reflet spéculaire de goutte d'eau visible lorsque la bulle est fermée */}
            <span
              class={[
                "absolute top-[5px] left-[9px] h-[6px] w-[14px] -rotate-25 rounded-full bg-white/85 blur-[1px] transition-opacity duration-300 motion-reduce:transition-none",
                open.value ? "opacity-0" : "opacity-90",
              ]}
            />
            {/* Balayage lumineux qui accompagne la vague sur le verre */}
            <span class="nav-sheen absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-white/75 to-transparent" />
          </span>

          {/* Cœur de la bulle : l'emblème 2×2, cliquable sur mobile/clavier */}
          <button
            type="button"
            aria-label={open.value ? "Revenir en haut" : "Ouvrir la navigation"}
            aria-expanded={open.value}
            onClick$={$(() => {
              if (!open.value) {
                void ouvrir();
              } else {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            })}
            class={[
              "relative z-10 flex h-full shrink-0 cursor-pointer items-center justify-center rounded-full transition-[padding] duration-300 ease-out motion-reduce:transition-none",
              open.value ? "pr-2 pl-5" : "px-4",
            ]}
          >
            <span class="grid grid-cols-2 gap-[2px]" aria-hidden="true">
              <span class="bg-coral size-1.5 rounded-[1px]" />
              <span class="bg-magenta size-1.5 rounded-[1px]" />
              <span class="bg-violet size-1.5 rounded-[1px]" />
              <span class="bg-mint size-1.5 rounded-[1px]" />
            </span>
          </button>

          {/* Contenu déployé en grille 0fr → 1fr pour épouser la largeur exacte */}
          <div class="nav-track relative z-10 h-full" aria-hidden={!open.value}>
            <div class="flex h-full min-w-0 items-center overflow-hidden">
              <div class="nav-items flex items-center gap-5 pr-1.5 whitespace-nowrap md:gap-7">
                <a
                  href="#"
                  tabIndex={open.value ? 0 : -1}
                  class="font-display text-xl uppercase"
                >
                  {profile.name}
                </a>
                <ul class="text-ink/65 hidden items-center gap-1 text-sm md:flex">
                  {LINKS.map((l) => (
                    <li key={l.href}>
                      <a
                        href={l.href}
                        tabIndex={open.value ? 0 : -1}
                        class="hover:text-ink rounded-full px-3 py-1.5 transition hover:bg-white/70 motion-reduce:transition-none dark:hover:bg-white/12"
                      >
                        {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
                <div class="flex items-center gap-2">
                  <ThemeToggle tabIndex={open.value ? 0 : -1} />
                  <button
                    type="button"
                    tabIndex={open.value ? 0 : -1}
                    onClick$={() => onContact$()}
                    class="from-coral to-magenta cursor-pointer rounded-full bg-gradient-to-br px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-6px_rgba(226,61,196,0.7)] transition hover:brightness-110 motion-reduce:transition-none"
                  >
                    Me contacter
                  </button>
                </div>
              </div>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
});
