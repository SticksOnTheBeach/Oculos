/**
 * ─────────────────────────────────────────────────────────────
 *  TON CONTENU — tout ce qui s'affiche sur le site est ici.
 *  Tu n'as normalement pas besoin de toucher aux composants.
 * ─────────────────────────────────────────────────────────────
 *
 *  Les champs laissés vides ("") sont simplement masqués sur le site.
 */

export const profile = {
  name: "Mael",
  handle: "SticksOnTheBeach",
  role: "Étudiant développeur",
  focus: "Réseaux · Sécurité · Systèmes",
  tagline:
    "Je développe des trucs qui tournent ( et j'sais pas comment ), genre ce site, bah j'sais pas comment il tient MAIS il tient donc c'est cool ",

  /** Mets ta photo dans /public (ex. public/me.jpg) puis écris "/me.jpg" ici. */
  photo: "",

  location: "Limoges, FR",
  timeZone: "Europe/Paris",

  /** TODO : à compléter, sinon le bouton Contact renvoie vers GitHub */
  email: "retault.mael06@gmail.com",
  linkedin: "",
  /** Mets ton CV dans /public (ex. public/cv.pdf) puis écris "/cv.pdf" ici. */
  cv: "",

  github: "https://github.com/SticksOnTheBeach",

  about: [
    "Étudiant en 2e année de BUT Informatique à l'IUT du Limousin.",
    "Je m'oriente vers les réseaux et la cybersécurité, avec l'objectif d'entrer en école d'ingénieur dans ce domaine après mon BUT.",
    "À côté, je m'amuse à construire mes propres drones FPV et j'y code des algorithmes embarqués (des algorithmes qui ont notamment besoin de caméra évenementielles). Ça me garde un pied dans l'électronique.",
  ],

  /** Carte « En ce moment » */
  now: {
    title: "Rust",
    detail:
      "Programmation système, sockets TCP/UDP, et le backend d'Auris en Axum + sqlx.",
  },

  /** Petites phrases du bloc « glitch » */
  manifesto: [
    "comprendre avant de copier",
    "le code simple est souvent le bon",
    "finir, puis améliorer",
    "un réseau isolé est un réseau tranquille",
    "chaque bug cache une leçon",
    "mesurer avant d'optimiser",
  ],
};

export type TimelineItem = {
  period: string;
  title: string;
  place: string;
  detail: string;
  /** true = étape à venir (affichée en pointillés) */
  upcoming?: boolean;
};

/** TODO : vérifie les années */
export const timeline: TimelineItem[] = [
  {
    period: "2025",
    title: "Baccalauréat",
    place: "Lycée",
    detail: "Option maths expertes (arithmétique, congruences).",
  },
  {
    period: "2025 — 2028",
    title: "BUT Informatique",
    place: "IUT du Limousin",
    detail: "Dev full-stack, réseaux, programmation système, cryptographie.",
  },
  {
    period: "2027",
    title: "Stage de BUT 2",
    place: "Recherche en cours",
    detail: "Idéalement en réseaux, sécurité ou systèmes embarqués.",
    upcoming: true,
  },
  {
    period: "Après le BUT",
    title: "Cycle ingénieur",
    place: "Parcours cybersécurité",
    detail: "Objectif : travailler dans les réseaux et la sécurité.",
    upcoming: true,
  },
];
