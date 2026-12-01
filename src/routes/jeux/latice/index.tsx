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

/**
 * Calcule la position et la rotation autour du plateau pour chaque joueur
 * selon `RackTransition.java` (bas = 0°, droite = 90°, haut = 180°, gauche = -90°).
 */
function positionRack(
  rel: number,
  total: number,
): {
  x: number;
  y: number;
  rot: number;
} {
  const BAS = 318;
  const HAUT = -318;
  const GAUCHE = -396;
  const DROITE = 396;

  if (total === 2) {
    return rel === 0 ? { x: 0, y: BAS, rot: 0 } : { x: 0, y: HAUT, rot: 180 };
  }
  if (total === 3) {
    if (rel === 0) return { x: 0, y: BAS, rot: 0 };
    if (rel === 1) return { x: DROITE, y: 0, rot: 90 };
    return { x: GAUCHE, y: 0, rot: -90 };
  }
  if (rel === 0) return { x: 0, y: BAS, rot: 0 };
  if (rel === 1) return { x: DROITE, y: 0, rot: 90 };
  if (rel === 2) return { x: 0, y: HAUT, rot: 180 };
  return { x: GAUCHE, y: 0, rot: -90 };
}

/**
 * Enchaîne les tours de l'IA en fonction de module (pas en QRL `$()`) pour
 * pouvoir s'appeler récursivement sans déclencher de TDZ côté optimiseur Qwik.
 */
function executerTourIA(
  etat: { p: Partie | null },
  ecran: Signal<Ecran>,
  sessionId: Signal<number>,
  sid: number,
) {
  const p = etat.p;
  if (!p || p.terminee || sessionId.value !== sid) return;
  if (!p.joueurs[p.tourDe]?.ia) return;

  window.setTimeout(() => {
    const jeu = etat.p;
    if (!jeu || jeu.terminee || sessionId.value !== sid) return;
    if (!jeu.joueurs[jeu.tourDe]?.ia) return;

    const c = coupIA(jeu);
    if (c) poser(jeu, c.r, c.c, c.tuile);
    else if (!jeu.aJoue) echangerRack(jeu);

    if (jeu.terminee) {
      ecran.value = "win";
      return;
    }

    window.setTimeout(() => {
      const jeu2 = etat.p;
      if (!jeu2 || jeu2.terminee || sessionId.value !== sid) return;
      finDeTour(jeu2);
      if (jeu2.terminee) {
        ecran.value = "win";
        return;
      }
      if (jeu2.joueurs[jeu2.tourDe]?.ia) {
        executerTourIA(etat, ecran, sessionId, sid);
      }
    }, 650);
  }, 750);
}

