import {
  nouvellePartie, poser, coupValide, points, typeCase, finDeTour,
  echangerRack, acheterCoup, coupsPossibles, coupIA, TAILLE,
  type Partie, type Tuile,
} from "../src/lib/latice/engine";

let ok = 0, ko = 0;
const t = (nom: string, cond: boolean) => {
  if (cond) { ok++; } else { ko++; console.log("  ÉCHEC :", nom); }
};

