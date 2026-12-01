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

/**
 * État physique d'un essaim de glyphes ASCII (façon `AsciiWord` / "MAEL"),
 * stocké en tableaux plats pour tourner à 60 i/s sans allocations par image.
 */
export type EssaimAscii = {
  cols: number;
  rows: number;
  cell: number;
  offX: Float32Array;
  offY: Float32Array;
  velX: Float32Array;
  velY: Float32Array;
  agil: Float32Array;
  phase: Float32Array;
  /** Dernière luminance connue (0 = hors silhouette F1) */
  lum: Float32Array;
};

export type CurseurEssaim = {
  actif: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
};

function aleaCell(i: number, canal: number): number {
  const v = Math.sin(i * 127.1 + canal * 311.7 + 74.3) * 43758.5453;
  return v - Math.floor(v);
}

export function creerEssaimAscii(
  cols: number,
  rows: number,
  cell: number,
): EssaimAscii {
  const n = cols * rows;
  const agil = new Float32Array(n);
  const phase = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    agil[i] = 0.78 + aleaCell(i, 11) * 0.48;
    phase[i] = aleaCell(i, 10) * Math.PI * 2;
  }
  return {
    cols,
    rows,
    cell,
    offX: new Float32Array(n),
    offY: new Float32Array(n),
    velX: new Float32Array(n),
    velY: new Float32Array(n),
    agil,
    phase,
    lum: new Float32Array(n),
  };
}

/**
 * Impulsion radiale façon clic sur "MAEL" : disperse les glyphes de la
 * silhouette 3D autour de `(cx, cy)` puis le rappel élastique les reforme.
 * Renvoie le nombre de glyphes effectivement touchés.
 */
export function impulsionClicEssaim(
  essaim: EssaimAscii,
  cx: number,
  cy: number,
  rayon = 240,
  force = 19,
): number {
  const { cols, rows, cell, offX, offY, velX, velY, agil, phase, lum } = essaim;
  let touches = 0;

  for (let r = 0; r < rows; r++) {
    const hy = r * cell + cell / 2;
    const rowOff = r * cols;
    for (let c = 0; c < cols; c++) {
      const idx = rowOff + c;
      if (lum[idx] <= 0.02) continue;

      const x = c * cell + cell / 2 + offX[idx];
      const y = hy + offY[idx];
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.hypot(dx, dy);
      if (dist >= rayon) continue;

      const f = (1 - dist / rayon) * force * agil[idx];
      if (dist > 0.01) {
        velX[idx] += (dx / dist) * f;
        velY[idx] += (dy / dist) * f;
      } else {
        const a = phase[idx];
        velX[idx] += Math.cos(a) * f;
        velY[idx] += Math.sin(a) * f;
      }
      touches++;
    }
  }

  return touches;
}

/**
 * Souffle radial depuis le centre `(cx, cy)` de la silhouette sur un coup de
 * basse du lecteur musique, identique au battement de "MAEL".
 */
export function impulsionBassesEssaim(
  essaim: EssaimAscii,
  cx: number,
  cy: number,
  force: number,
  volume01: number,
): void {
  const { cols, rows, cell, velX, velY, agil, lum } = essaim;
  const intensite = 0.2 + 1.3 * Math.min(1, Math.max(0, volume01));
  const SOUFFLE = 28;

  for (let r = 0; r < rows; r++) {
    const hy = r * cell + cell / 2;
    const rowOff = r * cols;
    for (let c = 0; c < cols; c++) {
      const idx = rowOff + c;
      if (lum[idx] <= 0.02) continue;

      const hx = c * cell + cell / 2;
      const dx = hx - cx;
      const dy = hy - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const f =
        force * SOUFFLE * intensite * agil[idx] * (0.6 + aleaCell(idx, 11) * 0.8);
      velX[idx] += (dx / dist) * f;
      velY[idx] += (dy / dist) * f * 0.72;
    }
  }
}

/**
 * Avance d'un pas la physique d'essaim (évitement + tourbillon autour du
 * curseur + rappel ressort-amortisseur vers chaque cellule).
 * Renvoie `true` tant qu'au moins un glyphe est encore en mouvement.
 */
export function stepEssaimAscii(
  essaim: EssaimAscii,
  dt: number,
  t: number,
  curseur: CurseurEssaim,
): boolean {
  const { cols, rows, cell, offX, offY, velX, velY, agil, phase, lum } = essaim;
  const RAYON = 108;
  const RAYON2 = RAYON * RAYON;
  const amort = Math.pow(0.84, dt);
  let actif = false;

  for (let r = 0; r < rows; r++) {
    const hy = r * cell + cell / 2;
    const rowOff = r * cols;
    for (let c = 0; c < cols; c++) {
      const idx = rowOff + c;
      const ox = offX[idx];
      const oy = offY[idx];
      let vx = velX[idx];
      let vy = velY[idx];
      const present = lum[idx] > 0.02;

      if (!present && ox === 0 && oy === 0 && vx === 0 && vy === 0) continue;

      const ag = agil[idx];
      const ph = phase[idx];
      const tx = curseur.actif && present ? Math.cos(t * 0.0038 + ph) * 1.8 : 0;
      const ty =
        curseur.actif && present ? Math.sin(t * 0.0046 + ph * 1.3) * 1.8 : 0;

      vx += (tx - ox) * 0.068 * ag * dt;
      vy += (ty - oy) * 0.068 * ag * dt;

      if (curseur.actif && present) {
        const hx = c * cell + cell / 2;
        const dx = hx + ox - curseur.x;
        const dy = hy + oy - curseur.y;
        const dist2 = dx * dx + dy * dy;
        if (dist2 < RAYON2 && dist2 > 0.01) {
          const dist = Math.sqrt(dist2);
          const f = 1 - dist / RAYON;
          const f2 = f * f;
          const nx = dx / dist;
          const ny = dy / dist;
          vx += (nx * 2.55 - ny * 1.15) * f2 * ag * dt;
          vy += (ny * 2.55 + nx * 1.15) * f2 * ag * dt;
          vx += curseur.vx * 0.2 * f * dt;
          vy += curseur.vy * 0.2 * f * dt;
        }
      }

      vx *= amort;
      vy *= amort;
      const nxOff = ox + vx * dt;
      const nyOff = oy + vy * dt;

      if (
        !curseur.actif &&
        Math.abs(nxOff) <= 0.18 &&
        Math.abs(nyOff) <= 0.18 &&
        Math.abs(vx) <= 0.08 &&
        Math.abs(vy) <= 0.08
      ) {
        offX[idx] = 0;
        offY[idx] = 0;
        velX[idx] = 0;
        velY[idx] = 0;
      } else {
        offX[idx] = nxOff;
        offY[idx] = nyOff;
        velX[idx] = vx;
        velY[idx] = vy;
        actif = true;
      }
    }
  }

  return actif;
}
