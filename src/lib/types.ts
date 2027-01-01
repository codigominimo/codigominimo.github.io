import type { CATEGORIES, PHASES, PROGRESS, STATUSES } from '../config.ts';

export type Status = keyof typeof STATUSES;
export type Phase = keyof typeof PHASES;
export type Category = keyof typeof CATEGORIES;
export type Progress = keyof typeof PROGRESS;

export interface Image {
  /** Ruta dentro de public/. */
  src: string;
  alt: string;
}

export interface Feature {
  name: string;
  status: Progress;
  description?: string;
}

export interface Milestone {
  name: string;
  status: Progress;
  date?: string;
  description?: string;
}

export interface Link {
  label: string;
  url: string;
}

export interface Architecture {
  description?: string;
  diagram?: string;
  image?: Image;
  components: { name: string; description?: string }[];
}

export interface Section {
  title: string;
  text?: string;
  items: string[];
}

/** Datos declarados en src/projects/*.json o en .github/project.yml. Todo es opcional. */
export interface Metadata {
  /** Identificador del proyecto: los repositorios que lo comparten se agrupan. */
  id?: string;
  slug?: string;
  name?: string;
  code?: string;
  tagline?: string;
  description?: string;
  status?: Exclude<Status, 'unknown'>;
  phase?: Phase;
  category?: Exclude<Category, 'unclassified'>;
  technologies?: string[];
  /** Nombre del repositorio principal. */
  repository?: string;
  /** Otros repositorios que forman parte de este proyecto. */
  repositories?: string[];
  website?: string;
  documentation?: string;
  license?: string;
  featured?: boolean;
  /** Orden de presentación: menor primero. */
  order?: number;
  cover?: Image;
  gallery?: Image[];
  objectives?: string[];
  features?: Feature[];
  architecture?: Architecture;
  milestones?: Milestone[];
  specifications?: Record<string, string>;
  resources?: Link[];
  sections?: Section[];
  /** Slugs de proyectos relacionados. */
  related?: string[];
  lastUpdated?: string;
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

export interface Workflow {
  name: string;
  conclusion: string;
  url: string;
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
  license?: string | null;
  website?: string | null;
  workflow?: Workflow | null;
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

/** Un proyecto agrupa cero o más repositorios. Es lo que muestran las páginas. */
export interface Project {
  slug: string;
  name: string;
  code: string | null;
  tagline: string | null;
  description: string | null;
  /** Repositorio principal. */
  url: string | null;
  status: Status;
  phase: Phase | null;
  category: Category;
  featured: boolean;
  order: number | null;
  technologies: string[];
  website: string | null;
  documentation: string | null;
  license: string | null;
  cover: Image | null;
  gallery: Image[];
  objectives: string[];
  features: Feature[];
  architecture: Architecture | null;
  milestones: Milestone[];
  specifications: Record<string, string>;
  resources: Link[];
  sections: Section[];
  related: string[];
  repositories: Repository[];
  createdAt: string | null;
  lastActivity: string | null;
  workflow: Workflow | null;
  releases: Release[];
  docs: Link[];
}
