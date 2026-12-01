import {
  component$,
  useSignal,
  useVisibleTask$,
  type QRL,
} from "@builder.io/qwik";
import { profile } from "~/data/profile";

type Props = {
  /** Fermeture demandée : Échap, clic sur le fond, croix ou envoi réussi. */
  onFermer$: QRL<() => void>;
};

/**
 * Fenêtre de contact.
 *
 * Il n'y a pas de serveur derrière ce portfolio : le formulaire compose donc
 * un `mailto:` tout prêt — objet et corps remplis — et laisse le visiteur
 * appuyer sur « Envoyer » dans son propre client mail. Rien n'est transmis à
 * un tiers, aucune clé à cacher, et le message arrive vraiment.
 *
 * Si `profile.email` est vide, le formulaire n'aurait nulle part où aller : on
 * le dit franchement et on renvoie vers GitHub plutôt que de laisser le
 * visiteur écrire dans le vide.
 */
export const ContactModal = component$<Props>(({ onFermer$ }) => {
  const panneauRef = useSignal<HTMLDivElement>();
  const premierChampRef = useSignal<HTMLInputElement>();
  const nom = useSignal("");
  const courriel = useSignal("");
  const sujet = useSignal("");
  const message = useSignal("");

  const destinataire = profile.email;

  // eslint-disable-next-line qwik/no-use-visible-task -- focus, Échap et blocage du défilement
  useVisibleTask$(({ cleanup }) => {
    // En mode repli il n'y a pas de champ : on focalise alors le premier
    // élément atteignable, sinon un visiteur au clavier atterrit dans le vide.
    (
      premierChampRef.value ??
      panneauRef.value?.querySelector<HTMLElement>("button, a[href]")
    )?.focus();

    // Le fond ne doit pas défiler derrière la fenêtre.
    const debordement = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        void onFermer$();
        return;
      }
      // Piège à focus : Tab ne doit pas sortir de la fenêtre.
      if (e.key !== "Tab") return;
      const panneau = panneauRef.value;
      if (!panneau) return;
      const cibles = panneau.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])',
      );
      if (cibles.length === 0) return;
      const premier = cibles[0];
      const dernier = cibles[cibles.length - 1];
      if (e.shiftKey && document.activeElement === premier) {
        e.preventDefault();
        dernier.focus();
      } else if (!e.shiftKey && document.activeElement === dernier) {
        e.preventDefault();
        premier.focus();
      }
    };

    document.addEventListener("keydown", surTouche);
    cleanup(() => {
      document.removeEventListener("keydown", surTouche);
      document.body.style.overflow = debordement;
    });
  });

  return (
    <div
      class="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6"
      role="presentation"
      onClick$={(e, el) => {
        // Seul un clic sur le fond ferme : sans ce test, un clic qui part du
        // formulaire et finit sur le fond refermerait la fenêtre.
        if (e.target === el) void onFermer$();
      }}
    >
      <div
        aria-hidden="true"
        class="absolute inset-0 bg-black/55 backdrop-blur-md"
      />

      <div
        ref={panneauRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="contact-titre"
        class="glass frame rounded-card text-ink relative z-10 w-full max-w-lg overflow-hidden p-6 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.75)] dark:text-[#eef3fb]"
      >
        <div class="flex items-start justify-between gap-4">
          <div>
            <p class="eyebrow">Contact</p>
            <h2 id="contact-titre" class="font-display mt-1 text-3xl">
              Un stage, un projet, une question&nbsp;?
            </h2>
          </div>
          <button
            type="button"
            aria-label="Fermer"
            onClick$={() => onFermer$()}
            class="text-ink/60 hover:text-ink flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/50 bg-white/35 text-lg transition hover:bg-white/60 motion-reduce:transition-none dark:border-white/15 dark:bg-white/10 dark:text-white/70 dark:hover:bg-white/20 dark:hover:text-white"
          >
            ✕
          </button>
        </div>

        {destinataire ? (
          <form
            preventdefault:submit
            onSubmit$={() => {
              const corps = `${message.value}\n\n— ${nom.value} (${courriel.value})`;
              const lien =
                `mailto:${destinataire}` +
                `?subject=${encodeURIComponent(sujet.value || "Contact depuis le portfolio")}` +
                `&body=${encodeURIComponent(corps)}`;
              window.location.href = lien;
              void onFermer$();
            }}
            class="mt-5 flex flex-col gap-3"
          >
            <div class="flex flex-col gap-3 sm:flex-row">
              <label class="flex flex-1 flex-col gap-1.5">
                <span class="eyebrow">Nom</span>
                <input
                  ref={premierChampRef}
                  required
                  type="text"
                  autoComplete="name"
                  value={nom.value}
                  onInput$={(_, el) => (nom.value = el.value)}
                  class="border-ink/15 focus:border-coral w-full rounded-xl border bg-white/55 px-3 py-2 text-sm outline-none dark:border-white/15 dark:bg-white/8"
                />
              </label>
              <label class="flex flex-1 flex-col gap-1.5">
                <span class="eyebrow">Email</span>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={courriel.value}
                  onInput$={(_, el) => (courriel.value = el.value)}
                  class="border-ink/15 focus:border-coral w-full rounded-xl border bg-white/55 px-3 py-2 text-sm outline-none dark:border-white/15 dark:bg-white/8"
                />
              </label>
            </div>

            <label class="flex flex-col gap-1.5">
              <span class="eyebrow">Sujet</span>
              <input
                type="text"
                placeholder="Proposition de stage, question, autre…"
                value={sujet.value}
                onInput$={(_, el) => (sujet.value = el.value)}
                class="border-ink/15 focus:border-coral placeholder:text-ink/35 w-full rounded-xl border bg-white/55 px-3 py-2 text-sm outline-none dark:border-white/15 dark:bg-white/8 dark:placeholder:text-white/30"
              />
            </label>

            <label class="flex flex-col gap-1.5">
              <span class="eyebrow">Message</span>
              <textarea
                required
                rows={5}
                value={message.value}
                onInput$={(_, el) => (message.value = el.value)}
                class="border-ink/15 focus:border-coral w-full resize-y rounded-xl border bg-white/55 px-3 py-2 text-sm outline-none dark:border-white/15 dark:bg-white/8"
              />
            </label>

            <p class="text-ink/55 mt-1 text-xs dark:text-white/50">
              Le message s'ouvrira dans ton logiciel de mail, prêt à partir.
            </p>

            <button
              type="submit"
              class="from-coral to-magenta mt-1 cursor-pointer rounded-2xl bg-gradient-to-br px-5 py-3 font-mono text-xs font-bold tracking-[0.2em] text-white uppercase shadow-[0_14px_34px_-12px_rgba(226,61,196,0.8)] transition hover:brightness-110 motion-reduce:transition-none"
            >
              Envoyer
            </button>
          </form>
        ) : (
          <div class="mt-5 flex flex-col gap-4">
            <p class="text-ink/70 text-sm dark:text-white/70">
              Aucune adresse mail n'est renseignée pour l'instant, le formulaire
              n'aurait nulle part où envoyer ton message. En attendant, le plus
              simple est de passer par GitHub.
            </p>
            <a
              href={profile.github}
              target="_blank"
              rel="noreferrer"
              class="from-coral to-magenta w-fit rounded-2xl bg-gradient-to-br px-5 py-3 font-mono text-xs font-bold tracking-[0.2em] text-white uppercase shadow-[0_14px_34px_-12px_rgba(226,61,196,0.8)] transition hover:brightness-110 motion-reduce:transition-none"
            >
              Ouvrir GitHub ↗
            </a>
          </div>
        )}
      </div>
    </div>
  );
});
