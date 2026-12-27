import type { CATEGORIES, PHASES, STATUSES } from '../config.ts';

export type Status = keyof typeof STATUSES;
export type Phase = keyof typeof PHASES;
export type Category = keyof typeof CATEGORIES;

/** Contenido validado de .github/project.yml. Todo es opcional. */
export interface Metadata {
  /** Identificador del proyecto: los repositorios que lo comparten se agrupan. */
  id?: string;
  name?: string;
  description?: string;
  status?: Exclude<Status, 'unknown'>;
  phase?: Phase;
  category?: Exclude<Category, 'unclassified'>;
  featured?: boolean;
  /** Orden de presentación: menor primero. */
  order?: number;
  goals?: string[];
  roadmap?: { current?: string; next?: string };
  /** Otros repositorios que forman parte de este proyecto. */
  repositories?: string[];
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
  /** Archivos descargables. Ausente en instantáneas antiguas. */
  assets?: Asset[];
}

export interface Asset {
  name: string;
  url: string;
  size: number;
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
  /** Rutas bajo docs/. Ausente en instantáneas antiguas. */
  docs?: string[];
  metadataSource: string | null;
}

export interface Snapshot {
  schemaVersion: 1;
  generatedAt: string;
  repos: RepoData[];
}

export interface Repository {
  name: string;
  url: string;
  description: string | null;
  primary: boolean;
  archived: boolean;
  lastActivity: string;
}

/** Un proyecto agrupa uno o varios repositorios. Es lo que muestran las páginas. */
export interface Project {
  slug: string;
  name: string;
  /** Repositorio principal. */
  url: string;
  description: string | null;
  status: Status;
  phase: Phase | null;
  category: Category;
  featured: boolean;
  order: number | null;
  goals: string[];
  roadmap: { current?: string; next?: string };
  repositories: Repository[];
  /** Ordenados por bytes, de mayor a menor. */
  languages: string[];
  openIssues: number;
  createdAt: string;
  lastActivity: string;
  releases: Release[];
  docs: { label: string; url: string }[];
}
