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

/**
 * L'accordéon de projets.
 * Ordinateur : bandes verticales, celle survolée s'élargit.
 * Téléphone : bandes empilées, on touche pour ouvrir.
 */
export const ProjectAccordion = component$<{
  projects: Project[];
  onLaunch$?: QRL<(slug: string) => void>;
}>(({ projects, onLaunch$ }) => {
  const active = useSignal(0);

  return (
    <div class="flex flex-col gap-2 md:h-[28rem] md:flex-row">
      {projects.map((p, i) => {
        const isOpen = active.value === i;
        return (
          <article
            key={p.slug}
            onMouseEnter$={() => (active.value = i)}
            class={[
              "rounded-card relative flex min-w-0 flex-col overflow-hidden text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_24px_60px_-28px_rgba(31,45,72,0.5)] transition-[flex-grow,height] duration-500 ease-out motion-reduce:transition-none md:basis-0 md:flex-row",
              isOpen
                ? "h-auto md:h-auto md:grow-[7]"
                : "h-20 md:h-auto md:grow",
            ]}
            style={{ backgroundColor: p.color }}
          >
            {/* motif de points en fond */}
            <div
              aria-hidden="true"
              class="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1.5px)] [mask-image:linear-gradient(to_bottom,black,transparent)] [background-size:18px_18px]"
            />

            {/* bande avec le titre (vertical sur ordinateur) */}
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`project-${p.slug}`}
              onClick$={() => {
                if (isOpen && p.launchEvent && onLaunch$) {
                  void onLaunch$(p.slug);
                } else {
                  active.value = i;
                }
              }}
              onFocus$={() => (active.value = i)}
              class="relative flex shrink-0 cursor-pointer items-center gap-3 px-5 py-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white md:w-20 md:flex-col-reverse md:items-start md:justify-start md:px-0 md:py-6 md:pl-5"
            >
              <span class="font-display md:text-vertical text-3xl whitespace-nowrap uppercase md:text-4xl">
                {p.name}
              </span>
              <span class="md:text-vertical truncate text-sm font-semibold text-white/80 md:max-h-64">
                {p.tagline}
              </span>
            </button>

            {/* contenu de la bande ouverte */}
            <div
              id={`project-${p.slug}`}
              class={[
                "relative min-w-0 flex-1 overflow-hidden transition-opacity duration-300 motion-reduce:transition-none",
                isOpen
                  ? "opacity-100 delay-200"
                  : "pointer-events-none invisible max-h-0 opacity-0 md:max-h-none",
              ]}
            >
              <div class="flex h-full flex-col gap-6 px-5 pb-6 md:w-full md:flex-row md:items-center md:p-8">
                <div
                  class={[
                    "flex flex-col gap-4",
                    p.screenshot ? "md:w-[44%]" : "max-w-xl",
                  ]}
                >
                  <span class="w-fit rounded-full border border-white/25 bg-white/20 px-3 py-1 font-mono text-[11px] tracking-widest uppercase backdrop-blur-md">
                    {p.status}
                  </span>
                  <h3 class="font-display text-5xl md:text-6xl">{p.name}</h3>
                  <p class="leading-relaxed text-white/90">{p.description}</p>
                  <ul class="flex flex-wrap gap-1.5">
                    {p.stack.map((s) => (
                      <li
                        key={s}
                        class="rounded-md border border-white/20 bg-white/15 px-2.5 py-1 font-mono text-[11px] backdrop-blur-sm"
                      >
                        {s}
                      </li>
                    ))}
                  </ul>
                  <div class="mt-1 flex flex-wrap gap-2">
                    {p.launchEvent && onLaunch$ && (
                      <button
                        type="button"
                        onClick$={() => {
                          void onLaunch$(p.slug);
                        }}
                        class="w-fit cursor-pointer rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#101a2e] shadow-[0_8px_22px_-8px_rgba(16,26,46,0.5)] transition hover:bg-[#101a2e] hover:text-white motion-reduce:transition-none"
                      >
                        Lancer {p.name} ▶
                      </button>
                    )}
                    {p.demo && (
                      <button
                        type="button"
                        onClick$={(_, el) => {
                          if (p.demo) launch(el, p.demo);
                        }}
                        class="w-fit cursor-pointer rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#101a2e] shadow-[0_8px_22px_-8px_rgba(16,26,46,0.5)] transition hover:bg-[#101a2e] hover:text-white motion-reduce:transition-none"
                      >
                        Jouer à {p.name} ▶
                      </button>
                    )}
                    {p.url && (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noreferrer"
                        class="w-fit rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#101a2e] shadow-[0_8px_22px_-8px_rgba(16,26,46,0.5)] transition hover:bg-[#101a2e] hover:text-white motion-reduce:transition-none"
                      >
                        Voir le projet ↗
                      </a>
                    )}
                  </div>
                </div>

                {p.screenshot && (
                  <div class="hidden flex-1 sm:block">
                    <ProjectImage p={p} onLaunch$={onLaunch$} />
                  </div>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
});
