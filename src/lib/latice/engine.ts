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

/** Les 16 cases soleil de `Board.createGameBoard()`, plus la lune au centre. */
const SOLEILS: [number, number][] = [
  [0, 0], [1, 1], [2, 2], [0, 4], [0, 8], [1, 7], [2, 6], [4, 8],
  [8, 8], [7, 7], [6, 6], [8, 4], [8, 0], [7, 1], [6, 2], [4, 0],
];
const LUNE: [number, number] = [4, 4];

export const typeCase = (r: number, c: number): TypeCase => {
  if (r === LUNE[0] && c === LUNE[1]) return "MOON";
  return SOLEILS.some(([sr, sc]) => sr === r && sc === c) ? "SUN" : "NORMAL";
};

/** `TileView` construit le chemin avec la 1re lettre de la couleur. */
export const imageTuile = (t: Tuile) =>
  `/jeux/latice/${t.forme.toLowerCase()}_${t.couleur[0].toLowerCase()}.webp`;

export type Joueur = {
  nom: string;
  rack: Tuile[];
  deck: Tuile[];
  score: number;
  /** Couleur de bordure du rack choisie dans le menu (ex. #ff5555) */
  couleur: string;
  /** true pour l'adversaire contrôlé par l'ordinateur */
  ia: boolean;
};

export type ConfigJoueur = {
  nom: string;
  couleur?: string;
  ia?: boolean;
};

export const COULEUR_RACK_DEFAUT = "rgba(168,216,168,0.3)";

export type Partie = {
  /** 81 cases, index = row * 9 + col ; null si vide */
  plateau: (Tuile | null)[];
  joueurs: Joueur[];
  tourDe: number;
  /** Index du joueur ayant commencé la partie (pour compter les cycles complets) */
  premierJoueur: number;
  /** `Referee.havePlayed` : une seule action par tour, sauf achat */
  aJoue: boolean;
  /** `Referee.roundCount` */
  cycle: number;
  terminee: boolean;
  gagnants: string[];
  /** Dernier message à afficher au joueur */
  message: string;
};

const idx = (r: number, c: number) => r * TAILLE + c;
const dansLePlateau = (r: number, c: number) =>
  r >= 0 && r < TAILLE && c >= 0 && c < TAILLE;

/** `Position.getAdjacentPositions()` : haut, bas, gauche, droite. */
const voisins = (r: number, c: number): [number, number][] =>
  ([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]] as [number, number][]).filter(
    ([vr, vc]) => dansLePlateau(vr, vc),
  );

const memeTuile = (a: Tuile, b: Tuile) =>
  a.couleur === b.couleur && a.forme === b.forme;

/** `Tile.matches()` : même couleur OU même forme. */
export const concordent = (a: Tuile, b: Tuile) =>
  a.couleur === b.couleur || a.forme === b.forme;

export const plateauVide = (p: Partie) => p.plateau.every((c) => c === null);

/** `Referee.hasValidNeighbors()` */
function voisinsValides(p: Partie, r: number, c: number, t: Tuile): boolean {
  let auMoinsUn = false;
  for (const [vr, vc] of voisins(r, c)) {
    const occupant = p.plateau[idx(vr, vc)];
    if (!occupant) continue;
    auMoinsUn = true;
    // Un seul voisin discordant suffit à invalider le coup.
    if (occupant.couleur !== t.couleur && occupant.forme !== t.forme) return false;
  }
  return auMoinsUn;
}

/** `Referee.isValidMove()` */
export function coupValide(p: Partie, r: number, c: number, t: Tuile): boolean {
  if (plateauVide(p)) return r === LUNE[0] && c === LUNE[1];
  if (p.plateau[idx(r, c)] !== null) return false;
  return voisinsValides(p, r, c, t);
}

/** `Referee.countMatchingNeighbors()` */
function voisinsConcordants(p: Partie, r: number, c: number, t: Tuile): number {
  return voisins(r, c).filter(([vr, vc]) => {
    const o = p.plateau[idx(vr, vc)];
    return o != null && concordent(o, t);
  }).length;
}

