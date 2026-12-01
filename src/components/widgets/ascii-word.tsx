import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";
import { frappeBasses, volumeLecteur } from "~/lib/pulse-audio";

type Props = {
  /** Le mot dessiné par les caractères */
  mot: string;
};

/**
 * Puissance du souffle sur les basses. C'est LE réglage à toucher : monter
 * pour une explosion plus large, descendre si le mot part en morceaux.
 * Pour repère, un clic sur la bande vaut environ 11.
 */
const SOUFFLE = 34;

/** Seuil de déclenchement du battement. Plus bas = réagit à plus de choses. */
const SEUIL_FRAPPE = 0.03;

/**
 * Temps mort entre deux battements, en millisecondes.
 *
 * Indispensable : l'impulsion s'AJOUTE à la vitesse des drones. Sans ce
 * verrou, un détecteur un peu permissif tirerait à chaque image et l'essaim
 * se disperserait sans jamais revenir — une explosion permanente, pas un
 * battement. 170 ms laisse passer jusqu'à ~350 battements par minute.
 */
const REPOS_BATTEMENT = 170;

const CHARS = "01<>/\\|[]{}+-=_:;.~^%$#@x*?!";
const DENSES = "@#%$&8WM0B";
const TEINTES = [18, 268, 216, 310, 168];

type Drone = {
  i: number;
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  agilite: number;
  teinte: number;
};

/**
 * Pseudo-aléatoire STABLE par cellule, à plusieurs canaux (`canal` décorrèle
 * les tirages : point de départ, retard, couleur…).
 *
 * Stable est le mot important. Un caractère qui retirerait sa position à
 * chaque image grésillerait sur place ; il faut qu'il garde son point de
 * départ et son glyphe pendant tout son vol pour qu'on lise un déplacement.
 */
