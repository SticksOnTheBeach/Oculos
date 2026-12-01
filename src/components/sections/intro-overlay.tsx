import {
  component$,
  useSignal,
  useVisibleTask$,
  type QRL,
} from "@builder.io/qwik";
import { IntroMusicPlayer } from "~/components/sections/intro-music-player";
import {
  creerEssaimAscii,
  glyphePourLuminance,
  impulsionBassesEssaim,
  impulsionClicEssaim,
  indexPixelWebGL,
  luminancePixel,
  stepEssaimAscii,
  type CurseurEssaim,
  type EssaimAscii,
} from "~/lib/ascii-3d";
import { calculerCadrage } from "~/lib/model3d";
import { frappeBasses, volumeLecteur } from "~/lib/pulse-audio";

type Props = {
  /** `true` dès que l'utilisateur a cliqué sur la flèche : le rideau glisse vers la gauche. */
  glissement: boolean;
  /** Déclenché UNIQUEMENT au clic sur la flèche latérale. */
  onEntrer$: QRL<() => void>;
};

const FOND_CHARS = "01.:;~+-=x*<>|/\\[]{}#_";
const DENSES = "@#%$&8WM0B";
const SEUIL_FRAPPE = 0.03;
const REPOS_BATTEMENT = 170;

/**
 * Écran d'introduction monochrome :
 *  - fond noir pur (#000000), zéro lumière colorée ;
 *  - grille d'ASCII sombre sur tout l'écran ;
 *  - la F1 3D (/models/f1.glb) est rendue hors écran dans un petit tampon
 *    WebGL (cols × rows) puis convertie en temps réel en ASCII blanc pur ;
 *  - cliquer ou survoler la F1 déclenche la même animation d'essaim de drones
 *    ASCII que sur « MAEL » (explosion radiale, tourbillon au survol et
 *    pulsation sur les basses du lecteur musique iPhone en bas d'écran) ;
 *  - la flèche latérale à droite reste l'unique déclencheur du glissement vers
 *    le portfolio.
 */
