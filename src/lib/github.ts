/**
 * Récupère les contributions GitHub. Ce code ne tourne QUE sur le serveur
 * (il est appelé depuis un routeLoader$), donc le token n'arrive jamais dans le navigateur.
 *
 * - Avec GITHUB_TOKEN dans .env → calendrier complet (API GraphQL)
 * - Sans token → juste le nombre de dépôts publics (API REST publique)
 */

