import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

type Props = {
  /** Le mot dessiné par les caractères */
  mot: string;
};

