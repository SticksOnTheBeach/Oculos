import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

type Props = {
  /** Chemin du .glb dans /public (ex. "/models/f1.glb") */
  src: string;
};

