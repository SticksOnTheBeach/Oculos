import {
  component$,
  useSignal,
  useVisibleTask$,
  type Signal,
} from "@builder.io/qwik";
import {
  abonnerLecteur,
  basculerLecture,
  changerPiste,
  chercherPosition,
  formaterTemps,
  PISTES,
  reglerVolume,
} from "~/lib/music-player";

type PhotoAlbum = {
  src: string;
  titre: string;
  album: "F1 & Motion" | "Abstrait";
  width: number;
  height: number;
};

const PHOTOS: PhotoAlbum[] = [
  {
    src: "/widgets/f1-redbull.webp",
    titre: "Red Bull Racing",
    album: "F1 & Motion",
    width: 1200,
    height: 675,
  },
  {
    src: "/widgets/solar-walk.webp",
    titre: "Solstice",
    album: "F1 & Motion",
    width: 414,
    height: 736,
  },
  {
    src: "/widgets/prism-blue.webp",
    titre: "Prisme Bleu",
    album: "Abstrait",
    width: 1199,
    height: 675,
  },
  {
    src: "/widgets/amber-glass.webp",
    titre: "Flux Ambre",
    album: "Abstrait",
    width: 736,
    height: 1472,
  },
  {
    src: "/widgets/matrix-dots.jpg",
    titre: "Matrice LED",
    album: "Abstrait",
    width: 736,
    height: 1308,
  },
  {
    src: "/widgets/prism-red.webp",
    titre: "Spectre Rouge",
    album: "Abstrait",
    width: 736,
    height: 414,
  },
];

/**
 * Widget Musique façon Centre de contrôle iOS / macOS :
 * pochette carrée, badge AirPlay / ondes animées, barre de progression
 * interactive et contrôles ⏮ ⏯ ⏭ reliés au lecteur partagé et au slider Volume.
 */
