import { component$, useSignal } from "@builder.io/qwik";
import { routeLoader$, type DocumentHead } from "@builder.io/qwik-city";

import { profile, timeline } from "~/data/profile";
import { domains, projects } from "~/data/projects";
import { stack } from "~/data/stack";
import { getGithubStats } from "~/lib/github";

import { AsciiBackground } from "~/components/background/ascii-background";
import { AsciiWord } from "~/components/widgets/ascii-word";
import { Aurora } from "~/components/background/aurora";
import { CarModel } from "~/components/background/car-model";
import { PixelBloom } from "~/components/background/pixel-bloom";
import { MosaicTime } from "~/components/widgets/mosaic-time";
import { BentoCard } from "~/components/bento/bento-card";
import { DomainCard } from "~/components/sections/domain-card";
import { HeroCard } from "~/components/sections/hero-card";
import { Nav } from "~/components/sections/nav";
import { ProjectAccordion } from "~/components/sections/project-accordion";
import { StatusBar } from "~/components/sections/status-bar";
import { Clock } from "~/components/widgets/clock";
import { DroneModel } from "~/components/widgets/drone-model";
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

