import { parseMetadata } from './metadata.ts';
import type { Project, RepoData } from './types.ts';

/** Une datos de GitHub y metadatos propios. Los metadatos tienen prioridad. */
export function toProject(repo: RepoData): Project {
  const { metadata } = parseMetadata(repo.metadataSource);
  const newestFirst = [...repo.commits].sort((a, b) => b.date.localeCompare(a.date));

  return {
    slug: repo.name.toLowerCase(),
    name: repo.name,
    url: repo.url,
    description: metadata.description ?? (repo.description?.trim() || null),
    // La actividad nunca determina el estado; archivado sí es un hecho verificable.
    status: metadata.status ?? (repo.archived ? 'archived' : 'unknown'),
    stage: metadata.stage ?? null,
    category: metadata.category ?? 'unclassified',
    featured: metadata.featured ?? false,
    goals: metadata.goals ?? [],
    roadmap: metadata.roadmap ?? {},
    languages: Object.entries(repo.languages)
      .sort(([, a], [, b]) => b - a)
      .map(([name]) => name),
    stars: repo.stars,
    forks: repo.forks,
    openIssues: repo.openIssues,
    archived: repo.archived,
    createdAt: repo.createdAt,
    updatedAt: repo.updatedAt,
    lastCommit: newestFirst[0] ?? null,
    releases: repo.releases,
    readme: repo.readme,
    docs: repo.docs,
  };
}