export const IosMusicWidget = component$<{ volume: Signal<number> }>(
  ({ volume }) => {
    const index = useSignal(0);
    const lecture = useSignal(false);
    const temps = useSignal(0);
    const duree = useSignal(148);

    // eslint-disable-next-line qwik/no-use-visible-task -- abonne le widget au lecteur partagé
    useVisibleTask$(({ cleanup }) => {
      const stop = abonnerLecteur((e) => {
        index.value = e.index;
        lecture.value = e.lecture;
        temps.value = e.temps;
        duree.value = e.duree;
        if (volume.value !== e.volume) volume.value = e.volume;
      });
      cleanup(stop);
    });

    // eslint-disable-next-line qwik/no-use-visible-task -- synchronise le slider Volume avec le lecteur partagé
    useVisibleTask$(({ track }) => {
      const vol = track(() => volume.value);
      reglerVolume(vol);
    });

    const piste = PISTES[index.value];
    const pct = Math.min(
      100,
      Math.max(0, (temps.value / (duree.value || 1)) * 100),
    );

    return (
      <>
        {/* La pochette en fond de tuile. `-z-10` comme la texture `tiles` de
            BentoCard : elle se glisse DERRIÈRE le verre, qui n'est que
            semi-transparent, d'où l'effet dépoli. Sans le z négatif elle
            recouvrirait l'étiquette « Musique » de la carte. */}
        <img
          aria-hidden="true"
          src={piste.pochette}
          alt=""
          width={512}
          height={512}
          class="pointer-events-none absolute inset-0 -z-10 h-full w-full scale-110 object-cover opacity-70 blur-xl saturate-150 transition-opacity duration-700 motion-reduce:transition-none dark:opacity-55"
        />
        {/* Voile : sans lui le texte devient illisible sur une pochette claire */}
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 -z-10 bg-white/45 dark:bg-black/45"
        />

        <div class="flex min-h-0 flex-1 flex-col justify-between gap-4">
          {/* Ligne supérieure : pochette + badge AirPlay / égaliseur */}
          <div class="flex items-start justify-between gap-3">
            <div class="relative size-16 shrink-0 overflow-hidden rounded-2xl border border-white/25 shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)]">
              <img
                src={piste.pochette}
                alt={piste.titre}
                width={128}
                height={128}
                class={[
                  "h-full w-full object-cover transition-transform duration-700 motion-reduce:transition-none",
                  lecture.value ? "scale-105" : "scale-100",
                ]}
              />
            </div>

            <div
              aria-hidden="true"
              class="text-ink/75 flex size-9 items-center justify-center rounded-full border border-white/50 bg-white/35 shadow-inner backdrop-blur-md dark:border-white/15 dark:bg-white/10"
            >
              {lecture.value ? (
                <span class="flex h-3.5 items-end gap-[2.5px]">
                  <span class="bg-azure h-2.5 w-[2.5px] animate-[bounce_0.75s_ease-in-out_infinite] rounded-full motion-reduce:animate-none" />
                  <span class="bg-azure h-3.5 w-[2.5px] animate-[bounce_0.55s_ease-in-out_0.15s_infinite] rounded-full motion-reduce:animate-none" />
                  <span class="bg-azure h-2 w-[2.5px] animate-[bounce_0.85s_ease-in-out_0.3s_infinite] rounded-full motion-reduce:animate-none" />
                </span>
              ) : (
                /* Icône AirPlay façon iOS */
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="size-4"
                >
                  <path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1" />
                  <polygon
                    points="12 15 17 21 7 21 12 15"
                    fill="currentColor"
                  />
                </svg>
              )}
            </div>
          </div>

          {/* Titre, artiste et barre de lecture */}
          <div>
            <p class="truncate text-lg leading-tight font-bold">
              {piste.titre}
            </p>
            <p class="text-ink/60 truncate text-sm">{piste.artiste}</p>

            <div class="mt-3 flex items-center gap-2">
              <span class="text-ink/50 font-mono text-[10px] tabular-nums">
                {formaterTemps(temps.value)}
              </span>
              <button
                type="button"
                aria-label="Position dans la piste"
                onClick$={(e, el) => {
                  const rect = el.getBoundingClientRect();
                  const ratio = (e.clientX - rect.left) / rect.width;
                  chercherPosition(ratio);
                }}
                class="bg-ink/15 relative h-1.5 flex-1 cursor-pointer overflow-hidden rounded-full"
              >
                <span
                  style={{ width: `${pct.toFixed(1)}%` }}
                  class="bg-ink/75 block h-full rounded-full transition-[width] duration-300"
                />
              </button>
              <span class="text-ink/50 font-mono text-[10px] tabular-nums">
                {formaterTemps(duree.value)}
              </span>
            </div>
          </div>

          {/* Contrôles ⏮  ▶/⏸  ⏭ */}
          <div class="flex items-center justify-center gap-6 pt-1">
            <button
              type="button"
              aria-label="Piste précédente"
              onClick$={() => changerPiste(-1)}
              class="text-ink/80 hover:text-ink cursor-pointer rounded-full p-2 transition hover:bg-white/40 active:scale-90 dark:hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" class="size-5">
                <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
              </svg>
            </button>

            <button
              type="button"
              aria-label={lecture.value ? "Mettre en pause" : "Lire la musique"}
              onClick$={() => basculerLecture()}
              class="bg-ink text-paper flex size-11 cursor-pointer items-center justify-center rounded-full shadow-lg transition hover:scale-105 active:scale-95"
            >
              {lecture.value ? (
                <svg viewBox="0 0 24 24" fill="currentColor" class="size-5">
                  <rect x="6" y="5" width="4" height="14" rx="1.2" />
                  <rect x="14" y="5" width="4" height="14" rx="1.2" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  class="ml-0.5 size-5"
                >
                  <path d="M7 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 7 5.2Z" />
                </svg>
              )}
            </button>

            <button
              type="button"
              aria-label="Piste suivante"
              onClick$={() => changerPiste(1)}
              class="text-ink/80 hover:text-ink cursor-pointer rounded-full p-2 transition hover:bg-white/40 active:scale-90 dark:hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" class="size-5">
                <path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" />
              </svg>
            </button>
          </div>
        </div>
      </>
    );
  },
);

/**
 * Les deux pilules verticales iOS / macOS (Luminosité & Volume) :
 * pilotées en natif (pointer capture synchrone + GPU `scaleY` en flottant +
 * variable CSS `--screen-dim`) pour un suivi 120 i/s sans latence ni re-rendu
 * de la grille pendant le glisser, avec léger étirement élastique aux bornes.
 */
