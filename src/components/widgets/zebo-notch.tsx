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

/** Mascotte nuage rose Zebo (éveillée avec suivi des yeux, ou en mode sieste). */
const ZeboMascot = component$<{
  eyeX: number;
  eyeY: number;
  sleeping: boolean;
  petted: boolean;
  size?: "sm" | "lg";
}>(({ eyeX, eyeY, sleeping, petted, size = "lg" }) => {
  const cls = size === "sm" ? "size-11" : "size-16";

  if (sleeping) {
    return (
      <svg viewBox="0 0 96 76" class={cls} aria-hidden="true">
        {/* zZz flottants */}
        <text
          x="44"
          y="16"
          fill="#c4b5fd"
          font-size="9"
          font-weight="800"
          class="zebo-zzz"
        >
          z
        </text>
        <text
          x="52"
          y="11"
          fill="#a78bfa"
          font-size="11"
          font-weight="800"
          class="zebo-zzz-delay"
        >
          Z
        </text>
        {/* Cadre de lit en bois */}
        <rect x="8" y="34" width="6" height="34" rx="2" fill="#9a6345" />
        <rect x="80" y="46" width="6" height="22" rx="2" fill="#9a6345" />
        <rect x="8" y="57" width="78" height="7" rx="2" fill="#9a6345" />
        {/* Oreiller */}
        <rect x="14" y="45" width="22" height="12" rx="5" fill="#f3f4f6" />
        {/* Bonnet de nuit bleu */}
        <path
          d="M12 37 C10 22, 22 18, 30 22 C24 26, 20 33, 18 42 Z"
          fill="#4b6ef5"
        />
        <circle cx="29" cy="21" r="3" fill="#ffffff" />
        {/* Nuage rose qui dort */}
        <path
          d="M19 42 C16 33, 23 24, 32 25 C38 22, 46 27, 45 36 C47 45, 39 50, 29 50 C22 50, 18 47, 19 42 Z"
          fill="#ffd9ea"
        />
        {/* Yeux fermés et bouche qui dort */}
        <path
          d="M27 36 Q29.5 39 32 36"
          fill="none"
          stroke="#352333"
          stroke-width="1.8"
          stroke-linecap="round"
        />
        <path
          d="M36 36 Q38.5 39 41 36"
          fill="none"
          stroke="#352333"
          stroke-width="1.8"
          stroke-linecap="round"
        />
        <circle
          cx="34"
          cy="42"
          r="1.8"
          fill="none"
          stroke="#352333"
          stroke-width="1.5"
        />
        {/* Couette lavande */}
        <path
          d="M36 57 L36 38 C36 29, 49 27, 56 36 L77 38 C81 38, 82 41, 82 45 L82 57 Z"
          fill="#9c7df7"
        />
        <path
          d="M41 53 L41 40 C41 36, 44 34, 46 34"
          fill="none"
          stroke="#c9b8ff"
          stroke-width="2.5"
          stroke-linecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 100 84"
      class={[
        cls,
        "transition-transform duration-300 motion-reduce:transition-none",
        petted ? "scale-110 -rotate-3" : "",
      ]}
      aria-hidden="true"
    >
      {/* Nuage rose fidèle à side-notch.webp */}
      <path
        d="M25 69 C11 69, 7 58, 12 49 C7 41, 13 29, 25 29 C28 13, 47 7, 61 15 C68 19, 71 25, 72 30 C85 31, 92 43, 86 55 C84 65, 76 70, 62 70 Z"
        fill="#ffd9ea"
      />
      {/* Doux reflet sur le sommet du nuage */}
      <path
        d="M35 20 C42 15, 53 15, 60 20"
        fill="none"
        stroke="#fff3f8"
        stroke-width="3"
        stroke-linecap="round"
        opacity="0.7"
      />
      {/* Joues roses quand on le caresse */}
      {petted && (
        <>
          <ellipse
            cx="33"
            cy="54"
            rx="5"
            ry="2.8"
            fill="#ff8ec4"
            opacity="0.7"
          />
          <ellipse
            cx="67"
            cy="54"
            rx="5"
            ry="2.8"
            fill="#ff8ec4"
            opacity="0.7"
          />
        </>
      )}
      {/* Visage qui suit le curseur */}
      <g
        style={{
          transform: `translate(${eyeX.toFixed(1)}px, ${eyeY.toFixed(1)}px)`,
        }}
        class="transition-transform duration-75 ease-out motion-reduce:transition-none"
      >
        <g class="zebo-eyes">
          <rect
            x="38"
            y="38"
            width="6.5"
            height="12.5"
            rx="3.2"
            fill="#352333"
          />
          <rect
            x="57"
            y="39"
            width="6.5"
            height="12.5"
            rx="3.2"
            fill="#352333"
          />
        </g>
        <path
          d={petted ? "M44 54 Q50.5 62 57 54" : "M45 55 Q50.5 61 56 55"}
          fill="none"
          stroke="#352333"
          stroke-width="3"
          stroke-linecap="round"
        />
      </g>
    </svg>
  );
});

