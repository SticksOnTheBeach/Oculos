/** Rampe ASCII triée du plus léger au plus dense pour restituer le relief 3D. */
export const RAMPE_ASCII = " .:-=+*#%@";

/**
 * Convertit un pixel RGB (0..255) en indice de luminance normalisé [0, 1]
 * puis en glyphe ASCII correspondant.
 */
export function luminancePixel(r: number, g: number, b: number): number {
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return Math.min(1, Math.max(0, lum));
}

export function glyphePourLuminance(lum: number): string {
  const clamped = Math.min(1, Math.max(0, lum));
  // On évite l'espace pur dès qu'un pixel appartient à la silhouette 3D
  const idx = Math.max(
    1,
    Math.min(
      RAMPE_ASCII.length - 1,
      Math.round(clamped * (RAMPE_ASCII.length - 1)),
    ),
  );
  return RAMPE_ASCII[idx];
}

/**
 * Index d'octet dans un buffer `gl.readPixels` (origine en bas à gauche) pour
 * une cellule `(col, row)` en coordonnées canvas 2D (origine en haut à gauche).
 */
export function indexPixelWebGL(
  col: number,
  row: number,
  cols: number,
  rows: number,
): number {
  const yGl = rows - 1 - row;
  return (yGl * cols + col) * 4;
}
