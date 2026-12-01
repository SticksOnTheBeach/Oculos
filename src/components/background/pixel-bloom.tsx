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

