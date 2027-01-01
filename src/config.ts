export const SITE = {
  name: 'Código Mínimo',
  owner: 'codigominimo',
  motto: 'Tecnología simple. Ingeniería sin límites.',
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
  'operating-system': 'Sistemas operativos',
  software: 'Software',
  tools: 'Herramientas',
  'artificial-intelligence': 'Inteligencia artificial',
  hardware: 'Hardware',
  experiments: 'Experimentación',
  unclassified: 'Sin clasificar',
} as const;

/** Nombres anteriores que siguen siendo válidos en project.yml. */
export const CATEGORY_ALIASES: Record<string, keyof typeof CATEGORIES> = {
  'developer-tools': 'tools',
  infrastructure: 'software',
  virtualization: 'software',
  libraries: 'software',
  other: 'software',
  embedded: 'hardware',
};

/** Situación de una característica o un hito. */
export const PROGRESS = {
  done: 'Implementado',
  'in-progress': 'En desarrollo',
  planned: 'Planificado',
  experimental: 'Experimental',
} as const;

/** Qué se construye en cada área. Solo se muestran las que tienen proyectos. */
export const AREAS: Record<string, string> = {
  'operating-system': 'Kernels, controladores y arranque desde cero.',
  software: 'Aplicaciones y servicios autónomos.',
  tools: 'Utilidades para administrar, observar y empaquetar.',
  'artificial-intelligence': 'Inferencia de modelos en tu propia máquina.',
  hardware: 'Firmware y dispositivos.',
  experiments: 'Ideas en prueba.',
};