export const IntroOverlay = component$<Props>(({ glissement, onEntrer$ }) => {
  const canvasRef = useSignal<HTMLCanvasElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- rendu WebGL hors écran + canvas 2D ASCII interactif
  useVisibleTask$(({ cleanup }) => {
    const el = canvasRef.value;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const CELL = 10;

    let stop = false;
    let raf = 0;
    let cols = 0;
    let rows = 0;
    let w = 0;
    let h = 0;
    let fondChars: string[] = [];
    let pixels: Uint8Array = new Uint8Array(0);
    let essaim: EssaimAscii = creerEssaimAscii(1, 1, CELL);
    let cxF1 = 0;
    let cyF1 = 0;
    let actifPhysique = false;
    let dernierBattement = 0;
    const curseur: CurseurEssaim = { actif: false, x: 0, y: 0, vx: 0, vy: 0 };

    let teardown3D: (() => void) | null = null;
    let rendre3D: ((t: number) => boolean) | null = null;
    let redim3D: ((c: number, r: number) => void) | null = null;

    const initialiserGrille = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      el.width = w * dpr;
      el.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `700 ${CELL}px "JetBrains Mono Variable", monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      cols = Math.max(24, Math.ceil(w / CELL));
      rows = Math.max(16, Math.ceil(h / CELL));
      fondChars = Array.from(
        { length: cols * rows },
        () => FOND_CHARS[(Math.random() * FOND_CHARS.length) | 0],
      );
      pixels = new Uint8Array(cols * rows * 4);
      essaim = creerEssaimAscii(cols, rows, CELL);
      cxF1 = w / 2;
      cyF1 = h / 2;
      redim3D?.(cols, rows);
    };

    /** Vérifie si `(x, y)` touche la silhouette active de la F1 (marge souple). */
    const estSurF1 = (x: number, y: number, rayonCells = 3): boolean => {
      const c0 = Math.floor(x / CELL);
      const r0 = Math.floor(y / CELL);
      const rMin = Math.max(0, r0 - rayonCells);
      const rMax = Math.min(rows - 1, r0 + rayonCells);
      const cMin = Math.max(0, c0 - rayonCells);
      const cMax = Math.min(cols - 1, c0 + rayonCells);
      for (let r = rMin; r <= rMax; r++) {
        const rowOff = r * cols;
        for (let c = cMin; c <= cMax; c++) {
          if (essaim.lum[rowOff + c] > 0.02) return true;
        }
      }
      return false;
    };

    /** Met à jour la carte de luminance de l'essaim depuis le tampon WebGL. */
    const synchroniserSilhouette = () => {
      let sx = 0;
      let sy = 0;
      let n = 0;
      const { lum, offX, offY } = essaim;

      for (let r = 0; r < rows; r++) {
        const y = r * CELL + CELL / 2;
        const rowOff = r * cols;
        for (let c = 0; c < cols; c++) {
          const idx = rowOff + c;
          const p = indexPixelWebGL(c, r, cols, rows);
          if (pixels[p + 3] > 20) {
            lum[idx] = Math.max(
              0.08,
              luminancePixel(pixels[p], pixels[p + 1], pixels[p + 2]),
            );
            sx += c * CELL + CELL / 2;
            sy += y;
            n++;
          } else if (Math.abs(offX[idx]) > 0.6 || Math.abs(offY[idx]) > 0.6) {
            // Un glyphe éjecté par un clic reste visible tant qu'il vole
            lum[idx] *= 0.94;
          } else {
            lum[idx] = 0;
          }
        }
      }

      if (n > 0) {
        cxF1 = sx / n;
        cyF1 = sy / n;
      }
    };

    const dessiner = () => {
      // Fond noir pur, zéro lumière
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);

      const { lum, offX, offY, velX, velY } = essaim;

      // Passe 1 : ASCII sombre partout (sauf sous les cellules fixes de la F1)
      ctx.fillStyle = "#1c1c20";
      for (let r = 0; r < rows; r++) {
        const y = r * CELL + CELL / 2;
        const rowOff = r * cols;
        for (let c = 0; c < cols; c++) {
          const idx = rowOff + c;
          if (
            lum[idx] > 0.02 &&
            Math.abs(offX[idx]) < 1.2 &&
            Math.abs(offY[idx]) < 1.2
          ) {
            continue;
          }
          ctx.fillText(fondChars[idx], c * CELL + CELL / 2, y);
        }
      }

      // Passe 2 : essaim ASCII blanc pur de la F1 (fixe ou en vol)
      for (let r = 0; r < rows; r++) {
        const hy = r * CELL + CELL / 2;
        const rowOff = r * cols;
        for (let c = 0; c < cols; c++) {
          const idx = rowOff + c;
          const l = lum[idx];
          if (l <= 0.02) continue;

          const ox = offX[idx];
          const oy = offY[idx];
          const depl = Math.hypot(ox, oy);
          const vitesse = Math.hypot(velX[idx], velY[idx]);
          const effort = Math.min(1, depl / 26 + vitesse / 5.5);

          const ch =
            effort > 0.22
              ? DENSES[(idx + ((vitesse * 3) | 0)) % DENSES.length]
              : glyphePourLuminance(l);
          const opacite = effort > 0.18 ? 1 : 0.45 + l * 0.55;
          ctx.fillStyle = `rgb(255 255 255 / ${opacite.toFixed(2)})`;
          ctx.fillText(ch, c * CELL + CELL / 2 + ox, hy + oy);
        }
      }
    };

    // Initialisation asynchrone de Three.js hors écran (aucun canvas WebGL affiché)
    void (async () => {
      const THREE = await import("three");
      const { GLTFLoader } = await import(
        "three/examples/jsm/loaders/GLTFLoader.js"
      );
      if (stop) return;

      const renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(1);
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 1.25, 4.9);
      camera.lookAt(0, -0.18, 0);

      // Éclairage studio strictement monochrome pour un relief ASCII blanc net
      const ambiante = new THREE.AmbientLight(0xffffff, 0.32);
      const cle = new THREE.DirectionalLight(0xffffff, 2.2);
      cle.position.set(4, 6, 4);
      const contre = new THREE.DirectionalLight(0xffffff, 1.4);
      contre.position.set(-4, 2, -4);
      const dessous = new THREE.DirectionalLight(0xffffff, 0.55);
      dessous.position.set(0, -3, 2);
      scene.add(ambiante, cle, contre, dessous);

      // Matériau argile claire : les carrosseries carbone noires de la F1
      // disparaîtraient sinon en luminance ASCII.
      const argile = new THREE.MeshStandardMaterial({
        color: 0xf4f4f4,
        roughness: 0.65,
        metalness: 0.1,
      });

      const pivot = new THREE.Group();
      const tangage = new THREE.Group();
      tangage.rotation.x = 0.24;
      pivot.add(tangage);
      scene.add(pivot);

      redim3D = (c: number, r: number) => {
        renderer.setSize(c, r, false);
        camera.aspect = c / r;
        camera.updateProjectionMatrix();
      };
      redim3D(cols, rows);

      let pret = false;
      const loader = new GLTFLoader();
      loader.load(
        "/models/f1.glb",
        (gltf) => {
          if (stop) return;
          const modele = gltf.scene;
          const box = new THREE.Box3().setFromObject(modele);
          const { scale, position } = calculerCadrage(box.min, box.max, 3.35);
          modele.scale.setScalar(scale);
          modele.position.set(position.x, position.y, position.z);
          modele.traverse((o) => {
            const mesh = o as import("three").Mesh;
            if (mesh.isMesh) mesh.material = argile;
          });
          tangage.add(modele);
          pret = true;
          if (reduce) {
            pivot.rotation.y = 0.65;
            if (rendre3D?.(0)) {
              synchroniserSilhouette();
              dessiner();
            }
          }
        },
        undefined,
        () => {
          /* modèle indisponible : on garde le fond ASCII sombre */
        },
      );

      const gl = renderer.getContext();
      rendre3D = (t: number) => {
        if (!pret) return false;
        if (!reduce) {
          pivot.rotation.y = 0.55 + t * 0.00038;
          pivot.position.y = Math.sin(t * 0.0012) * 0.06;
        }
        renderer.render(scene, camera);
        gl.readPixels(0, 0, cols, rows, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        return true;
      };

      teardown3D = () => {
        scene.traverse((o) => {
          const m = o as import("three").Mesh;
          m.geometry?.dispose();
        });
        argile.dispose();
        renderer.dispose();
      };
    })();

    const onPointerMove = (e: PointerEvent) => {
      if (reduce) return;
      const rect = el.getBoundingClientRect();
      const nx = e.clientX - rect.left;
      const ny = e.clientY - rect.top;
      const surF1 = estSurF1(nx, ny, 3);
      el.style.cursor = surF1 ? "crosshair" : "default";

      if (curseur.actif) {
        curseur.vx = Math.max(-28, Math.min(28, nx - curseur.x));
        curseur.vy = Math.max(-28, Math.min(28, ny - curseur.y));
      } else {
        curseur.vx = 0;
        curseur.vy = 0;
      }
      curseur.x = nx;
      curseur.y = ny;
      curseur.actif = surF1;
      if (surF1) actifPhysique = true;
    };

    const onPointerLeave = () => {
      curseur.actif = false;
      curseur.vx = 0;
      curseur.vy = 0;
      el.style.cursor = "default";
    };

    const onPointerDown = (e: PointerEvent) => {
      if (reduce) return;
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;
      if (!estSurF1(cx, cy, 4)) return;

      const rayon = Math.max(220, Math.min(w, h) * 0.4);
      if (impulsionClicEssaim(essaim, cx, cy, rayon, 20) > 0) {
        actifPhysique = true;
      }
    };

    let dernier3D = 0;
    let dernierFrame = 0;
    const boucle = (t: number) => {
      raf = requestAnimationFrame(boucle);

      // Sondage audio à chaque image pour les battements du lecteur iPhone
      const frappe = reduce ? 0 : frappeBasses();
      if (frappe > SEUIL_FRAPPE && t - dernierBattement > REPOS_BATTEMENT) {
        dernierBattement = t;
        impulsionBassesEssaim(essaim, cxF1, cyF1, frappe, volumeLecteur());
        actifPhysique = true;
      }

      const maj3D = t - dernier3D >= 33;
      if (maj3D) {
        dernier3D = t;
        const mut = Math.max(4, (fondChars.length * 0.008) | 0);
        for (let i = 0; i < mut; i++) {
          const k = (Math.random() * fondChars.length) | 0;
          fondChars[k] = FOND_CHARS[(Math.random() * FOND_CHARS.length) | 0];
        }
        if (rendre3D?.(t)) synchroniserSilhouette();
      }

      if (actifPhysique || curseur.actif) {
        const dt = Math.min(
          2.2,
          Math.max(0.4, (t - (dernierFrame || t)) / 16.67),
        );
        dernierFrame = t;
        actifPhysique = stepEssaimAscii(essaim, dt, t, curseur);
        curseur.vx *= 0.72;
        curseur.vy *= 0.72;
        dessiner();
        return;
      }

      dernierFrame = 0;
      if (maj3D) dessiner();
    };

    initialiserGrille();
    dessiner();
    if (!reduce) raf = requestAnimationFrame(boucle);

    window.addEventListener("resize", initialiserGrille);
    el.addEventListener("pointermove", onPointerMove, { passive: true });
    el.addEventListener("pointerleave", onPointerLeave);
    el.addEventListener("pointerdown", onPointerDown);

    cleanup(() => {
      stop = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", initialiserGrille);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
      el.removeEventListener("pointerdown", onPointerDown);
      teardown3D?.();
    });
  });

  return (
    <>
      {/* Rideau d'intro : fond noir pur + ASCII sombre partout + F1 ASCII blanc cliquable */}
      <div
        class={[
          "fixed inset-0 z-[40] overflow-hidden bg-black transition-transform duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          glissement
            ? "pointer-events-none -translate-x-full"
            : "pointer-events-auto translate-x-0",
        ]}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Formule 1 en ASCII blanc cliquable sur fond noir"
          class="absolute inset-0 h-full w-full"
        />
      </div>

      {/* Lecteur musique façon écran verrouillé iPhone */}
      <IntroMusicPlayer glissement={glissement} />

      {/* Flèche latérale monochrome à droite : SEUL déclencheur de l'entrée */}
      <div
        class={[
          "pointer-events-none fixed inset-y-0 right-0 z-[45] flex items-center pr-5 transition-[transform,opacity] duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:pr-10",
          glissement
            ? "-translate-x-[100vw] opacity-0"
            : "translate-x-0 opacity-100",
        ]}
      >
        <button
          type="button"
          aria-label="Entrer sur le portfolio"
          disabled={glissement}
          onClick$={onEntrer$}
          class="group pointer-events-auto relative flex size-14 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/80 text-white transition duration-300 hover:scale-110 hover:border-white hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:scale-95 motion-reduce:transition-none sm:size-16"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="size-6 transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none sm:size-7"
            aria-hidden="true"
          >
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
          </svg>
        </button>
      </div>
    </>
  );
});
