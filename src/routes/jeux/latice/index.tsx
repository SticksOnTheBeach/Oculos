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

const ASSETS = {
  menuBg: "/jeux/latice/menu_background.webp",
  parametres: "/jeux/latice/parametres.webp",
  deck: "/jeux/latice/deck.webp",
  musique: "/jeux/latice/music.mp3",
} as const;

/** Couleur de fond du cadre de chaque tuile (`TileView.getTileColor()`) */
const COULEUR_TUILE: Record<Couleur, string> = {
  YELLOW: "#ffd700",
  NAVY: "#000080",
  MAGENTA: "#ff00ff",
  REDGREEN: "#006400",
  TEAL: "#008080",
};

/** Palette des 4 couleurs joueur du tiroir `> Options joueur` (`PlayerMenu.java`) */
const COULEURS_JOUEUR = [
  { id: "red", nom: "Rouge", bord: "#ff5555", pastille: "#ff2222" },
  { id: "blue", nom: "Bleu", bord: "#55aaff", pastille: "#2266ff" },
  { id: "green", nom: "Vert", bord: "#55ff55", pastille: "#16a34a" },
  { id: "yellow", nom: "Jaune", bord: "#ffff55", pastille: "#facc15" },
] as const;

type Ecran = "menu" | "setup" | "game" | "win";

type DraftJoueur = {
  nom: string;
  couleur: string;
  ia: boolean;
  erreur: string;
  erreurOrange: boolean;
};

