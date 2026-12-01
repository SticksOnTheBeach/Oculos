import {
  brancherMedia,
  contexte,
  definirVolumeLecteur,
  entree,
} from "~/lib/pulse-audio";

export type Piste = {
  id: string;
  titre: string;
  artiste: string;
  pochette: string;
  /** Fichier audio réel, ou synthèse ambiante Web Audio si omis */
  src?: string;
  /** Accords de synthèse ambiante (fréquences en Hz) pour les pistes sans MP3 */
  accords?: number[][];
};

export const PISTES: Piste[] = [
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

export type EtatLecteur = {
  index: number;
  lecture: boolean;
  temps: number;
  duree: number;
  volume: number;
};

type Ecouteur = (etat: EtatLecteur) => void;

const etat: EtatLecteur = {
  index: 0,
  lecture: false,
  temps: 0,
  duree: 148,
  volume: 65,
};

const ecouteurs = new Set<Ecouteur>();

let audioEl: HTMLAudioElement | null = null;
let synthCtx: AudioContext | null = null;
let synthGain: GainNode | null = null;
let synthTimer: number | null = null;
let synthOscs: OscillatorNode[] = [];
let horlogeTimer: number | null = null;

function emettre(): void {
  const copie: EtatLecteur = { ...etat };
  for (const fn of ecouteurs) fn(copie);
}

function assurerAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!audioEl) {
    audioEl = new Audio();
    audioEl.loop = true;
    audioEl.preload = "none";
    audioEl.volume = etat.volume / 100;
  }
  return audioEl;
}

function assurerHorloge(): void {
  if (typeof window === "undefined" || horlogeTimer !== null) return;
  horlogeTimer = window.setInterval(() => {
    if (!etat.lecture) return;
    const p = PISTES[etat.index];
    if (p.src && audioEl) {
      etat.temps = audioEl.currentTime;
      if (audioEl.duration && Number.isFinite(audioEl.duration)) {
        etat.duree = audioEl.duration;
      }
    } else {
      etat.temps = (etat.temps + 0.5) % (etat.duree || 120);
    }
    emettre();
  }, 500);
}

function arreterSynth(): void {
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

function demarrerSynth(accords: number[][], volumePct: number): void {
  arreterSynth();
  // Passe par l'analyseur partagé de `pulse-audio` pour faire réagir MAEL et la F1.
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

function majVolumeSynth(volumePct: number): void {
  if (synthCtx && synthGain) {
    synthGain.gain.setTargetAtTime(
      (volumePct / 100) * 0.14,
      synthCtx.currentTime,
      0.06,
    );
  }
}

export function formaterTemps(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export function lireEtatLecteur(): EtatLecteur {
  return { ...etat };
}

export function abonnerLecteur(fn: Ecouteur): () => void {
  ecouteurs.add(fn);
  assurerHorloge();
  fn({ ...etat });
  return () => {
    ecouteurs.delete(fn);
  };
}

export function reglerVolume(volumePct: number, notifier = true): void {
  const brut = Math.min(100, Math.max(0, volumePct));
  const v = Math.round(brut);
  const change = v !== etat.volume;
  etat.volume = v;
  if (audioEl) audioEl.volume = brut / 100;
  majVolumeSynth(brut);
  definirVolumeLecteur(brut);
  if (notifier && change) emettre();
}

export function lancerPiste(idx: number, demarrer: boolean): void {
  const cible = ((idx % PISTES.length) + PISTES.length) % PISTES.length;
  const p = PISTES[cible];
  const audio = assurerAudio();
  arreterSynth();
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
  etat.index = cible;
  etat.temps = 0;
  etat.duree = p.src ? 148 : 120;

  if (!demarrer) {
    etat.lecture = false;
    emettre();
    return;
  }

  assurerHorloge();
  if (p.src && audio) {
    audio.src = p.src;
    audio.volume = etat.volume / 100;
    brancherMedia(audio);
    void audio.play().then(
      () => {
        etat.lecture = true;
        emettre();
      },
      () => {
        etat.lecture = false;
        emettre();
      },
    );
  } else if (p.accords) {
    demarrerSynth(p.accords, etat.volume);
    etat.lecture = true;
    emettre();
  }
}

export function basculerLecture(): void {
  const p = PISTES[etat.index];
  const audio = assurerAudio();
  if (etat.lecture) {
    if (audio) audio.pause();
    arreterSynth();
    etat.lecture = false;
    emettre();
    return;
  }

  assurerHorloge();
  if (p.src && audio) {
    if (!audio.src.endsWith(p.src)) audio.src = p.src;
    audio.volume = etat.volume / 100;
    brancherMedia(audio);
    void audio.play().then(
      () => {
        etat.lecture = true;
        emettre();
      },
      () => {
        etat.lecture = false;
        emettre();
      },
    );
  } else if (p.accords) {
    demarrerSynth(p.accords, etat.volume);
    etat.lecture = true;
    emettre();
  }
}

export function changerPiste(delta: number): void {
  const next = (etat.index + delta + PISTES.length) % PISTES.length;
  lancerPiste(next, etat.lecture);
}

export function chercherPosition(ratio: number): void {
  const r = Math.min(1, Math.max(0, ratio));
  const cible = r * (etat.duree || 1);
  etat.temps = cible;
  const p = PISTES[etat.index];
  if (p.src && audioEl) {
    audioEl.currentTime = cible;
  }
  emettre();
}