/** `Referee.calculatePoints()` */
export function points(p: Partie, r: number, c: number, t: Tuile): number {
  const n = voisinsConcordants(p, r, c, t);
  let pts = n >= 4 ? 4 : n === 3 ? 2 : n === 2 ? 1 : 0;
  if (typeCase(r, c) === "SUN") pts += 2;
  return pts;
}

// ── Mise en place ──────────────────────────────────────────────────

/** `Game.createTiles()` : deux exemplaires de chaque combinaison, soit 60. */
function toutesLesTuiles(): Tuile[] {
  const t: Tuile[] = [];
  for (const couleur of COULEURS)
    for (const forme of FORMES) t.push({ couleur, forme }, { couleur, forme });
  return t;
}

function melanger<T>(xs: T[], alea: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** `Rack.addTileFromDeck()` : on complète jusqu'à 5. */
function recharger(j: Joueur) {
  while (j.rack.length < 5 && j.deck.length > 0) j.rack.push(j.deck.shift()!);
}

/**
 * Crée une partie pour 2 à 4 joueurs avec noms, couleurs et mode IA optionnel.
 * Reprend `Game.shareTilesDynamically()` : les 60 tuiles sont réparties
 * équitablement entre tous les joueurs (30 à 2, 20 à 3, 15 à 4).
 */
export function nouvellePartieConfig(
  configs: ConfigJoueur[],
  opts?: { alea?: () => number; premierAleatoire?: boolean },
): Partie {
  const alea = opts?.alea ?? Math.random;
  const liste = configs.slice(0, 4);
  const toutes = melanger(toutesLesTuiles(), alea);
  const parJoueur = Math.floor(toutes.length / liste.length);

  const joueurs: Joueur[] = liste.map((cfg, i) => ({
    nom: cfg.nom,
    rack: [],
    deck: toutes.slice(i * parJoueur, (i + 1) * parJoueur),
    score: 0,
    couleur: cfg.couleur ?? COULEUR_RACK_DEFAUT,
    ia: Boolean(cfg.ia),
  }));
  joueurs.forEach(recharger);

  const premierJoueur = opts?.premierAleatoire
    ? Math.floor(alea() * joueurs.length)
    : 0;

  return {
    plateau: Array(TAILLE * TAILLE).fill(null),
    joueurs,
    tourDe: premierJoueur,
    premierJoueur,
    aJoue: false,
    cycle: 1,
    terminee: false,
    gagnants: [],
    message: "Premier coup : posez une tuile sur la case centrale.",
  };
}

export function nouvellePartie(
  contreIA: boolean,
  alea: () => number = Math.random,
): Partie {
  return nouvellePartieConfig(
    [
      { nom: "Joueur 1", couleur: COULEUR_RACK_DEFAUT, ia: false },
      {
        nom: contreIA ? "Ordinateur" : "Joueur 2",
        couleur: COULEUR_RACK_DEFAUT,
        ia: contreIA,
      },
    ],
    { alea, premierAleatoire: false },
  );
}

// ── Déroulement d'un tour ──────────────────────────────────────────

/** `Referee.getWinner()` : le moins de tuiles restantes (rack + deck). */
function gagnants(p: Partie): string[] {
  const reste = p.joueurs.map((j) => j.rack.length + j.deck.length);
  const mini = Math.min(...reste);
  return p.joueurs.filter((_, i) => reste[i] === mini).map((j) => j.nom);
}

function terminer(p: Partie, raison: string) {
  p.terminee = true;
  p.gagnants = gagnants(p);
  p.message = raison;
}

/**
 * `GameController.playTile()` + `TileController.placeTile()`.
 * Renvoie les points marqués, ou null si le coup est refusé.
 */
export function poser(p: Partie, r: number, c: number, tuile: Tuile): number | null {
  if (p.terminee || p.aJoue) return null;
  const joueur = p.joueurs[p.tourDe];
  const i = joueur.rack.findIndex((t) => memeTuile(t, tuile));
  if (i === -1) return null;
  if (!coupValide(p, r, c, tuile)) return null;

  const gagnes = points(p, r, c, tuile);
  p.plateau[idx(r, c)] = tuile;
  joueur.rack.splice(i, 1);
  recharger(joueur);
  joueur.score += gagnes;
  p.aJoue = true;
  p.message =
    gagnes > 0 ? `${joueur.nom} marque ${gagnes} point${gagnes > 1 ? "s" : ""}.` : "";

  // `Referee.winingConditionEmpty()`
  if (joueur.rack.length === 0 && joueur.deck.length === 0) {
    terminer(p, `${joueur.nom} a posé toutes ses tuiles.`);
  }
  return gagnes;
}

/** `ExchangeRackAction.exchangeRack()` : coûte 2 points si on a déjà joué. */
export function echangerRack(p: Partie): boolean {
  if (p.terminee) return false;
  const joueur = p.joueurs[p.tourDe];
  if (p.aJoue) {
    if (joueur.score < 2) return false;
    joueur.score -= 2;
  }
  joueur.deck.push(...joueur.rack);
  joueur.rack = [];
  // Le deck est remélangé, sinon on retrouverait ses propres tuiles en tête.
  joueur.deck = melanger(joueur.deck, Math.random);
  recharger(joueur);
  p.aJoue = true;
  p.message = `${joueur.nom} a échangé son rack.`;
  return true;
}

/** `BuyExtraMoveAction.buyExtraMove()` : 2 points pour rejouer. */
export function acheterCoup(p: Partie): boolean {
  if (p.terminee || !p.aJoue) return false;
  const joueur = p.joueurs[p.tourDe];
  if (joueur.score < 2) return false;
  joueur.score -= 2;
  p.aJoue = false;
  p.message = `${joueur.nom} achète un coup supplémentaire (−2).`;
  return true;
}

/**
 * `GameController.passTurn()`.
 *
 * Écart assumé avec le Java : `roundCount` n'y est jamais incrémenté, donc la
 * condition de fin par cycles ne se déclenchait jamais et une partie pouvait
 * ne pas finir. On incrémente ici quand la main revient au premier joueur.
 */
export function finDeTour(p: Partie) {
  if (p.terminee) return;
  p.tourDe = (p.tourDe + 1) % p.joueurs.length;
  if (p.tourDe === p.premierJoueur) p.cycle += 1;

  // `Referee.winingConditionCycles()` : au-delà de 10 cycles.
  if (p.cycle > 10) {
    terminer(p, "Fin de la partie : 10 cycles joués.");
    return;
  }
  const joueur = p.joueurs[p.tourDe];
  recharger(joueur);
  p.aJoue = false;
  p.message = `Au tour de ${joueur.nom}.`;
}

// ── Adversaire ordinateur ──────────────────────────────────────────

export type Coup = { r: number; c: number; tuile: Tuile; pts: number };

/** Tous les coups légaux du joueur courant, les plus payants d'abord. */
export function coupsPossibles(p: Partie): Coup[] {
  const coups: Coup[] = [];
  const vus = new Set<string>();
  for (const tuile of p.joueurs[p.tourDe].rack) {
    // Le rack contient des doublons : inutile de les évaluer deux fois.
    const cle = `${tuile.couleur}/${tuile.forme}`;
    if (vus.has(cle)) continue;
    vus.add(cle);
    for (let r = 0; r < TAILLE; r++)
      for (let c = 0; c < TAILLE; c++)
        if (coupValide(p, r, c, tuile)) coups.push({ r, c, tuile, pts: points(p, r, c, tuile) });
  }
  return coups.sort((a, b) => b.pts - a.pts);
}

/**
 * IA volontairement simple : elle joue le coup le mieux payé, en départageant
 * au hasard pour ne pas rejouer deux fois la même partie. Si aucun coup n'est
 * possible, elle échange son rack ; sinon elle passe.
 */
export function coupIA(p: Partie): Coup | null {
  const coups = coupsPossibles(p);
  if (coups.length === 0) return null;
  const meilleur = coups[0].pts;
  const exaequo = coups.filter((c) => c.pts === meilleur);
  return exaequo[Math.floor(Math.random() * exaequo.length)];
}
