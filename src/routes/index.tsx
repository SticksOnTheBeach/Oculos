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

