import type { Project, RepoData } from './types.ts';

export interface Activity {
  type: 'commit' | 'release' | 'repository';
  repo: string;
  date: string;
  title: string;
  url: string;
}

export interface ProjectActivity {
  project: Project;
  /** Del más reciente al más antiguo. */
  items: Activity[];
}

/** Solo hechos verificables en GitHub, agrupados por proyecto y por fecha. */
export function buildActivity(projects: Project[], repos: RepoData[]): ProjectActivity[] {
  const byName = new Map(repos.map((r) => [r.name, r]));

  return projects
    .filter((project) => project.repositories.length > 0)
    .map((project) => ({
      project,
      items: project.repositories
        .flatMap(({ name }): Activity[] => {
          const repo = byName.get(name)!;
          return [
            { type: 'repository', repo: name, date: repo.createdAt, title: 'Repositorio creado', url: repo.url },
            ...repo.commits.map((c) => ({ type: 'commit' as const, repo: name, date: c.date, title: c.message, url: c.url })),
            ...repo.releases.map((r) => ({
              type: 'release' as const,
              repo: name,
              date: r.publishedAt,
              title: r.name ?? r.tag,
              url: r.url,
            })),
          ];
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    }))
    .sort((a, b) => b.items[0]!.date.localeCompare(a.items[0]!.date));
}
