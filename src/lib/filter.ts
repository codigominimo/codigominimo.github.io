import type { Project } from './types.ts';

export interface CatalogEntry {
  name: string;
  description: string;
  status: string;
  category: string;
  languages: string[];
  featured: boolean;
  order: number | null;
  /** Fecha ISO de la última actividad. */
  activity: string;
}

export interface Query {
  text: string;
  status: string;
  category: string;
  language: string;
  sort: string;
}

export const toEntry = (p: Project): CatalogEntry => ({
  name: p.name,
  description: p.tagline ?? p.description ?? '',
  status: p.status,
  category: p.category,
  languages: p.technologies,
  featured: p.featured,
  order: p.order,
  activity: p.lastActivity ?? '',
});

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Una cadena vacía en un filtro significa «todos». */
export function matches(entry: CatalogEntry, query: Query): boolean {
  const haystack = fold(`${entry.name} ${entry.description}`);
  return (
    fold(query.text).split(/\s+/).every((word) => haystack.includes(word)) &&
    (!query.status || entry.status === query.status) &&
    (!query.category || entry.category === query.category) &&
    (!query.language || entry.languages.includes(query.language))
  );
}

export const compare = (sort: string) => (a: CatalogEntry, b: CatalogEntry) => {
  if (sort === 'name') return a.name.localeCompare(b.name, 'es');
  const recent = b.activity.localeCompare(a.activity);
  if (sort !== 'relevance') return recent;
  const rank = (e: CatalogEntry) => e.order ?? Number.MAX_SAFE_INTEGER;
  return Number(b.featured) - Number(a.featured) || rank(a) - rank(b) || recent;
};
