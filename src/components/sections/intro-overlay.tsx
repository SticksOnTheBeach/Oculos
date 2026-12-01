import {
  component$,
  useSignal,
  useVisibleTask$,
  type QRL,
} from "@builder.io/qwik";
import {
  glyphePourLuminance,
  indexPixelWebGL,
  luminancePixel,
} from "~/lib/ascii-3d";
import { calculerCadrage } from "~/lib/model3d";

type Props = {
  /** `true` dès que l'utilisateur a cliqué sur la flèche : le rideau glisse vers la gauche. */
  glissement: boolean;
  /** Déclenché UNIQUEMENT au clic sur la flèche latérale. */
  onEntrer$: QRL<() => void>;
};

const FOND_CHARS = "01.:;~+-=x*<>|/\\[]{}#_";

/**
 * Écran d'introduction monochrome :
 *  - fond noir pur (#000000), zéro lumière colorée ;
 *  - grille d'ASCII sombre sur tout l'écran ;
 *  - la F1 3D (/models/f1.glb) est rendue hors écran dans un petit tampon
 *    WebGL (cols × rows) puis convertie en temps réel en ASCII blanc pur ;
 *  - la flèche latérale à droite est l'unique déclencheur du glissement vers
 *    le portfolio.
 */
export const IntroOverlay = component$<Props>(({ glissement, onEntrer$ }) => {
  const canvasRef = useSignal<HTMLCanvasElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- rendu WebGL hors écran + canvas 2D ASCII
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
      redim3D?.(cols, rows);
    };

    const dessiner = (a3D: boolean) => {
      // Fond noir pur, zéro lumière
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);

      // 1. ASCII noir / anthracite sur toute la surface (hors silhouette F1)
      // 2. ASCII blanc pur exactement à l'emplacement 3D de la F1
      for (let r = 0; r < rows; r++) {
        const y = r * CELL + CELL / 2;
        for (let c = 0; c < cols; c++) {
          const idxCell = r * cols + c;
          const x = c * CELL + CELL / 2;

          if (a3D) {
            const p = indexPixelWebGL(c, r, cols, rows);
            const alpha = pixels[p + 3];
            if (alpha > 20) {
              const lum = luminancePixel(
                pixels[p],
                pixels[p + 1],
                pixels[p + 2],
              );
              const ch = glyphePourLuminance(lum);
              const opacite = 0.45 + lum * 0.55;
              ctx.fillStyle = `rgb(255 255 255 / ${opacite.toFixed(2)})`;
              ctx.fillText(ch, x, y);
              continue;
            }
          }

          // Hors F1 : ASCII sombre très discret sur fond noir pur
          ctx.fillStyle = "#1c1c20";
          ctx.fillText(fondChars[idxCell], x, y);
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
      camera.lookAt(0, 0, 0);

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
            if (rendre3D?.(0)) dessiner(true);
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

    let dernier = 0;
    const boucle = (t: number) => {
      raf = requestAnimationFrame(boucle);
      if (t - dernier < 33) return; // ~30 images/s fluides
      dernier = t;

      // Léger renouvellement d'une poignée de glyphes du fond sombre
      const mut = Math.max(4, (fondChars.length * 0.008) | 0);
      for (let i = 0; i < mut; i++) {
        const k = (Math.random() * fondChars.length) | 0;
        fondChars[k] = FOND_CHARS[(Math.random() * FOND_CHARS.length) | 0];
      }

      const a3D = rendre3D?.(t) ?? false;
      dessiner(a3D);
    };

    initialiserGrille();
    dessiner(false);
    if (!reduce) raf = requestAnimationFrame(boucle);

    window.addEventListener("resize", initialiserGrille);
    cleanup(() => {
      stop = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", initialiserGrille);
      teardown3D?.();
    });
  });

  return (
    <>
      {/* Rideau d'intro : fond noir pur + ASCII sombre partout + F1 en ASCII blanc */}
      <div
        aria-hidden="true"
        class={[
          "pointer-events-none fixed inset-0 z-[40] overflow-hidden bg-black transition-transform duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          glissement ? "-translate-x-full" : "translate-x-0",
        ]}
      >
        <canvas ref={canvasRef} class="absolute inset-0 h-full w-full" />
      </div>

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
