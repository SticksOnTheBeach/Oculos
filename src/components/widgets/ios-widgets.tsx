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

