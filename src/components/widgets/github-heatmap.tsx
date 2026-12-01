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

export const GithubHeatmap = component$<Props>(({ stats, handle, url }) => (
  <div class="flex min-h-0 flex-1 flex-col justify-between gap-4">
    <div class="flex items-start justify-between gap-4">
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        class="group flex items-center gap-3"
      >
        <svg viewBox="0 0 24 24" class="fill-ink size-7" aria-hidden="true">
          <path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8.1 3.2.8.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.3v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3" />
        </svg>
        <span>
          <span class="block text-sm font-semibold group-hover:underline">
            @{handle}
          </span>
          <span class="eyebrow block">Activité GitHub</span>
        </span>
      </a>
      <div class="text-ink/60 text-right font-mono text-xs">
        {stats.total !== null && (
          <p>
            <span class="text-ink text-lg font-bold">{stats.total}</span>{" "}
            contributions / an
          </p>
        )}
        {stats.publicRepos !== null && (
          <p>
            <span class="text-ink font-bold">{stats.publicRepos}</span> dépôts
            publics
          </p>
        )}
      </div>
    </div>

    {/* justify-end + overflow-hidden : sur petit écran on ne garde que les semaines récentes */}
    <div class="flex justify-end gap-[3px] overflow-hidden" aria-hidden="true">
      {stats.weeks.map((week, w) => (
        <div key={w} class="flex shrink-0 flex-col gap-[3px]">
          {week.map((n, d) => (
            <span
              key={d}
              class={["size-[9px] rounded-[2px]", LEVELS[level(n)]]}
            />
          ))}
        </div>
      ))}
    </div>

    {isDev && stats.source !== "graphql" && (
      <p class="text-coral font-mono text-[10px]">
        (visible en dev uniquement) Ajoute GITHUB_TOKEN dans .env pour afficher
        la vraie heatmap.
      </p>
    )}
  </div>
));
