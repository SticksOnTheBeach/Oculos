import {
  $,
  component$,
  useSignal,
  useVisibleTask$,
  type Signal,
} from "@builder.io/qwik";
import {
  brancherMedia,
  contexte,
  definirVolumeLecteur,
  entree,
} from "~/lib/pulse-audio";

type Piste = {
  id: string;
  titre: string;
  artiste: string;
  pochette: string;
  /** Fichier audio réel, ou synthèse ambiante Web Audio si omis */
  src?: string;
  /** Accords de synthèse ambiante (fréquences en Hz) pour les pistes sans MP3 */
  accords?: number[][];
};

const PISTES: Piste[] = [
  {
    id: "latice",
    titre: "Latice Theme",
    artiste: "SAÉ · Arcade OST",
    pochette: "/jeux/latice/menu_background.webp",
    src: "/jeux/latice/music.mp3",
  },
  {
    id: "circuit",
    titre: "Midnight Circuit",
    artiste: "Oracle · Ambient",
    pochette: "/widgets/f1-redbull.webp",
    accords: [
      [146.83, 220.0, 261.63, 329.63],
      [130.81, 196.0, 246.94, 329.63],
      [116.54, 174.61, 220.0, 293.66],
      [130.81, 196.0, 261.63, 329.63],
    ],
  },
  {
    id: "solstice",
    titre: "Solar Drift",
    artiste: "Lo-Fi · Synth",
    pochette: "/widgets/solar-walk.webp",
    accords: [
      [164.81, 246.94, 293.66, 392.0],
      [130.81, 196.0, 246.94, 329.63],
      [146.83, 220.0, 277.18, 369.99],
      [123.47, 185.0, 246.94, 293.66],
    ],
  },
];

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

/** État audio de module pour la synthèse Web Audio (non sérialisable dans un signal Qwik) */
let synthCtx: AudioContext | null = null;
let synthGain: GainNode | null = null;
let synthTimer: number | null = null;
let synthOscs: OscillatorNode[] = [];

function arreterSynth() {
  if (synthTimer !== null) {
    window.clearInterval(synthTimer);
    synthTimer = null;
  }
  for (const osc of synthOscs) {
    try {
      osc.stop();
      osc.disconnect();
    } catch {
      /* déjà arrêté */
    }
  }
  synthOscs = [];
}

function demarrerSynth(accords: number[][], volumePct: number) {
  arreterSynth();
  // Le contexte est celui de `pulse-audio` : la synthèse doit traverser le
  // même analyseur que les pistes fichier, sinon le nom en ASCII ne réagirait
  // qu'à la moitié de la musique.
  synthCtx = contexte();
  if (!synthCtx) return;
  if (synthCtx.state === "suspended") void synthCtx.resume();

  if (!synthGain) {
    synthGain = synthCtx.createGain();
    synthGain.connect(entree() ?? synthCtx.destination);
  }
  synthGain.gain.setTargetAtTime(
    (volumePct / 100) * 0.14,
    synthCtx.currentTime,
    0.08,
  );

  let step = 0;
  const jouerAccord = () => {
    if (!synthCtx || !synthGain) return;
    for (const osc of synthOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        /* ignore */
      }
    }
    synthOscs = [];
    const notes = accords[step % accords.length];
    step += 1;
    const filter = synthCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 920;
    filter.connect(synthGain);

    for (const freq of notes) {
      const osc = synthCtx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = freq;
      osc.connect(filter);
      osc.start();
      synthOscs.push(osc);
    }
  };

  jouerAccord();
  synthTimer = window.setInterval(jouerAccord, 2800);
}

function majVolumeSynth(volumePct: number) {
  if (synthCtx && synthGain) {
    synthGain.gain.setTargetAtTime(
      (volumePct / 100) * 0.14,
      synthCtx.currentTime,
      0.06,
    );
  }
}

