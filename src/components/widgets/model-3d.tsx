import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";
import { calculerCadrage } from "~/lib/model3d";

type Props = {
  /** Chemin du .glb dans /public (ex. "/models/drone-fpv.glb") */
  src: string;
  /** Teinte du halo froid, en composantes rgb séparées par des virgules */
  halo?: string;
  /** Teinte du cœur chaud */
  coeur?: string;
  /** Texte affiché pendant le téléchargement */
  attente?: string;
  /**
   * Filtrage au plus proche voisin sur les textures.
   *
   * Indispensable pour un modèle en pixel art — une construction Minecraft par
   * exemple : le filtrage linéaire par défaut lisse les textures 16×16 en
   * bouillie, et tout le cachet disparaît.
   */
  pixelise?: boolean;
  /** Décalage vertical du pivot (0,42 par défaut pour laisser la place au texte du drone ; 0 pour centrer). */
  decalageY?: number;
  /** Flou léger sur le canvas (activé par défaut hors mode pixelisé). */
  flou?: boolean;
  /** Taille normalisée de la plus grande dimension du modèle (défaut 1,75). */
  echelle?: number;
};

/**
 * Le drone FPV en 3D temps réel.
 *
 * Trois précautions, parce que le modèle est lourd (plusieurs Mo) :
 *  - `three` est importé dynamiquement DANS la tâche : il ne part ni dans le
 *    rendu serveur, ni dans le bundle initial du navigateur.
 *  - le .glb n'est téléchargé que lorsque la carte entre à l'écran.
 *  - la boucle de rendu se met en pause dès que la carte en sort, sinon le GPU
 *    tourne pour rien pendant toute la visite.
 */
