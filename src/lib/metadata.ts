import { parse } from 'yaml';
import { CATEGORIES, STATUSES } from '../config.ts';
import type { Metadata } from './types.ts';

const MAX_SOURCE = 16_384;
const MAX_LINE = 200;
const MAX_TEXT = 1_000;
const MAX_GOALS = 20;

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
    fallback: string,
  ): K | undefined => {
    if (value === undefined) return undefined;
    if (typeof value === 'string' && value !== fallback && Object.hasOwn(options, value)) {
      return value as K;
    }
    warnings.push(`${field} no reconocido`);
    return undefined;
  };

  metadata.status = oneOf(raw.status, 'status', STATUSES, 'unknown');
  metadata.category = oneOf(raw.category, 'category', CATEGORIES, 'unclassified');
  metadata.stage = text(raw.stage, 'stage');
  metadata.description = text(raw.description, 'description', MAX_TEXT);

  if (typeof raw.featured === 'boolean') metadata.featured = raw.featured;
  else if (raw.featured !== undefined) warnings.push('featured no válido');

  if (Array.isArray(raw.goals)) {
    metadata.goals = raw.goals
      .slice(0, MAX_GOALS)
      .map((goal) => text(goal, 'goals'))
      .filter((goal) => goal !== undefined);
  } else if (raw.goals !== undefined) warnings.push('goals no válido');

  if (isRecord(raw.roadmap)) {
    metadata.roadmap = {
      current: text(raw.roadmap.current, 'roadmap.current'),
      next: text(raw.roadmap.next, 'roadmap.next'),
    };
  } else if (raw.roadmap !== undefined) warnings.push('roadmap no válido');

  return { metadata, warnings };
}
