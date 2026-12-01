import {
  $,
  component$,
  useSignal,
  useStore,
  type Signal,
} from "@builder.io/qwik";
import type { DocumentHead } from "@builder.io/qwik-city";

import {
  acheterCoup,
  COULEUR_RACK_DEFAUT,
  coupIA,
  coupValide,
  echangerRack,
  finDeTour,
  imageTuile,
  nouvellePartieConfig,
  poser,
  TAILLE,
  typeCase,
  type Couleur,
  type Partie,
  type Tuile,
} from "~/lib/latice/engine";

const FOND_CASE: Record<string, string> = {
  SUN: "/jeux/latice/bg_sun.webp",
  MOON: "/jeux/latice/bg_moon.webp",
  NORMAL: "/jeux/latice/bg_sea.webp",
};

