import { $, component$, useSignal } from "@builder.io/qwik";
import { routeLoader$, type DocumentHead } from "@builder.io/qwik-city";

import { profile, timeline } from "~/data/profile";
import { domains, projects } from "~/data/projects";
import { stack } from "~/data/stack";
import { getGithubStats } from "~/lib/github";
import { lancerGraviteHub } from "~/lib/hub-gravity";

import { AsciiBackground } from "~/components/background/ascii-background";
import { AsciiWord } from "~/components/widgets/ascii-word";
import { Aurora } from "~/components/background/aurora";
import { CarModel } from "~/components/background/car-model";
import { PixelBloom } from "~/components/background/pixel-bloom";
import { MosaicTime } from "~/components/widgets/mosaic-time";
import { BentoCard } from "~/components/bento/bento-card";
import { DomainCard } from "~/components/sections/domain-card";
import { HeroCard } from "~/components/sections/hero-card";
import { IntroOverlay } from "~/components/sections/intro-overlay";
import { ContactModal } from "~/components/sections/contact-modal";
import { Nav } from "~/components/sections/nav";
import { ProjectAccordion } from "~/components/sections/project-accordion";
import { Clock } from "~/components/widgets/clock";
import { Model3D } from "~/components/widgets/model-3d";
import { GithubHeatmap } from "~/components/widgets/github-heatmap";
import { GlitchText } from "~/components/widgets/glitch-text";
import {
  IosAlbumsWidget,
  IosMusicWidget,
  IosSlidersWidget,
} from "~/components/widgets/ios-widgets";
import { MediaTile } from "~/components/widgets/media-tile";
import { StackGrid } from "~/components/widgets/stack-grid";
import { Timeline } from "~/components/widgets/timeline";
import { ZeboNotch } from "~/components/widgets/zebo-notch";

/** Tourne uniquement côté serveur : le token GitHub ne part jamais au navigateur. */
export const useGithub = routeLoader$(async ({ env }) =>
  getGithubStats(profile.handle, env.get("GITHUB_TOKEN")),
);

/** Place des cartes de domaine dans la grille 4×2 (les cases vides laissent voir les pixels) */
const DOMAIN_POSITIONS: Record<string, string> = {
  secu: "lg:col-start-1 lg:row-start-1",
  systeme: "lg:col-start-3 lg:row-start-1",
  apps: "lg:col-start-1 lg:row-start-2",
  embarque: "lg:col-start-2 lg:row-start-2",
  web: "lg:col-start-4 lg:row-start-2",
};

/**
 * Quels coins arrondir sur chaque tuile, en grand écran seulement.
 *
 * Règle : un coin s'arrondit s'il donne sur le vide. Il reste carré dès qu'une
 * autre tuile le touche — **de côté comme en diagonale**. Deux tuiles en
 * diagonale ne partagent qu'un point, mais deux coins arrondis qui s'y
 * rejoignent creusent un losange de fond bien visible.
 *
 *   rangée 1 : [ secu ] [ ····· ] [ systeme ] [ ····· ]
 *   rangée 2 : [ apps ] [ embarque ] [ ····· ] [ web ]
 *
 * De côté : `secu`–`apps` (dessus/dessous), `apps`–`embarque` (gauche/droite).
 * En diagonale : `secu`–`embarque`, `embarque`–`systeme`, `systeme`–`web`.
 *
 * Ne restent arrondis que les coins qui ne touchent rien : les deux du haut de
 * `systeme`, le bas gauche d'`apps`, le bas droit d'`embarque`, et trois des
 * quatre coins de `web`.
 */
const DOMAIN_CORNERS: Record<string, string> = {
  secu: "lg:rounded-br-none lg:rounded-bl-none",
  apps: "lg:rounded-tl-none lg:rounded-tr-none lg:rounded-br-none",
  embarque: "lg:rounded-tl-none lg:rounded-tr-none lg:rounded-bl-none",
  systeme: "lg:rounded-bl-none lg:rounded-br-none",
  web: "lg:rounded-tl-none",
};

/**
 * Le hub.
 *
 * Il n'y a plus de sections empilées avec leur titre « 02 · DOMAINES » et leur
 * filet : tout vit dans UNE grille de 12 colonnes, et chaque bloc est une
 * tuile qui porte sa propre étiquette. Les ancres de la navigation (#profil,
 * #domaines, …) restent posées sur les tuiles concernées.
 *
 * Attention en réordonnant : le placement automatique suit l'ordre du DOM. Une
 * tuile large glissée trop tôt repousse la suivante d'une rangée entière.
 */
