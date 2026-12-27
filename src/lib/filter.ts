export interface CatalogEntry {
  name: string;
  description: string;
  status: string;
  category: string;
  languages: string[];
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

export const compare = (sort: string) => (a: CatalogEntry, b: CatalogEntry) =>
  sort === 'name' ? a.name.localeCompare(b.name, 'es') : b.activity.localeCompare(a.activity);
