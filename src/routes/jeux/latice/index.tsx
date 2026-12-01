import {
  $,
  component$,
  useSignal,
  useStore,
  type Signal,
} from "@builder.io/qwik";
import type { DocumentHead } from "@builder.io/qwik-city";

import {
  acheterCoup,
  COULEUR_RACK_DEFAUT,
  coupIA,
  coupValide,
  echangerRack,
  finDeTour,
  imageTuile,
  nouvellePartieConfig,
  poser,
  TAILLE,
  typeCase,
  type Couleur,
  type Partie,
  type Tuile,
} from "~/lib/latice/engine";

const FOND_CASE: Record<string, string> = {
  SUN: "/jeux/latice/bg_sun.webp",
  MOON: "/jeux/latice/bg_moon.webp",
  NORMAL: "/jeux/latice/bg_sea.webp",
};

const ASSETS = {
  menuBg: "/jeux/latice/menu_background.webp",
  parametres: "/jeux/latice/parametres.webp",
  deck: "/jeux/latice/deck.webp",
  musique: "/jeux/latice/music.mp3",
} as const;

/** Couleur de fond du cadre de chaque tuile (`TileView.getTileColor()`) */
const COULEUR_TUILE: Record<Couleur, string> = {
  YELLOW: "#ffd700",
  NAVY: "#000080",
  MAGENTA: "#ff00ff",
  REDGREEN: "#006400",
  TEAL: "#008080",
};

/** Palette des 4 couleurs joueur du tiroir `> Options joueur` (`PlayerMenu.java`) */
const COULEURS_JOUEUR = [
  { id: "red", nom: "Rouge", bord: "#ff5555", pastille: "#ff2222" },
  { id: "blue", nom: "Bleu", bord: "#55aaff", pastille: "#2266ff" },
  { id: "green", nom: "Vert", bord: "#55ff55", pastille: "#16a34a" },
  { id: "yellow", nom: "Jaune", bord: "#ffff55", pastille: "#facc15" },
] as const;

type Ecran = "menu" | "setup" | "game" | "win";

type DraftJoueur = {
  nom: string;
  couleur: string;
  ia: boolean;
  erreur: string;
  erreurOrange: boolean;
};

/**
 * Calcule la position et la rotation autour du plateau pour chaque joueur
 * selon `RackTransition.java` (bas = 0°, droite = 90°, haut = 180°, gauche = -90°).
 */
function positionRack(
  rel: number,
  total: number,
): {
  x: number;
  y: number;
  rot: number;
} {
  const BAS = 318;
  const HAUT = -318;
  const GAUCHE = -396;
  const DROITE = 396;

  if (total === 2) {
    return rel === 0 ? { x: 0, y: BAS, rot: 0 } : { x: 0, y: HAUT, rot: 180 };
  }
  if (total === 3) {
    if (rel === 0) return { x: 0, y: BAS, rot: 0 };
    if (rel === 1) return { x: DROITE, y: 0, rot: 90 };
    return { x: GAUCHE, y: 0, rot: -90 };
  }
  if (rel === 0) return { x: 0, y: BAS, rot: 0 };
  if (rel === 1) return { x: DROITE, y: 0, rot: 90 };
  if (rel === 2) return { x: 0, y: HAUT, rot: 180 };
  return { x: GAUCHE, y: 0, rot: -90 };
}

/**
 * Enchaîne les tours de l'IA en fonction de module (pas en QRL `$()`) pour
 * pouvoir s'appeler récursivement sans déclencher de TDZ côté optimiseur Qwik.
 */
function executerTourIA(
  etat: { p: Partie | null },
  ecran: Signal<Ecran>,
  sessionId: Signal<number>,
  sid: number,
) {
  const p = etat.p;
  if (!p || p.terminee || sessionId.value !== sid) return;
  if (!p.joueurs[p.tourDe]?.ia) return;

  window.setTimeout(() => {
    const jeu = etat.p;
    if (!jeu || jeu.terminee || sessionId.value !== sid) return;
    if (!jeu.joueurs[jeu.tourDe]?.ia) return;

    const c = coupIA(jeu);
    if (c) poser(jeu, c.r, c.c, c.tuile);
    else if (!jeu.aJoue) echangerRack(jeu);

    if (jeu.terminee) {
      ecran.value = "win";
      return;
    }

    window.setTimeout(() => {
      const jeu2 = etat.p;
      if (!jeu2 || jeu2.terminee || sessionId.value !== sid) return;
      finDeTour(jeu2);
      if (jeu2.terminee) {
        ecran.value = "win";
        return;
      }
      if (jeu2.joueurs[jeu2.tourDe]?.ia) {
        executerTourIA(etat, ecran, sessionId, sid);
      }
    }, 650);
  }, 750);
}

