import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildActivity } from '../src/lib/activity.ts';
import type { RepoData } from '../src/lib/types.ts';

test('mezcla commits, releases y altas por fecha', () => {
  const repo = {
    name: 'A',
    url: 'https://github.com/o/a',
    createdAt: '2026-01-01',
    commits: [{ sha: '1', message: 'uno', date: '2026-01-02', url: 'u' }],
    releases: [{ tag: 'v1', name: null, publishedAt: '2026-01-03', url: 'r', prerelease: false }],
  } as RepoData;

  const items = buildActivity([repo], () => 'a');
  assert.deepEqual(items.map((i) => i.type), ['release', 'commit', 'repository']);
  assert.equal(items[0]!.title, 'v1');
  assert.equal(items[0]!.slug, 'a');
});
