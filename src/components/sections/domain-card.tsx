import { component$ } from "@builder.io/qwik";
import type { ClassList } from "@builder.io/qwik";
import { colorCodes, isLight } from "~/lib/color";
import type { Domain } from "~/data/projects";

/**
 * Tuile de domaine à double face façon rideau coulissant :
 *  - au repos, la face colorée (`face2`) occupe toute la carte avec le titre,
 *    un reflet demi-largeur et les codes HEX/RGB/HSL ;
 *  - au survol (ou au focus clavier), elle se replie en bandeau de 54 px en
 *    bas pendant que le titre rétrécit, révélant les réalisations du domaine
 *    (`face1`) dessous.
 */
type Props = {
  domain: Domain;
  /** `ClassList` et non `string` : l'appelant passe position + coins */
  class?: ClassList;
};

export const DomainCard = component$<Props>(({ domain, class: cls }) => {
  const light = isLight(domain.color);

  return (
    <div
      tabIndex={0}
      class={[
        // Entièrement arrondie par défaut — c'est ce qu'il faut en petit
        // écran, où les tuiles sont espacées. En grand écran elles se collent
        // et `DOMAIN_CORNERS` remet à plat, coin par coin, ceux qui tombent
        // sur une jointure.
        "group rounded-[23px] relative isolate min-h-60 cursor-pointer overflow-hidden bg-white/92 text-[#101a2e] shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_20px_50px_-24px_rgba(31,45,72,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white dark:bg-[#0e1526]/95 dark:text-[#eef3fb]",
        cls,
      ]}
    >
      {/* ── FACE 1 (dessous) : les réalisations du domaine ─────────── */}
      <div class="absolute inset-0 flex flex-col justify-center gap-2.5 px-5 pt-4 pb-16">
        <p class="eyebrow">Réalisations</p>
        <ul class="space-y-2">
          {domain.items.map((item) => (
            <li key={item.name} class="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                style={{ backgroundColor: domain.color }}
                class="mt-1.5 size-2 shrink-0 rounded-full ring-1 ring-black/15 dark:ring-white/25"
              />
              <div class="min-w-0">
                <p class="text-xs leading-tight font-bold">{item.name}</p>
                <p class="mt-0.5 text-[11px] leading-snug opacity-65">
                  {item.detail}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* ── FACE 2 (dessus) : rideau coloré qui se replie vers le bas ─ */}
      <div
        style={{ backgroundColor: domain.color }}
        class={[
          "absolute inset-x-0 bottom-0 z-10 flex h-full flex-col justify-between overflow-hidden transition-[height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:h-[54px] group-hover:h-[54px] motion-reduce:transition-none",
          light ? "text-black" : "text-white",
        ]}
      >
        {/* reflet demi-carte (équivalent du .face2::before sans toucher aux pseudo-éléments Qwik) */}
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-white/10"
        />

        {/* reflet lumineux pour donner du relief */}
        <div
          aria-hidden="true"
          class="pointer-events-none absolute -right-16 -bottom-20 size-72 rounded-full opacity-70 blur-3xl transition-transform duration-700 group-hover:scale-125 motion-reduce:transition-none"
          style={{
            background: light
              ? "radial-gradient(circle, rgba(255,255,255,0.95), transparent 70%)"
              : "radial-gradient(circle, rgba(255,210,150,0.6), transparent 70%)",
          }}
        />

        {/* En-tête : grand au repos, compact et centré dans le bandeau de 54 px au survol */}
        <div class="relative flex shrink-0 items-start justify-between gap-3 px-6 pt-6 transition-[padding,height] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:h-[54px] group-focus-within:items-center group-focus-within:px-5 group-focus-within:pt-0 group-hover:h-[54px] group-hover:items-center group-hover:px-5 group-hover:pt-0 motion-reduce:transition-none">
          <h3 class="font-display max-w-[14ch] text-3xl uppercase transition-[font-size] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:max-w-none group-focus-within:truncate group-focus-within:text-lg group-hover:max-w-none group-hover:truncate group-hover:text-lg motion-reduce:transition-none">
            {domain.title}
          </h3>
          <span
            class="font-display shrink-0 text-4xl leading-none transition-[font-size] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:text-xl group-hover:text-xl motion-reduce:transition-none"
            aria-hidden="true"
          >
            \\
          </span>
        </div>

        {/* Codes couleur en bas : s'effacent pendant que le rideau se replie */}
        <div class="relative px-6 pb-6 font-mono text-[11px] leading-snug font-bold opacity-80 transition-opacity duration-250 group-focus-within:opacity-0 group-hover:opacity-0 motion-reduce:transition-none">
          {colorCodes(domain.color).map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      </div>
    </div>
  );
});
