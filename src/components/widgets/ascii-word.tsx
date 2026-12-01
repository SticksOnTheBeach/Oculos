import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

type Props = {
  /** Le mot dessiné par les caractères */
  mot: string;
};

const CHARS = "01<>/\\|[]{}+-=_:;.~^%$#@x*?!";
const DENSES = "@#%$&8WM0B";
const TEINTES = [18, 268, 216, 310, 168];

