import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collect } from '../src/lib/github.ts';
import { isSnapshot } from '../src/lib/snapshot.ts';

const listed = (name: string, extra = {}) => ({
  name,
  private: false,
  html_url: `https://github.com/o/${name}`,
  description: null,
  default_branch: 'main',
  stargazers_count: 0,
  forks_count: 0,
  open_issues_count: 2,
  archived: false,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  pushed_at: '2026-01-01T00:00:00Z',
  ...extra,
});

function fake(repos: object[], override: Record<string, Response> = {}) {
  const calls: string[] = [];
  const request = async (input: string | URL | Request) => {
    const url = new URL(String(input));
    calls.push(url.pathname);
    const forced = override[url.pathname];
    if (forced) return forced.clone();
    const path = url.pathname.replace('/repos/o/a', '');
    if (path === '/users/o/repos') {
      return Response.json(url.searchParams.get('page') === '1' ? repos : []);
    }
    if (path === '/languages') return Response.json({ Rust: 10 });
    if (path === '/commits') {
      return Response.json([
        {
          sha: 'abc',
          html_url: 'https://github.com/o/a/commit/abc',
          commit: { message: 'uno\n\ncuerpo', committer: { date: '2026-01-01T00:00:00Z' } },
        },
      ]);
    }
    if (path === '/git/trees/main') {
      return Response.json({ tree: [{ path: 'docs/x.md' }, { path: '.github/project.yml' }] });
    }
    if (path === '/contents/.github/project.yml') return new Response('status: active');
    if (path === '/releases') {
      const release = { tag_name: 'v1', published_at: '2026-01-01T00:00:00Z', html_url: 'https://github.com/o/a/r',
        assets: [{ name: 'a.zip', size: 5, browser_download_url: 'https://github.com/o/a/releases/download/v1/a.zip' }] };
      return Response.json([{ ...release, draft: false }, { ...release, tag_name: 'v2', draft: true }]);
    }
    if (path === '/issues') return Response.json([{}, { pull_request: {} }]);
    return new Response('', { status: 404 });
  };
  return { calls, fetch: request as typeof fetch };
}

test('recopila solo lo público, sin borradores ni PRs', async () => {
  const { fetch } = fake([listed('a'), listed('secreto', { private: true })]);
  const snapshot = await collect({ owner: 'o', fetch });
  assert.ok(isSnapshot(snapshot));
  assert.deepEqual(snapshot.repos.map((r) => r.name), ['a']);
  const repo = snapshot.repos[0]!;
  assert.equal(repo.openIssues, 1);
  assert.deepEqual(repo.releases.map((r) => r.tag), ['v1']);
  assert.equal(repo.commits[0]!.message, 'uno');
  assert.deepEqual(repo.releases[0]!.assets, [
    { name: 'a.zip', url: 'https://github.com/o/a/releases/download/v1/a.zip', size: 5 },
  ]);
  assert.deepEqual(repo.docs, ['docs/x.md']);
  assert.equal(repo.metadataSource, 'status: active');
});

test('reutiliza el contenido si no ha habido push', async () => {
  const first = await collect({ owner: 'o', fetch: fake([listed('a')]).fetch });
  const { fetch, calls } = fake([listed('a')]);
  const second = await collect({ owner: 'o', fetch, previous: first });
  assert.deepEqual(second.repos, first.repos);
  assert.ok(!calls.some((c) => c.endsWith('/commits')));
});

test('un límite de peticiones aborta toda la recopilación', async () => {
  const limited = new Response('', { status: 403, headers: { 'x-ratelimit-remaining': '0' } });
  const { fetch } = fake([listed('a')], { '/repos/o/a/languages': limited });
  await assert.rejects(collect({ owner: 'o', fetch }), /límite/);
});

test('rechaza enlaces fuera de github.com', async () => {
  const { fetch } = fake([listed('a', { html_url: 'javascript:alert(1)' })]);
  await assert.rejects(collect({ owner: 'o', fetch }), /enlace externo/);
});
