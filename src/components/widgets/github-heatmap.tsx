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

const level = (n: number) =>
  n === 0 ? 0 : n < 3 ? 1 : n < 6 ? 2 : n < 10 ? 3 : 4;

type Props = { stats: GithubStats; handle: string; url: string };

