import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { SITE } from '../src/config.ts';
import { collect } from '../src/lib/github.ts';
import { parseMetadata } from '../src/lib/metadata.ts';
import { isSnapshot } from '../src/lib/snapshot.ts';

const file = new URL('../src/data/snapshot.json', import.meta.url);

const previous = await readFile(file, 'utf8')
  .then((text): unknown => JSON.parse(text))
  .then((data) => (isSnapshot(data) ? data : null))
  .catch(() => null);

try {
  const snapshot = await collect({ owner: SITE.owner, token: process.env.GITHUB_TOKEN, previous });
  if (snapshot.repos.length === 0) throw new Error('GitHub no devolvió repositorios');

  await mkdir(new URL('.', file), { recursive: true });
  const temporary = new URL('snapshot.json.tmp', file);
  await writeFile(temporary, JSON.stringify(snapshot, null, 2) + '\n');
  await rename(temporary, file);

  for (const repo of snapshot.repos) {
    for (const warning of parseMetadata(repo.metadataSource).warnings) {
      console.warn(`${repo.name}: ${warning}`);
    }
  }
  console.log(`${snapshot.repos.length} repositorios recopilados`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  console.error('Se conserva la instantánea anterior.');
  process.exitCode = 1;
}
