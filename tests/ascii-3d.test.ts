import {
  creerEssaimAscii,
  glyphePourLuminance,
  impulsionBassesEssaim,
  impulsionClicEssaim,
  indexPixelWebGL,
  luminancePixel,
  RAMPE_ASCII,
  stepEssaimAscii,
} from "../src/lib/ascii-3d";

let ok = 0,
  ko = 0;
const t = (nom: string, cond: boolean) => {
  if (cond) {
    ok++;
  } else {
    ko++;
    console.log("  ÉCHEC :", nom);
  }
};

t("noir pur -> luminance 0", luminancePixel(0, 0, 0) === 0);
t("blanc pur -> luminance 1", luminancePixel(255, 255, 255) === 1);
t(
  "glyphe sombre jamais vide (reste dans la silhouette)",
  glyphePourLuminance(0) === RAMPE_ASCII[1],
);
t(
  "glyphe lumineux maximal = dernier caractère de la rampe",
  glyphePourLuminance(1) === RAMPE_ASCII[RAMPE_ASCII.length - 1],
);
t(
  "inversion Y WebGL : ligne 0 en haut -> dernière ligne du buffer",
  indexPixelWebGL(0, 0, 10, 5) === 4 * 10 * 4,
);
t(
  "inversion Y WebGL : dernière ligne en bas -> ligne 0 du buffer",
  indexPixelWebGL(3, 4, 10, 5) === 3 * 4,
);

// Physique d'essaim ASCII (façon "MAEL") : explosion au clic, basses et retour élastique
{
  const essaim = creerEssaimAscii(12, 8, 10);
  // Active une petite silhouette au centre
  for (let r = 2; r <= 5; r++) {
    for (let c = 4; c <= 7; c++) {
      essaim.lum[r * 12 + c] = 0.85;
    }
  }

  const touches = impulsionClicEssaim(essaim, 60, 40, 120, 18);
  t("clic sur la silhouette disperse les glyphes actifs", touches === 16);
  const idxDroite = 4 * 12 + 7;
  const idxGauche = 4 * 12 + 4;
  t(
    "impulsion radiale symétrique (gauche vers -X, droite vers +X)",
    essaim.velX[idxGauche] < -1 && essaim.velX[idxDroite] > 1,
  );

  // Vérifie que l'essaim revient proprement en formation
  let actif = true;
  let steps = 0;
  const repos = { actif: false, x: 0, y: 0, vx: 0, vy: 0 };
  while (actif && steps < 180) {
    actif = stepEssaimAscii(essaim, 1, steps * 16.67, repos);
    steps++;
  }
  t("l'essaim se reforme complètement après l'explosion", !actif);

  // Impulsion sur les basses
  impulsionBassesEssaim(essaim, 60, 40, 0.5, 0.8);
  t(
    "le souffle des basses projette les glyphes vers l'extérieur",
    essaim.velX[idxGauche] < 0 && essaim.velX[idxDroite] > 0,
  );
}

console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko === 0 ? 0 : 1);
