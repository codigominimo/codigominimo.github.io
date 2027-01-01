import raw from '../data/snapshot.json';
import { buildActivity } from './activity.ts';
import { compare, toEntry } from './filter.ts';
import { parseMetadata } from './metadata.ts';
import { toProjects, type Ficha } from './project.ts';
import { isSnapshot } from './snapshot.ts';

const snapshot: unknown = raw;
if (!isSnapshot(snapshot)) throw new Error('src/data/snapshot.json no es válido');

// Las fichas son propias: un error en ellas detiene el build.
const sources = import.meta.glob<string>('../projects/*.json', { eager: true, query: '?raw', import: 'default' });
const fichas: Ficha[] = Object.entries(sources).map(([path, source]) => {
  const { metadata, warnings } = parseMetadata(source);
  if (warnings.length) throw new Error(`${path}: ${warnings.join('; ')}`);
  return { slug: metadata.slug ?? path.split('/').at(-1)!.replace('.json', ''), metadata };
});

export const generatedAt = snapshot.generatedAt;
export const repoCount = snapshot.repos.length;

/** Por relevancia: destacados, orden declarado y actividad. */
const relevance = compare('relevance');
export const projects = toProjects(snapshot.repos, fichas).sort((a, b) => relevance(toEntry(a), toEntry(b)));

/** Experimentos y prototipos: todavía no son proyectos completos. */
export const experiments = projects.filter((p) => p.status === 'experimental' || p.category === 'experiments');

/** Características en prueba de cualquier proyecto, las experimentales primero. */
export const labEntries = projects
  .flatMap((project) =>
    project.features
      .filter((f) => f.status === 'experimental' || f.status === 'in-progress')
      .map(({ name, status }) => ({ project, name, status })),
  )
  .sort((a, b) => a.status.localeCompare(b.status));

export const activity = buildActivity(projects, snapshot.repos);
