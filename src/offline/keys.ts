import type { FormFilter, JobFilter } from '@/src/api/types';
import { scopePrefix } from './scope';

export const JOB_FILTERS: JobFilter[] = ['today', 'upcoming', 'all'];
export const FORM_FILTERS: FormFilter[] = ['open', 'done', 'all'];

export const cacheKeys = {
  jobs: (filter: JobFilter) => `${scopePrefix()}cache.jobs.${filter}`,
  job: (id: number) => `${scopePrefix()}cache.job.${id}`,
  forms: (filter: FormFilter) => `${scopePrefix()}cache.forms.${filter}`,
  form: (id: number) => `${scopePrefix()}cache.form.${id}`,
};

export function outboxKey(): string {
  return `${scopePrefix()}outbox.v1`;
}

/** Photo/signature bytes live outside the outbox JSON to keep writes small. */
export function blobKey(id: string): string {
  return `${scopePrefix()}blob.${id}`;
}
