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

