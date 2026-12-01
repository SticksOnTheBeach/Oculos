import { $, component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

type Props = {
  /** Taille compacte pour la barre de statut en bas d'écran */
  compact?: boolean;
  tabIndex?: number;
};

