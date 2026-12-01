/**
 * Animation de « lancement de jeu », façon menu de la Wii.
 *
 * Déroulé : la tuile s'enfonce brièvement sous le clic, puis fonce vers
 * l'écran en accélérant jusqu'à le déborder, pendant qu'un voile blanc monte
 * et recouvre tout. La navigation se fait une fois l'écran blanc, donc le
 * changement de page est invisible.
 *
 * On anime une COPIE de l'élément, posée en `fixed` par-dessus la page :
 * l'original reste dans son flux, donc la mise en page ne bouge pas et rien
 * n'est rogné par les `overflow: hidden` des cartes parentes.
 */
export function launch(el: HTMLElement, url: string): void {
  // Même onglet, volontairement : `window.open` après ~800 ms d'animation
  // n'est plus rattaché au geste de l'utilisateur et se fait bloquer de
  // façon imprévisible selon le navigateur. Et cela colle à la métaphore :
  // la Wii quitte son menu pour lancer le jeu.
  const go = () => {
    window.open(url, "_blank");
  };

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || typeof el.animate !== "function") {
    go();
    return;
  }

  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) {
    go();
    return;
  }

  const clone = el.cloneNode(true) as HTMLElement;
  clone.setAttribute("aria-hidden", "true");
  Object.assign(clone.style, {
    position: "fixed",
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: "0",
    zIndex: "9998",
    pointerEvents: "none",
    transformOrigin: "center center",
    willChange: "transform",
    // La copie hérite des classes Tailwind de l'original, dont une transition
    // sur `transform` qui entrerait en conflit avec l'animation.
    transition: "none",
  });

  const flash = document.createElement("div");
  flash.setAttribute("aria-hidden", "true");
  Object.assign(flash.style, {
    position: "fixed",
    inset: "0",
    background: "#fff",
    opacity: "0",
    zIndex: "9999",
    pointerEvents: "none",
  });

  document.body.append(clone, flash);

  // Déplacement du centre de la tuile vers le centre de l'écran, et facteur
  // d'agrandissement pour le déborder (×1.2 : on ne doit pas voir les bords).
  const dx = window.innerWidth / 2 - (rect.left + rect.width / 2);
  const dy = window.innerHeight / 2 - (rect.top + rect.height / 2);
  const scale =
    Math.max(window.innerWidth / rect.width, window.innerHeight / rect.height) * 1.2;

  const DUREE = 850;

  const zoom = clone.animate(
    [
      { transform: "translate(0px, 0px) scale(1)", easing: "ease-out", offset: 0 },
      // l'appui : la tuile s'enfonce avant de partir
      {
        transform: "translate(0px, 0px) scale(0.94)",
        easing: "cubic-bezier(0.55, 0, 0.9, 0.25)",
        offset: 0.16,
      },
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, offset: 1 },
    ],
    { duration: DUREE, fill: "forwards" },
  );

  flash.animate(
    [
      { opacity: 0, offset: 0 },
      { opacity: 0, offset: 0.5 },
      { opacity: 1, offset: 0.92 },
      { opacity: 1, offset: 1 },
    ],
    { duration: DUREE, easing: "ease-in", fill: "forwards" },
  );

  const fini = () => {
    go();
    // Si la navigation n'aboutit pas (lien mort, retour arrière immédiat),
    // on ne laisse pas la page blanche indéfiniment.
    window.setTimeout(() => {
      flash
        .animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" })
        .addEventListener("finish", () => {
          flash.remove();
          clone.remove();
        });
    }, 1500);
  };

  zoom.addEventListener("finish", fini);
  zoom.addEventListener("cancel", fini);
}
