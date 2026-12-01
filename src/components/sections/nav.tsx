import { $, component$, useOnDocument, useSignal } from "@builder.io/qwik";
import { ThemeToggle } from "~/components/widgets/theme-toggle";
import { profile } from "~/data/profile";

const LINKS = [
  { href: "#profil", label: "Profil" },
  { href: "#domaines", label: "Domaines" },
  { href: "#projets", label: "Projets" },
  { href: "#parcours", label: "Parcours" },
];

