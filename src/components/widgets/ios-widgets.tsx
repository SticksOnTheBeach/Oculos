import {
  $,
  component$,
  useSignal,
  useVisibleTask$,
  type Signal,
} from "@builder.io/qwik";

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
  const AudioCtx = window.AudioContext;
  if (!AudioCtx) return;
  if (!synthCtx) synthCtx = new AudioCtx();
  if (synthCtx.state === "suspended") void synthCtx.resume();

  if (!synthGain) {
    synthGain = synthCtx.createGain();
    synthGain.connect(synthCtx.destination);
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

