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

