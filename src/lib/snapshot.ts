import type { Snapshot } from './types.ts';

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Comprobación de forma de una instantánea leída de disco. */
export function isSnapshot(value: unknown): value is Snapshot {
  return (
    isObject(value) &&
    value.schemaVersion === 1 &&
    typeof value.generatedAt === 'string' &&
    Array.isArray(value.repos) &&
    value.repos.every(
      (r) =>
        isObject(r) &&
        ['name', 'url', 'createdAt', 'updatedAt', 'pushedAt'].every((k) => typeof r[k] === 'string') &&
        isObject(r.languages) &&
        ['commits', 'releases', 'docs'].every((k) => Array.isArray(r[k])),
    )
  );
}
