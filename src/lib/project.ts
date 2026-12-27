import { parseMetadata } from './metadata.ts';
import type { Metadata, Project, RepoData } from './types.ts';

interface Entry {
  repo: RepoData;
  metadata: Metadata;
}

const activityOf = (repo: RepoData) =>
  repo.commits.reduce((latest, c) => (c.date > latest ? c.date : latest), '') || repo.createdAt;

const slugOf = ({ repo, metadata }: Entry) => metadata.id ?? repo.name.toLowerCase();

/**
 * Agrupa repositorios en proyectos solo según lo declarado: el mismo `id`, o la
 * lista `repositories` de otro repositorio. Cada repositorio queda en un único proyecto.
 */
export function groupRepos(repos: RepoData[]): Map<string, RepoData[]> {
  const entries = repos.map((repo) => ({ repo, metadata: parseMetadata(repo.metadataSource).metadata }));
  const assigned = new Map<RepoData, string>();

  for (const entry of entries) {
    for (const name of entry.metadata.repositories ?? []) {
      const other = entries.find((e) => e.repo.name.toLowerCase() === name.toLowerCase());
      // Si dos proyectos reclaman el mismo repositorio, gana el primero; un `id` propio manda.
      if (other && other !== entry && !other.metadata.id && !assigned.has(other.repo)) {
        assigned.set(other.repo, slugOf(entry));
      }
    }
  }

  const groups = new Map<string, RepoData[]>();
  for (const entry of entries) {
    const slug = assigned.get(entry.repo) ?? slugOf(entry);
    groups.set(slug, [...(groups.get(slug) ?? []), entry.repo]);
  }
  return groups;
}

function toProject(slug: string, repos: RepoData[]): Project {
  const entries = repos.map((repo) => ({ repo, metadata: parseMetadata(repo.metadataSource).metadata }));
  // Principal: el que declara la lista, el que da nombre al proyecto o el primero.
  const main =
    entries.find((e) => e.metadata.repositories?.length) ??
    entries.find((e) => e.repo.name.toLowerCase() === slug) ??
    entries[0]!;
  const ordered = [main, ...entries.filter((e) => e !== main)];
  // Los metadatos del principal mandan; el resto solo completa huecos.
  const pick = <K extends keyof Metadata>(key: K): Metadata[K] =>
    ordered.find((e) => e.metadata[key] !== undefined)?.metadata[key];

  const bytes = new Map<string, number>();
  for (const repo of repos) {
    for (const [name, size] of Object.entries(repo.languages)) bytes.set(name, (bytes.get(name) ?? 0) + size);
  }

  return {
    slug,
    name: pick('name') ?? main.repo.name,
    url: main.repo.url,
    description: pick('description') ?? (main.repo.description?.trim() || null),
    // La actividad nunca determina el estado; archivado sí es un hecho verificable.
    status: pick('status') ?? (repos.every((r) => r.archived) ? 'archived' : 'unknown'),
    phase: pick('phase') ?? null,
    category: pick('category') ?? 'unclassified',
    featured: pick('featured') ?? false,
    order: pick('order') ?? null,
    goals: pick('goals') ?? [],
    roadmap: pick('roadmap') ?? {},
    repositories: ordered.map(({ repo }) => ({
      name: repo.name,
      url: repo.url,
      description: repo.description?.trim() || null,
      primary: repo === main.repo,
      archived: repo.archived,
      lastActivity: activityOf(repo),
    })),
    languages: [...bytes].sort(([, a], [, b]) => b - a).map(([name]) => name),
    openIssues: repos.reduce((sum, r) => sum + r.openIssues, 0),
    createdAt: repos.map((r) => r.createdAt).sort()[0]!,
    lastActivity: repos.map(activityOf).sort().at(-1)!,
    releases: repos.flatMap((r) => r.releases).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    docs: ordered.flatMap(({ repo }) =>
      (repo.docs ?? []).map((path) => ({
        label: repos.length > 1 ? `${repo.name}: ${path}` : path,
        url: `${repo.url}/blob/HEAD/${path.split('/').map(encodeURIComponent).join('/')}`,
      })),
    ),
  };
}

export const toProjects = (repos: RepoData[]): Project[] =>
  [...groupRepos(repos)].map(([slug, members]) => toProject(slug, members));
