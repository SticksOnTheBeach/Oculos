import {
  component$,
  useSignal,
  useVisibleTask$,
  type QRL,
} from "@builder.io/qwik";

type Props = {
  /** `true` pendant le glissement vers le hub : la barre monte avec l'intro. */
  glissement: boolean;
  /** Déclenché au glisser vers le haut ou au clic sur la barre. */
  onEntrer$: QRL<() => void>;
};

const SEUIL_GLISSER = 56;

/**
 * Barre de déverrouillage moderne façon iPhone / iPad (Home Indicator) :
 * fine pilule blanche tout en bas de l'écran, avec zone de saisie généreuse.
 * On peut soit la glisser vers le haut (suivi GPU immédiat + retour ressort si
 * relâchée trop tôt), soit simplement cliquer / appuyer sur Entrée ou ↑.
 */
export const IntroUnlockBar = component$<Props>(({ glissement, onEntrer$ }) => {
  const zoneRef = useSignal<HTMLDivElement>();
  const piluleRef = useSignal<HTMLSpanElement>();
  const texteRef = useSignal<HTMLSpanElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- suivi pointeur natif synchrone 60-120 i/s
  useVisibleTask$(({ cleanup }) => {
    const zone = zoneRef.value;
    const pilule = piluleRef.value;
    const texte = texteRef.value;
    if (!zone || !pilule) return;

    let actif = false;
    let declenche = false;
    let startY = 0;
    let startT = 0;
    let maxDy = 0;

    const reinitialiser = () => {
      pilule.style.transition = "transform 280ms cubic-bezier(0.22,1,0.36,1)";
      pilule.style.transform = "";
      if (texte) {
        texte.style.transition =
          "opacity 220ms ease-out, transform 220ms ease-out";
        texte.style.opacity = "";
        texte.style.transform = "";
      }
    };

    const onDown = (e: PointerEvent) => {
      if (declenche) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      actif = true;
      startY = e.clientY;
      startT = performance.now();
      maxDy = 0;
      try {
        zone.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      pilule.style.transition = "none";
      pilule.style.transform = "scaleX(1.06)";
      if (texte) texte.style.transition = "none";
    };

    const onMove = (e: PointerEvent) => {
      if (!actif || declenche) return;
      const rawDy = startY - e.clientY;
      const dy = Math.max(0, rawDy);
      if (dy > maxDy) maxDy = dy;

      const prog = Math.min(1, dy / SEUIL_GLISSER);
      // Résistance douce façon iOS si l'on tire haut
      const lift =
        dy <= SEUIL_GLISSER
          ? dy * 0.72
          : SEUIL_GLISSER * 0.72 + (dy - SEUIL_GLISSER) * 0.25;
      const scaleX = 1.06 + prog * 0.1;

      pilule.style.transform = `translate3d(0, ${(-lift).toFixed(1)}px, 0) scaleX(${scaleX.toFixed(3)})`;
      if (texte) {
        texte.style.opacity = (Math.max(0, 1 - prog * 1.25) * 0.55).toFixed(2);
        texte.style.transform = `translate3d(0, ${(-lift * 0.5).toFixed(1)}px, 0)`;
      }

      if (dy >= SEUIL_GLISSER) {
        declenche = true;
        actif = false;
        void onEntrer$();
      }
    };

    const relacher = (e: PointerEvent) => {
      if (!actif || declenche) return;
      actif = false;
      const dy = Math.max(0, startY - e.clientY);
      const duree = performance.now() - startT;

      // Clic / tap franc ou glisser ayant atteint le seuil → déverrouillage
      if (dy >= SEUIL_GLISSER || (maxDy < 10 && duree < 360)) {
        declenche = true;
        void onEntrer$();
        return;
      }

      reinitialiser();
    };

    zone.addEventListener("pointerdown", onDown);
    zone.addEventListener("pointermove", onMove);
    zone.addEventListener("pointerup", relacher);
    zone.addEventListener("pointercancel", relacher);

    cleanup(() => {
      zone.removeEventListener("pointerdown", onDown);
      zone.removeEventListener("pointermove", onMove);
      zone.removeEventListener("pointerup", relacher);
      zone.removeEventListener("pointercancel", relacher);
    });
  });

  return (
    <div
      class={[
        "pointer-events-none fixed inset-x-0 bottom-0 z-[45] flex justify-center transition-[transform,opacity] duration-[700ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        glissement
          ? "-translate-y-[100vh] opacity-0"
          : "translate-y-0 opacity-100",
      ]}
    >
      <div
        ref={zoneRef}
        role="button"
        tabIndex={glissement ? -1 : 0}
        aria-label="Glisser vers le haut ou cliquer pour déverrouiller le portfolio"
        onKeyDown$={(e) => {
          if (glissement) return;
          if (e.key === "Enter" || e.key === " " || e.key === "ArrowUp") {
            e.preventDefault();
            void onEntrer$();
          }
        }}
        class="group pointer-events-auto flex cursor-grab touch-none flex-col items-center gap-2.5 px-12 pt-3 pb-3.5 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:cursor-grabbing"
      >
        <span
          ref={texteRef}
          class="text-[11px] font-medium tracking-wide text-white/55 transition-colors duration-200 group-hover:text-white/85"
        >
          Glisser vers le haut pour déverrouiller
        </span>
        <span
          ref={piluleRef}
          class="block h-[5px] w-36 rounded-full bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.22)] transition-transform duration-200 will-change-transform group-hover:scale-x-105 group-hover:bg-white motion-reduce:transition-none sm:w-44"
        />
      </div>
    </div>
  );
});
