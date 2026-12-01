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

