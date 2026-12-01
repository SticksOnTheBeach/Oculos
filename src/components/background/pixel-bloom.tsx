import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";
import type { Signal } from "@builder.io/qwik";

type Blob = {
  x: number; // position relative (0 → 1)
  y: number;
  r: number; // rayon relatif à la largeur
  palette: [number, number, number][]; // du plus sombre au plus clair
  speed: number;
  phase: number;
};

/* Sur fond clair les paliers vont du pâle au saturé (et non du sombre au clair) :
   un pixel de faible intensité doit rester léger, pas faire une tache noire. */
const FIRE: [number, number, number][] = [
  [255, 196, 140],
  [255, 150, 70],
  [255, 90, 31],
  [226, 54, 72],
];
const MAGENTA: [number, number, number][] = [
  [240, 178, 252],
  [224, 110, 232],
  [200, 62, 214],
  [106, 53, 242],
];
const OCEAN: [number, number, number][] = [
  [160, 208, 255],
  [96, 166, 255],
  [43, 127, 255],
  [17, 199, 168],
];

const BLOBS: Blob[] = [
  { x: 0.5, y: 0.28, r: 0.17, palette: FIRE, speed: 0.00021, phase: 0 },
  { x: 0.3, y: 0.78, r: 0.15, palette: OCEAN, speed: 0.00017, phase: 2 },
  { x: 0.83, y: 0.22, r: 0.11, palette: FIRE, speed: 0.00025, phase: 4 },
  { x: 0.68, y: 0.8, r: 0.12, palette: MAGENTA, speed: 0.0002, phase: 1 },
  { x: 0.12, y: 0.3, r: 0.1, palette: MAGENTA, speed: 0.00023, phase: 3 },
];

const CELL = 11;
const GAP = 2;

/** pseudo-aléatoire stable par case */
const hash = (i: number) => {
  const s = Math.sin(i * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Les "nuages de pixels" façon voxel art. Le canvas remplit son parent
 * (qui doit être en position relative) et se met en pause hors de l'écran.
 */
type Props = {
  /** true = carrés nets, false = nébuleuse continue */
  pixelise: Signal<boolean>;
};

