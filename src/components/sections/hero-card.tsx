import { component$ } from "@builder.io/qwik";
import { profile } from "~/data/profile";

/** Le "M" en pixels, utilisé tant que tu n'as pas mis de photo */
const MONOGRAM = [
  "1000001",
  "1100011",
  "1010101",
  "1001001",
  "1000001",
  "1000001",
  "1000001",
];

const PixelMonogram = component$(() => (
  <div
    class="grid aspect-square w-full grid-cols-7 gap-1.5 p-6"
    aria-hidden="true"
  >
    {MONOGRAM.flatMap((row, y) =>
      [...row].map((c, x) => (
        <span
          key={`${x}-${y}`}
          class={[
            "rounded-[3px] transition-transform duration-300 group-hover:scale-90 motion-reduce:transition-none",
            c === "1" ? "" : "bg-ink/[0.07]",
          ]}
          style={
            c === "1"
              ? {
                  // Teinte en diagonale, du corail (18°) au violet (282°) en
                  // DESCENDANT : on passe par le rouge et le rose, jamais par
                  // le vert — sinon la grille vire à l'arc-en-ciel.
                  background: `hsl(${(378 - (x + y) * 8) % 360} 86% ${56 + y * 2}%)`,
                  boxShadow: `0 0 16px hsl(${(378 - (x + y) * 8) % 360} 86% 58% / 0.5)`,
                  transitionDelay: `${(x + y) * 25}ms`,
                }
              : undefined
          }
        />
      )),
    )}
  </div>
));

