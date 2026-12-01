/**
 * Moteur de Latice, porté depuis le code Java de la SAÉ
 * (LaticeSAE2/latice/src/main/java/latice/model).
 *
 * Les règles suivent `Referee.java` à la lettre :
 *  - premier coup obligatoirement sur la case centrale (4,4) ;
 *  - ensuite, au moins un voisin orthogonal occupé, et CHAQUE voisin occupé
 *    doit partager la couleur OU la forme ;
 *  - points : 4 voisins concordants → 4 pts, 3 → 2 pts, 2 → 1 pt, sinon 0 ;
 *    une case soleil ajoute 2 points.
 *
 * Aucune dépendance au rendu : ce fichier est testable tel quel.
 */

/** `COLOR.java`. REDGREEN est bien une seule couleur dans ton énumération. */
export const COULEURS = ["YELLOW", "NAVY", "MAGENTA", "REDGREEN", "TEAL"] as const;
/** `SHAPE.java` */
export const FORMES = ["FEATHER", "BIRD", "TURTLE", "FLOWER", "GECKO", "DOLPHIN"] as const;

export type Couleur = (typeof COULEURS)[number];
export type Forme = (typeof FORMES)[number];
export type Tuile = { couleur: Couleur; forme: Forme };
export type TypeCase = "SUN" | "MOON" | "NORMAL";

export const TAILLE = 9;