export const Model3D = component$<Props>(
  ({
    src,
    halo = "106,53,242",
    coeur = "255,206,150",
    attente = "chargement du modèle…",
    pixelise = false,
    decalageY = 0.42,
    flou,
    echelle = 1.75,
  }) => {
    const avecFlou = flou ?? !pixelise;
    const host = useSignal<HTMLDivElement>();
    /**
     * Le message d'attente est retiré du DOM à la main plutôt que via un signal :
     * un re-rendu Qwik sur un composant qui possède un canvas WebGL risquerait de
     * recréer l'élément hôte, et donc de perdre le contexte graphique.
     */
    const hint = useSignal<HTMLParagraphElement>();

    // eslint-disable-next-line qwik/no-use-visible-task -- WebGL : navigateur uniquement
    useVisibleTask$(({ cleanup }) => {
      const el = host.value;
      if (!el) return;

      // Le nettoyage doit être posé tout de suite : le reste est asynchrone et
      // le composant peut disparaître avant la fin du chargement.
      let stop = false;
      let teardown: (() => void) | null = null;
      let repos = 0;
      let minuteur = 0;
      cleanup(() => {
        stop = true;
        if (repos) window.cancelIdleCallback?.(repos);
        if (minuteur) clearTimeout(minuteur);
        teardown?.();
      });

      // Même règle que le fond 3D : en mode « économiseur de données » ou sur
      // une connexion très lente, on ne télécharge pas 1,8 Mo pour un ornement.
      // L'aura CSS de la carte reste en place.
      const lien = (
        navigator as Navigator & {
          connection?: { saveData?: boolean; effectiveType?: string };
        }
      ).connection;
      if (lien?.saveData || /(^|-)2g$/.test(lien?.effectiveType ?? "")) return;

      const demarrer = () =>
        void (async () => {
          const THREE = await import("three");
          const { GLTFLoader } = await import(
            "three/examples/jsm/loaders/GLTFLoader.js"
          );
          const { RoomEnvironment } = await import(
            "three/examples/jsm/environments/RoomEnvironment.js"
          );
          if (stop) return;

          const reduce = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;

          const renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true, // fond transparent : le verre de la carte reste visible
            powerPreference: "high-performance",
          });
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.toneMapping = THREE.ACESFilmicToneMapping;
          renderer.toneMappingExposure = 1.15;
          renderer.domElement.setAttribute("aria-hidden", "true");
          renderer.domElement.style.cssText =
            "width:100%;height:100%;display:block";
          el.appendChild(renderer.domElement);

          const scene = new THREE.Scene();
          const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
          camera.position.set(0, 0, 3.5);

          // Éclairage d'ambiance pour le PBR, sans fichier HDR à télécharger :
          // RoomEnvironment construit une petite pièce et on la précalcule.
          const pmrem = new THREE.PMREMGenerator(renderer);
          const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
          scene.environment = envRT.texture;

          const key = new THREE.DirectionalLight(0xffffff, 2.4);
          key.position.set(3, 4, 2);
          const fill = new THREE.DirectionalLight(0xffc9a8, 0.9);
          fill.position.set(-3, 1, -2.5);
          scene.add(key, fill);

          /** Décalage vertical du modèle, en unités monde. */
          const BASE_Y = decalageY;

          const pivot = new THREE.Group();
          scene.add(pivot);

          // ── Taille du rendu ────────────────────────────────────────────
          const resize = () => {
            const w = el.clientWidth;
            const h = el.clientHeight;
            if (!w || !h) return;
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
          };
          const ro = new ResizeObserver(resize);
          ro.observe(el);
          resize();

          // ── Chargement du modèle ───────────────────────────────────────
          const loader = new GLTFLoader();
          let model: import("three").Group | null = null;

          loader.load(
            src,
            (gltf) => {
              if (stop) return;
              model = gltf.scene;

              // Recentrer et normaliser : on multiplie le centre par l'échelle
              // car Three.js applique `scale` avant `position` (`T * R * S`).
              const box = new THREE.Box3().setFromObject(model);
              const { scale, position } = calculerCadrage(
                box.min,
                box.max,
                echelle,
              );
              model.scale.setScalar(scale);
              model.position.set(position.x, position.y, position.z);

              if (pixelise) {
                model.traverse((o) => {
                  const mat = (o as import("three").Mesh).material;
                  for (const raw of Array.isArray(mat) ? mat : [mat]) {
                    const m = raw as
                      | (import("three").MeshStandardMaterial & {
                          transmission?: number;
                        })
                      | undefined;
                    if (!m) continue;

                    for (const tex of [m.map, m.emissiveMap]) {
                      if (!tex) continue;
                      tex.magFilter = THREE.NearestFilter;
                      tex.minFilter = THREE.NearestMipmapNearestFilter;
                      tex.needsUpdate = true;
                    }

                    // Les exports Minecraft posent `alphaMode: BLEND` sur les
                    // blocs découpés (trappes, lanternes, chaînes, fleurs…),
                    // ce qui casse le tri de profondeur à la rotation. Seule
                    // l'eau (`transmission > 0`) doit rester translucide.
                    if (
                      m.transparent &&
                      !(m.transmission && m.transmission > 0)
                    ) {
                      m.alphaTest = 0.5;
                      m.transparent = false;
                      m.depthWrite = true;
                      m.needsUpdate = true;
                    }
                  }
                });
              }

              pivot.add(model);
              pivot.rotation.x = 0.22;
              // Remonté : le bas de la carte est occupé par le titre et le texte.
              pivot.position.y = BASE_Y;
              hint.value?.remove();
              if (reduce) renderer.render(scene, camera);
            },
            undefined,
            () => {
              if (!stop && hint.value)
                hint.value.textContent = "modèle 3D indisponible";
            },
          );

          // ── Boucle ─────────────────────────────────────────────────────
          let raf = 0;
          let visible = true;
          let last = performance.now();

          const loop = (t: number) => {
            raf = requestAnimationFrame(loop);
            const dt = Math.min((t - last) / 1000, 0.1);
            last = t;
            if (!visible || !model) return;
            pivot.rotation.y += dt * 0.45;
            pivot.position.y = BASE_Y + Math.sin(t * 0.0016) * 0.05;
            renderer.render(scene, camera);
          };

          const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            last = performance.now(); // évite un saut d'animation au retour
          });
          io.observe(el);

          if (!reduce) raf = requestAnimationFrame(loop);

          // ── Libération mémoire ─────────────────────────────────────────
          teardown = () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            scene.traverse((o) => {
              const m = o as import("three").Mesh;
              m.geometry?.dispose();
              const mats = Array.isArray(m.material)
                ? m.material
                : [m.material];
              for (const mat of mats) {
                if (!mat) continue;
                for (const v of Object.values(mat)) {
                  if (v && (v as { isTexture?: boolean }).isTexture) {
                    (v as import("three").Texture).dispose();
                  }
                }
                mat.dispose();
              }
            });
            envRT.texture.dispose();
            pmrem.dispose();
            renderer.dispose();
            renderer.domElement.remove();
          };
        })();

      // La carte est souvent au-dessus de la ligne de flottaison sur un portable :
      // sans ce report, three.js partait AVANT le premier rendu (mesuré à 184 ms
      // contre 272 ms pour le FCP). On attend que le navigateur soit au repos.
      if (window.requestIdleCallback) {
        repos = window.requestIdleCallback(demarrer, { timeout: 3000 });
      } else {
        minuteur = window.setTimeout(demarrer, 900);
      }
    });

    return (
      <div class="absolute inset-0 overflow-hidden">
        {/* L'aura, en trois couches. Une seule nappe donne une tache plate :
          c'est la superposition d'un halo froid large, d'un cœur chaud serré
          et d'une ombre portée qui fait lire le drone comme un objet éclairé
          plutôt que comme une image collée sur le verre.

          Centrées par `inset-0 m-auto` et non par `-translate-1/2` : la
          translation entrerait en conflit avec celle de l'animation `drift`. */}
        <div
          aria-hidden="true"
          class="drift absolute inset-0 m-auto size-[26rem] rounded-full blur-[52px]"
          style={{
            background: `radial-gradient(circle, rgba(${halo},0.38), rgba(${halo},0.22) 42%, transparent 70%)`,
          }}
        />
        <div
          aria-hidden="true"
          class="absolute inset-0 m-auto size-[13rem] rounded-full blur-[38px]"
          style={{
            background: `radial-gradient(circle, rgba(${coeur},0.5), rgba(${coeur},0.26) 45%, transparent 72%)`,
          }}
        />
        {/* L'ombre de contact : sans elle le modèle flotte dans le vide. */}
        <div
          aria-hidden="true"
          class="absolute inset-x-16 bottom-12 h-10 rounded-[50%] bg-[radial-gradient(ellipse,rgba(16,26,46,0.32),transparent_72%)] blur-[18px]"
        />

        {/* Flou léger sur le modèle lui-même hors mode pixelisé : un modèle
          Minecraft doit garder ses arêtes 16×16 bien nettes. */}
        <div
          ref={host}
          class={["h-full w-full", avecFlou ? "blur-[1.5px]" : ""]}
        />

        <p
          ref={hint}
          class={[
            "text-ink/45 absolute inset-x-0 text-center font-mono text-[11px]",
            decalageY === 0 ? "bottom-5" : "bottom-28",
          ]}
        >
          {attente}
        </p>
      </div>
    );
  },
);
