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

