import { component$, useSignal, type QRL } from "@builder.io/qwik";
import { launch } from "~/lib/launch";
import type { Project } from "~/data/projects";

/** Capture du projet seule (sans barre de terminal), cliquable si un lien/lancement existe */
const ProjectImage = component$<{
  p: Project;
  onLaunch$?: QRL<(slug: string) => void>;
}>(({ p, onLaunch$ }) => {
  const cadre = useSignal<HTMLElement>();
  if (!p.screenshot) return null;

  const img = (
    <div class="overflow-hidden rounded-xl border border-white/15 shadow-2xl shadow-black/40">
      <img
        src={p.screenshot}
        alt={`Capture de ${p.name}`}
        width={960}
        height={600}
        class="aspect-[16/10] w-full object-cover object-top"
      />
    </div>
  );

  const cible = p.demo ?? p.url;
  if (!cible && !p.launchEvent) return img;

  return (
    <button
      type="button"
      aria-label={
        p.launchEvent
          ? `Lancer ${p.name} dans la page`
          : p.demo
            ? `Jouer à ${p.name}`
            : `Ouvrir ${p.name}`
      }
      onClick$={() => {
        if (p.launchEvent && onLaunch$) {
          void onLaunch$(p.slug);
          return;
        }
        const url = p.demo ?? p.url;
        if (cadre.value && url) launch(cadre.value, url);
      }}
      class="group/launch block w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
    >
      <div
        ref={cadre}
        class="relative transition-transform duration-300 ease-out group-hover/launch:scale-[1.015] group-active/launch:scale-[0.99] motion-reduce:transition-none"
      >
        {img}
        <span class="pointer-events-none absolute right-3 bottom-3 rounded-full bg-white/90 px-3 py-1 font-mono text-[10px] font-bold tracking-widest text-[#101a2e] uppercase opacity-0 shadow-lg transition duration-200 group-hover/launch:opacity-100 group-focus-visible/launch:opacity-100 motion-reduce:transition-none">
          ▶ {p.launchEvent ? "Lancer" : p.demo ? "Jouer" : "Ouvrir"}
        </span>
      </div>
    </button>
  );
});

