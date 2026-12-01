import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

type Props = { timeZone: string };

/**
 * L'heure à la verticale contre le bord gauche de la mosaïque.
 *
 * Posée à même le fond plutôt que dans une carte : elle habite les
 * interstices, comme sur les références.
 *
 * Rendu serveur volontairement neutre (`--:--`) : l'heure dépend du fuseau du
 * visiteur, la calculer côté serveur produirait un décalage à l'hydratation.
 */
export const MosaicTime = component$<Props>(({ timeZone }) => {
  const heure = useSignal("--:--");

  // eslint-disable-next-line qwik/no-use-visible-task -- l'heure est celle du navigateur
  useVisibleTask$(({ cleanup }) => {
    const fh = new Intl.DateTimeFormat("fr-FR", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
    });
    const tic = () => {
      heure.value = fh.format(new Date());
    };
    tic();
    const id = setInterval(tic, 15_000);
    cleanup(() => clearInterval(id));
  });

  return (
    <p class="text-vertical text-ink/55 pointer-events-none absolute top-1/2 left-3 z-10 -translate-y-1/2 font-mono text-xs font-bold tracking-[0.3em] tabular-nums">
      {heure.value}
    </p>
  );
});