export default component$(() => {
  const github = useGithub();
  /** Rendu des nuages : carrés nets ou nébuleuse lissée */
  const pixelise = useSignal(true);
  /** Lance Zebo directement en Side Notch dans la page */
  const zeboActif = useSignal(false);
  /** Contrôles iOS/macOS : luminosité de l'écran et volume du lecteur musique */
  const brightness = useSignal(100);
  const volume = useSignal(65);
  /** Phase d'introduction : fond noir ASCII + F1 ASCII blanc → déverrouillage vers le haut → site */
  const phaseIntro = useSignal<"intro" | "glissement" | "site">("intro");
  const gridRef = useSignal<HTMLDivElement>();
  /** Fenêtre de contact, ouverte depuis la nav ou depuis la tuile Contact. */
  const contactOuvert = useSignal(false);

  const entrerSite = $(() => {
    if (phaseIntro.value !== "intro") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      phaseIntro.value = "site";
      return;
    }
    phaseIntro.value = "glissement";
    // Lance la chute des widgets dès l'amorce du déverrouillage : ils tombent
    // du haut pendant que le rideau d'intro se soulève.
    window.setTimeout(() => {
      if (gridRef.value) lancerGraviteHub(gridRef.value);
    }, 16);
    window.setTimeout(() => {
      phaseIntro.value = "site";
    }, 860);
  });

  return (
    <>
      <Aurora />
      <CarModel src="/models/f1.glb" />
      <AsciiBackground />

      {phaseIntro.value !== "site" && (
        <IntroOverlay
          glissement={phaseIntro.value === "glissement"}
          onEntrer$={entrerSite}
        />
      )}

      {phaseIntro.value === "site" && (
        <Nav onContact$={$(() => (contactOuvert.value = true))} />
      )}

      <div
        aria-hidden={phaseIntro.value === "intro"}
        class={[
          // `z-[30]`, donc SOUS le rideau d'intro (`z-[40]`) : le hub n'a plus à
          // se déplacer, il est simplement découvert quand le rideau se
          // soulève. Tout le mouvement vient de la chute des widgets.
          phaseIntro.value !== "site"
            ? "pointer-events-none fixed inset-0 z-[30] overflow-hidden"
            : "",
        ]}
      >
        <main class="mx-auto max-w-[1400px] px-3 pt-20 pb-4 sm:px-4">
          <div
            ref={gridRef}
            class="grid grid-cols-1 gap-2 md:grid-cols-6 lg:auto-rows-[minmax(9.5rem,auto)] lg:grid-cols-12"
          >
            {/* ── Identité ──────────────────────────────────────────────── */}
            <BentoCard
              id="profil"
              class="md:col-span-6 lg:col-span-6 lg:row-span-2"
            >
              <HeroCard />
            </BentoCard>

            <BentoCard
              label="À propos"
              class="md:col-span-4 lg:col-span-4 lg:row-span-2"
            >
              <div class="flex min-h-0 flex-1 flex-col justify-between gap-5">
                <div class="text-ink/75 space-y-3 leading-relaxed">
                  {profile.about.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </div>
                <div class="rounded-2xl border border-white/70 bg-white/45 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md dark:border-white/15 dark:bg-white/[0.06] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
                  <p class="eyebrow">En ce moment j'apprends</p>
                  <p class="font-display mt-2 text-3xl">
                    <span class="from-coral to-magenta bg-gradient-to-br bg-clip-text text-transparent">
                      {profile.now.title}
                    </span>
                    <span class="caret text-coral ml-1">_</span>
                  </p>
                  <p class="text-ink/60 mt-1 text-sm">{profile.now.detail}</p>
                </div>
              </div>
            </BentoCard>

            <BentoCard class="min-h-80 !p-0 md:col-span-2 lg:col-span-2 lg:row-span-2">
              <MediaTile
                kind="image"
                src="/widgets/matrix-dots.jpg"
                alt="Trame verticale de points lumineux blancs et bleus sur fond noir"
                width={736}
                height={1308}
                tag="Matrice · 04"
              />
            </BentoCard>

            {/* ── Widgets ───────────────────────────────────────────────── */}
            {/* `min-h` explicite : `Clock` est en `h-full`, il ne remonte donc
              pas sa hauteur naturelle à la grille, et la rangée restait à son
              minimum de 9.5rem — la date passait sous le `overflow-hidden` de
              la carte. */}
            <BentoCard
              label="Heure"
              class="min-h-[11.5rem] md:col-span-2 lg:col-span-3"
            >
              <Clock timeZone={profile.timeZone} location={profile.location} />
            </BentoCard>

            <BentoCard label="Activité" class="md:col-span-4 lg:col-span-6">
              <GithubHeatmap
                stats={github.value}
                handle={profile.handle}
                url={profile.github}
              />
            </BentoCard>

            <BentoCard class="min-h-[11.5rem] !p-0 md:col-span-6 lg:col-span-3">
              <MediaTile
                kind="video"
                src="/widgets/chrome-flow.mp4"
                label="Surface chrome liquide animée en boucle"
                tag="Chrome · 01"
              />
            </BentoCard>

            <BentoCard class="min-h-80 !p-0 md:col-span-2 lg:col-span-2 lg:row-span-2">
              <MediaTile
                kind="image"
                src="/widgets/amber-glass.webp"
                alt="Rubans verticaux ambre et cramoisi réfractés à travers du verre strié"
                width={736}
                height={1472}
                tag="Flux · 05"
              />
            </BentoCard>

            <BentoCard
              label="Stack"
              class="md:col-span-4 lg:col-span-6 lg:row-span-2"
            >
              <StackGrid items={stack} />
            </BentoCard>

            <BentoCard
              label="Hors écran"
              class="min-h-72 md:col-span-6 lg:col-span-4 lg:row-span-2"
            >
              <Model3D src="/models/drone-fpv.glb" />
              <div class="pointer-events-none absolute inset-x-5 bottom-5">
                <p class="font-display text-4xl">Drones FPV</p>
                <p class="text-ink/65 mt-2 max-w-xs text-sm">
                  Je les monte moi-même et j'y code mes propres algorithmes
                  embarqués.
                </p>
              </div>
            </BentoCard>

            {/* ── Widgets iOS / macOS : Musique, Luminosité/Volume, Albums ── */}
            <BentoCard label="Musique" class="md:col-span-3 lg:col-span-4">
              <IosMusicWidget volume={volume} />
            </BentoCard>

            <BentoCard
              label="Contrôles"
              class="!p-3 [--radius-card:32px] md:col-span-3 lg:col-span-3"
            >
              <IosSlidersWidget brightness={brightness} volume={volume} />
            </BentoCard>

            <BentoCard class="min-h-72 md:col-span-6 lg:col-span-5">
              <IosAlbumsWidget />
            </BentoCard>

            {/* ── Domaines ──────────────────────────────────────────────── */}
            <section
              id="domaines"
              aria-labelledby="domaines-title"
              class="md:col-span-6 lg:col-span-12"
            >
              <h2 id="domaines-title" class="sr-only">
                Domaines
              </h2>
              <div class="glass frame rounded-card relative isolate overflow-hidden">
                {/* Nappe de couleur statique : les cases vides de la grille ne
                  doivent jamais être du blanc mort, même avant que la canvas
                  ne démarre. Le verre rogne proprement aux coins arrondis, il
                  n'y a donc rien à masquer en plus. */}
                <div
                  aria-hidden="true"
                  class="absolute inset-0 bg-[radial-gradient(60%_80%_at_28%_18%,rgba(255,90,31,0.22),transparent_70%),radial-gradient(55%_75%_at_72%_78%,rgba(226,61,196,0.22),transparent_70%),radial-gradient(50%_70%_at_88%_22%,rgba(43,127,255,0.2),transparent_70%)]"
                />
                <PixelBloom pixelise={pixelise} />
                <MosaicTime timeZone={profile.timeZone} />

                {/* Bascule pixels / nébuleuse, posée dans un coin de la mosaïque. */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={pixelise.value}
                  aria-label="Afficher les nuages en pixels ou en nébuleuse"
                  onClick$={() => (pixelise.value = !pixelise.value)}
                  class="glass absolute top-4 right-4 z-30 flex h-7 w-14 cursor-pointer items-center rounded-full px-1 transition [--radius-card:999px]"
                >
                  <span
                    class={[
                      "from-coral to-magenta size-5 rounded-full bg-gradient-to-br shadow transition-transform duration-300 motion-reduce:transition-none",
                      pixelise.value ? "translate-x-7" : "translate-x-0",
                    ]}
                  />
                </button>

                {/* `lg:gap-0` : les tuiles se touchent et forment une seule
                  dalle, et chacune n'arrondit que les coins qui donnent sur le
                  vide (voir DOMAIN_CORNERS). En dessous de `lg` la grille
                  change de forme, donc on garde un écart et des tuiles
                  entièrement arrondies — sinon les jointures sont fausses. */}
                <div class="relative grid gap-2 p-2 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-[17rem_17rem] lg:gap-0 lg:px-9 lg:py-3">
                  {domains.map((d) => (
                    <DomainCard
                      key={d.id}
                      domain={d}
                      class={[DOMAIN_POSITIONS[d.id], DOMAIN_CORNERS[d.id]]}
                    />
                  ))}
                </div>
              </div>
            </section>

            {/* Visuel abstrait bleu strié + bandeau où les caractères forment le prénom. */}
            <BentoCard class="h-44 !p-0 sm:h-56 md:col-span-2 lg:col-span-4">
              <MediaTile
                kind="image"
                src="/widgets/prism-blue.webp"
                alt="Texture abstraite bleue et noire à travers un verre cannelé"
                width={1199}
                height={675}
                tag="Prisme · 02"
              />
            </BentoCard>

            <BentoCard class="h-44 !p-0 sm:h-56 md:col-span-4 lg:col-span-8">
              <AsciiWord mot={profile.name.toUpperCase()} />
            </BentoCard>

            {/* ── Projets ───────────────────────────────────────────────── */}
            <section
              id="projets"
              aria-labelledby="projets-title"
              class="md:col-span-6 lg:col-span-12"
            >
              <h2 id="projets-title" class="sr-only">
                Projets
              </h2>
              <ProjectAccordion
                projects={projects}
                onLaunch$={(slug) => {
                  if (slug === "side-notch") {
                    zeboActif.value = true;
                  }
                }}
              />
            </section>

            {/* ── Parcours et contact ───────────────────────────────────── */}
            <BentoCard
              id="parcours"
              label="Parcours"
              class="md:col-span-6 lg:col-span-6"
            >
              <Timeline items={timeline} />
            </BentoCard>

            <BentoCard
              id="contact"
              label="Contact"
              class="md:col-span-4 lg:col-span-4"
            >
              <div class="flex min-h-0 flex-1 flex-col justify-between gap-6">
                <div>
                  <h2 class="font-display text-4xl">
                    Un stage, un projet, une question&nbsp;?
                  </h2>
                  <p class="text-ink/65 mt-3 text-sm">
                    Je cherche un stage pour 2027. Écris-moi, je réponds vite.
                  </p>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick$={() => (contactOuvert.value = true)}
                    class="from-coral to-magenta cursor-pointer rounded-2xl bg-gradient-to-br px-5 py-3 font-mono text-xs font-bold tracking-[0.2em] text-white uppercase shadow-[0_14px_34px_-12px_rgba(226,61,196,0.8)] transition hover:brightness-110 motion-reduce:transition-none"
                  >
                    Me contacter
                  </button>
                  {profile.cv && (
                    <a
                      href={profile.cv}
                      download
                      class="border-ink/15 text-ink/80 hover:border-ink/30 rounded-2xl border bg-white/40 px-5 py-3 font-mono text-xs font-bold tracking-[0.2em] uppercase backdrop-blur-md transition hover:bg-white/70 motion-reduce:transition-none dark:bg-white/8 dark:hover:bg-white/16"
                    >
                      CV ↓
                    </a>
                  )}
                </div>
              </div>
            </BentoCard>

            <BentoCard class="min-h-80 !p-0 md:col-span-2 lg:col-span-2">
              <MediaTile
                kind="image"
                src="/widgets/solar-walk.webp"
                alt="Silhouette en mouvement devant un halo orange solaire"
                width={414}
                height={736}
                tag="Solstice · 06"
              />
            </BentoCard>

            <BentoCard label="Manifeste" class="md:col-span-4 lg:col-span-7">
              <GlitchText lines={profile.manifesto} />
            </BentoCard>

            <BentoCard class="min-h-56 !p-0 md:col-span-2 lg:col-span-5">
              <MediaTile
                kind="image"
                src="/widgets/prism-red.webp"
                alt="Silhouette sombre sur fond rouge vermillon à travers un verre strié"
                width={736}
                height={414}
                tag="Spectre · 03"
              />
            </BentoCard>
          </div>
        </main>

        <footer class="text-ink/60 mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-2 px-6 pt-4 pb-10 font-mono text-xs">
          <p>
            © {new Date().getFullYear()} {profile.name}
          </p>
          <p>Qwik · Tailwind · fait main</p>
        </footer>
      </div>

      {contactOuvert.value && (
        <ContactModal onFermer$={$(() => (contactOuvert.value = false))} />
      )}

      {zeboActif.value && (
        <ZeboNotch onClose$={() => (zeboActif.value = false)} />
      )}

      <div
        aria-hidden="true"
        style={{ opacity: "var(--screen-dim, 0)" }}
        class="pointer-events-none fixed inset-0 z-[60] bg-black"
      />
    </>
  );
});

export const head: DocumentHead = {
  title: `${profile.name} — ${profile.role}`,
  meta: [
    {
      name: "description",
      content: `${profile.name}, ${profile.role.toLowerCase()}. ${profile.focus}.`,
    },
    { name: "theme-color", content: "#eef3fb" },
    { property: "og:title", content: `${profile.name} — Portfolio` },
    { property: "og:description", content: profile.tagline },
  ],
};