const alea = (i: number, canal = 0) => {
  const v = Math.sin(i * 127.1 + canal * 311.7 + 74.3) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Panneau où les caractères se resserrent pour dessiner un mot.
 *
 * Le masque est obtenu en dessinant le texte sur un canvas hors écran puis en
 * lisant ses pixels : pas de police bitmap à maintenir, et le mot peut changer
 * sans toucher au code.
 *
 * La révélation se joue à l'entrée dans l'écran, façon spectacle de drones.
 * À `p = 0` tout est noir et en désordre : les caractères du mot sont dispersés
 * au hasard dans la bande, indiscernables du fond. Puis chacun rejoint sa case
 * en vol, avec son propre retard, pendant que le fond se vide et se décolore.
 *
 * C'est un DÉPLACEMENT, pas un fondu : un fondu laisse voir un mot fantôme qui
 * devient net, on y reconnaît tout de suite un calque d'opacité.
 */
export const AsciiWord = component$<Props>(({ mot }) => {
  const canvas = useSignal<HTMLCanvasElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- canvas : navigateur uniquement
  useVisibleTask$(({ cleanup }) => {
    const el = canvas.value;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const CELL = 9;
    let cols = 0;
    let rows = 0;
    let masque: Uint8Array = new Uint8Array(0);
    let drones: Drone[] = [];
    /** Centre de gravité du mot : origine du souffle sur les basses. */
    let cxMot = 0;
    let cyMot = 0;
    let raf = 0;
    let dernier = 0;
    let dernierFrame = 0;
    let dernierScintille = 0;
    /** Horodatage du départ ; 0 tant que le panneau n'est pas entré à l'écran */
    let depart = 0;
    const DUREE = 1100; // « assez rapidement »

    /** État du curseur pour le comportement d'essaim de drones */
    let survol = false;
    let mx = 0;
    let my = 0;
    let mvx = 0;
    let mvy = 0;
    let actifPhysique = false;
    /** Date du dernier battement, pour le temps mort. */
    let dernierBattement = 0;
    let isDark = document.documentElement.classList.contains("dark");

    /** true si la cellule tombe dans le tracé du mot */
    const construireMasque = () => {
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d");
      if (!o) return new Uint8Array(cols * rows);

      // On cherche la taille de police qui remplit la largeur disponible.
      // On part de la hauteur du masque : le dépasser ferait rogner les
      // lettres par le haut et le bas du canvas hors écran.
      let taille = rows;
      o.textAlign = "center";
      o.textBaseline = "middle";
      for (; taille > 4; taille--) {
        o.font = `900 ${taille}px "Archivo Variable", system-ui, sans-serif`;
        if (o.measureText(mot).width <= cols * 0.88) break;
      }
      o.clearRect(0, 0, cols, rows);
      o.fillStyle = "#fff";
      o.fillText(mot, cols / 2, rows / 2);

      const px = o.getImageData(0, 0, cols, rows).data;
      const m = new Uint8Array(cols * rows);
      for (let i = 0; i < m.length; i++) m[i] = px[i * 4 + 3] > 110 ? 1 : 0;
      return m;
    };

    const construireDrones = () => {
      const liste: Drone[] = [];
      for (let i = 0; i < masque.length; i++) {
        if (masque[i] !== 1) continue;
        const hx = (i % cols) * CELL + CELL / 2;
        const hy = Math.floor(i / cols) * CELL + CELL / 2;
        liste.push({
          i,
          hx,
          hy,
          x: hx,
          y: hy,
          vx: 0,
          vy: 0,
          phase: alea(i, 10) * Math.PI * 2,
          agilite: 0.78 + alea(i, 11) * 0.48,
          teinte: TEINTES[(alea(i, 8) * TEINTES.length) | 0],
        });
      }
      return liste;
    };

    /**
     * Physique d'essaim de drones :
     *  - évitement radial + tourbillon de souffle autour du curseur,
     *  - léger vol stationnaire (micro-oscillation) pendant le survol,
     *  - retour en formation par contrôleur ressort-amortisseur.
     * Renvoie `true` tant qu'au moins un drone est encore en mouvement.
     */
    const animerDrones = (t: number, dt: number): boolean => {
      const RAYON = 98;
      const RAYON2 = RAYON * RAYON;
      const amort = Math.pow(0.84, dt);
      let enMouvement = survol;

      for (let k = 0; k < drones.length; k++) {
        const d = drones[k];

        // Vol stationnaire organique tant que le curseur survole la bande
        const tx = survol ? d.hx + Math.cos(t * 0.0038 + d.phase) * 1.8 : d.hx;
        const ty = survol
          ? d.hy + Math.sin(t * 0.0046 + d.phase * 1.3) * 1.8
          : d.hy;

        // Rappel élastique vers la formation du mot
        d.vx += (tx - d.x) * 0.068 * d.agilite * dt;
        d.vy += (ty - d.y) * 0.068 * d.agilite * dt;

        // Évitement + sillage tourbillonnaire autour du curseur
        if (survol) {
          const dx = d.x - mx;
          const dy = d.y - my;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < RAYON2 && dist2 > 0.01) {
            const dist = Math.sqrt(dist2);
            const f = 1 - dist / RAYON;
            const f2 = f * f;
            const nx = dx / dist;
            const ny = dy / dist;

            // Répulsion anti-collision + composante tangentielle (souffle d'hélice)
            d.vx += (nx * 2.55 - ny * 1.15) * f2 * d.agilite * dt;
            d.vy += (ny * 2.55 + nx * 1.15) * f2 * d.agilite * dt;
            // Entraînement dans le sillage du déplacement de la souris
            d.vx += mvx * 0.2 * f * dt;
            d.vy += mvy * 0.2 * f * dt;
          }
        }

        d.vx *= amort;
        d.vy *= amort;
        d.x += d.vx * dt;
        d.y += d.vy * dt;

        if (
          !enMouvement &&
          (Math.abs(d.x - d.hx) > 0.18 ||
            Math.abs(d.y - d.hy) > 0.18 ||
            Math.abs(d.vx) > 0.08 ||
            Math.abs(d.vy) > 0.08)
        ) {
          enMouvement = true;
        }
      }

      mvx *= 0.72;
      mvy *= 0.72;

      if (!enMouvement) {
        for (let k = 0; k < drones.length; k++) {
          drones[k].x = drones[k].hx;
          drones[k].y = drones[k].hy;
          drones[k].vx = 0;
          drones[k].vy = 0;
        }
      }
      return enMouvement;
    };

    /**
     * @param p          avancement BRUT, 0 (désordre noir) → 1 (mot formé).
     *                   L'adoucissement se fait par caractère, pas ici : chacun
     *                   a son retard, sinon l'essaim se pose d'un seul bloc.
     * @param scintille  fait vaciller les caractères du fond, une fois posés
     */
    const dessiner = (p: number, scintille: boolean) => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const encre = isDark ? "238 243 251" : "16 26 46";
      const lumAccent = isDark ? "78% 66%" : "70% 45%";

      // 1. Fond de caractères épars
      for (let i = 0; i < masque.length; i++) {
        if (masque[i] === 1) continue;

        // Le fond se vide : de 100 % des cases au départ à 14 % à l'arrivée.
        if (alea(i, 1) < 0.86 * p) continue;
        if (scintille && Math.random() < 0.4) continue;

        const x = (i % cols) * CELL + CELL / 2;
        const y = Math.floor(i / cols) * CELL + CELL / 2;
        const ch = scintille
          ? CHARS[(Math.random() * CHARS.length) | 0]
          : CHARS[(alea(i, 6) * CHARS.length) | 0];

        ctx.fillStyle =
          p < alea(i, 2)
            ? `rgb(${encre} / ${0.3 + 0.3 * (1 - p)})`
            : `hsl(${TEINTES[(alea(i, 8) * TEINTES.length) | 0]} ${lumAccent} / ${0.14 + alea(i, 9) * 0.14})`;

        ctx.fillText(ch, x, y);
      }

      // 2. Essaim de drones formant le mot
      for (let k = 0; k < drones.length; k++) {
        const d = drones[k];
        let x = d.x;
        let y = d.y;

        if (p < 1) {
          // Vol d'entrée : départ au hasard dans la bande, arrivée sur la case.
          const retard = alea(d.i, 5) * 0.4;
          const q = Math.min(1, Math.max(0, (p - retard) / (1 - retard)));
          const e = 1 - Math.pow(1 - q, 3);
          const sx = alea(d.i, 3) * w;
          const sy = alea(d.i, 4) * h;
          x = sx + (d.hx - sx) * e;
          y = sy + (d.hy - sy) * e;
        }

        const dense = p > 0.5 + alea(d.i, 7) * 0.45;
        const jeu = dense ? DENSES : CHARS;
        const ch = scintille
          ? jeu[(Math.random() * jeu.length) | 0]
          : jeu[(alea(d.i, 6) * jeu.length) | 0];

        // LED de télémétrie : les drones en manœuvre s'illuminent brièvement
        const depl = p >= 1 ? Math.hypot(x - d.hx, y - d.hy) : 0;
        const vitesse = p >= 1 ? Math.hypot(d.vx, d.vy) : 0;
        const effort = Math.min(1, depl / 26 + vitesse / 5.5);

        if (effort > 0.18) {
          ctx.fillStyle = `hsl(${d.teinte} 88% ${isDark ? "65%" : "50%"} / ${Math.min(1, 0.72 + effort * 0.28)})`;
        } else {
          ctx.fillStyle = `rgb(${encre} / ${0.55 + 0.4 * p})`;
        }

        ctx.fillText(ch, x, y);
      }
    };

    const setup = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      el.width = w * dpr;
      el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `bold 8px "JetBrains Mono Variable", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      cols = Math.ceil(w / CELL);
      rows = Math.ceil(h / CELL);
      masque = construireMasque();
      drones = construireDrones();

      cxMot = 0;
      cyMot = 0;
      for (let k = 0; k < drones.length; k++) {
        cxMot += drones[k].hx;
        cyMot += drones[k].hy;
      }
      if (drones.length) {
        cxMot /= drones.length;
        cyMot /= drones.length;
      }
      dessiner(depart || reduce ? 1 : 0, false);
    };

    /**
     * Souffle radial depuis le centre du mot : le nom « explose » sur un coup
     * de grosse caisse, et le rappel élastique de `animerDrones` le remet en
     * formation tout seul. C'est ce va-et-vient qui fait le battement — il n'y
     * a pas de retour à coder.
     */
    const pulser = (force: number) => {
      // Le volume du lecteur pilote directement la violence du souffle : à
      // fond on dépasse largement l'impulsion d'un clic, tout en bas il ne
      // reste qu'un frémissement.
      const intensite = 0.2 + 1.3 * volumeLecteur();

      for (let k = 0; k < drones.length; k++) {
        const d = drones[k];
        const dx = d.hx - cxMot;
        const dy = d.hy - cyMot;
        const dist = Math.hypot(dx, dy) || 1;
        // Coefficient propre à chaque drone : sans lui on voit une homothétie
        // bien nette du mot, pas un essaim qui se disperse.
        const f =
          force * SOUFFLE * intensite * d.agilite * (0.6 + alea(d.i, 11) * 0.8);
        d.vx += (dx / dist) * f;
        // Deux fois moins en vertical : la bande est large et plate, une
        // poussée isotrope éjecterait les drones par le haut et par le bas.
        d.vy += (dy / dist) * f * 0.5;
      }
    };

    const boucle = (t: number) => {
      raf = requestAnimationFrame(boucle);
      if (!depart) return; // pas encore entré à l'écran : rien à animer

      const brut = Math.min(1, (t - depart) / DUREE);
      if (brut < 1) {
        if (t - dernier < 25) return; // ~40 images/s : le vol doit être fluide
        dernier = t;
        dessiner(brut, false);
        return;
      }

      // La frappe est sondée à CHAQUE image, y compris au repos où l'on ne
      // dessine qu'à 7 i/s : sinon l'attaque des basses passe entre deux
      // dessins et le battement saute une mesure sur deux.
      const frappe = reduce ? 0 : frappeBasses();
      if (frappe > SEUIL_FRAPPE && t - dernierBattement > REPOS_BATTEMENT) {
        dernierBattement = t;
        pulser(frappe);
        actifPhysique = true;
      }

      // Mode essaim actif (survol, battement ou retour en formation) : 60 i/s
      if (survol || actifPhysique) {
        const dt = Math.min(
          2.2,
          Math.max(0.4, (t - (dernierFrame || t)) / 16.67),
        );
        dernierFrame = t;
        actifPhysique = animerDrones(t, dt);
        const scintille = t - dernierScintille > 140;
        if (scintille) dernierScintille = t;
        dessiner(1, scintille);
        return;
      }

      dernierFrame = 0;
      if (t - dernier < 140) return; // ~7 images/s au repos
      dernier = t;
      dessiner(1, true);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (reduce) return;
      const rect = el.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      if (survol) {
        mvx = Math.max(-28, Math.min(28, nx - mx));
        mvy = Math.max(-28, Math.min(28, ny - my));
      } else {
        mvx = 0;
        mvy = 0;
      }
      mx = nx;
      my = ny;
      survol = true;
      actifPhysique = true;
      if (!depart) depart = performance.now() - DUREE;
    };

    const onPointerLeave = () => {
      survol = false;
      mvx = 0;
      mvy = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (reduce) return;
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      const RAYON = 165;
      for (let k = 0; k < drones.length; k++) {
        const d = drones[k];
        const dx = d.x - cx;
        const dy = d.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < RAYON && dist > 0.01) {
          const f = (1 - dist / RAYON) * 11 * d.agilite;
          d.vx += (dx / dist) * f;
          d.vy += (dy / dist) * f;
        }
      }
      actifPhysique = true;
    };

    const ro = new ResizeObserver(setup);
    ro.observe(el);

    // La révélation se rejoue à chaque fois que le panneau revient à l'écran.
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (!depart) depart = performance.now();
        } else {
          depart = 0;
          survol = false;
          actifPhysique = false;
          for (let k = 0; k < drones.length; k++) {
            drones[k].x = drones[k].hx;
            drones[k].y = drones[k].hy;
            drones[k].vx = 0;
            drones[k].vy = 0;
          }
          dessiner(0, false);
        }
      },
      { threshold: 0.25 },
    );

    setup();
    if (reduce) {
      dessiner(1, false);
    } else {
      io.observe(el);
      raf = requestAnimationFrame(boucle);
    }

    const onTheme = () => {
      isDark = document.documentElement.classList.contains("dark");
      dessiner(depart || reduce ? 1 : 0, false);
    };
    window.addEventListener("theme-change", onTheme);
    el.addEventListener("pointermove", onPointerMove, { passive: true });
    el.addEventListener("pointerleave", onPointerLeave);
    el.addEventListener("pointerdown", onPointerDown);

    cleanup(() => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("theme-change", onTheme);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
      el.removeEventListener("pointerdown", onPointerDown);
    });
  });

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={`Le mot ${mot} dessiné en caractères`}
      class="h-full w-full cursor-crosshair"
    />
  );
});
