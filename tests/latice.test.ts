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

