import { parseMetadata } from './metadata.ts';
import type { Metadata, Project, RepoData } from './types.ts';

/** Ficha local de src/projects/. Tiene prioridad sobre project.yml y GitHub. */
export interface Ficha {
  slug: string;
  metadata: Metadata;
}

interface Entry {
  repo: RepoData;
  metadata: Metadata;
}

const activityOf = (repo: RepoData) =>
  repo.commits.reduce((latest, c) => (c.date > latest ? c.date : latest), '') || repo.createdAt;

const slugOf = ({ repo, metadata }: Entry) => metadata.id ?? repo.name.toLowerCase();

function toEntries(repos: RepoData[], fichas: Ficha[]): Entry[] {
  return repos.map((repo) => {
    const name = repo.name.toLowerCase();
    const ficha = fichas.find((f) => (f.metadata.repository?.toLowerCase() ?? f.slug) === name);
    const remote = parseMetadata(repo.metadataSource).metadata;
    return { repo, metadata: ficha ? { ...remote, ...ficha.metadata, id: ficha.slug } : remote };
  });
}

/**
 * Agrupa repositorios en proyectos solo según lo declarado: el mismo `id`, o la
 * lista `repositories` de otro repositorio. Cada repositorio queda en un único proyecto.
 */
function groupEntries(entries: Entry[]): Map<string, Entry[]> {
  const assigned = new Map<Entry, string>();

  for (const entry of entries) {
    for (const name of entry.metadata.repositories ?? []) {
      const other = entries.find((e) => e.repo.name.toLowerCase() === name.toLowerCase());
      // Si dos proyectos reclaman el mismo repositorio, gana el primero; un `id` propio manda.
      if (other && other !== entry && !other.metadata.id && !assigned.has(other)) {
        assigned.set(other, slugOf(entry));
      }
    }
  }

  const groups = new Map<string, Entry[]>();
  for (const entry of entries) {
    const slug = assigned.get(entry) ?? slugOf(entry);
    groups.set(slug, [...(groups.get(slug) ?? []), entry]);
  }
  return groups;
}

function toProject(slug: string, entries: Entry[], ficha: Metadata): Project {
  const repos = entries.map((e) => e.repo);
  // Principal: el declarado, el que da nombre al proyecto o el primero.
  const main =
    entries.find((e) => e.repo.name.toLowerCase() === ficha.repository?.toLowerCase()) ??
    entries.find((e) => e.metadata.repositories?.length) ??
    entries.find((e) => e.repo.name.toLowerCase() === slug) ??
    entries[0];
  const ordered = main ? [main, ...entries.filter((e) => e !== main)] : [];
  const sources = [ficha, ...ordered.map((e) => e.metadata)];
  // La ficha manda; después el repositorio principal; el resto solo completa huecos.
  const pick = <K extends keyof Metadata>(key: K): Metadata[K] => sources.find((m) => m[key] !== undefined)?.[key];

  const bytes = new Map<string, number>();
  for (const repo of repos) {
    for (const [name, size] of Object.entries(repo.languages)) bytes.set(name, (bytes.get(name) ?? 0) + size);
  }

  return {
    slug,
    name: pick('name') ?? main?.repo.name ?? slug,
    code: pick('code') ?? null,
    tagline: pick('tagline') ?? null,
    description: pick('description') ?? (main?.repo.description?.trim() || null),
    url: main?.repo.url ?? null,
    // La actividad nunca determina el estado; archivado sí es un hecho verificable.
    status: pick('status') ?? (repos.length && repos.every((r) => r.archived) ? 'archived' : 'unknown'),
    phase: pick('phase') ?? null,
    category: pick('category') ?? 'unclassified',
    featured: pick('featured') ?? false,
    order: pick('order') ?? null,
    technologies: pick('technologies') ?? [...bytes].sort(([, a], [, b]) => b - a).map(([name]) => name),
    website: pick('website') ?? main?.repo.website ?? null,
    documentation: pick('documentation') ?? null,
    license: pick('license') ?? main?.repo.license ?? null,
    cover: pick('cover') ?? null,
    gallery: pick('gallery') ?? [],
    objectives: pick('objectives') ?? [],
    features: pick('features') ?? [],
    architecture: pick('architecture') ?? null,
    milestones: pick('milestones') ?? [],
    specifications: pick('specifications') ?? {},
    resources: pick('resources') ?? [],
    sections: pick('sections') ?? [],
    related: pick('related') ?? [],
    repositories: ordered.map(({ repo }) => ({
      name: repo.name,
      url: repo.url,
      description: repo.description?.trim() || null,
      primary: repo === main?.repo,
      archived: repo.archived,
      lastActivity: activityOf(repo),
    })),
    createdAt: repos.map((r) => r.createdAt).sort()[0] ?? null,
    lastActivity: pick('lastUpdated') ?? repos.map(activityOf).sort().at(-1) ?? null,
    workflow: main?.repo.workflow ?? null,
    releases: repos.flatMap((r) => r.releases).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    docs: ordered.flatMap(({ repo }) =>
      (repo.docs ?? []).map((path) => ({
        label: repos.length > 1 ? `${repo.name}: ${path}` : path,
        url: `${repo.url}/blob/HEAD/${path.split('/').map(encodeURIComponent).join('/')}`,
      })),
    ),
  };
}

export function toProjects(repos: RepoData[], fichas: Ficha[] = []): Project[] {
  const groups = groupEntries(toEntries(repos, fichas));
  // Una ficha sin repositorio público también es un proyecto.
  for (const { slug } of fichas) if (!groups.has(slug)) groups.set(slug, []);
  return [...groups].map(([slug, entries]) =>
    toProject(slug, entries, fichas.find((f) => f.slug === slug)?.metadata ?? {}),
  );
}
