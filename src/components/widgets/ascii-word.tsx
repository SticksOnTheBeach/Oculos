import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

type Props = {
  /** Le mot dessiné par les caractères */
  mot: string;
};

const CHARS = "01<>/\\|[]{}+-=_:;.~^%$#@x*?!";
const DENSES = "@#%$&8WM0B";
const TEINTES = [18, 268, 216, 310, 168];

type Drone = {
  i: number;
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  agilite: number;
  teinte: number;
};

/**
 * Pseudo-aléatoire STABLE par cellule, à plusieurs canaux (`canal` décorrèle
 * les tirages : point de départ, retard, couleur…).
 *
 * Stable est le mot important. Un caractère qui retirerait sa position à
 * chaque image grésillerait sur place ; il faut qu'il garde son point de
 * départ et son glyphe pendant tout son vol pour qu'on lise un déplacement.
 */
const alea = (i: number, canal = 0) => {
  const v = Math.sin(i * 127.1 + canal * 311.7 + 74.3) * 43758.5453;
  return v - Math.floor(v);
};

