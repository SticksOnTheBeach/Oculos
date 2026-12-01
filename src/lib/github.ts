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

export async function getGithubStats(
  login: string,
  token: string | undefined,
): Promise<GithubStats> {
  if (cache && Date.now() - cache.at < TTL) return cache.data;

  let data: GithubStats = {
    weeks: emptyWeeks(),
    total: null,
    publicRepos: null,
    source: "none",
  };

  try {
    if (token) {
      const res = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Agent": "mael-portfolio",
        },
        body: JSON.stringify({
          query: `query($login: String!) {
            user(login: $login) {
              repositories(privacy: PUBLIC) { totalCount }
              contributionsCollection {
                contributionCalendar {
                  totalContributions
                  weeks { contributionDays { contributionCount } }
                }
              }
            }
          }`,
          variables: { login },
        }),
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const json = await res.json();
        const user = json?.data?.user;
        const cal = user?.contributionsCollection?.contributionCalendar;
        if (cal) {
          data = {
            weeks: cal.weeks.map((w: { contributionDays: { contributionCount: number }[] }) =>
              w.contributionDays.map((d) => d.contributionCount),
            ),
            total: cal.totalContributions,
            publicRepos: user.repositories?.totalCount ?? null,
            source: "graphql",
          };
        }
      }
    } else {
      const res = await fetch(`https://api.github.com/users/${login}`, {
        headers: { "User-Agent": "mael-portfolio" },
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const json = await res.json();
        data = { ...data, publicRepos: json.public_repos ?? null, source: "rest" };
      }
    }
  } catch {
    // GitHub injoignable : on garde la grille vide plutôt que de casser la page
  }

  cache = { at: Date.now(), data };
  return data;
}
