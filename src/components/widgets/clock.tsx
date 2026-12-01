import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

type Props = { timeZone: string; location: string };

/** Heure locale en direct. Côté serveur on affiche --:-- puis le navigateur prend le relais. */
export const Clock = component$<Props>(({ timeZone, location }) => {
  const time = useSignal("--:--");
  const date = useSignal("");

  // eslint-disable-next-line qwik/no-use-visible-task -- l'heure doit être celle du navigateur
  useVisibleTask$(({ cleanup }) => {
    const fmtTime = new Intl.DateTimeFormat("fr-FR", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
    });
    const fmtDate = new Intl.DateTimeFormat("fr-FR", {
      timeZone,
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    const tick = () => {
      const now = new Date();
      time.value = fmtTime.format(now);
      date.value = fmtDate.format(now);
    };
    tick();
    const id = setInterval(tick, 15_000);
    cleanup(() => clearInterval(id));
  });

  return (
    <div class="flex min-h-0 flex-1 flex-col justify-between">
      <div class="text-ink/65 flex items-center gap-2 text-sm font-medium">
        <span class="relative flex size-2">
          <span class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
          <span class="relative inline-flex size-2 rounded-full bg-emerald-400" />
        </span>
        {location}
      </div>
      <div>
        <p class="font-display text-6xl tabular-nums">{time.value}</p>
        <p class="text-ink/60 mt-2 font-mono text-xs first-letter:uppercase">
          {date.value || " "}
        </p>
      </div>
    </div>
  );
});