export const IosSlidersWidget = component$<{
  brightness: Signal<number>;
  volume: Signal<number>;
}>(({ brightness, volume }) => {
  const brightTrackRef = useSignal<HTMLDivElement>();
  const brightFillRef = useSignal<HTMLDivElement>();
  const brightPctRef = useSignal<HTMLSpanElement>();
  const brightIconRef = useSignal<SVGSVGElement>();

  const volTrackRef = useSignal<HTMLDivElement>();
  const volFillRef = useSignal<HTMLDivElement>();
  const volPctRef = useSignal<HTMLSpanElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- interactions pointeur natives 60-120 i/s sans latence QRL
  useVisibleTask$(({ cleanup }) => {
    const bTrack = brightTrackRef.value;
    const bFill = brightFillRef.value;
    const bPct = brightPctRef.value;
    const bIcon = brightIconRef.value;
    const vTrack = volTrackRef.value;
    const vFill = volFillRef.value;
    const vPct = volPctRef.value;
    if (!bTrack || !bFill || !vTrack || !vFill) return;

    const appliquerLuminosite = (val: number, drag: boolean) => {
      const clamped = Math.min(100, Math.max(35, val));
      bFill.style.transition = drag
        ? "none"
        : "transform 160ms cubic-bezier(0.22,1,0.36,1)";
      bFill.style.transform = `scaleY(${(clamped / 100).toFixed(4)})`;
      if (bPct) bPct.textContent = `${Math.round(clamped)}%`;
      if (bIcon) {
        bIcon.style.transform = `scale(${(0.85 + (clamped / 100) * 0.25).toFixed(3)})`;
      }
      const dim = (((100 - clamped) / 100) * 0.72).toFixed(4);
      document.documentElement.style.setProperty("--screen-dim", dim);
      return clamped;
    };

    const appliquerVolume = (val: number, drag: boolean) => {
      const clamped = Math.min(100, Math.max(0, val));
      vFill.style.transition = drag
        ? "none"
        : "transform 160ms cubic-bezier(0.22,1,0.36,1)";
      vFill.style.transform = `scaleY(${(clamped / 100).toFixed(4)})`;
      if (vPct) vPct.textContent = `${Math.round(clamped)}%`;
      // Pendant le glisser on met à jour l'audio en continu sans déclencher de re-rendu
      reglerVolume(clamped, !drag);
      return clamped;
    };

    const attacherPilule = (
      track: HTMLDivElement,
      min: number,
      appliquer: (val: number, drag: boolean) => number,
      valider: (val: number) => void,
    ) => {
      let actif = false;
      let rect: DOMRect | null = null;
      let courant = min;

      const maj = (clientY: number, drag: boolean) => {
        if (!rect || !rect.height) return;
        const ratio = 1 - (clientY - rect.top) / rect.height;
        courant = appliquer(ratio * 100, drag);

        // Léger étirement élastique façon Centre de contrôle iOS si on tire au-delà des bornes
        const exces = ratio > 1 ? ratio - 1 : ratio < 0 ? ratio : 0;
        if (Math.abs(exces) > 0.01) {
          const etir = Math.min(0.055, Math.abs(exces) * 0.14);
          const origine = exces > 0 ? "bottom" : "top";
          track.style.transformOrigin = origine;
          track.style.transition = "none";
          track.style.transform = `scaleY(${(1 + etir).toFixed(4)}) scaleX(${(1 - etir * 0.45).toFixed(4)})`;
        } else {
          track.style.transform = "";
        }
      };

      const onDown = (e: PointerEvent) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        actif = true;
        rect = track.getBoundingClientRect();
        try {
          track.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        maj(e.clientY, true);
      };

      const onMove = (e: PointerEvent) => {
        if (!actif) return;
        maj(e.clientY, true);
      };

      const relacher = () => {
        if (!actif) return;
        actif = false;
        rect = null;
        track.style.transition = "transform 220ms cubic-bezier(0.22,1,0.36,1)";
        track.style.transform = "";
        const arrondi = Math.round(courant);
        appliquer(arrondi, false);
        valider(arrondi);
      };

      track.addEventListener("pointerdown", onDown);
      track.addEventListener("pointermove", onMove);
      track.addEventListener("pointerup", relacher);
      track.addEventListener("pointercancel", relacher);

      return () => {
        track.removeEventListener("pointerdown", onDown);
        track.removeEventListener("pointermove", onMove);
        track.removeEventListener("pointerup", relacher);
        track.removeEventListener("pointercancel", relacher);
      };
    };

    appliquerLuminosite(brightness.value, false);
    appliquerVolume(volume.value, false);

    const stopB = attacherPilule(
      bTrack,
      35,
      appliquerLuminosite,
      (v) => (brightness.value = v),
    );
    const stopV = attacherPilule(vTrack, 0, appliquerVolume, (v) => {
      volume.value = v;
      reglerVolume(v, true);
    });

    // Synchronise aussi si le volume change depuis le lecteur d'intro
    const stopAudio = abonnerLecteur((e) => {
      if (volume.value !== e.volume) volume.value = e.volume;
      vFill.style.transition = "transform 120ms ease-out";
      vFill.style.transform = `scaleY(${(e.volume / 100).toFixed(4)})`;
      if (vPct) vPct.textContent = `${e.volume}%`;
    });

    cleanup(() => {
      stopB();
      stopV();
      stopAudio();
    });
  });

  // eslint-disable-next-line qwik/no-use-visible-task -- garde le DOM synchronisé sur navigation clavier
  useVisibleTask$(({ track }) => {
    const b = track(() => brightness.value);
    const bFill = brightFillRef.value;
    if (bFill) {
      bFill.style.transition = "transform 160ms cubic-bezier(0.22,1,0.36,1)";
      bFill.style.transform = `scaleY(${(b / 100).toFixed(4)})`;
    }
    if (brightPctRef.value) brightPctRef.value.textContent = `${b}%`;
    if (brightIconRef.value) {
      brightIconRef.value.style.transform = `scale(${(0.85 + (b / 100) * 0.25).toFixed(3)})`;
    }
    document.documentElement.style.setProperty(
      "--screen-dim",
      (((100 - b) / 100) * 0.72).toFixed(4),
    );
  });

  return (
    <div class="grid min-h-[13.5rem] flex-1 grid-cols-2 gap-3 select-none">
      {/* ── Pilule Luminosité ── */}
      <div
        ref={brightTrackRef}
        role="slider"
        tabIndex={0}
        aria-label="Luminosité de l'écran"
        aria-valuemin={35}
        aria-valuemax={100}
        aria-valuenow={brightness.value}
        onKeyDown$={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowRight") {
            brightness.value = Math.min(100, brightness.value + 5);
          } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
            brightness.value = Math.max(35, brightness.value - 5);
          }
        }}
        class="relative flex h-full cursor-ns-resize touch-none flex-col items-center justify-end overflow-hidden rounded-[19px] border border-white/55 bg-[#101a2e]/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] will-change-transform dark:border-white/15 dark:bg-black/40"
      >
        {/* Remplissage blanc GPU (`scaleY` depuis le bas, zéro reflow) */}
        <div
          ref={brightFillRef}
          style={{
            transform: `scaleY(${(brightness.value / 100).toFixed(4)})`,
          }}
          class="pointer-events-none absolute inset-0 origin-bottom bg-white/95 will-change-transform"
        />

        {/* Pourcentage discret en haut */}
        <span
          ref={brightPctRef}
          class="pointer-events-none absolute top-3 z-10 font-mono text-[10px] font-bold text-white/85 tabular-nums mix-blend-difference"
        >
          {brightness.value}%
        </span>

        {/* Icône Soleil jaune/ambre façon iOS */}
        <div class="pointer-events-none relative z-10 mb-4 flex flex-col items-center gap-1">
          <svg
            ref={brightIconRef}
            viewBox="0 0 24 24"
            fill="none"
            stroke="#f59e0b"
            stroke-width="2.1"
            stroke-linecap="round"
            stroke-linejoin="round"
            style={{
              transform: `scale(${(0.85 + (brightness.value / 100) * 0.25).toFixed(3)})`,
            }}
            class="size-6 will-change-transform"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4" fill="#fbbf24" />
            <path d="M12 2v2" />
            <path d="M12 20v2" />
            <path d="m4.93 4.93 1.41 1.41" />
            <path d="m17.66 17.66 1.41 1.41" />
            <path d="M2 12h2" />
            <path d="M20 12h2" />
            <path d="m6.34 17.66-1.41 1.41" />
            <path d="m19.07 4.93-1.41 1.41" />
          </svg>
        </div>
      </div>

      {/* ── Pilule Volume ── */}
      <div
        ref={volTrackRef}
        role="slider"
        tabIndex={0}
        aria-label="Volume audio"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={volume.value}
        onKeyDown$={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowRight") {
            const v = Math.min(100, volume.value + 5);
            volume.value = v;
            reglerVolume(v, true);
          } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
            const v = Math.max(0, volume.value - 5);
            volume.value = v;
            reglerVolume(v, true);
          }
        }}
        class="relative flex h-full cursor-ns-resize touch-none flex-col items-center justify-end overflow-hidden rounded-[19px] border border-white/55 bg-[#101a2e]/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] will-change-transform dark:border-white/15 dark:bg-black/40"
      >
        {/* Remplissage blanc GPU (`scaleY` depuis le bas, zéro reflow) */}
        <div
          ref={volFillRef}
          style={{ transform: `scaleY(${(volume.value / 100).toFixed(4)})` }}
          class="pointer-events-none absolute inset-0 origin-bottom bg-white/95 will-change-transform"
        />

        <span
          ref={volPctRef}
          class="pointer-events-none absolute top-3 z-10 font-mono text-[10px] font-bold text-white/85 tabular-nums mix-blend-difference"
        >
          {volume.value}%
        </span>

        {/* Icône Haut-parleur cyan façon iOS */}
        <div class="pointer-events-none relative z-10 mb-4 flex flex-col items-center gap-1">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="#0ea5e9"
            stroke-width="2.1"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="size-6"
            aria-hidden="true"
          >
            <polygon
              points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"
              fill="#38bdf8"
            />
            {volume.value === 0 ? (
              <>
                <line x1="22" y1="9" x2="16" y2="15" />
                <line x1="16" y1="9" x2="22" y2="15" />
              </>
            ) : (
              <>
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                {volume.value > 50 && (
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                )}
              </>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
});

