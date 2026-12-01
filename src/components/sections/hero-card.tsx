import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";
import { profile } from "~/data/profile";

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

const HeroVideo = component$(() => {
  const videoRef = useSignal<HTMLVideoElement>();

  // eslint-disable-next-line qwik/no-use-visible-task -- met la boucle en pause hors écran ou en mouvement réduit
  useVisibleTask$(({ cleanup }) => {
    const el = videoRef.value;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.pause();
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          void el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      { threshold: 0.1 },
    );

    io.observe(el);
    cleanup(() => {
      io.disconnect();
      el.pause();
    });
  });

  return (
    <video
      ref={videoRef}
      src="/widgets/hero-disc.mp4"
      autoplay
      muted
      loop
      playsInline
      preload="metadata"
      aria-label="Disque chrome holographique en rotation"
      class="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
    />
  );
});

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

    <div class="group relative min-h-64 w-full shrink-0 overflow-hidden rounded-2xl border border-white/70 bg-black shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_44px_-20px_rgba(31,45,72,0.35)] sm:min-h-0 sm:w-52 lg:w-52 xl:w-56 dark:border-white/15 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_18px_44px_-20px_rgba(0,0,0,0.65)]">
      {profile.photo ? (
        <img
          src={profile.photo}
          alt={`Photo de ${profile.name}`}
          width={512}
          height={640}
          class="h-full w-full object-cover"
        />
      ) : (
        <HeroVideo />
      )}
    </div>
  </div>
));
