import type { Project, RepoData } from './types.ts';

export interface Activity {
  type: 'commit' | 'release' | 'repository';
  project: string;
  slug: string;
  date: string;
  title: string;
  url: string;
}

/** Solo hechos verificables en GitHub, del más reciente al más antiguo. */
export function buildActivity(repos: RepoData[], slugOf: (r: RepoData) => Project['slug']): Activity[] {
  return repos
    .flatMap((repo): Activity[] => {
      const base = { project: repo.name, slug: slugOf(repo) };
      return [
        { ...base, type: 'repository', date: repo.createdAt, title: 'Repositorio creado', url: repo.url },
        ...repo.commits.map((c) => ({ ...base, type: 'commit' as const, date: c.date, title: c.message, url: c.url })),
        ...repo.releases.map((r) => ({
          ...base,
          type: 'release' as const,
          date: r.publishedAt,
          title: r.name ?? r.tag,
          url: r.url,
        })),
      ];
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}
