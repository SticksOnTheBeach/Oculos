/**
 * Récupère les contributions GitHub. Ce code ne tourne QUE sur le serveur
 * (il est appelé depuis un routeLoader$), donc le token n'arrive jamais dans le navigateur.
 *
 * - Avec GITHUB_TOKEN dans .env → calendrier complet (API GraphQL)
 * - Sans token → juste le nombre de dépôts publics (API REST publique)
 */

export type GithubStats = {
  /** semaines → 7 jours → nombre de contributions */
  weeks: number[][];
  total: number | null;
  publicRepos: number | null;
  source: "graphql" | "rest" | "none";
};

const TTL = 60 * 60 * 1000; // 1 h
let cache: { at: number; data: GithubStats } | null = null;

const emptyWeeks = () => Array.from({ length: 53 }, () => Array(7).fill(0));

