import raw from '../data/snapshot.json';
import { buildActivity } from './activity.ts';
import { toProject } from './project.ts';
import { isSnapshot } from './snapshot.ts';

const snapshot: unknown = raw;
if (!isSnapshot(snapshot)) throw new Error('src/data/snapshot.json no es válido');

export const generatedAt = snapshot.generatedAt;

const lastActivity = (p: { lastCommit: { date: string } | null; createdAt: string }) =>
  p.lastCommit?.date ?? p.createdAt;

/** Ordenados por actividad más reciente. */
export const projects = snapshot.repos
  .map(toProject)
  .sort((a, b) => lastActivity(b).localeCompare(lastActivity(a)));

export const recentCommits = projects
  .flatMap((p) => snapshot.repos.find((r) => r.name === p.name)!.commits.map((c) => ({ ...c, project: p.name })))
  .sort((a, b) => b.date.localeCompare(a.date));

/** Hasta 20 commits, del más reciente al más antiguo. */
export const commitsOf = (name: string) => recentCommits.filter((c) => c.project === name);

export const activity = buildActivity(snapshot.repos, (r) => r.name.toLowerCase());
