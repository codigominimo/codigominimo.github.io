export const SITE = {
  name: 'Código Mínimo',
  owner: 'codigominimo',
  /** La cuenta es de tipo User: la API es /users/{owner}, no /orgs/{owner}. */
  githubUrl: 'https://github.com/codigominimo',
  metadataPath: '.github/project.yml',
} as const;

/** Situación del proyecto. Independiente de la fase técnica. */
export const STATUSES = {
  planning: 'Planificación',
  active: 'Activo',
  experimental: 'Experimental',
  paused: 'Pausado',
  maintenance: 'Mantenimiento',
  completed: 'Completado',
  archived: 'Archivado',
  unknown: 'Sin clasificar',
} as const;

/** Fase técnica, en orden de avance. */
export const PHASES = {
  concept: 'Concepto',
  architecture: 'Arquitectura',
  foundation: 'Fundamentos',
  development: 'Desarrollo',
  implementation: 'Implementación',
  testing: 'Pruebas',
  stable: 'Estable',
} as const;

export const CATEGORIES = {
  'operating-system': 'Sistema operativo',
  'developer-tools': 'Herramientas de desarrollo',
  infrastructure: 'Infraestructura',
  embedded: 'Sistemas embebidos',
  virtualization: 'Virtualización',
  'artificial-intelligence': 'Inteligencia artificial',
  libraries: 'Bibliotecas',
  experiments: 'Experimentos',
  other: 'Otros',
  unclassified: 'Sin clasificar',
} as const;
