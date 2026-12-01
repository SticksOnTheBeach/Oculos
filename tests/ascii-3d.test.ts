import {
  glyphePourLuminance,
  indexPixelWebGL,
  luminancePixel,
  RAMPE_ASCII,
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

console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko === 0 ? 0 : 1);
