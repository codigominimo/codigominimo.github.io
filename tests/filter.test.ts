import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compare, matches, type CatalogEntry } from '../src/lib/filter.ts';

const entry: CatalogEntry = {
  name: 'NanoDNS',
  description: 'Resolución modular',
  status: 'unknown',
  category: 'infrastructure',
  languages: ['Rust'],
  featured: false,
  order: null,
  activity: '2026-01-02',
};
const all = { text: '', status: '', category: '', language: '', sort: 'activity' };

test('busca sin distinguir mayúsculas ni acentos', () => {
  assert.ok(matches(entry, all));
  assert.ok(matches(entry, { ...all, text: ' nanodns resolucion ' }));
  assert.ok(!matches(entry, { ...all, text: 'kernel' }));
});

test('los filtros se combinan', () => {
  assert.ok(matches(entry, { ...all, category: 'infrastructure', language: 'Rust' }));
  assert.ok(!matches(entry, { ...all, category: 'infrastructure', status: 'active' }));
});

test('ordena por actividad, nombre o relevancia', () => {
  const older = { ...entry, name: 'Alfa', activity: '2026-01-01' };
  assert.deepEqual([older, entry].sort(compare('activity')), [entry, older]);
  assert.deepEqual([entry, older].sort(compare('name')), [older, entry]);
  const featured = { ...older, featured: true };
  const first = { ...older, order: 1 };
  assert.deepEqual([entry, first, featured].sort(compare('relevance')), [featured, first, entry]);
});
