import raw from '../data/snapshot.json';
import { buildActivity } from './activity.ts';
import { compare, toEntry } from './filter.ts';
import { toProjects } from './project.ts';
import { isSnapshot } from './snapshot.ts';

const snapshot: unknown = raw;
if (!isSnapshot(snapshot)) throw new Error('src/data/snapshot.json no es válido');

export const generatedAt = snapshot.generatedAt;
export const repoCount = snapshot.repos.length;

/** Por relevancia: destacados, orden declarado y actividad. */
const relevance = compare('relevance');
export const projects = toProjects(snapshot.repos).sort((a, b) => relevance(toEntry(a), toEntry(b)));

export const activity = buildActivity(projects, snapshot.repos);
