import { component$, isDev } from "@builder.io/qwik";
import type { GithubStats } from "~/lib/github";

/* Échelle séquentielle à une seule teinte : lisible sur fond clair. */
const LEVELS = [
  "bg-ink/[0.07]",
  "bg-coral/25",
  "bg-coral/50",
  "bg-coral/75",
  "bg-coral",
];

