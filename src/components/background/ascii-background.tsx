import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

const CHARS = "01<>/\\|[]{}+-=_:;.~^%$#@x*?!";
const CELL = 16;

/** Les caractères empruntent les teintes des accents du site. */
const HUES = [18, 268, 216, 310, 168, 42];

