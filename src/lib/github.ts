import { SITE } from '../config.ts';
import type { Commit, Release, RepoData, Snapshot } from './types.ts';

const API = 'https://api.github.com';
const RAW = 'application/vnd.github.raw+json';
const MAX_METADATA = 20_000;
const MAX_DOCS = 100;
const RECENT = 20;

export interface CollectOptions {
  owner: string;
  token?: string;
  previous?: Snapshot | null;
  fetch?: typeof fetch;
  now?: () => Date;
}

type Json = Record<string, unknown>;

function record(value: unknown): Json {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) return value as Json;
  throw new Error('Respuesta de GitHub inesperada: se esperaba un objeto');
}

function list(value: unknown): Json[] {
  if (Array.isArray(value)) return value.map(record);
  throw new Error('Respuesta de GitHub inesperada: se esperaba una lista');
}

function str(value: unknown, field: string): string {
  if (typeof value === 'string') return value;
  throw new Error(`Respuesta de GitHub inesperada: ${field}`);
}

function num(value: unknown, field: string): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value;
  throw new Error(`Respuesta de GitHub inesperada: ${field}`);
}

/** Solo se publican enlaces a github.com. */
function link(value: unknown): string {
  const url = str(value, 'html_url');
  if (url.startsWith('https://github.com/')) return url;
  throw new Error('Respuesta de GitHub inesperada: enlace externo');
}

/**
 * Recopila los repositorios públicos. Es todo o nada: ante cualquier fallo lanza
 * un error y quien llama conserva la instantánea anterior.
 */
export async function collect(options: CollectOptions): Promise<Snapshot> {
  const { owner, token, previous, fetch: request = fetch, now = () => new Date() } = options;

  /** Devuelve null si el recurso no existe (404) o el repositorio está vacío (409). */
  async function get(path: string, accept = 'application/vnd.github+json'): Promise<Response | null> {
    const headers: Record<string, string> = {
      accept,
      'user-agent': 'project-lab-collector',
      'x-github-api-version': '2022-11-28',
    };
    if (token) headers.authorization = `Bearer ${token}`;

    const response = await request(API + path, { headers, signal: AbortSignal.timeout(15_000) });
    if (response.ok) return response;
    if (response.status === 404 || response.status === 409) return null;
    const limited = response.headers.get('x-ratelimit-remaining') === '0';
    throw new Error(`GitHub ${response.status}${limited ? ' (límite de peticiones)' : ''} en ${path}`);
  }

  const json = async (path: string): Promise<unknown> => (await get(path))?.json() ?? null;
  const raw = async (path: string, max: number): Promise<string | null> => {
    const response = await get(path, RAW);
    return response ? (await response.text()).slice(0, max) : null;
  };

  async function paginate(path: string): Promise<Json[]> {
    const items: Json[] = [];
    for (let page = 1; ; page++) {
      const batch = list(await json(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`));
      items.push(...batch);
      if (batch.length < 100) return items;
    }
  }

  async function content(base: string, branch: string) {
    const [languages, commits, tree] = await Promise.all([
      json(`${base}/languages`),
      json(`${base}/commits?per_page=${RECENT}`),
      json(`${base}/git/trees/${encodeURIComponent(branch)}?recursive=1`),
    ]);
    const paths = tree === null ? [] : list(record(tree).tree).map((e) => str(e.path, 'tree.path'));

    return {
      languages: Object.fromEntries(
        Object.entries(record(languages ?? {})).map(([name, bytes]) => [name, num(bytes, 'languages')]),
      ),
      commits: list(commits ?? []).map((item): Commit => {
        const commit = record(item.commit);
        return {
          sha: str(item.sha, 'sha'),
          message: str(commit.message, 'message').split('\n')[0]!.slice(0, 200),
          date: str(record(commit.committer).date, 'date'),
          url: link(item.html_url),
        };
      }),
      docs: paths.filter((p) => /^docs\/.+\.md$/i.test(p)).slice(0, MAX_DOCS),
      metadataSource: paths.includes(SITE.metadataPath)
        ? await raw(`${base}/contents/${SITE.metadataPath}`, MAX_METADATA)
        : null,
    };
  }

  const license = (value: unknown): string | null => {
    const id = value ? record(value).spdx_id : null;
    return typeof id === 'string' && id !== 'NOASSERTION' ? id : null;
  };

  /** Dato opcional: si no está disponible, no se muestra. */
  async function workflow(base: string, branch: string): Promise<RepoData['workflow']> {
    try {
      const data = await json(`${base}/actions/runs?branch=${encodeURIComponent(branch)}&status=completed&per_page=1`);
      const [run] = data ? list(record(data).workflow_runs) : [];
      if (!run) return null;
      return { name: str(run.name, 'run.name'), conclusion: str(run.conclusion, 'run.conclusion'), url: link(run.html_url) };
    } catch {
      return null;
    }
  }

  async function repository(repo: Json): Promise<RepoData> {
    const name = str(repo.name, 'name');
    const base = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
    const pushedAt = str(repo.pushed_at, 'pushed_at');
    const cached = previous?.repos.find((r) => r.name === name && r.pushedAt === pushedAt && r.docs);
    const branch = str(repo.default_branch, 'default_branch');

    const { languages, commits, docs, metadataSource } =
      cached ?? (await content(base, branch));

    // Publicar una release no cambia pushed_at: siempre se consultan.
    const releases = list((await json(`${base}/releases?per_page=100`)) ?? [])
      // Con token, la API también devuelve borradores.
      .filter((r) => r.draft === false)
      .map((r): Release => ({
        tag: str(r.tag_name, 'tag_name'),
        name: typeof r.name === 'string' && r.name ? r.name : null,
        publishedAt: str(r.published_at, 'published_at'),
        url: link(r.html_url),
        prerelease: r.prerelease === true,
        assets: list(r.assets ?? []).map((a) => ({
          name: str(a.name, 'asset.name'),
          url: link(a.browser_download_url),
          size: num(a.size, 'asset.size'),
        })),
      }));

    // open_issues_count incluye pull requests.
    const openIssues =
      num(repo.open_issues_count, 'open_issues_count') === 0
        ? 0
        : (await paginate(`${base}/issues?state=open`)).filter((i) => !i.pull_request).length;

    return {
      name,
      url: link(repo.html_url),
      description: typeof repo.description === 'string' ? repo.description : null,
      languages,
      stars: num(repo.stargazers_count, 'stargazers_count'),
      forks: num(repo.forks_count, 'forks_count'),
      openIssues,
      archived: repo.archived === true,
      createdAt: str(repo.created_at, 'created_at'),
      updatedAt: str(repo.updated_at, 'updated_at'),
      pushedAt,
      commits,
      releases,
      docs,
      metadataSource,
      license: license(repo.license),
      website: typeof repo.homepage === 'string' && repo.homepage.startsWith('https://') ? repo.homepage : null,
      workflow: await workflow(base, branch),
    };
  }

  const all = await paginate(`/users/${encodeURIComponent(owner)}/repos?type=owner`);
  const repos: RepoData[] = [];
  // En serie, para no activar los límites secundarios de GitHub.
  for (const repo of all.filter((r) => r.private === false)) repos.push(await repository(repo));
  repos.sort((a, b) => a.name.localeCompare(b.name, 'en'));

  return { schemaVersion: 1, generatedAt: now().toISOString(), repos };
}