function formaterTemps(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

/**
 * Widget Musique façon Centre de contrôle iOS / macOS :
 * pochette carrée, badge AirPlay / ondes animées, barre de progression
 * interactive et contrôles ⏮ ⏯ ⏭ reliés au slider Volume.
 */
export const IosMusicWidget = component$<{ volume: Signal<number> }>(
  ({ volume }) => {
    const index = useSignal(0);
    const lecture = useSignal(false);
    const temps = useSignal(0);
    const duree = useSignal(148);
    const audioRef = useSignal<HTMLAudioElement>();

    // eslint-disable-next-line qwik/no-use-visible-task -- synchronise le volume et la progression audio côté navigateur
    useVisibleTask$(({ track, cleanup }) => {
      const vol = track(() => volume.value);
      const audio = audioRef.value;
      if (audio) audio.volume = vol / 100;
      majVolumeSynth(vol);
      // Le nom en ASCII s'en sert pour doser la puissance de son battement.
      definirVolumeLecteur(vol);

      const id = window.setInterval(() => {
        if (!lecture.value) return;
        const p = PISTES[index.value];
        if (p.src && audioRef.value) {
          temps.value = audioRef.value.currentTime;
          if (audioRef.value.duration) duree.value = audioRef.value.duration;
        } else {
          temps.value = (temps.value + 0.5) % duree.value;
        }
      }, 500);

      cleanup(() => window.clearInterval(id));
    });

    // eslint-disable-next-line qwik/no-use-visible-task -- nettoie la synthèse au démontage
    useVisibleTask$(({ cleanup }) => {
      cleanup(() => arreterSynth());
    });

    const lancerPiste = $((idx: number, demarrer: boolean) => {
      const p = PISTES[idx];
      const audio = audioRef.value;
      arreterSynth();
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
      temps.value = 0;
      duree.value = p.src ? 148 : 120;

      if (!demarrer) {
        lecture.value = false;
        return;
      }

      if (p.src && audio) {
        audio.src = p.src;
        audio.volume = volume.value / 100;
        brancherMedia(audio);
        void audio.play().then(
          () => (lecture.value = true),
          () => (lecture.value = false),
        );
      } else if (p.accords) {
        demarrerSynth(p.accords, volume.value);
        lecture.value = true;
      }
    });

    const togglePlay = $(() => {
      const p = PISTES[index.value];
      const audio = audioRef.value;
      if (lecture.value) {
        if (audio) audio.pause();
        arreterSynth();
        lecture.value = false;
      } else if (p.src && audio) {
        if (!audio.src.endsWith(p.src)) audio.src = p.src;
        audio.volume = volume.value / 100;
        brancherMedia(audio);
        void audio.play().then(
          () => (lecture.value = true),
          () => (lecture.value = false),
        );
      } else if (p.accords) {
        demarrerSynth(p.accords, volume.value);
        lecture.value = true;
      }
    });

    const changerPiste = $((delta: number) => {
      const next = (index.value + delta + PISTES.length) % PISTES.length;
      index.value = next;
      void lancerPiste(next, lecture.value);
    });

    const piste = PISTES[index.value];
    const pct = Math.min(
      100,
      Math.max(0, (temps.value / (duree.value || 1)) * 100),
    );

    return (
      <div class="flex min-h-0 flex-1 flex-col justify-between gap-4">
        <audio ref={audioRef} src={PISTES[0].src} loop preload="none" />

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
                <polygon points="12 15 17 21 7 21 12 15" fill="currentColor" />
              </svg>
            )}
          </div>
        </div>

        {/* Titre, artiste et barre de lecture */}
        <div>
          <p class="truncate text-lg leading-tight font-bold">{piste.titre}</p>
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
                const ratio = Math.min(
                  1,
                  Math.max(0, (e.clientX - rect.left) / rect.width),
                );
                const cible = ratio * duree.value;
                temps.value = cible;
                if (piste.src && audioRef.value) {
                  audioRef.value.currentTime = cible;
                }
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
            onClick$={togglePlay}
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
    );
  },
);

/**
 * Les deux pilules verticales iOS / macOS (Luminosité & Volume) :
 * glisser verticalement dans chaque pilule ajuste réellement la luminosité
 * ambiante de la page ou le volume du lecteur musique.
 */
