export type Rect = {
  x: number;
  y: number;
  w: number;
  h: number;
};

export type Corps = {
  /** Position cible dans la grille (coordonnées locales) */
  homeX: number;
  homeY: number;
  w: number;
  h: number;
  /** Décalage courant par rapport à la case finale (0, 0 = en place) */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Inclinaison courante en degrés */
  rot: number;
  vRot: number;
  masse: number;
};

/** Pseudo-aléatoire déterministe par index pour un lancement reproductible. */
function alea(i: number, canal: number): number {
  const v = Math.sin((i + 1) * 91.7 + canal * 173.3 + 19.1) * 43758.5453;
  return v - Math.floor(v);
}

function smoothstep(x: number, a: number, b: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Initialise les corps physiques à partir des rectangles cibles des widgets.
 *
 * Tous les widgets tombent du haut (`y < 0`, `vy > 0`), échelonnés selon leur
 * rangée (`homeY`) : ceux du haut se posent les premiers, puis ceux du dessous
 * arrivent et se cognent à eux avant que chacun ne se cale dans sa case.
 *
 * Le départ est d'autant plus haut que la rangée est basse — sans ça, la
 * rangée du bas se poserait avant celle du haut et la chute se lirait à
 * l'envers.
 */
export function creerCorps(rects: Rect[]): Corps[] {
  const maxHomeY = rects.reduce((m, r) => Math.max(m, r.y), 1);

  return rects.map((r, i) => {
    const ratioRangee = r.y / Math.max(1, maxHomeY);
    const departY = -(420 + ratioRangee * 540 + alea(i, 1) * 70);
    const decalageX = (alea(i, 2) - 0.5) * 18;
    const vitesseY = 25 + ratioRangee * 17 + alea(i, 3) * 5;
    const vitesseX = (alea(i, 4) - 0.5) * 2.2;
    // Légère inclinaison, comme un objet qui bascule en tombant
    const rot = (alea(i, 5) - 0.5) * 7;
    const surface = Math.max(1, r.w * r.h);

    return {
      homeX: r.x,
      homeY: r.y,
      w: r.w,
      h: r.h,
      x: decalageX,
      y: departY,
      vx: vitesseX,
      vy: vitesseY,
      rot,
      vRot: (alea(i, 6) - 0.5) * 1.1,
      masse: Math.sqrt(surface) / 220,
    };
  });
}

/**
 * Résout une collision élastique AABB entre deux widgets qui se chevauchent.
 * Renvoie `true` si un choc a eu lieu.
 */
export function resoudreCollision(
  a: Corps,
  b: Corps,
  restitution = 0.65,
  marge = 4,
): boolean {
  const ax = a.homeX + a.x;
  const ay = a.homeY + a.y;
  const bx = b.homeX + b.x;
  const by = b.homeY + b.y;

  const overlapX =
    Math.min(ax + a.w + marge, bx + b.w + marge) - Math.max(ax, bx);
  const overlapY =
    Math.min(ay + a.h + marge, by + b.h + marge) - Math.max(ay, by);

  if (overlapX <= 0 || overlapY <= 0) return false;

  const invA = 1 / Math.max(0.25, a.masse);
  const invB = 1 / Math.max(0.25, b.masse);
  const invTotal = invA + invB;

  if (overlapX < overlapY) {
    const dir = ax + a.w / 2 < bx + b.w / 2 ? -1 : 1;
    const sep = overlapX * 0.56;
    a.x += dir * sep * (invA / invTotal);
    b.x -= dir * sep * (invB / invTotal);

    const rvx = a.vx - b.vx;
    const velNormal = rvx * dir;
    if (velNormal < 0) {
      const imp = (-(1 + restitution) * velNormal) / invTotal;
      a.vx += imp * invA * dir;
      b.vx -= imp * invB * dir;

      // Léger décrochage vertical + couple de rotation sur choc frontal horizontal
      const decalY = ay + a.h / 2 - (by + b.h / 2);
      const signeY = decalY >= 0 ? 1 : -1;
      const chasseY = Math.min(3.5, Math.abs(imp) * 0.08);
      a.vy += chasseY * invA * signeY;
      b.vy -= chasseY * invB * signeY;

      const couple = Math.max(-3.6, Math.min(3.6, imp * 0.16));
      a.vRot += couple * dir;
      b.vRot -= couple * dir;
    }
  } else {
    const dir = ay + a.h / 2 < by + b.h / 2 ? -1 : 1;
    const sep = overlapY * 0.54;
    a.y += dir * sep * (invA / invTotal);
    b.y -= dir * sep * (invB / invTotal);

    const rvy = a.vy - b.vy;
    const velNormal = rvy * dir;
    if (velNormal < 0) {
      const imp = (-(1 + restitution) * velNormal) / invTotal;
      a.vy += imp * invA * dir;
      b.vy -= imp * invB * dir;
      const offsetX = ax + a.w / 2 - (bx + b.w / 2);
      const signe = offsetX >= 0 ? 1 : -1;
      const couple = Math.max(-2.6, Math.min(2.6, Math.abs(imp) * 0.14));
      a.vRot += couple * signe;
      b.vRot -= couple * signe;
    }
  }

  return true;
}

/**
 * Avance la simulation d'un pas (`dt` en unités de frame 60 Hz, `elapsedMs`
 * temps écoulé depuis le départ).
 *  - 0 → 520 ms : chute accélérée depuis le haut, atterrissage sur la case
 *    (`y = 0`) avec rebond, et chocs entre widgets voisins ;
 *  - 460 → 1750 ms : aimantation progressive vers la case finale (0, 0, 0°).
 * Renvoie `true` tant que le système est encore en mouvement.
 */
export function stepGravite(
  corps: Corps[],
  dt: number,
  elapsedMs: number,
): boolean {
  const poidsSol = 1 - smoothstep(elapsedMs, 680, 1020);
  const aimant = smoothstep(elapsedMs, 580, 1120);
  const poidsChocs = 1 - smoothstep(elapsedMs, 860, 1340);

  // En vol (0 → 580 ms) : très peu de frottement pour garder la vitesse
  // d'impact et laisser les widgets rebondir franchement sur leur case.
  const kRessortX = 0.025 + aimant * 0.125;
  const kRessortY = aimant * 0.145;
  const amort = Math.pow(0.978 - aimant * 0.195, dt);
  const amortRot = Math.pow(0.88 - aimant * 0.11, dt);
  // Gravité vers le bas, coupée dès que l'aimant prend la main — sinon elle
  // lutterait contre le rappel et les widgets se caleraient trop bas.
  const g = 1.15 * (1 - aimant);

  for (let i = 0; i < corps.length; i++) {
    const c = corps[i];

    c.vx += -c.x * kRessortX * dt;
    c.vy += -c.y * kRessortY * dt + g * dt;
    c.vRot += -c.rot * (0.045 + aimant * 0.13) * dt;

    c.vx *= amort;
    c.vy *= amort;
    c.vRot *= amortRot;

    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot = Math.max(-11, Math.min(11, c.rot + c.vRot * dt));

    // Atterrissage : la case fait office de sol. Le widget est stoppé net puis
    // renvoyé vers le haut, pendant que ses voisins arrivent dessus.
    if (poidsSol > 0.08 && c.y > 0 && c.vy > 0) {
      const impact = Math.abs(c.vy);
      c.y = 0;
      c.vy = -impact * (0.58 * poidsSol);
      c.vRot += (i % 2 === 0 ? -1 : 1) * Math.min(3.2, impact * 0.14);
    }
  }

  // 2 passes de résolution pour propager proprement le carambolage en chaîne
  if (poidsChocs > 0.05) {
    const rest = 0.72 * poidsChocs;
    for (let passe = 0; passe < 2; passe++) {
      for (let i = 0; i < corps.length; i++) {
        for (let j = i + 1; j < corps.length; j++) {
          resoudreCollision(corps[i], corps[j], rest);
        }
      }
      // Maintien du sol si un choc venu du dessus renfonce une carte posée
      if (poidsSol > 0.08) {
        for (let i = 0; i < corps.length; i++) {
          const c = corps[i];
          if (c.y > 0) {
            c.y = 0;
            if (c.vy > 0) c.vy = -c.vy * (0.52 * poidsSol);
          }
        }
      }
    }
  }

  if (elapsedMs > 2050) return false;

  for (let i = 0; i < corps.length; i++) {
    const c = corps[i];
    if (
      Math.abs(c.x) > 0.35 ||
      Math.abs(c.y) > 0.35 ||
      Math.abs(c.rot) > 0.12 ||
      Math.abs(c.vx) > 0.12 ||
      Math.abs(c.vy) > 0.12
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Anime les enfants directs visibles de la grille Bento (`gridEl`) avec la
 * physique de gravité + chocs puis retire tous les styles inline une fois
 * chaque widget calé dans sa case.
 */
export function lancerGraviteHub(gridEl: HTMLElement): () => void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return () => {};
  }

  const gridRect = gridEl.getBoundingClientRect();
  const seuilBas = window.innerHeight * 1.45;
  const elements: HTMLElement[] = [];
  const rects: Rect[] = [];

  for (const child of Array.from(gridEl.children)) {
    if (!(child instanceof HTMLElement)) continue;
    const r = child.getBoundingClientRect();
    const localY = r.top - gridRect.top;
    // On n'anime que les widgets dans et juste sous le premier écran
    if (localY > seuilBas || !r.width || !r.height) continue;
    elements.push(child);
    rects.push({
      x: r.left - gridRect.left,
      y: localY,
      w: r.width,
      h: r.height,
    });
  }

  if (elements.length === 0) return () => {};

  const corps = creerCorps(rects);
  for (let i = 0; i < elements.length; i++) {
    elements[i].style.willChange = "transform";
    const c = corps[i];
    elements[i].style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0) rotate(${c.rot.toFixed(2)}deg)`;
  }

  let raf = 0;
  let fini = false;
  const debut = performance.now();
  let precedent = debut;

  const nettoyer = () => {
    if (fini) return;
    fini = true;
    cancelAnimationFrame(raf);
    for (const el of elements) {
      el.style.transform = "";
      el.style.willChange = "";
    }
  };

  const boucle = (t: number) => {
    if (fini) return;
    const dt = Math.min(2.2, Math.max(0.4, (t - precedent) / 16.67));
    precedent = t;
    const elapsed = t - debut;

    const actif = stepGravite(corps, dt, elapsed);
    if (!actif) {
      nettoyer();
      return;
    }

    for (let i = 0; i < elements.length; i++) {
      const c = corps[i];
      elements[i].style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0) rotate(${c.rot.toFixed(2)}deg)`;
    }

    raf = requestAnimationFrame(boucle);
  };

  raf = requestAnimationFrame(boucle);
  return nettoyer;
}
