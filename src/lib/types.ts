import type { CATEGORIES, STATUSES } from '../config.ts';

export type Status = keyof typeof STATUSES;
export type Category = keyof typeof CATEGORIES;

/** Contenido validado de .github/project.yml. Todo es opcional. */
export interface Metadata {
  status?: Exclude<Status, 'unknown'>;
  stage?: string;
  category?: Exclude<Category, 'unclassified'>;
  featured?: boolean;
  description?: string;
  goals?: string[];
  roadmap?: { current?: string; next?: string };
}

export interface Commit {
  sha: string;
  message: string;
  date: string;
  url: string;
}

export interface Release {
  tag: string;
  name: string | null;
  publishedAt: string;
  url: string;
  prerelease: boolean;
}

/** Datos de un repositorio tal como los entrega el recopilador. No confiables. */
export interface RepoData {
  name: string;
  url: string;
  description: string | null;
  languages: Record<string, number>;
  stars: number;
  forks: number;
  /** Issues abiertos sin contar pull requests. */
  openIssues: number;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  pushedAt: string;
  commits: Commit[];
  releases: Release[];
  readme: string | null;
  docs: string[];
  metadataSource: string | null;
}

export interface Snapshot {
  schemaVersion: 1;
  generatedAt: string;
  repos: RepoData[];
}

/** Modelo que consumen las páginas. */
export interface Project {
  slug: string;
  name: string;
  url: string;
  description: string | null;
  status: Status;
  stage: string | null;
  category: Category;
  featured: boolean;
  goals: string[];
  roadmap: { current?: string; next?: string };
  /** Ordenados por bytes, de mayor a menor. */
  languages: string[];
  stars: number;
  forks: number;
  openIssues: number;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  lastCommit: Commit | null;
  releases: Release[];
  readme: string | null;
  docs: string[];
}
