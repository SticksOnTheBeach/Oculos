import {
  nouvellePartie, poser, coupValide, points, typeCase, finDeTour,
  echangerRack, acheterCoup, coupsPossibles, coupIA, TAILLE,
  type Partie, type Tuile,
} from "../src/lib/latice/engine";

let ok = 0, ko = 0;
const t = (nom: string, cond: boolean) => {
  if (cond) { ok++; } else { ko++; console.log("  ÉCHEC :", nom); }
};

// Plateau
t("lune au centre", typeCase(4, 4) === "MOON");
t("soleil en 0,0", typeCase(0, 0) === "SUN");
t("soleil en 1,1", typeCase(1, 1) === "SUN");
t("normal en 3,3", typeCase(3, 3) === "NORMAL");
t("16 soleils", (() => { let n = 0; for (let r=0;r<9;r++) for (let c=0;c<9;c++) if (typeCase(r,c)==="SUN") n++; return n; })() === 16);

// Distribution
const p = nouvellePartie(false);
t("60 tuiles réparties", p.joueurs[0].deck.length + p.joueurs[0].rack.length
                        + p.joueurs[1].deck.length + p.joueurs[1].rack.length === 60);
t("rack de 5", p.joueurs[0].rack.length === 5 && p.joueurs[1].rack.length === 5);
t("plateau vide", p.plateau.every(c => c === null));

// Premier coup : uniquement au centre
const t0 = p.joueurs[0].rack[0];
t("1er coup hors centre refusé", !coupValide(p, 0, 0, t0));
t("1er coup au centre accepté", coupValide(p, 4, 4, t0));
t("pose hors centre renvoie null", poser(p, 3, 3, t0) === null);
t("pose au centre accepte", poser(p, 4, 4, t0) !== null);

// Adjacence + correspondance
const jaune: Tuile = { couleur: "YELLOW", forme: "BIRD" };
const q = nouvellePartie(false);
q.joueurs[0].rack = [jaune];
poser(q, 4, 4, jaune);
q.aJoue = false;
const memeCouleur: Tuile = { couleur: "YELLOW", forme: "GECKO" };
const memeForme: Tuile   = { couleur: "TEAL",   forme: "BIRD"  };
const rien: Tuile        = { couleur: "TEAL",   forme: "GECKO" };
t("voisin même couleur OK", coupValide(q, 4, 5, memeCouleur));
t("voisin même forme OK",   coupValide(q, 4, 5, memeForme));
t("voisin discordant refusé", !coupValide(q, 4, 5, rien));
t("case isolée refusée", !coupValide(q, 0, 0, memeCouleur));
t("case occupée refusée", !coupValide(q, 4, 4, memeCouleur));

// Un seul voisin discordant invalide tout le coup
const r2 = nouvellePartie(false);
r2.plateau[4*9+4] = jaune;                                    // YELLOW BIRD
r2.plateau[4*9+5] = { couleur: "MAGENTA", forme: "BIRD" };    // partage la forme
// en 3,5 : voisin bas = MAGENTA/BIRD. Une tuile YELLOW/GECKO ne concorde pas.
t("un voisin discordant suffit à refuser", !coupValide(r2, 3, 5, { couleur: "YELLOW", forme: "GECKO" }));

// Points
const s = nouvellePartie(false);
s.plateau[4*9+4] = jaune;
t("1 voisin concordant = 0 pt", points(s, 4, 5, memeForme) === 0);
s.plateau[3*9+5] = jaune; s.plateau[5*9+5] = jaune;
t("3 voisins concordants = 2 pts", points(s, 4, 5, jaune) === 2);
s.plateau[4*9+6] = jaune;
t("4 voisins concordants = 4 pts", points(s, 4, 5, jaune) === 4);
// case soleil : +2
const u = nouvellePartie(false);
u.plateau[1*9+0] = jaune;   // voisin de (0,0) qui est un soleil
t("soleil ajoute 2 pts", points(u, 0, 0, jaune) === 2);

// Achat de coup et échange
const v = nouvellePartie(false);
const tv = v.joueurs[0].rack[0];
poser(v, 4, 4, tv);
v.joueurs[0].score = 5;
t("achat de coup rejoue", acheterCoup(v) === true && v.aJoue === false);
t("score débité de 2", v.joueurs[0].score === 3);
v.joueurs[0].score = 1;
v.aJoue = true;
t("achat refusé sans points", acheterCoup(v) === false);

// Fin par cycles
const w = nouvellePartie(false);
w.cycle = 10;
w.tourDe = 1;
finDeTour(w);
t("fin après 10 cycles", w.terminee === true);

// IA — rack imposé pour que le test soit déterministe
const x = nouvellePartie(true);
x.joueurs[0].rack = [jaune];                       // YELLOW / BIRD au centre
poser(x, 4, 4, jaune);
finDeTour(x);
x.joueurs[1].rack = [{ couleur: "YELLOW", forme: "GECKO" }];   // concorde par la couleur
const coup = coupIA(x);
t("l'IA trouve un coup", coup !== null);
t("le coup de l'IA est légal", coup !== null && coupValide(x, coup.r, coup.c, coup.tuile));

// Cas réel : aucune tuile du rack ne concorde -> l'IA doit renoncer
const z = nouvellePartie(true);
z.joueurs[0].rack = [jaune];
poser(z, 4, 4, jaune);
finDeTour(z);
z.joueurs[1].rack = [{ couleur: "TEAL", forme: "GECKO" }];     // ni couleur ni forme
t("sans coup jouable, l'IA renonce", coupIA(z) === null);
t("et l'échange de rack reste possible", echangerRack(z) === true);

// Partie complète IA contre IA : elle doit se terminer
const y = nouvellePartie(true);
y.joueurs[0].ia = true;
let tours = 0;
while (!y.terminee && tours < 500) {
  const c = coupIA(y);
  if (c) poser(y, c.r, c.c, c.tuile);
  else if (!y.aJoue) echangerRack(y);
  finDeTour(y);
  tours++;
}
t("une partie IA vs IA se termine", y.terminee === true);
t("des tuiles ont été posées", y.plateau.filter(c => c !== null).length > 5);
console.log(`\n${ok} réussis, ${ko} échoués — ${y.plateau.filter(c=>c!==null).length} tuiles posées en ${tours} tours`);
process.exit(ko === 0 ? 0 : 1);
