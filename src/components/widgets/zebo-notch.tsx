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

function formaterTaille(octets: number): string {
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${(octets / 1024).toFixed(1)} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1)} Mo`;
}

function repondreIA(question: string): string {
  const q = question.toLowerCase();
  if (q.includes("stack") || q.includes("rust") || q.includes("langage")) {
    return "Mael code en Rust (Axum, sqlx), TypeScript, Java/Spring Boot, C# et embarqué ESP32.";
  }
  if (q.includes("stage") || q.includes("2027") || q.includes("but")) {
    return "Il est en 2e année de BUT Informatique à Limoges et cherche un stage 2027 en réseaux, cybersécurité ou systèmes.";
  }
  if (q.includes("drone") || q.includes("fpv") || q.includes("embarq")) {
    return "Il monte ses propres drones FPV de A à Z et y développe ses algorithmes embarqués.";
  }
  if (q.includes("contact") || q.includes("mail") || q.includes("github")) {
    return `Tu peux le joindre via la section #contact ou sur GitHub (@${profile.handle}).`;
  }
  if (q.includes("latice") || q.includes("jeu")) {
    return "Latice est jouable directement sur le site depuis l'onglet Apps ou la section Projets !";
  }
  return "Je suis Zebo, l'assistant embarqué de la side notch ! Demande-moi la stack, le stage 2027, les drones FPV ou Latice.";
}