/**
 * Widget Albums façon Photos iOS / macOS :
 * fleur Photos, filtres d'albums, grande vue interactive avec pellicule
 * cliquable et aperçu plein écran au clic.
 */
export const IosAlbumsWidget = component$(() => {
  const filtre = useSignal<"Tous" | "F1 & Motion" | "Abstrait">("Tous");
  const idx = useSignal(0);
  const lightbox = useSignal(false);

  const visibles =
    filtre.value === "Tous"
      ? PHOTOS
      : PHOTOS.filter((p) => p.album === filtre.value);
  const courant = visibles[idx.value % visibles.length] ?? PHOTOS[0];

  return (
    <div class="flex min-h-0 flex-1 flex-col justify-between gap-3">
      {/* En-tête Apple Photos : icône fleur + filtres d'albums */}
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span
            aria-hidden="true"
            class="flex size-6 items-center justify-center rounded-lg bg-white shadow-sm"
          >
            <svg viewBox="0 0 24 24" class="size-4">
              <ellipse
                cx="12"
                cy="6.5"
                rx="2.3"
                ry="4"
                fill="#ff5a1f"
                opacity="0.88"
              />
              <ellipse
                cx="12"
                cy="17.5"
                rx="2.3"
                ry="4"
                fill="#2b7fff"
                opacity="0.88"
              />
              <ellipse
                cx="6.5"
                cy="12"
                rx="4"
                ry="2.3"
                fill="#11c7a8"
                opacity="0.88"
              />
              <ellipse
                cx="17.5"
                cy="12"
                rx="4"
                ry="2.3"
                fill="#e23dc4"
                opacity="0.88"
              />
            </svg>
          </span>
          <span class="text-sm font-bold">Albums</span>
        </div>

        <div class="flex items-center gap-1">
          {(["Tous", "F1 & Motion", "Abstrait"] as const).map((nom) => (
            <button
              key={nom}
              type="button"
              onClick$={() => {
                filtre.value = nom;
                idx.value = 0;
              }}
              class={[
                "cursor-pointer rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold transition",
                filtre.value === nom
                  ? "bg-ink text-paper"
                  : "text-ink/60 hover:text-ink bg-white/40 dark:bg-white/10",
              ]}
            >
              {nom}
            </button>
          ))}
        </div>
      </div>

      {/* Grande photo active */}
      <div class="group/photo relative min-h-[10rem] flex-1 overflow-hidden rounded-2xl border border-white/50 bg-[#0b101b] shadow-md dark:border-white/15">
        <button
          type="button"
          aria-label={`Agrandir ${courant.titre}`}
          onClick$={() => (lightbox.value = true)}
          class="block h-full w-full cursor-zoom-in"
        >
          <img
            src={courant.src}
            alt={courant.titre}
            width={courant.width}
            height={courant.height}
            class="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover/photo:scale-[1.03] motion-reduce:transition-none"
          />
        </button>

        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent"
        />

        <div class="pointer-events-none absolute right-3 bottom-2.5 left-3 flex items-end justify-between text-white">
          <div>
            <p class="text-sm leading-tight font-bold">{courant.titre}</p>
            <p class="font-mono text-[10px] text-white/75">{courant.album}</p>
          </div>
          <span class="font-mono text-[10px] text-white/80 tabular-nums">
            {(idx.value % visibles.length) + 1} / {visibles.length}
          </span>
        </div>

        {/* Flèches précédent / suivant */}
        {visibles.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Photo précédente"
              onClick$={() => {
                idx.value = (idx.value - 1 + visibles.length) % visibles.length;
              }}
              class="glass-dark absolute top-1/2 left-2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-sm text-white opacity-0 transition group-hover/photo:opacity-100 hover:brightness-125"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Photo suivante"
              onClick$={() => {
                idx.value = (idx.value + 1) % visibles.length;
              }}
              class="glass-dark absolute top-1/2 right-2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-sm text-white opacity-0 transition group-hover/photo:opacity-100 hover:brightness-125"
            >
              ›
            </button>
          </>
        )}
      </div>

      {/* Pellicule de miniatures cliquables */}
      <div class="grid grid-cols-6 gap-1.5">
        {visibles.map((photo, i) => {
          const active = i === idx.value % visibles.length;
          return (
            <button
              key={photo.src}
              type="button"
              aria-label={`Afficher ${photo.titre}`}
              onClick$={() => (idx.value = i)}
              class={[
                "relative aspect-[4/3] cursor-pointer overflow-hidden rounded-lg transition",
                active
                  ? "ring-coral scale-[1.03] ring-2"
                  : "opacity-65 hover:opacity-100",
              ]}
            >
              <img
                src={photo.src}
                alt=""
                width={120}
                height={90}
                class="h-full w-full object-cover"
              />
            </button>
          );
        })}
      </div>

      {/* Lightbox plein écran au clic sur la photo */}
      {lightbox.value && (
        <div
          class="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick$={(e, el) => {
            if (e.target === el) lightbox.value = false;
          }}
        >
          <div class="relative max-h-[86vh] max-w-4xl overflow-hidden rounded-3xl border border-white/20 bg-[#0b101b] shadow-2xl">
            <img
              src={courant.src}
              alt={courant.titre}
              width={courant.width}
              height={courant.height}
              class="max-h-[78vh] w-auto max-w-full object-contain"
            />
            <div class="flex items-center justify-between gap-4 px-5 py-3 text-white">
              <div>
                <p class="text-sm font-bold">{courant.titre}</p>
                <p class="font-mono text-[11px] text-white/65">
                  Album · {courant.album}
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer l'aperçu"
                onClick$={() => (lightbox.value = false)}
                class="cursor-pointer rounded-full bg-white/15 px-3 py-1 font-mono text-xs text-white transition hover:bg-white/30"
              >
                Fermer ✕
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
