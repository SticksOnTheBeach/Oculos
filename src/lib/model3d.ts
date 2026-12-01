export type Vec3 = { x: number; y: number; z: number };

export type Cadrage = {
  /** Facteur d'échelle uniforme pour ramener la plus grande dimension à `echelle` */
  scale: number;
  /** Décalage à appliquer sur `model.position` APRÈS `model.scale` pour centrer en (0, 0, 0) */
  position: Vec3;
};

/**
 * Calcule l'échelle et le décalage nécessaires pour centrer un modèle 3D
 * dans la caméra, quelle que soit sa position d'export.
 *
 * Piège Three.js : la matrice locale d'un objet applique `scale` AVANT
 * `position` (`T * R * S`). Si on soustrait le centre sans le multiplier par
 * `scale`, un modèle exporté loin de l'origine (ex. le temple Minecraft centré
 * autour de y = 42,5 avec scale ≈ 0,02) se retrouve propulsé 42 unités hors
 * champ.
 */
export function calculerCadrage(
  min: Vec3,
  max: Vec3,
  echelle = 1.75,
): Cadrage {
  const sx = max.x - min.x;
  const sy = max.y - min.y;
  const sz = max.z - min.z;
  const maxDim = Math.max(sx, sy, sz) || 1;
  const scale = echelle / maxDim;

  const cx = (min.x + max.x) / 2;
  const cy = (min.y + max.y) / 2;
  const cz = (min.z + max.z) / 2;

  return {
    scale,
    position: {
      x: -cx * scale,
      y: -cy * scale,
      z: -cz * scale,
    },
  };
}