export const IosSlidersWidget = component$<{
  brightness: Signal<number>;
  volume: Signal<number>;
}>(({ brightness, volume }) => {
  const dragKind = useSignal<"brightness" | "volume" | null>(null);

  const majDepuisPointeur = $(
    (e: PointerEvent, el: HTMLElement, cible: "brightness" | "volume") => {
      const rect = el.getBoundingClientRect();
      if (!rect.height) return;
      const ratio = 1 - (e.clientY - rect.top) / rect.height;
      const val = Math.round(Math.min(100, Math.max(0, ratio * 100)));
      if (cible === "brightness") {
        // On garde un plancher de 35 % pour ne jamais rendre l'écran noir
        brightness.value = Math.max(35, val);
      } else {
        volume.value = val;
      }
    },
  );

  return (
    <div class="grid min-h-[13.5rem] flex-1 grid-cols-2 gap-3 select-none">
      {/* ── Pilule Luminosité ── */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Luminosité de l'écran"
        aria-valuemin={35}
        aria-valuemax={100}
        aria-valuenow={brightness.value}
        onPointerDown$={(e, el) => {
          dragKind.value = "brightness";
          el.setPointerCapture(e.pointerId);
          void majDepuisPointeur(e, el, "brightness");
        }}
        onPointerMove$={(e, el) => {
          if (dragKind.value !== "brightness") return;
          void majDepuisPointeur(e, el, "brightness");
        }}
        onPointerUp$={() => (dragKind.value = null)}
        onPointerCancel$={() => (dragKind.value = null)}
        onKeyDown$={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowRight") {
            brightness.value = Math.min(100, brightness.value + 5);
          } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
            brightness.value = Math.max(35, brightness.value - 5);
          }
        }}
        class="relative flex h-full cursor-ns-resize touch-none flex-col items-center justify-end overflow-hidden rounded-[26px] border border-white/55 bg-[#101a2e]/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] dark:border-white/15 dark:bg-black/40"
      >
        {/* Remplissage blanc qui monte depuis le bas */}
        <div
          style={{ height: `${brightness.value}%` }}
          class="pointer-events-none absolute inset-x-0 bottom-0 bg-white/95 transition-[height] duration-75 ease-out motion-reduce:transition-none"
        />

        {/* Pourcentage discret en haut */}
        <span class="pointer-events-none absolute top-3 z-10 font-mono text-[10px] font-bold text-white/85 tabular-nums mix-blend-difference">
          {brightness.value}%
        </span>

        {/* Icône Soleil jaune/ambre façon iOS */}
        <div class="pointer-events-none relative z-10 mb-4 flex flex-col items-center gap-1">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="#f59e0b"
            stroke-width="2.1"
            stroke-linecap="round"
            stroke-linejoin="round"
            style={{
              transform: `scale(${(0.85 + (brightness.value / 100) * 0.25).toFixed(2)})`,
            }}
            class="size-6 transition-transform duration-150"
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
        role="slider"
        tabIndex={0}
        aria-label="Volume audio"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={volume.value}
        onPointerDown$={(e, el) => {
          dragKind.value = "volume";
          el.setPointerCapture(e.pointerId);
          void majDepuisPointeur(e, el, "volume");
        }}
        onPointerMove$={(e, el) => {
          if (dragKind.value !== "volume") return;
          void majDepuisPointeur(e, el, "volume");
        }}
        onPointerUp$={() => (dragKind.value = null)}
        onPointerCancel$={() => (dragKind.value = null)}
        onKeyDown$={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowRight") {
            volume.value = Math.min(100, volume.value + 5);
          } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
            volume.value = Math.max(0, volume.value - 5);
          }
        }}
        class="relative flex h-full cursor-ns-resize touch-none flex-col items-center justify-end overflow-hidden rounded-[26px] border border-white/55 bg-[#101a2e]/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] dark:border-white/15 dark:bg-black/40"
      >
        {/* Remplissage blanc qui monte depuis le bas */}
        <div
          style={{ height: `${volume.value}%` }}
          class="pointer-events-none absolute inset-x-0 bottom-0 bg-white/95 transition-[height] duration-75 ease-out motion-reduce:transition-none"
        />

        <span class="pointer-events-none absolute top-3 z-10 font-mono text-[10px] font-bold text-white/85 tabular-nums mix-blend-difference">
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
