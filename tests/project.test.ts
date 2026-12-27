import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseMetadata } from '../src/lib/metadata.ts';
import { toProject } from '../src/lib/project.ts';
import type { RepoData } from '../src/lib/types.ts';

const repo: RepoData = {
  name: 'Nano-OS',
  url: 'https://github.com/codigominimo/Nano-OS',
  description: null,
  languages: { Shell: 1, Rust: 9 },
  stars: 0,
  forks: 0,
  openIssues: 0,
  archived: false,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-02T00:00:00Z',
  pushedAt: '2026-01-02T00:00:00Z',
  commits: [],
  releases: [],
  readme: null,
  docs: [],
  metadataSource: null,
};

test('sin metadatos no se inventa nada', () => {
  const p = toProject(repo);
  assert.equal(p.slug, 'nano-os');
  assert.equal(p.status, 'unknown');
  assert.equal(p.category, 'unclassified');
  assert.equal(p.description, null);
  assert.equal(p.featured, false);
  assert.deepEqual(p.languages, ['Rust', 'Shell']);
});

test('los metadatos tienen prioridad', () => {
  const p = toProject({
    ...repo,
    description: 'de GitHub',
    metadataSource: 'status: active\ncategory: operating-system\nfeatured: true\ndescription: propia\n',
  });
  assert.equal(p.status, 'active');
  assert.equal(p.category, 'operating-system');
  assert.equal(p.description, 'propia');
  assert.equal(p.featured, true);
});

test('archivado se refleja si no hay estado declarado', () => {
  assert.equal(toProject({ ...repo, archived: true }).status, 'archived');
});

test('descarta valores no válidos y conserva los demás', () => {
  const { metadata, warnings } = parseMetadata(
    'status: unknown\ncategory: toString\nfeatured: "yes"\ngoals: [uno, 2]\nstage: beta\n',
  );
  assert.equal(metadata.status, undefined);
  assert.equal(metadata.category, undefined);
  assert.equal(metadata.featured, undefined);
  assert.deepEqual(metadata.goals, ['uno']);
  assert.equal(metadata.stage, 'beta');
  assert.equal(warnings.length, 4);
});

test('YAML hostil o roto no rompe el build', () => {
  for (const source of [': :', '- lista', 'a: &x 1\nb: *x', 'x'.repeat(20_000)]) {
    const { warnings } = parseMetadata(source);
    assert.equal(warnings.length, 1, source.slice(0, 20));
  }
});
