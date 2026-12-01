/**
 * Tes projets et tes domaines.
 *
 * - `projects`  → les grandes bandes colorées de l'accordéon (tes meilleurs projets)
 * - `domains`   → les tuiles de couleur de la section Domaines
 */

export type DomainId = "secu" | "systeme" | "embarque" | "web" | "apps";

export type Project = {
  slug: string;
  name: string;
  /** Une phrase courte */
  tagline: string;
  /** 2-3 phrases max */
  description: string;
  stack: string[];
  status: "En ligne" | "En cours" | "Terminé" | "Prototype";
  /** Couleur de la bande */
  color: string;
  domain: DomainId;
  /** Lien GitHub ou site. Laisse vide si le dépôt est privé. */
  url?: string;
  /** Démo jouable sur ce site (route interne). Prioritaire sur `url` au clic. */
  demo?: string;
  /** Événement fenêtre à déclencher pour lancer le projet directement dans la page. */
  launchEvent?: string;
  /** Capture d'écran dans /public (ex. "/projects/auris.png"). Sinon un visuel est généré. */
  screenshot?: string;
};

export const projects: Project[] = [
  {
    slug: "auris",
    name: "Auris",
    tagline: "Pointage d'évacuation par badges RFID",
    description:
      "Des bornes RFID sur un réseau local isolé enregistrent qui est sorti du bâtiment. Le serveur n'accepte que les IP/MAC autorisées et stocke chaque scan.",
    stack: ["Rust", "Axum", "sqlx", "PostgreSQL", "Docker", "ESP32", "RC522"],
    status: "En cours",
    color: "#E5432D",
    domain: "secu",
  },
  {
    slug: "saoe",
    name: "SAOE",
    tagline: "Plan de salle d'examens pour l'IUT",
    description:
      "Outil de placement d'étudiants en salle d'examen, développé en équipe. J'ai repris le back-end pour rendre la gestion des promotions et des groupes entièrement dynamique : ils étaient écrits en dur au démarrage, ce qui interdisait toute extension à un autre département.",
    stack: [
      "Java",
      "Spring Boot",
      "Timefold",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Vite",
    ],
    status: "En cours",
    color: "#1C9E78",
    domain: "web",
  },
  {
    slug: "side-notch",
    name: "Zebo",
    tagline: "Une île interactive sur le côté de l'écran Mac",
    description:
      "Une « side notch » qui s'ouvre au survol : raccourcis d'apps, onglet IA, zone de dépôt de fichiers et Zebo, une petite mascotte nuage qui suit le curseur des yeux.",
    stack: ["macOS", "UI native"],
    status: "En cours",
    color: "#6A35F2",
    domain: "apps",
    launchEvent: "launch-zebo",
    screenshot: "/projects/side-notch.webp",
  },
  {
    slug: "mam",
    name: "MAM",
    tagline: "Site d'une maison d'assistantes maternelles",
    description:
      "Site complet pour la Maison des p'tites souris vertes, du front au back, déployé sur un VPS que je gère moi-même.",
    stack: ["React", "TypeScript", "Express", "Drizzle", "VPS"],
    status: "En ligne",
    color: "#E23DC4",
    domain: "web",
    url: "https://mam-les-ptites-souris-vertes.fr",
    screenshot: "/projects/mam.webp",
  },
  {
    slug: "latice",
    name: "Latice",
    demo: "/jeux/latice/",
    tagline: "Jeu de plateau en équipe",
    description:
      "Adaptation du jeu Latice en JavaFX, en équipe de trois : règles, score, animations et boutique d'actions.",
    stack: ["Java", "JavaFX", "Git"],
    status: "Terminé",
    color: "#2F6BFF",
    domain: "apps",
    screenshot: "/projects/latice.webp",
  },
];

export type Domain = {
  id: DomainId;
  title: string;
  /** Couleur de fond de la carte (les codes HEX/RGB/HSL… sont calculés automatiquement) */
  color: string;
  /**
   * Ce que tu as fait dans ce domaine.
   * ATTENTION : plus affiché nulle part depuis le retrait du panneau de
   * survol. Les données sont gardées en attendant de leur trouver une place.
   */
  items: { name: string; detail: string }[];
};

