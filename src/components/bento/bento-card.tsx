import { component$, Slot } from "@builder.io/qwik";

type Props = {
  class?: string;
  /** Petit titre en haut à gauche (style "label" en mono) */
  label?: string;
  id?: string;
};

/**
 * La carte de base de la grille : verre dépoli clair, texture de carrés
 * arrondis et anneau intérieur qui double le bord (effet « verre épais »).
 * `isolate` crée un contexte d'empilement pour que la texture en -z-10
 * reste derrière le contenu sans passer sous la carte.
 *
 * `flex flex-col` n'est pas cosmétique. L'étiquette et le contenu sont deux
 * enfants de la même boîte : un contenu en `h-full` valait 100 % de la carte
 * ENTIÈRE, pas de la place qui reste sous l'étiquette, et débordait donc
 * exactement de sa hauteur — que `overflow-hidden` rognait en silence (la
 * date de l'horloge, le bas de « À propos »…). Les contenus qui doivent
 * remplir la carte prennent `min-h-0 flex-1`, jamais `h-full`.
 */
export const BentoCard = component$<Props>(({ class: cls, label, id }) => (
  <section
    id={id}
    class={[
      "glass frame group/card rounded-card relative isolate flex flex-col overflow-hidden p-5",
      "transition-shadow duration-500 hover:shadow-[0_32px_90px_-30px_rgba(31,45,72,0.42)] motion-reduce:transition-none",
      cls,
    ]}
  >
    {/* texture : carrés arrondis de 40px, très peu contrastés */}
    <div
      aria-hidden="true"
      class="tiles pointer-events-none absolute inset-0 -z-10"
    />
    {label && <p class="eyebrow mb-3 shrink-0">{label}</p>}
    <Slot />
  </section>
));
