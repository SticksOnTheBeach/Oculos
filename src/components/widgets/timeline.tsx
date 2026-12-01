import { component$ } from "@builder.io/qwik";
import type { TimelineItem } from "~/data/profile";

/** Frise : verticale sur mobile, horizontale à partir de md */
export const Timeline = component$<{ items: TimelineItem[] }>(({ items }) => (
  <ol class="relative grid gap-8 md:grid-cols-4 md:gap-6">
    {/* la ligne */}
    <span
      aria-hidden="true"
      class="from-coral/50 via-violet/40 absolute top-2 bottom-2 left-[7px] w-px bg-gradient-to-b to-transparent md:top-[7px] md:right-0 md:bottom-auto md:left-0 md:h-px md:w-full md:bg-gradient-to-r"
    />
    {items.map((it) => (
      <li key={it.title} class="relative pl-8 md:pt-8 md:pl-0">
        <span
          aria-hidden="true"
          class={[
            "bg-paper absolute top-0 left-0 size-[15px] rounded-full border-2",
            it.upcoming
              ? "border-ink/25"
              : "border-coral bg-coral shadow-[0_0_0_4px_rgba(255,90,31,0.18)]",
          ]}
        />
        <p
          class={[
            "font-display text-2xl",
            it.upcoming ? "text-ink/60" : "text-ink",
          ]}
        >
          {it.period}
        </p>
        <p class="mt-2 font-semibold">{it.title}</p>
        <p class="text-ink/62 text-sm">{it.place}</p>
        <p class="text-ink/65 mt-2 text-sm leading-relaxed">{it.detail}</p>
      </li>
    ))}
  </ol>
));
