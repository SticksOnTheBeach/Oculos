/** Conversions de couleur pour afficher HEX / RGB / HSL / HSV / CMYK sur les cartes. */

export type Rgb = { r: number; g: number; b: number };

export function hexToRgb(hex: string): Rgb {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

const round = (v: number, d = 2) => v.toFixed(d);

