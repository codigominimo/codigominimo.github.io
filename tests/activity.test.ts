import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildActivity } from '../src/lib/activity.ts';
import { toProjects } from '../src/lib/project.ts';
import type { RepoData } from '../src/lib/types.ts';

test('agrupa commits, releases y altas por proyecto', () => {
  const repo = {
    name: 'A',
    url: 'https://github.com/o/a',
    languages: {},
    createdAt: '2026-01-01',
    commits: [{ sha: '1', message: 'uno', date: '2026-01-02', url: 'u' }],
    releases: [{ tag: 'v1', name: null, publishedAt: '2026-01-03', url: 'r', prerelease: false }],
    metadataSource: null,
  } as unknown as RepoData;

  const [group] = buildActivity(toProjects([repo]), [repo]);
  assert.equal(group!.project.slug, 'a');
  assert.deepEqual(group!.items.map((i) => i.type), ['release', 'commit', 'repository']);
});
