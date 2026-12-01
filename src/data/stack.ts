export type Tech = {
  name: string;
  /** Chemin vers le vrai logo officiel dans /public/stack */
  icon: string;
  /** Teinte de la tuile en verre */
  hex: string;
  /** true pour les logos purement noirs (inversés en blanc en mode sombre) */
  invertDark?: boolean;
};

