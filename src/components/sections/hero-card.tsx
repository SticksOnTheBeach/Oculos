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

const LinkPill = component$<{
  href: string;
  label: string;
  download?: boolean;
}>(({ href, label, download }) => (
  <a
    href={href}
    target={href.startsWith("http") ? "_blank" : undefined}
    rel="noreferrer"
    download={download}
    class="text-ink/75 hover:text-ink rounded-full border border-white/70 bg-white/45 px-3.5 py-1.5 text-sm font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md transition hover:-translate-y-px hover:bg-white/80 motion-reduce:transition-none dark:border-white/15 dark:bg-white/8 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] dark:hover:bg-white/15"
  >
    {label}
  </a>
));

export const HeroCard = component$(() => (
  <div class="flex min-h-0 flex-1 flex-col gap-6 sm:flex-row">
    <div class="flex flex-1 flex-col justify-between gap-6">
      <div>
        <h1 class="font-display text-[clamp(3.5rem,11vw,7rem)]">
          {profile.name}
        </h1>
        <p class="eyebrow mt-3">@{profile.handle}</p>
      </div>

      <div>
        <p class="font-display text-3xl md:text-4xl">
          <span class="from-violet via-magenta to-coral bg-gradient-to-br bg-clip-text text-transparent">
            {profile.role}
          </span>
        </p>
        <p class="text-ink/70 mt-1 font-semibold">{profile.focus}</p>
        <p class="text-ink/65 mt-3 max-w-md font-mono text-sm leading-relaxed">
          {profile.tagline}
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <LinkPill href={profile.github} label="GitHub ↗" />
        {profile.linkedin && (
          <LinkPill href={profile.linkedin} label="LinkedIn ↗" />
        )}
        {profile.cv && <LinkPill href={profile.cv} label="CV ↓" download />}
        {profile.email && (
          <LinkPill href={`mailto:${profile.email}`} label="Email" />
        )}
      </div>
    </div>

    <div class="group relative w-full shrink-0 overflow-hidden rounded-2xl border border-white/70 bg-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_44px_-20px_rgba(31,45,72,0.35)] backdrop-blur-md sm:w-52 lg:w-52 xl:w-56 dark:border-white/15 dark:bg-white/[0.06] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_18px_44px_-20px_rgba(0,0,0,0.65)]">
      {profile.photo ? (
        <img
          src={profile.photo}
          alt={`Photo de ${profile.name}`}
          width={512}
          height={640}
          class="h-full w-full object-cover"
        />
      ) : (
        <div class="flex h-full items-center">
          <PixelMonogram />
        </div>
      )}
    </div>
  </div>
));
