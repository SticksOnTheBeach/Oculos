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

