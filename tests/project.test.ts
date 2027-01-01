import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseMetadata } from '../src/lib/metadata.ts';
import { toProjects } from '../src/lib/project.ts';
import type { RepoData } from '../src/lib/types.ts';

const repo = (name: string, metadataSource: string | null = null, extra: Partial<RepoData> = {}): RepoData => ({
  name,
  url: `https://github.com/o/${name}`,
  description: null,
  languages: { Rust: 5 },
  stars: 0,
  forks: 0,
  openIssues: 1,
  archived: false,
  createdAt: '2026-01-02',
  updatedAt: '2026-01-02',
  pushedAt: '2026-01-02',
  commits: [],
  releases: [],
  metadataSource,
  ...extra,
});

test('sin metadatos cada repositorio es un proyecto sin clasificar', () => {
  const projects = toProjects([repo('Nano-OS'), repo('NanoOS')]);
  assert.deepEqual(projects.map((p) => p.slug), ['nano-os', 'nanoos']);
  assert.equal(projects[0]!.status, 'unknown');
  assert.equal(projects[0]!.phase, null);
  assert.equal(projects[0]!.category, 'unclassified');
  assert.equal(projects[0]!.description, null);
});

test('agrupa por lista declarada, sin duplicar', () => {
  const projects = toProjects([
    repo('web', 'repositories: [Core]', { languages: { CSS: 1 }, createdAt: '2026-01-01' }),
    repo('core'),
    repo('otro', 'repositories: [core]'),
  ]);
  assert.equal(projects.length, 2);
  const [web] = projects;
  assert.deepEqual(web!.repositories.map((r) => r.name), ['web', 'core']);
  assert.deepEqual(web!.technologies, ['Rust', 'CSS']);
  assert.equal(web!.createdAt, '2026-01-01');
});

test('agrupa por id y toma los datos declarados', () => {
  const [p, ...rest] = toProjects([
    repo('nano-cli', 'id: nano'),
    repo('nano', 'id: nano\nname: Nano\nstatus: active\nphase: implementation\norder: 1\n'),
  ]);
  assert.equal(rest.length, 0);
  assert.equal(p!.name, 'Nano');
  assert.equal(p!.status, 'active');
  assert.equal(p!.phase, 'implementation');
  assert.equal(p!.repositories[0]!.name, 'nano');
});

test('archivado se refleja si no hay estado declarado', () => {
  assert.equal(toProjects([repo('a', null, { archived: true })])[0]!.status, 'archived');
});

test('descarta valores no válidos y conserva los demás', () => {
  const { metadata, warnings } = parseMetadata(
    'status: unknown\nphase: beta\ncategory: toString\nfeatured: "yes"\nid: "../x"\norder: 1.5\ngoals: [uno, 2]\n',
  );
  assert.equal(metadata.status, undefined);
  assert.equal(metadata.phase, undefined);
  assert.equal(metadata.category, undefined);
  assert.equal(metadata.id, undefined);
  assert.deepEqual(metadata.objectives, ['uno']);
  assert.equal(warnings.length, 7);
});

test('YAML hostil o roto no rompe el build', () => {
  for (const source of [': :', '- lista', 'a: &x 1\nb: *x', 'x'.repeat(20_000)]) {
    assert.equal(parseMetadata(source).warnings.length, 1, source.slice(0, 20));
  }
});

test('la ficha local manda sobre project.yml, cambia la URL y admite proyectos sin repositorio', () => {
  const [a, idea] = toProjects(
    [repo('CapsuleOS', 'status: active\nphase: testing')],
    [
      { slug: 'capsule-os', metadata: { repository: 'CapsuleOS', status: 'experimental' } },
      { slug: 'idea', metadata: { name: 'Idea' } },
    ],
  );
  assert.equal(a!.slug, 'capsule-os');
  assert.equal(a!.status, 'experimental');
  assert.equal(a!.phase, 'testing');
  assert.equal(idea!.url, null);
  assert.equal(idea!.lastActivity, null);
});

test('todas las fichas de src/projects son válidas', () => {
  for (const file of readdirSync('src/projects')) {
    assert.deepEqual(parseMetadata(readFileSync(`src/projects/${file}`, 'utf8')).warnings, [], file);
  }
});
