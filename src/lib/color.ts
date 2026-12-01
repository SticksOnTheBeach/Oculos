/** Conversions de couleur pour afficher HEX / RGB / HSL / HSV / CMYK sur les cartes. */

export type Rgb = { r: number; g: number; b: number };

export function hexToRgb(hex: string): Rgb {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

const round = (v: number, d = 2) => v.toFixed(d);

export function colorCodes(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;

  let hue = 0;
  if (d !== 0) {
    if (max === rn) hue = ((gn - bn) / d) % 6;
    else if (max === gn) hue = (bn - rn) / d + 2;
    else hue = (rn - gn) / d + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }

  const l = (max + min) / 2;
  const sHsl = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const sHsv = max === 0 ? 0 : d / max;

  const k = 1 - max;
  const c = k === 1 ? 0 : (1 - rn - k) / (1 - k);
  const m = k === 1 ? 0 : (1 - gn - k) / (1 - k);
  const y = k === 1 ? 0 : (1 - bn - k) / (1 - k);

  return [
    `HEX: ${hex.toUpperCase()}`,
    `RGB: ${r},${g},${b}`,
    `HSL: ${round(hue / 360)},${round(sHsl)},${round(l)}`,
    `HSV: ${Math.round(hue)}°,${Math.round(sHsv * 100)}%,${Math.round(max * 100)}%`,
    `CMYK: ${round(c)},${round(m)},${round(y)},${round(k)}`,
  ];
}

/** true si la couleur est claire (→ texte foncé par-dessus) */
export function isLight(hex: string) {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}
