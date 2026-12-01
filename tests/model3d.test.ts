import { calculerCadrage, type Vec3 } from "../src/lib/model3d";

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
const proche = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

/** Applique la transformation Three.js (`v * scale + position`) à un point. */
const transformer = (v: Vec3, scale: number, pos: Vec3): Vec3 => ({
  x: v.x * scale + pos.x,
  y: v.y * scale + pos.y,
  z: v.z * scale + pos.z,
});

// 1. Modèle déjà centré à l'origine (cas du drone / F1)
{
  const min = { x: -2, y: -1, z: -1 };
  const max = { x: 2, y: 1, z: 1 };
  const { scale, position } = calculerCadrage(min, max, 1.75);
  t("modèle centré : échelle correcte", proche(scale, 1.75 / 4));
  t(
    "modèle centré : position nulle",
    proche(position.x, 0) && proche(position.y, 0) && proche(position.z, 0),
  );
}

// 2. Temple japonais Minecraft (boîte réelle après rotation +90° X : y ∈ [1, 84])
{
  const min = { x: -22, y: 1, z: -26 };
  const max = { x: 21, y: 84, z: 27 };
  const { scale, position } = calculerCadrage(min, max, 1.75);
  const tMin = transformer(min, scale, position);
  const tMax = transformer(max, scale, position);
  const centreFinal = {
    x: (tMin.x + tMax.x) / 2,
    y: (tMin.y + tMax.y) / 2,
    z: (tMin.z + tMax.z) / 2,
  };
  const hauteurFinale = tMax.y - tMin.y;

  t(
    "temple hors origine : centre ramené en (0, 0, 0)",
    proche(centreFinal.x, 0) &&
      proche(centreFinal.y, 0) &&
      proche(centreFinal.z, 0),
  );
  t(
    "temple hors origine : plus grande dimension = 1,75",
    proche(hauteurFinale, 1.75),
  );
  t(
    "temple hors origine : ne dépasse pas la caméra (|y| < 1)",
    Math.abs(position.y) < 1,
  );
}

// 3. Boîte dégénérée (taille nulle) : ne doit pas produire NaN / Infinity
{
  const pt = { x: 5, y: -3, z: 2 };
  const { scale, position } = calculerCadrage(pt, pt, 1.75);
  t(
    "boîte nulle : valeurs finies",
    Number.isFinite(scale) &&
      Number.isFinite(position.x) &&
      Number.isFinite(position.y) &&
      Number.isFinite(position.z),
  );
}

console.log(`\n${ok} réussis, ${ko} échoués`);
process.exit(ko === 0 ? 0 : 1);
