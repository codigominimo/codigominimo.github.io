import { parse } from 'yaml';
import { CATEGORIES, PHASES, STATUSES } from '../config.ts';
import type { Metadata } from './types.ts';

const MAX_SOURCE = 16_384;
const MAX_LINE = 200;
const MAX_TEXT = 1_000;
const MAX_ITEMS = 20;

export interface ParsedMetadata {
  metadata: Metadata;
  warnings: string[];
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Valida campo a campo: un valor inválido se descarta, no se corrige ni se inventa. */
export function parseMetadata(source: string | null): ParsedMetadata {
  const metadata: Metadata = {};
  const warnings: string[] = [];
  if (source === null) return { metadata, warnings };
  if (source.length > MAX_SOURCE) return { metadata, warnings: ['archivo demasiado grande'] };

  let raw: unknown;
  try {
    raw = parse(source, { maxAliasCount: 0 });
  } catch {
    return { metadata, warnings: ['YAML no válido'] };
  }
  if (!isRecord(raw)) return { metadata, warnings: ['se esperaba un mapa de claves'] };

  const text = (value: unknown, field: string, max = MAX_LINE): string | undefined => {
    if (value === undefined) return undefined;
    const clean = typeof value === 'string' ? value.trim() : '';
    if (clean && clean.length <= max) return clean;
    warnings.push(`${field} no válido`);
    return undefined;
  };

  const oneOf = <K extends string>(
    value: unknown,
    field: string,
    options: Record<string, string>,
    fallback?: string,
  ): K | undefined => {
    if (value === undefined) return undefined;
    if (typeof value === 'string' && value !== fallback && Object.hasOwn(options, value)) {
      return value as K;
    }
    warnings.push(`${field} no reconocido`);
    return undefined;
  };

  const list = (value: unknown, field: string): string[] | undefined => {
    if (value === undefined) return undefined;
    if (!Array.isArray(value)) {
      warnings.push(`${field} no válido`);
      return undefined;
    }
    return value
      .slice(0, MAX_ITEMS)
      .map((item) => text(item, field))
      .filter((item) => item !== undefined);
  };

  const id = text(raw.id, 'id');
  if (id !== undefined && !/^[a-z0-9][a-z0-9-]*$/.test(id)) warnings.push('id no válido');
  else metadata.id = id;

  metadata.name = text(raw.name, 'name');
  metadata.description = text(raw.description, 'description', MAX_TEXT);
  metadata.status = oneOf(raw.status, 'status', STATUSES, 'unknown');
  metadata.phase = oneOf(raw.phase, 'phase', PHASES);
  metadata.category = oneOf(raw.category, 'category', CATEGORIES, 'unclassified');
  metadata.goals = list(raw.goals, 'goals');
  metadata.repositories = list(raw.repositories, 'repositories');

  if (typeof raw.featured === 'boolean') metadata.featured = raw.featured;
  else if (raw.featured !== undefined) warnings.push('featured no válido');

  if (Number.isInteger(raw.order)) metadata.order = raw.order as number;
  else if (raw.order !== undefined) warnings.push('order no válido');

  if (isRecord(raw.roadmap)) {
    metadata.roadmap = {
      current: text(raw.roadmap.current, 'roadmap.current'),
      next: text(raw.roadmap.next, 'roadmap.next'),
    };
  } else if (raw.roadmap !== undefined) warnings.push('roadmap no válido');

  return { metadata, warnings };
}
