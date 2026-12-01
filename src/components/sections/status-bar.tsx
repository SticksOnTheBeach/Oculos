import { component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";
import { ThemeToggle } from "~/components/widgets/theme-toggle";

type Props = {
  location: string;
  timeZone: string;
  /** Ce que j'apprends en ce moment (repris de `profile.now`) */
  sujet: string;
  /** Contributions GitHub sur un an ; `null` si l'API n'a rien renvoyé */
  contributions: number | null;
};

/**
 * Le bandeau collé en bas de l'écran, comme sur camelon.app : à gauche un
 * indicateur qui vit, au centre ce sur quoi je travaille, à droite le lieu et
 * l'heure.
 *
 * L'heure est rendue `--:--` côté serveur : elle dépend du fuseau, la calculer
 * au rendu produirait un décalage à l'hydratation (même raison que `Clock`).
 *
 * L'enveloppe est en `pointer-events-none` et seule la pilule reprend les
 * clics : sans cela, la bande transparente qui la borde avalerait les clics
 * sur toute la largeur du bas de page.
 */
export const StatusBar = component$<Props>(
  ({ location, timeZone, sujet, contributions }) => {
    const heure = useSignal("--:--");

    // eslint-disable-next-line qwik/no-use-visible-task -- l'heure est celle du navigateur
    useVisibleTask$(({ cleanup }) => {
      const fmt = new Intl.DateTimeFormat("fr-FR", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
      });
      const tic = () => (heure.value = fmt.format(new Date()));
      tic();
      const id = setInterval(tic, 15_000);
      cleanup(() => clearInterval(id));
    });

    return (
      <div class="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-4 sm:pb-4">
        {/* Trois zones de largeur égale, et non `justify-between` : avec ce
            dernier, dès que la zone de gauche disparaît en petit écran, le
            centre se décale. Chaque zone garde sa cellule, seul son contenu
            se masque. */}
        <div class="glass frame pointer-events-auto mx-auto grid max-w-[1400px] grid-cols-[1fr_auto_1fr] items-center gap-4 rounded-full px-5 py-2.5 [--radius-card:999px]">
          {/* Gauche : la donnée qui bouge toute seule */}
          <div class="justify-self-start">
            {contributions !== null && (
              <p class="text-ink/60 hidden font-mono text-[11px] whitespace-nowrap sm:block">
                <span class="text-coral font-bold tabular-nums">
                  {contributions}
                </span>{" "}
                contributions / an
              </p>
            )}
          </div>

          {/* Centre : ce sur quoi je suis */}
          <div class="justify-self-center">
            <p class="text-ink/60 hidden items-center gap-2 font-mono text-[11px] whitespace-nowrap md:flex">
              <span class="eyebrow !text-ink/45">En ce moment</span>
              <span class="text-ink/80 font-bold">{sujet}</span>
              <span class="caret text-coral">_</span>
            </p>
          </div>

          {/* Droite : lieu, heure et bascule mode sombre */}
          <div class="text-ink/70 flex items-center gap-2.5 justify-self-end font-mono text-[11px] whitespace-nowrap">
            <span class="relative flex size-2" aria-hidden="true">
              <span class="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
              <span class="relative inline-flex size-2 rounded-full bg-emerald-400" />
            </span>
            {location}
            <span class="bg-ink/15 h-3 w-px" aria-hidden="true" />
            <span class="text-ink font-bold tabular-nums">{heure.value}</span>
            <span class="bg-ink/15 h-3 w-px" aria-hidden="true" />
            <ThemeToggle compact />
          </div>
        </div>
      </div>
    );
  },
);
