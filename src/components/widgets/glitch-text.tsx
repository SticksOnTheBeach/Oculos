import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

const GLYPHS = "!<>-_\\/[]{}=+*^?#%01xX";

/**
 * Bloc "terminal" : les phrases se décodent lettre par lettre, en boucle.
 * Sans JavaScript (ou avec prefers-reduced-motion), le texte final s'affiche directement.
 */
export const GlitchText = component$<{ lines: string[] }>(({ lines }) => {
  const shown = useSignal<string[]>(lines.map((l) => `> ${l}`));

  // eslint-disable-next-line qwik/no-use-visible-task -- animation côté navigateur uniquement
  useVisibleTask$(({ cleanup }) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const targets = lines.map((l) => `> ${l}`);
    const rand = () => GLYPHS[(Math.random() * GLYPHS.length) | 0];
    let timer: ReturnType<typeof setTimeout>;

    const decodeLine = (i: number, k: number) => {
      const t = targets[i];
      const next = [...shown.value];
      next[i] = t
        .split("")
        .map((c, j) => (j < k || c === " " ? c : rand()))
        .join("");
      shown.value = next;

      if (k <= t.length) {
        timer = setTimeout(() => decodeLine(i, k + 1), 28);
      } else if (i + 1 < targets.length) {
        timer = setTimeout(() => decodeLine(i + 1, 0), 120);
      } else {
        timer = setTimeout(start, 6000);
      }
    };

    const start = () => {
      shown.value = targets.map(() => "");
      decodeLine(0, 0);
    };

    timer = setTimeout(start, 400);
    cleanup(() => clearTimeout(timer));
  });

  return (
    <div class="glass-dark relative min-h-0 flex-1 overflow-hidden rounded-2xl p-5">
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.05)_0px,rgba(255,255,255,0.05)_1px,transparent_1px,transparent_3px)]"
      />
      <p class="sr-only">{lines.join(". ")}</p>
      <div
        aria-hidden="true"
        class="relative font-mono text-sm leading-7 text-[#9ef9e2] [text-shadow:1px_0_rgba(226,61,196,0.6),-1px_0_rgba(43,127,255,0.5)] md:text-base"
      >
        {shown.value.map((l, i) => (
          <p key={i} class="min-h-7 whitespace-pre-wrap">
            {l}
          </p>
        ))}
        <span class="caret inline-block h-4 w-2 translate-y-0.5 bg-[#9ef9e2]" />
      </div>
    </div>
  );
});
