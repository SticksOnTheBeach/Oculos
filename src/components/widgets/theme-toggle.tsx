import { $, component$, useSignal, useVisibleTask$ } from "@builder.io/qwik";

type Props = {
  /** Taille compacte pour la barre de statut en bas d'écran */
  compact?: boolean;
  tabIndex?: number;
};

/**
 * Bascule clair / sombre synchronisée entre toutes les instances présentes sur
 * la page, persistée dans `localStorage` (avec détection initiale sans flash
 * dans `root.tsx`).
 */
export const ThemeToggle = component$<Props>(({ compact, tabIndex }) => {
  const dark = useSignal(false);

  // eslint-disable-next-line qwik/no-use-visible-task -- lit et synchronise l'état du thème côté navigateur
  useVisibleTask$(({ cleanup }) => {
    const sync = () => {
      dark.value = document.documentElement.classList.contains("dark");
    };
    sync();
    window.addEventListener("theme-change", sync);
    cleanup(() => window.removeEventListener("theme-change", sync));
  });

  const toggle = $(() => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      /* stockage indisponible en navigation privée stricte */
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", next ? "#090e1a" : "#eef3fb");
    dark.value = next;
    window.dispatchEvent(new Event("theme-change"));
  });

  return (
    <button
      type="button"
      tabIndex={tabIndex}
      aria-label={dark.value ? "Passer en mode clair" : "Passer en mode sombre"}
      aria-pressed={dark.value}
      title={dark.value ? "Mode clair" : "Mode sombre"}
      onClick$={toggle}
      class={[
        "text-ink/70 hover:text-ink inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/60 bg-white/45 transition hover:bg-white/80 motion-reduce:transition-none dark:border-white/15 dark:bg-white/10 dark:hover:bg-white/20",
        compact ? "size-7" : "size-8",
      ]}
    >
      {dark.value ? (
        /* Soleil : affiché en mode sombre pour revenir au clair */
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class={compact ? "size-3.5" : "size-4"}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
      ) : (
        /* Lune : affichée en mode clair pour passer au sombre */
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class={compact ? "size-3.5" : "size-4"}
          aria-hidden="true"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      )}
    </button>
  );
});
