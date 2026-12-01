import { component$ } from "@builder.io/qwik";
import { hexToRgb } from "~/lib/color";
import type { Tech } from "~/data/stack";

/** `#FF5A1F` + 0.14 → `rgb(255 90 31 / 0.14)` */
const tint = (hex: string, alpha: number) => {
  const { r, g, b } = hexToRgb(hex);
  return `rgb(${r} ${g} ${b} / ${alpha})`;
};

/**
 * La grille de technologies, traitée comme des icônes d'application :
 * chaque tuile affiche le vrai logo officiel dans son verre teinté.
 */
export const StackGrid = component$<{ items: Tech[] }>(({ items }) => (
  <ul class="grid grid-cols-5 gap-2 sm:grid-cols-7 lg:grid-cols-8">
    {items.map((t) => (
      <li
        key={t.name}
        title={t.name}
        class="group relative flex aspect-square items-center justify-center rounded-2xl p-2.5 backdrop-blur-md transition hover:-translate-y-0.5 motion-reduce:transition-none"
        style={{
          background: `linear-gradient(160deg, ${tint(t.hex, 0.22)}, ${tint(t.hex, 0.09)})`,
          border: `1px solid ${tint(t.hex, 0.34)}`,
          boxShadow: `inset 0 1px 0 rgb(255 255 255 / 0.38), 0 6px 18px -10px ${tint(t.hex, 0.85)}`,
        }}
      >
        <img
          src={t.icon}
          alt={t.name}
          width={48}
          height={48}
          loading="lazy"
          decoding="async"
          class={[
            "h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.14)] transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none",
            t.invertDark ? "dark:invert" : "",
          ]}
        />

        {/* étiquette au survol */}
        <span class="bg-ink text-paper pointer-events-none absolute -bottom-2 left-1/2 z-10 -translate-x-1/2 translate-y-full rounded-md px-2 py-0.5 font-mono text-[10px] whitespace-nowrap opacity-0 shadow-lg transition group-hover:opacity-100">
          {t.name}
        </span>
      </li>
    ))}
  </ul>
));
