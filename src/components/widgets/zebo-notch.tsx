import {
  $,
  component$,
  useSignal,
  useStore,
  useVisibleTask$,
  type QRL,
} from "@builder.io/qwik";
import { profile } from "~/data/profile";

type Onglet = "zebo" | "apps" | "ia" | "drop";
type Cote = "right" | "left";

type FichierDepose = {
  nom: string;
  taille: string;
};

const PHRASES_ZEBO = [
  "SOON… In progress…",
  "Je suis ton curseur des yeux 👀",
  "Glisse la poignée ⋮⋮ pour me balader !",
  "Essaie le mode sieste 💤",
  "Dépose un fichier dans l'onglet Drop !",
];

const QUESTIONS_IA = [
  { label: "Stack", q: "Quelle est la stack de Mael ?" },
  { label: "Stage 2027", q: "Mael cherche un stage ?" },
  { label: "Drones FPV", q: "Parle-moi des drones FPV" },
  { label: "Contact", q: "Comment contacter Mael ?" },
];