export default component$(() => {
  const ecran = useSignal<Ecran>("menu");
  const showSettings = useSignal(false);
  const musiqueOn = useSignal(false);
  const audioRef = useSignal<HTMLAudioElement>();

  // ── Setup (PlayerMenu) ──────────────────────────────────────────────
  const drafts = useStore<{ list: DraftJoueur[] }>(
    {
      list: [
        {
          nom: "",
          couleur: COULEUR_RACK_DEFAUT,
          ia: false,
          erreur: "",
          erreurOrange: false,
        },
        {
          nom: "",
          couleur: COULEUR_RACK_DEFAUT,
          ia: false,
          erreur: "",
          erreurOrange: false,
        },
      ],
    },
    { deep: true },
  );
  /** Index du joueur dont le panneau `> Options joueur` est ouvert */
  const optionIndex = useSignal<number | null>(null);

  // ── État de la partie (GamePane) ────────────────────────────────────
  const etat = useStore<{ p: Partie | null }>({ p: null }, { deep: true });
  const choisie = useSignal<number | null>(null);
  const draggedIndex = useSignal<number | null>(null);
  const shopOpen = useSignal(false);
  const showActionPrompt = useSignal(false);
  const transitionLock = useSignal(false);
  const alerte = useSignal("");
  const alerteTimer = useSignal<number | undefined>(undefined);
  const sessionId = useSignal(0);

  const afficherAlerte = $((texte: string) => {
    alerte.value = texte;
    if (alerteTimer.value !== undefined) {
      window.clearTimeout(alerteTimer.value);
    }
    alerteTimer.value = window.setTimeout(() => {
      alerte.value = "";
      alerteTimer.value = undefined;
    }, 2600);
  });

  const toggleMusique = $(() => {
    const audio = audioRef.value;
    if (!audio) return;
    if (musiqueOn.value) {
      audio.pause();
      musiqueOn.value = false;
    } else {
      audio.volume = 0.45;
      void audio.play().then(
        () => (musiqueOn.value = true),
        () => (musiqueOn.value = false),
      );
    }
  });

  const passerTour = $(() => {
    const p = etat.p;
    if (!p || p.terminee) return;
    showActionPrompt.value = false;
    shopOpen.value = false;
    choisie.value = null;
    draggedIndex.value = null;

    finDeTour(p);
    if (p.terminee) {
      ecran.value = "win";
      return;
    }

    // Verrouille `End Turn` le temps de la rotation des racks (500ms)
    transitionLock.value = true;
    const sid = sessionId.value;
    window.setTimeout(() => {
      if (sessionId.value === sid) {
        transitionLock.value = false;
      }
    }, 500);

    if (p.joueurs[p.tourDe]?.ia) {
      executerTourIA(etat, ecran, sessionId, sid);
    }
  });

  const placerTuile = $((r: number, c: number, indexTuile: number) => {
    const p = etat.p;
    if (!p || p.terminee || p.aJoue) return;
    const joueur = p.joueurs[p.tourDe];
    if (joueur.ia) return;
    const t = joueur.rack[indexTuile];
    if (!t) return;
    if (poser(p, r, c, t) === null) return;

    choisie.value = null;
    draggedIndex.value = null;

    if (p.terminee) {
      ecran.value = "win";
      return;
    }

    // Reprend `GameController.promptForActionIfPossible()` :
    // si le joueur a >= 2 points, on lui propose d'acheter une action ;
    // sinon, on passe automatiquement au joueur suivant.
    if (joueur.score >= 2) {
      showActionPrompt.value = true;
    } else {
      const sid = sessionId.value;
      transitionLock.value = true;
      window.setTimeout(() => {
        if (sessionId.value !== sid) return;
        transitionLock.value = false;
        void passerTour();
      }, 420);
    }
  });

  const demarrerPartie = $(() => {
    let ok = true;
    const noms = drafts.list.map((d) => d.nom.trim());

    for (let i = 0; i < drafts.list.length; i++) {
      drafts.list[i].erreur = "";
      drafts.list[i].erreurOrange = false;

      if (noms[i].length === 0) {
        drafts.list[i].erreur = "ERROR : PLEASE ENTER A NAME";
        ok = false;
      } else if (noms[i].length > 12) {
        drafts.list[i].erreur =
          "The length of your names must be inferior or equal to 12";
        drafts.list[i].erreurOrange = true;
        ok = false;
      }
    }

    if (ok) {
      for (let i = 0; i < noms.length; i++) {
        for (let j = i + 1; j < noms.length; j++) {
          if (noms[i].toLowerCase() === noms[j].toLowerCase()) {
            drafts.list[i].erreur = "ERROR : NAME ALREADY USED";
            drafts.list[j].erreur = "ERROR : NAME ALREADY USED";
            ok = false;
          }
        }
      }
    }

    if (!ok) return;

    sessionId.value += 1;
    const sid = sessionId.value;
    etat.p = nouvellePartieConfig(
      drafts.list.map((d, i) => ({
        nom: d.nom.trim() || `Joueur ${i + 1}`,
        couleur: d.couleur,
        ia: d.ia,
      })),
      { premierAleatoire: true },
    );
    optionIndex.value = null;
    choisie.value = null;
    draggedIndex.value = null;
    shopOpen.value = false;
    showActionPrompt.value = false;
    transitionLock.value = false;
    alerte.value = "";
    ecran.value = "game";

    if (etat.p.joueurs[etat.p.tourDe]?.ia) {
      executerTourIA(etat, ecran, sessionId, sid);
    }
  });

  const retourMenuPrincipal = $(() => {
    sessionId.value += 1;
    etat.p = null;
    choisie.value = null;
    draggedIndex.value = null;
    shopOpen.value = false;
    showActionPrompt.value = false;
    optionIndex.value = null;
    showSettings.value = false;
    ecran.value = "menu";
  });

  const p = etat.p;
  const joueurActif = p ? p.joueurs[p.tourDe] : null;
  const indexSelection = draggedIndex.value ?? choisie.value;
  const tuileActive: Tuile | undefined =
    p && joueurActif && indexSelection !== null
      ? joueurActif.rack[indexSelection]
      : undefined;
  const sonTour = Boolean(
    p &&
      joueurActif &&
      !joueurActif.ia &&
      !p.terminee &&
      !showActionPrompt.value,
  );

  return (
    <div class="relative min-h-screen w-full overflow-x-hidden bg-[#1a2e35] text-white">
      <audio ref={audioRef} src={ASSETS.musique} loop preload="none" />

      {/* ════════════════════════════════════════════════════════════════
          1. MAIN MENU PANE (MainMenuPane.java)
         ════════════════════════════════════════════════════════════════ */}
      {ecran.value === "menu" && (
        <main class="relative flex min-h-screen w-full flex-col overflow-hidden bg-[#1a2e35]">
          <img
            src={ASSETS.menuBg}
            alt=""
            aria-hidden="true"
            width={2752}
            height={1536}
            class="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(26,46,53,0.12),rgba(26,46,53,0.45))]"
          />

          {/* Top bar : bouton paramètres (parametres.png) + retour portfolio */}
          <header class="relative z-10 flex items-center justify-between p-6 sm:p-8">
            <button
              type="button"
              aria-label="Paramètres et règles"
              onClick$={() => (showSettings.value = true)}
              class="cursor-pointer rounded-lg border-2 border-transparent p-1.5 transition hover:border-white/30 hover:bg-white/15 active:border-white/20 active:bg-white/5"
            >
              <img
                src={ASSETS.parametres}
                alt="Paramètres"
                width={32}
                height={32}
                class="size-8 object-contain"
              />
            </button>

            <a href="/#projets" class="latice-btn-ghost">
              ← Portfolio
            </a>
          </header>

          {/* Centre : > PLAY et > EXIT */}
          <div class="relative z-10 flex flex-1 flex-col items-center justify-center gap-5 px-4 pt-16 pb-12">
            <button
              type="button"
              class="latice-btn-primary"
              onClick$={() => {
                optionIndex.value = null;
                ecran.value = "setup";
              }}
            >
              &gt; PLAY
            </button>
            <a
              href="/#projets"
              class="latice-btn-primary inline-flex items-center justify-center text-center no-underline"
            >
              &gt; EXIT
            </a>
          </div>
        </main>
      )}

      {/* ════════════════════════════════════════════════════════════════
          2. PLAYER MENU (> GAME SETUP — PlayerMenu.java)
         ════════════════════════════════════════════════════════════════ */}
      {ecran.value === "setup" && (
        <main class="latice-retro relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#1a2e35] px-4 py-10">
          {/* Bouton fermer pixel art en haut à gauche */}
          <div class="absolute top-6 left-6 z-20">
            <button
              type="button"
              aria-label="Retour au menu principal"
              class="latice-pixel-close"
              onClick$={() => {
                optionIndex.value = null;
                ecran.value = "menu";
              }}
            >
              ✕
            </button>
          </div>

          {/* Bloc central qui glisse vers la gauche quand Options joueur s'ouvre */}
          <div
            class={[
              "flex w-full max-w-[490px] flex-col items-center gap-7 transition-transform duration-[420ms] ease-out motion-reduce:transition-none",
              optionIndex.value !== null
                ? "pointer-events-none -translate-x-24 opacity-60 sm:-translate-x-44 sm:opacity-100"
                : "translate-x-0",
            ]}
          >
            <h1 class="text-[22px] font-bold tracking-wide text-[#a8d8a8]">
              &gt; GAME SETUP
            </h1>

            <div class="flex w-full flex-col items-center gap-3">
              {drafts.list.map((d, i) => (
                <div
                  key={i}
                  style={{ borderColor: d.couleur }}
                  class="flex w-full max-w-[460px] flex-wrap items-center justify-center gap-2.5 rounded-[10px] border-2 px-4 py-2.5 transition-colors sm:flex-nowrap"
                >
                  <span class="min-w-5 text-sm font-bold text-[#a8d8a8]">
                    {i + 1}
                  </span>

                  <div class="flex min-w-0 flex-1 flex-col gap-1">
                    <input
                      type="text"
                      value={d.nom}
                      maxLength={16}
                      placeholder={`Joueur ${i + 1}`}
                      aria-label={`Nom du joueur ${i + 1}`}
                      onInput$={(_, el) => {
                        d.nom = el.value;
                        if (d.erreur) d.erreur = "";
                      }}
                      onKeyDown$={(e) => {
                        if (e.key === "Enter") void demarrerPartie();
                      }}
                      class="w-full rounded-md border border-[rgba(168,216,168,0.3)] bg-white/[0.08] px-3 py-2 text-sm text-white placeholder:text-white/35 focus:border-[#a8d8a8] focus:outline-none"
                    />
                    {d.erreur && (
                      <p
                        class={[
                          "text-[11px] leading-tight",
                          d.erreurOrange ? "text-orange-400" : "text-[#ff5555]",
                        ]}
                      >
                        {d.erreur}
                      </p>
                    )}
                  </div>

                  {d.ia && (
                    <span class="rounded border border-[#a8d8a8]/40 bg-[#a8d8a8]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#a8d8a8]">
                      IA
                    </span>
                  )}

                  <button
                    type="button"
                    class="latice-btn-ghost shrink-0 whitespace-nowrap"
                    onClick$={() => (optionIndex.value = i)}
                  >
                    ⚙ options
                  </button>

                  {i === 1 && drafts.list.length < 4 && (
                    <button
                      type="button"
                      aria-label="Ajouter un joueur"
                      class="latice-btn-ghost shrink-0 px-3 hover:!border-[#55ff55] hover:!bg-[rgba(85,255,85,0.2)] hover:!text-[#55ff55]"
                      onClick$={() => {
                        drafts.list.push({
                          nom: "",
                          couleur: COULEUR_RACK_DEFAUT,
                          ia: false,
                          erreur: "",
                          erreurOrange: false,
                        });
                      }}
                    >
                      +
                    </button>
                  )}

                  {i >= 2 && (
                    <button
                      type="button"
                      aria-label={`Retirer le joueur ${i + 1}`}
                      class="latice-btn-ghost shrink-0 !border-[rgba(255,100,100,0.4)] px-3 !text-[rgba(255,120,120,0.85)] hover:!border-[#ff5555] hover:!bg-[rgba(255,100,100,0.2)] hover:!text-[#ff5555]"
                      onClick$={() => {
                        drafts.list.splice(i, 1);
                        if (optionIndex.value !== null) {
                          optionIndex.value = null;
                        }
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div class="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                class="latice-btn-ghost"
                onClick$={() => {
                  optionIndex.value = null;
                  ecran.value = "menu";
                }}
              >
                ← Retour
              </button>
              <button
                type="button"
                class="latice-btn-setup"
                onClick$={demarrerPartie}
              >
                &gt; Démarrer
              </button>
            </div>
          </div>

          {/* Panneau latéral droit coulissant `> Options joueur` */}
          <aside
            aria-hidden={optionIndex.value === null}
            class={[
              "fixed inset-y-0 right-0 z-30 flex w-[280px] max-w-[85vw] flex-col justify-center gap-5 border-l border-[rgba(168,216,168,0.18)] bg-[#243b44] px-7 py-10 shadow-2xl transition-transform duration-[420ms] ease-out motion-reduce:transition-none",
              optionIndex.value !== null ? "translate-x-0" : "translate-x-full",
            ]}
          >
            <h2 class="text-[15px] font-bold text-[#a8d8a8]">
              &gt; Options joueur{" "}
              {optionIndex.value !== null ? `#${optionIndex.value + 1}` : ""}
            </h2>

            <div class="space-y-2.5">
              <p class="text-xs text-white/55">Couleur :</p>
              <div class="flex items-center gap-2.5">
                {COULEURS_JOUEUR.map((col) => {
                  const selected =
                    optionIndex.value !== null &&
                    drafts.list[optionIndex.value]?.couleur === col.bord;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      aria-label={col.nom}
                      style={{
                        backgroundColor: col.pastille,
                        borderColor: selected ? "#ffffff" : col.pastille,
                      }}
                      class="size-7 cursor-pointer rounded-full border-2 transition hover:!border-white"
                      onClick$={() => {
                        if (optionIndex.value === null) return;
                        drafts.list[optionIndex.value].couleur = col.bord;
                      }}
                    />
                  );
                })}
              </div>
            </div>

            <div class="space-y-2.5">
              <p class="text-xs text-white/55">Contrôle :</p>
              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  class={[
                    "latice-btn-ghost py-1.5 text-xs",
                    optionIndex.value !== null &&
                    !drafts.list[optionIndex.value]?.ia
                      ? "!border-[#a8d8a8] !bg-[#a8d8a8]/20 !text-white"
                      : "",
                  ]}
                  onClick$={() => {
                    if (optionIndex.value === null) return;
                    drafts.list[optionIndex.value].ia = false;
                  }}
                >
                  Humain
                </button>
                <button
                  type="button"
                  class={[
                    "latice-btn-ghost py-1.5 text-xs",
                    optionIndex.value !== null &&
                    drafts.list[optionIndex.value]?.ia
                      ? "!border-[#a8d8a8] !bg-[#a8d8a8]/20 !text-white"
                      : "",
                  ]}
                  onClick$={() => {
                    if (optionIndex.value === null) return;
                    const d = drafts.list[optionIndex.value];
                    d.ia = true;
                    if (!d.nom.trim()) {
                      d.nom = `Bot ${optionIndex.value + 1}`;
                      d.erreur = "";
                    }
                  }}
                >
                  Ordi (IA)
                </button>
              </div>
            </div>

            <button
              type="button"
              class="latice-btn-ghost mt-2 w-fit"
              onClick$={() => (optionIndex.value = null)}
            >
              ← Fermer
            </button>
          </aside>
        </main>
      )}

      {/* ════════════════════════════════════════════════════════════════
          3. GAME PANE (GamePane.java + RackTransition + ActionShopDeck)
         ════════════════════════════════════════════════════════════════ */}
      {ecran.value === "game" && p && joueurActif && (
        <main
          style={{
            background: "linear-gradient(to bottom right, #3e2723, #6d4c41)",
          }}
          class="relative flex min-h-screen w-full flex-col overflow-hidden"
        >
          {/* Top bar (`hbTop`) */}
          <header class="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-6">
            <button
              type="button"
              aria-label="Quitter la partie vers le menu"
              class="latice-pixel-close"
              onClick$={retourMenuPrincipal}
            >
              ✕
            </button>

            <div class="flex flex-wrap items-center justify-center gap-4 text-base font-bold text-white sm:gap-6 sm:text-xl">
              <span class="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  style={{ backgroundColor: joueurActif.couleur }}
                  class="inline-block size-3 rounded-full border border-white/70"
                />
                Player Turn : {joueurActif.nom}
                {joueurActif.ia && (
                  <span class="rounded-full bg-white/15 px-2 py-0.5 text-xs font-medium text-white/80">
                    IA…
                  </span>
                )}
              </span>

              <span class="text-white/90">Round : {p.cycle}/10</span>

              <button
                type="button"
                class="latice-end-turn"
                disabled={!sonTour || transitionLock.value}
                onClick$={passerTour}
              >
                End Turn
              </button>
            </div>

            <button
              type="button"
              aria-label="Paramètres et règles"
              onClick$={() => (showSettings.value = true)}
              class="cursor-pointer rounded-lg border-2 border-transparent p-1.5 transition hover:border-white/30 hover:bg-white/15"
            >
              <img
                src={ASSETS.parametres}
                alt="Paramètres"
                width={28}
                height={28}
                class="size-7 object-contain"
              />
            </button>
          </header>

          {/* Résumé compact des joueurs sur petit écran (< xl) */}
          <div class="relative z-20 flex flex-wrap items-center justify-center gap-2 px-4 py-1 xl:hidden">
            {p.joueurs.map((j, idx) => (
              <div
                key={j.nom}
                style={{
                  borderColor:
                    idx === p.tourDe ? j.couleur : "rgba(255,255,255,0.18)",
                }}
                class={[
                  "flex items-center gap-2 rounded-full border bg-black/20 px-3 py-1 text-xs backdrop-blur-sm",
                  idx === p.tourDe ? "font-bold text-white" : "text-white/65",
                ]}
              >
                <span>{j.nom}</span>
                <span class="text-white/50">·</span>
                <span class="tabular-nums">{j.score} pts</span>
                <span class="text-white/50">·</span>
                <span class="tabular-nums">
                  {j.deck.length + j.rack.length} tuiles
                </span>
              </div>
            ))}
          </div>

          {/* ── Table centrale : Plateau + Racks rotatifs + ActionShopDeck ── */}
          <div class="relative flex flex-1 flex-col items-center justify-center px-3 py-4">
            {/* Scène de jeu dimensionnée pour accueillir les racks rotatifs sur grand écran */}
            <div class="relative flex w-full flex-col items-center justify-center gap-5 xl:h-[740px] xl:w-[1060px]">
              {/* Plateau 9×9 (`BoardPane`) */}
              <div
                class="relative z-10 grid aspect-square w-full max-w-[486px] shrink-0 overflow-hidden rounded-lg shadow-[0_18px_50px_rgba(0,0,0,0.45)] ring-1 ring-white/20"
                style={{
                  gridTemplateColumns: `repeat(${TAILLE}, minmax(0, 1fr))`,
                }}
                role="grid"
                aria-label="Plateau de Latice"
              >
                {p.plateau.map((posee, i) => {
                  const r = Math.floor(i / TAILLE);
                  const c = i % TAILLE;
                  const jouable = Boolean(
                    sonTour &&
                      !p.aJoue &&
                      tuileActive &&
                      coupValide(p, r, c, tuileActive),
                  );
                  return (
                    <div
                      key={i}
                      role="gridcell"
                      aria-label={`Case ligne ${r + 1} colonne ${c + 1}`}
                      preventdefault:dragover
                      preventdefault:drop
                      onDragOver$={() => {
                        /* autorise le dépôt HTML5 via preventdefault:dragover */
                      }}
                      onDrop$={() => {
                        const idx = draggedIndex.value ?? choisie.value;
                        if (idx === null) return;
                        void placerTuile(r, c, idx);
                      }}
                      onClick$={() => {
                        if (choisie.value === null) return;
                        void placerTuile(r, c, choisie.value);
                      }}
                      style={{
                        backgroundImage: `url(${FOND_CASE[typeCase(r, c)]})`,
                      }}
                      class={[
                        "relative flex aspect-square items-center justify-center bg-cover bg-center transition",
                        jouable
                          ? "cursor-pointer brightness-115 after:pointer-events-none after:absolute after:inset-[2px] after:rounded-[3px] after:border-2 after:border-[#ffd700] after:bg-[#ffd700]/20"
                          : "",
                      ]}
                    >
                      {posee && (
                        <div
                          style={{
                            backgroundColor: COULEUR_TUILE[posee.couleur],
                          }}
                          class="flex h-[88%] w-[88%] items-center justify-center rounded-[3px] border-[1.5px] border-black shadow-sm"
                        >
                          <img
                            src={imageTuile(posee)}
                            alt={`${posee.forme} ${posee.couleur}`}
                            width={48}
                            height={48}
                            draggable={false}
                            class="h-[82%] w-[82%] object-contain"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* ── Racks rotatifs (`RackTransition.java`) sur grand écran (xl+) ── */}
              {p.joueurs.map((j, idx) => {
                const isActif = idx === p.tourDe;
                const rel =
                  (idx - p.tourDe + p.joueurs.length) % p.joueurs.length;
                const pos = positionRack(rel, p.joueurs.length);

                return (
                  <div
                    key={j.nom}
                    style={{
                      transform: `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${pos.rot}deg)`,
                      opacity: isActif ? 1 : 0.5,
                      filter: isActif ? "none" : "blur(10px)",
                    }}
                    class={[
                      "hidden items-center gap-3.5 transition-[transform,opacity,filter] duration-500 ease-out motion-reduce:transition-none xl:absolute xl:flex",
                      isActif
                        ? "pointer-events-auto z-20"
                        : "pointer-events-none z-10 select-none",
                    ]}
                  >
                    {/* DeckBox : sac en daim + compteur */}
                    <div
                      class="relative flex size-[62px] shrink-0 items-center justify-center"
                      title={`Pioche de ${j.nom} : ${j.deck.length} tuiles`}
                    >
                      <img
                        src={ASSETS.deck}
                        alt="Pioche"
                        width={60}
                        height={60}
                        draggable={false}
                        class="h-full w-full object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
                      />
                      <span class="absolute rounded-full bg-black/45 px-1.5 py-0.5 text-xs font-bold text-white tabular-nums">
                        {j.deck.length}
                      </span>
                    </div>

                    {/* RackBox : plateau verre + 5 creux bois foncé */}
                    <div
                      style={{ borderColor: j.couleur }}
                      class="flex items-center gap-3 rounded-[20px] border-[1.5px] bg-white/15 px-3.5 py-3 shadow-[0_8px_20px_rgba(0,0,0,0.28)] backdrop-blur-md"
                    >
                      {Array.from({ length: 5 }).map((_, slotIdx) => {
                        const t = j.rack[slotIdx];
                        const isSelected = isActif && choisie.value === slotIdx;
                        const peutJouerTuile = isActif && sonTour && !p.aJoue;

                        return (
                          <div
                            key={slotIdx}
                            class="relative flex size-[56px] items-center justify-center rounded-[6px] bg-[#3c2314] shadow-[inset_0_0_6px_rgba(0,0,0,0.85)]"
                          >
                            {t && (
                              <button
                                type="button"
                                disabled={!peutJouerTuile}
                                draggable={peutJouerTuile}
                                aria-pressed={isSelected}
                                aria-label={`${t.forme} ${t.couleur}`}
                                onDragStart$={(e) => {
                                  if (!peutJouerTuile) return;
                                  draggedIndex.value = slotIdx;
                                  choisie.value = slotIdx;
                                  e.dataTransfer?.setData(
                                    "text/plain",
                                    `${t.couleur},${t.forme}`,
                                  );
                                }}
                                onDragEnd$={() => {
                                  draggedIndex.value = null;
                                }}
                                onClick$={() => {
                                  if (!peutJouerTuile) return;
                                  choisie.value =
                                    choisie.value === slotIdx ? null : slotIdx;
                                }}
                                style={{
                                  backgroundColor: COULEUR_TUILE[t.couleur],
                                  boxShadow: isSelected
                                    ? "0 0 12px 3px #ffd700"
                                    : undefined,
                                }}
                                class={[
                                  "flex size-[50px] items-center justify-center rounded-[3px] border-[1.5px] border-black transition",
                                  peutJouerTuile
                                    ? "cursor-grab hover:-translate-y-0.5 active:cursor-grabbing"
                                    : "opacity-75",
                                  isSelected ? "-translate-y-1" : "",
                                ]}
                              >
                                <img
                                  src={imageTuile(t)}
                                  alt=""
                                  width={40}
                                  height={40}
                                  draggable={false}
                                  class="size-10 object-contain"
                                />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* ── Rack actif responsive (< xl) ── */}
              <div class="flex flex-wrap items-center justify-center gap-3 xl:hidden">
                <div class="relative flex size-[54px] shrink-0 items-center justify-center">
                  <img
                    src={ASSETS.deck}
                    alt="Pioche"
                    width={54}
                    height={54}
                    draggable={false}
                    class="h-full w-full object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]"
                  />
                  <span class="absolute rounded-full bg-black/45 px-1.5 py-0.5 text-xs font-bold text-white tabular-nums">
                    {joueurActif.deck.length}
                  </span>
                </div>

                <div
                  style={{ borderColor: joueurActif.couleur }}
                  class="flex items-center gap-2 rounded-[20px] border-[1.5px] bg-white/15 px-3 py-2.5 shadow-[0_8px_20px_rgba(0,0,0,0.28)] backdrop-blur-md"
                >
                  {Array.from({ length: 5 }).map((_, slotIdx) => {
                    const t = joueurActif.rack[slotIdx];
                    const isSelected = choisie.value === slotIdx;
                    const peutJouerTuile = sonTour && !p.aJoue;

                    return (
                      <div
                        key={slotIdx}
                        class="relative flex size-[48px] items-center justify-center rounded-[6px] bg-[#3c2314] shadow-[inset_0_0_6px_rgba(0,0,0,0.85)] sm:size-[54px]"
                      >
                        {t && (
                          <button
                            type="button"
                            disabled={!peutJouerTuile}
                            draggable={peutJouerTuile}
                            aria-pressed={isSelected}
                            aria-label={`${t.forme} ${t.couleur}`}
                            onDragStart$={(e) => {
                              if (!peutJouerTuile) return;
                              draggedIndex.value = slotIdx;
                              choisie.value = slotIdx;
                              e.dataTransfer?.setData(
                                "text/plain",
                                `${t.couleur},${t.forme}`,
                              );
                            }}
                            onDragEnd$={() => {
                              draggedIndex.value = null;
                            }}
                            onClick$={() => {
                              if (!peutJouerTuile) return;
                              choisie.value =
                                choisie.value === slotIdx ? null : slotIdx;
                            }}
                            style={{
                              backgroundColor: COULEUR_TUILE[t.couleur],
                              boxShadow: isSelected
                                ? "0 0 12px 3px #ffd700"
                                : undefined,
                            }}
                            class={[
                              "flex size-[42px] items-center justify-center rounded-[3px] border-[1.5px] border-black transition sm:size-[48px]",
                              peutJouerTuile
                                ? "cursor-grab hover:-translate-y-0.5 active:cursor-grabbing"
                                : "opacity-75",
                              isSelected ? "-translate-y-1" : "",
                            ]}
                          >
                            <img
                              src={imageTuile(t)}
                              alt=""
                              width={36}
                              height={36}
                              draggable={false}
                              class="size-9 object-contain"
                            />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── ActionShopDeck (`ActionShopDeck.java`) à droite du rack actif ── */}
              <div class="relative z-30 flex flex-col items-center xl:absolute xl:right-3 xl:bottom-2">
                {/* Flèche triangle cliquable pour ouvrir / fermer le shop */}
                <button
                  type="button"
                  aria-label={
                    shopOpen.value
                      ? "Fermer la boutique d'actions"
                      : "Ouvrir la boutique d'actions"
                  }
                  aria-expanded={shopOpen.value}
                  onClick$={() => (shopOpen.value = !shopOpen.value)}
                  class="mb-1 flex cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/12 px-3 py-1 text-[11px] font-semibold text-white/90 shadow-md backdrop-blur-md transition hover:border-white/45 hover:bg-white/20"
                >
                  <svg
                    viewBox="0 0 28 14"
                    class={[
                      "h-3 w-5 transition-transform duration-300",
                      shopOpen.value ? "rotate-180" : "",
                    ]}
                    aria-hidden="true"
                  >
                    <polygon
                      points="0,14 14,0 28,14"
                      fill="rgba(255,255,255,0.25)"
                      stroke="rgba(255,255,255,0.55)"
                      stroke-width="1.5"
                    />
                  </svg>
                  <span class="tabular-nums">POINTS : {joueurActif.score}</span>
                </button>

                {/* Panneau coulissant du shop */}
                <div
                  class={[
                    "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
                    shopOpen.value
                      ? "grid-rows-[1fr] opacity-100"
                      : "pointer-events-none grid-rows-[0fr] opacity-0",
                  ]}
                >
                  <div class="overflow-hidden">
                    <div class="flex w-[228px] flex-col items-center gap-2 rounded-2xl border border-white/25 bg-white/12 p-3 shadow-[0_-4px_20px_rgba(0,0,0,0.3)] backdrop-blur-md">
                      <p class="text-[11px] font-bold tracking-wider text-white/95 uppercase">
                        POINTS : {joueurActif.score}
                      </p>

                      <div class="flex items-start justify-center gap-3">
                        {/* Action 1 : Échanger le rack */}
                        <div class="flex flex-col items-center gap-1">
                          <button
                            type="button"
                            disabled={!sonTour}
                            onClick$={() => {
                              if (!etat.p) return;
                              if (
                                etat.p.aJoue &&
                                etat.p.joueurs[etat.p.tourDe].score < 2
                              ) {
                                void afficherAlerte(
                                  "Vous n'avez pas assez de points !",
                                );
                                return;
                              }
                              echangerRack(etat.p);
                              choisie.value = null;
                            }}
                            class="group/act relative flex h-[54px] w-[54px] cursor-pointer items-center justify-center rounded-[10px] border border-white/20 bg-white/10 transition hover:border-white/35 hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="2"
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              class="size-6 text-white transition-opacity duration-200 group-hover/act:opacity-15"
                              aria-hidden="true"
                            >
                              <path d="M17 2l4 4-4 4" />
                              <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
                              <path d="M7 22l-4-4 4-4" />
                              <path d="M21 13v1a4 4 0 0 1-4 4H3" />
                            </svg>
                            <span class="pointer-events-none absolute text-xl font-bold text-white/90 opacity-0 transition-opacity duration-200 group-hover/act:opacity-100">
                              {p.aJoue ? "-2" : "0"}
                            </span>
                          </button>
                          <span class="max-w-[82px] text-center text-[10px] leading-tight text-white/75">
                            Échange rack
                            <br />({p.aJoue ? "-2 pts" : "gratuit"})
                          </span>
                        </div>

                        {/* Action 2 : Jouer 2 fois */}
                        <div class="flex flex-col items-center gap-1">
                          <button
                            type="button"
                            disabled={!sonTour}
                            onClick$={() => {
                              if (!etat.p) return;
                              if (!etat.p.aJoue) {
                                void afficherAlerte(
                                  "Vous n'avez pas encore fait de tour !",
                                );
                                return;
                              }
                              if (etat.p.joueurs[etat.p.tourDe].score < 2) {
                                void afficherAlerte(
                                  "Vous n'avez pas assez de points !",
                                );
                                return;
                              }
                              acheterCoup(etat.p);
                              shopOpen.value = false;
                            }}
                            class="group/act relative flex h-[54px] w-[54px] cursor-pointer items-center justify-center rounded-[10px] border border-white/20 bg-white/10 transition hover:border-white/35 hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              stroke-width="2"
                              stroke-linecap="round"
                              stroke-linejoin="round"
                              class="size-6 text-white transition-opacity duration-200 group-hover/act:opacity-15"
                              aria-hidden="true"
                            >
                              <circle cx="12" cy="12" r="9" />
                              <path d="M12 8v8" />
                              <path d="M8 12h8" />
                            </svg>
                            <span class="pointer-events-none absolute text-xl font-bold text-white/90 opacity-0 transition-opacity duration-200 group-hover/act:opacity-100">
                              -2
                            </span>
                          </button>
                          <span class="max-w-[82px] text-center text-[10px] leading-tight text-white/75">
                            Jouer 2 fois
                            <br />
                            (-2 pts)
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Message discret en bas (info coup / alerte points insuffisants) */}
            <p class="mt-2 min-h-5 text-center text-xs font-medium text-white/80">
              {alerte.value ? (
                <span class="rounded-full bg-[#e74c3c]/85 px-3 py-1 text-white shadow">
                  {alerte.value}
                </span>
              ) : (
                p.message ||
                "Glissez une tuile ou cliquez pour la sélectionner puis posez-la."
              )}
            </p>
          </div>

          {/* ── ActionPromptDialog (`ActionPromptDialog.java`) ── */}
          {showActionPrompt.value && (
            <div class="fixed inset-0 z-40 flex items-center justify-center bg-black/50 px-4">
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="latice-action-prompt"
                class="latice-dialog-box flex w-full max-w-[300px] flex-col items-center gap-4 rounded-2xl border-[1.5px] border-white/40 bg-white/15 px-6 py-5 text-center shadow-[0_6px_24px_rgba(0,0,0,0.45)] backdrop-blur-xl"
              >
                <p
                  id="latice-action-prompt"
                  class="text-[13px] leading-snug font-medium text-white"
                >
                  Do you want to buy an action ? (Cost : 2 points)
                </p>
                <div class="flex items-center justify-center gap-5">
                  <button
                    type="button"
                    class="cursor-pointer rounded-2xl border border-white/40 bg-white/12 px-5 py-1.5 text-xs font-medium text-white transition hover:border-white/60 hover:bg-green-600"
                    onClick$={() => {
                      showActionPrompt.value = false;
                      shopOpen.value = true;
                    }}
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    class="cursor-pointer rounded-2xl border border-white/40 bg-white/12 px-5 py-1.5 text-xs font-medium text-white transition hover:border-white/60 hover:bg-red-600"
                    onClick$={() => {
                      showActionPrompt.value = false;
                      void passerTour();
                    }}
                  >
                    No
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      )}

      {/* ════════════════════════════════════════════════════════════════
          4. WIN MENU PANE (`WinMenuPane.java`)
         ════════════════════════════════════════════════════════════════ */}
      {ecran.value === "win" && p && (
        <main class="latice-retro flex min-h-screen w-full flex-col items-center justify-between bg-[#1a2e35] px-4 py-12 text-center">
          <h1 class="text-[32px] font-bold text-white">Victory !</h1>

          <div class="flex flex-col items-center gap-4">
            {p.gagnants.length === 1 ? (
              <p class="text-[22px] text-white">{p.gagnants[0]} a gagné !</p>
            ) : (
              <>
                <p class="text-[22px] text-white">The winners are :</p>
                <ul class="space-y-1 text-[22px] text-white">
                  {p.gagnants.map((g) => (
                    <li key={g}>• {g}</li>
                  ))}
                </ul>
              </>
            )}

            <p class="text-sm text-[#a8d8a8]/80">{p.message}</p>

            <ul class="mt-3 flex flex-wrap justify-center gap-3">
              {p.joueurs.map((j) => (
                <li
                  key={j.nom}
                  style={{ borderColor: j.couleur }}
                  class="rounded-lg border bg-white/[0.06] px-4 py-2 text-xs text-white/90"
                >
                  <span class="font-bold">{j.nom}</span> — {j.score} pts ·{" "}
                  {j.deck.length + j.rack.length} tuiles restantes
                </li>
              ))}
            </ul>
          </div>

          <div class="flex flex-wrap items-center justify-center gap-5">
            <button
              type="button"
              class="latice-btn-primary"
              onClick$={retourMenuPrincipal}
            >
              &gt; REPLAY
            </button>
            <a
              href="/#projets"
              class="latice-btn-primary inline-flex items-center justify-center no-underline"
            >
              &gt; EXIT
            </a>
          </div>
        </main>
      )}

      {/* ════════════════════════════════════════════════════════════════
          MODAL PARAMÈTRES (musique + règles)
         ════════════════════════════════════════════════════════════════ */}
      {showSettings.value && (
        <div
          class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
          onClick$={(e, el) => {
            if (e.target === el) showSettings.value = false;
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="latice-settings-title"
            class="latice-retro latice-dialog-box w-full max-w-md rounded-xl border-2 border-[#a8d8a8]/40 bg-[#1a2e35] p-6 text-white shadow-2xl"
          >
            <div class="flex items-center justify-between">
              <h2
                id="latice-settings-title"
                class="text-lg font-bold text-[#a8d8a8]"
              >
                &gt; PARAMÈTRES
              </h2>
              <button
                type="button"
                aria-label="Fermer les paramètres"
                class="latice-pixel-close !size-8 !text-sm"
                onClick$={() => (showSettings.value = false)}
              >
                ✕
              </button>
            </div>

            <div class="mt-5 flex items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-3">
              <span class="text-sm text-white/90">Musique du jeu</span>
              <button
                type="button"
                class={[
                  "latice-btn-ghost py-1 text-xs",
                  musiqueOn.value
                    ? "!border-[#55ff55] !bg-[#55ff55]/20 !text-[#55ff55]"
                    : "",
                ]}
                onClick$={toggleMusique}
              >
                {musiqueOn.value ? "ON" : "OFF"}
              </button>
            </div>

            <div class="mt-4 space-y-2 rounded-lg border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-white/80">
              <p class="font-bold text-[#a8d8a8]">Règles rapides</p>
              <p>
                • Premier coup obligatoire sur la <strong>lune centrale</strong>
                .
              </p>
              <p>
                • Ensuite, glissez ou cliquez une tuile qui partage la{" "}
                <strong>couleur</strong> ou la <strong>forme</strong> de chaque
                voisine orthogonale.
              </p>
              <p>
                • 2 voisines = +1 pt, 3 = +2 pts, 4 = +4 pts, case{" "}
                <strong>soleil</strong> = +2 pts.
              </p>
              <p>
                • Dépensez <strong>2 points</strong> dans le shop pour échanger
                votre rack ou rejouer dans le même tour. Victoire en vidant
                votre pioche ou après 10 cycles.
              </p>
            </div>

            <div class="mt-5 flex items-center justify-between">
              <a href="/#projets" class="latice-btn-ghost text-xs">
                ← Retour au portfolio
              </a>
              <button
                type="button"
                class="latice-btn-setup !min-w-0 !px-5 !py-2 !text-sm"
                onClick$={() => (showSettings.value = false)}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export const head: DocumentHead = {
  title: "Latice — jouer en ligne",
  meta: [
    {
      name: "description",
      content:
        "Le jeu de plateau Latice développé en SAÉ à l'IUT du Limousin, fidèle à sa version JavaFX (menus, 2 à 4 joueurs, racks rotatifs, glisser-déposer et boutique d'actions).",
    },
  ],
};
