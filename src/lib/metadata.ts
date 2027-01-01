import { parse } from 'yaml';
import { CATEGORIES, CATEGORY_ALIASES, PHASES, PROGRESS, STATUSES } from '../config.ts';
import type { Image, Metadata } from './types.ts';

const MAX_SOURCE = 16_384;
const MAX_LINE = 200;
const MAX_TEXT = 2_000;
const MAX_ITEMS = 30;

export interface ParsedMetadata {
  metadata: Metadata;
  warnings: string[];
}

type Json = Record<string, unknown>;

const isRecord = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Lee project.yml o una ficha JSON (JSON es YAML válido). Valida campo a campo:
 * un valor inválido se descarta, no se corrige ni se inventa.
 */
export function parseMetadata(source: string | null): ParsedMetadata {
  const warnings: string[] = [];
  const empty = (warning?: string) => ({ metadata: {}, warnings: warning ? [warning] : [] });
  if (source === null) return empty();
  if (source.length > MAX_SOURCE) return empty('archivo demasiado grande');

  let raw: unknown;
  try {
    raw = parse(source, { maxAliasCount: 0 });
  } catch {
    return empty('YAML o JSON no válido');
  }
  if (!isRecord(raw)) return empty('se esperaba un mapa de claves');

  const invalid = (field: string): undefined => void warnings.push(`${field} no válido`);

  const check = (value: unknown, field: string, valid: (s: string) => boolean): string | undefined => {
    if (value === undefined) return undefined;
    const clean = typeof value === 'string' ? value.trim() : '';
    return clean && valid(clean) ? clean : invalid(field);
  };
  const text = (value: unknown, field: string, max = MAX_LINE) => check(value, field, (s) => s.length <= max);
  const slug = (value: unknown, field: string) => check(value, field, (s) => /^[a-z0-9][a-z0-9-]*$/.test(s));
  const url = (value: unknown, field: string) => check(value, field, (s) => /^https:\/\/[^\s"<>]+$/.test(s));
  const date = (value: unknown, field: string) => check(value, field, (s) => /^\d{4}-\d{2}-\d{2}/.test(s) && !Number.isNaN(Date.parse(s)));

  const oneOf = <K extends string>(value: unknown, field: string, options: object, fallback?: string): K | undefined =>
    check(value, field, (s) => s !== fallback && Object.hasOwn(options, s)) as K | undefined;

  const list = <T>(value: unknown, field: string, item: (v: unknown, field: string) => T | undefined): T[] | undefined => {
    if (value === undefined) return undefined;
    if (!Array.isArray(value)) return invalid(field);
    return value
      .slice(0, MAX_ITEMS)
      .map((v) => item(v, field))
      .filter((v) => v !== undefined);
  };
  const object = <T>(value: unknown, field: string, build: (v: Json) => T | undefined): T | undefined => {
    if (value === undefined) return undefined;
    return isRecord(value) ? build(value) : invalid(field);
  };

  /** Solo archivos propios dentro de public/. */
  const image = (value: unknown, field: string): Image | undefined =>
    object(value, field, (v) => {
      const src = check(v.src, `${field}.src`, (s) => /^[\w./-]+\.(png|jpe?g|webp|avif|gif|svg)$/i.test(s) && !s.includes('..') && !s.startsWith('//'));
      const alt = text(v.alt, `${field}.alt`);
      return src && alt ? { src, alt } : invalid(field);
    });

  const progress = (value: unknown, field: string) =>
    object(value, field, (v) => {
      const name = text(v.name, `${field}.name`);
      const status = oneOf<keyof typeof PROGRESS>(v.status, `${field}.status`, PROGRESS);
      return name && status
        ? { name, status, date: date(v.date, `${field}.date`), description: text(v.description, `${field}.description`, MAX_TEXT) }
        : invalid(field);
    });

  const category = typeof raw.category === 'string' && Object.hasOwn(CATEGORY_ALIASES, raw.category)
    ? CATEGORY_ALIASES[raw.category]
    : raw.category;

  const metadata: Metadata = {
    id: slug(raw.id, 'id'),
    slug: slug(raw.slug, 'slug'),
    name: text(raw.name, 'name'),
    code: text(raw.code, 'code', 20),
    tagline: text(raw.tagline, 'tagline'),
    description: text(raw.description, 'description', MAX_TEXT),
    status: oneOf(raw.status, 'status', STATUSES, 'unknown'),
    phase: oneOf(raw.phase, 'phase', PHASES),
    category: oneOf(category, 'category', CATEGORIES, 'unclassified'),
    technologies: list(raw.technologies, 'technologies', text),
    repository: check(raw.repository, 'repository', (s) => /^[\w./:-]+$/.test(s))?.replace(/\/$/, '').split('/').at(-1),
    repositories: list(raw.repositories, 'repositories', text),
    website: url(raw.website, 'website'),
    documentation: url(raw.documentation, 'documentation'),
    license: text(raw.license, 'license'),
    cover: image(raw.cover, 'cover'),
    gallery: list(raw.gallery, 'gallery', image),
    objectives: list(raw.objectives ?? raw.goals, 'objectives', text),
    features: list(raw.features, 'features', progress),
    architecture: object(raw.architecture, 'architecture', (a) => ({
      description: text(a.description, 'architecture.description', MAX_TEXT),
      diagram: text(a.diagram, 'architecture.diagram', MAX_TEXT),
      image: image(a.image, 'architecture.image'),
      components:
        list(a.components, 'architecture.components', (c, field) =>
          object(c, field, (v) => {
            const name = text(v.name, field);
            return name ? { name, description: text(v.description, field, MAX_TEXT) } : invalid(field);
          }),
        ) ?? [],
    })),
    milestones: list(raw.milestones, 'milestones', progress),
    specifications: object(raw.specifications, 'specifications', (v) =>
      Object.fromEntries(
        Object.entries(v)
          .slice(0, MAX_ITEMS)
          .flatMap(([key, value]) => {
            const clean = text(value, `specifications.${key}`);
            return clean ? [[key.slice(0, MAX_LINE), clean]] : [];
          }),
      ),
    ),
    resources: list(raw.resources, 'resources', (r, field) =>
      object(r, field, (v) => {
        const label = text(v.label, field);
        const target = url(v.url, field);
        return label && target ? { label, url: target } : invalid(field);
      }),
    ),
    sections: list(raw.sections, 'sections', (s, field) =>
      object(s, field, (v) => {
        const title = text(v.title, field);
        return title ? { title, text: text(v.text, field, MAX_TEXT), items: list(v.items, field, text) ?? [] } : invalid(field);
      }),
    ),
    related: list(raw.related, 'related', slug),
    lastUpdated: date(raw.lastUpdated, 'lastUpdated'),
  };

  // Compatibilidad con la hoja de ruta de project.yml.
  const roadmap = object(raw.roadmap, 'roadmap', (v) => {
    const current = text(v.current, 'roadmap.current');
    const next = text(v.next, 'roadmap.next');
    return [
      ...(current ? [{ name: current, status: 'in-progress' as const }] : []),
      ...(next ? [{ name: next, status: 'planned' as const }] : []),
    ];
  });
  if (roadmap?.length) metadata.milestones = [...(metadata.milestones ?? []), ...roadmap];

  if (typeof raw.featured === 'boolean') metadata.featured = raw.featured;
  else if (raw.featured !== undefined) invalid('featured');
  if (Number.isInteger(raw.order)) metadata.order = raw.order as number;
  else if (raw.order !== undefined) invalid('order');

  // Sin claves vacías: así una fuente puede completar a otra.
  return {
    metadata: Object.fromEntries(Object.entries(metadata).filter(([, v]) => v !== undefined)),
    warnings,
  };
}
