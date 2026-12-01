import {
  component$,
  useSignal,
  useVisibleTask$,
  type Signal,
} from "@builder.io/qwik";
import { calculerCadrage } from "~/lib/model3d";

type Props = {
  /** Chemin du .glb dans /public (ex. "/models/f1.glb") */
  src: string;
  /** `true` pendant l'écran d'intro : la voiture passe au premier plan, nette et chargée sans délai. */
  enIntro?: Signal<boolean>;
};

/**
 * Voiture 3D en fond de page, qui tourne lentement dans une aura.
 *
 * C'est un décor permanent, pas une carte : il tourne pendant toute la visite.
 * D'où une série de garde-fous que le drone n'a pas besoin d'avoir :
 *  - rien sur mobile ni en pointeur grossier (deux contextes WebGL + le canvas
 *    ASCII + les flous de verre, c'est trop pour un téléphone) ;
 *  - 30 images/s suffisent pour une rotation lente, on économise la batterie ;
 *  - mise en pause dès que l'onglet passe en arrière-plan ;
 *  - densité de pixels plafonnée à 1.5 : c'est un fond flouté par les cartes,
 *    personne n'ira compter ses pixels.
 *
 * L'aura est un dégradé CSS derrière le canvas, pas un bloom WebGL : à
 * plein écran, un EffectComposer coûterait bien plus cher pour un rendu
 * guère différent une fois le tout vu à travers le verre dépoli.
 */
export const CarModel = component$<Props>(({ src, enIntro }) => {
  const host = useSignal<HTMLDivElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- WebGL : navigateur uniquement
  useVisibleTask$(({ cleanup }) => {
    const el = host.value;
    if (!el) return;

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

    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const tactile = window.matchMedia("(pointer: coarse)").matches;
    if (tactile && !enIntro?.value) return;

    // Connexion lente ou mode « économiseur de données » : on s'abstient tout
    // simplement. Le fond garde son aura en CSS, la scène 3D n'est qu'un
    // supplément — personne ne doit payer 7,8 Mo pour une décoration floutée.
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

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "low-power", // c'est un fond, pas le sujet principal
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.25;
        renderer.domElement.style.cssText =
          "width:100%;height:100%;display:block";
        el.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
        camera.position.set(0, 1.3, 5.4);
        camera.lookAt(0, 0, 0);

        const pmrem = new THREE.PMREMGenerator(renderer);
        const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = envRT.texture;

        // Trois lumières : une principale, un remplissage froid, et surtout un
        // contre-jour qui détache la silhouette — c'est lui qui fait l'aura.
        const key = new THREE.DirectionalLight(0xffffff, 2.2);
        key.position.set(4, 5, 3);
        const fill = new THREE.DirectionalLight(0x9fd0ff, 1.1);
        fill.position.set(-4, 1, 2);
        const rim = new THREE.DirectionalLight(0xff9ad5, 3.2);
        rim.position.set(0, 2, -5);
        // Deux ponctuelles placées DANS la voiture : elles n'éclairent qu'elle,
        // ce qui donne l'impression que la lumière s'en dégage plutôt que de
        // l'éclairer depuis l'extérieur. Portée courte pour ne pas délaver tout.
        const halo = new THREE.PointLight(0xffb066, 26, 5, 2);
        halo.position.set(0, -0.2, 1.1); // sous l'avant
        const halo2 = new THREE.PointLight(0xff5a1f, 14, 4, 2);
        halo2.position.set(0, 0.1, -1.2); // et à l'arrière
        scene.add(key, fill, rim, halo, halo2);

        const pivot = new THREE.Group();
        // Le tangage va sur un groupe INTERNE, pas sur le pivot : appliqué sur le
        // pivot il serait en espace monde, donc le nez plongerait d'un côté et
        // se relèverait une fois la voiture tournée d'un demi-tour.
        const tangage = new THREE.Group();
        tangage.rotation.x = 0.26; // nez vers le bas
        pivot.add(tangage);
        scene.add(pivot);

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

        let modele: import("three").Group | null = null;
        const loader = new GLTFLoader();
        loader.load(
          src,
          (gltf) => {
            if (stop) return;
            modele = gltf.scene;
            // On ne connaît ni l'échelle ni le centre de l'export : on normalise.
            const box = new THREE.Box3().setFromObject(modele);
            const { scale, position } = calculerCadrage(box.min, box.max, 3.3);
            modele.scale.setScalar(scale);
            modele.position.set(position.x, position.y, position.z);
            tangage.add(modele);
            if (reduce) renderer.render(scene, camera);
          },
          undefined,
          () => {
            /* modèle absent : le fond reste simplement l'aura */
          },
        );

        let raf = 0;
        let dernier = 0;
        const PAS = 1000 / 30; // 30 images/s : largement assez pour une rotation lente

        const boucle = (t: number) => {
          raf = requestAnimationFrame(boucle);
          if (document.hidden || !modele) return;
          if (t - dernier < PAS) return;
          dernier = t;
          pivot.rotation.y = t * 0.00014;
          pivot.position.y = Math.sin(t * 0.0005) * 0.08;
          renderer.render(scene, camera);
        };
        if (!reduce) raf = requestAnimationFrame(boucle);

        teardown = () => {
          cancelAnimationFrame(raf);
          ro.disconnect();
          scene.traverse((o) => {
            const m = o as import("three").Mesh;
            m.geometry?.dispose();
            const mats = Array.isArray(m.material) ? m.material : [m.material];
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

    // En mode intro la voiture est le sujet principal : on la charge tout de
    // suite. Sinon on attend que le navigateur soit au repos.
    if (enIntro?.value) {
      demarrer();
    } else if (window.requestIdleCallback) {
      repos = window.requestIdleCallback(demarrer, { timeout: 4000 });
    } else {
      minuteur = window.setTimeout(demarrer, 1200);
    }
  });

  const vedette = enIntro?.value ?? false;

  return (
    <div
      aria-hidden="true"
      class={[
        "pointer-events-none fixed inset-0 overflow-hidden",
        vedette ? "z-[41]" : "-z-[15]",
      ]}
    >
      {/* L'aura. Centrée par `inset-0 m-auto` et non par `-translate-1/2` :
          `drift` anime `transform`, il écraserait le centrage. */}
      <div class="drift absolute inset-0 m-auto size-[86rem] rounded-full bg-[radial-gradient(circle,rgba(255,90,31,0.62),rgba(226,61,196,0.4)_38%,transparent_68%)] blur-[80px]" />
      {/* Noyau lumineux, plus serré et plus vif que l'aura : c'est lui qui
          donne l'impression que la lumière sort de la voiture. */}
      <div class="absolute inset-0 m-auto size-[34rem] rounded-full bg-[radial-gradient(circle,rgba(255,200,120,0.55),rgba(255,90,31,0.3)_45%,transparent_70%)] blur-[60px]" />

      {/* Adoucie en intro pour se fondre dans le filtre, puis plus floutée en fond. */}
      <div
        ref={host}
        class={[
          "absolute inset-0 h-full w-full transition-[filter,opacity] duration-700 motion-reduce:transition-none",
          vedette ? "opacity-80 blur-[4px]" : "opacity-100 blur-[7px]",
        ]}
      />
    </div>
  );
});
