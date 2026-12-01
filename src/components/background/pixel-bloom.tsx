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

