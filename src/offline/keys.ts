import type { FormFilter, JobFilter } from '@/src/api/types';

export const JOB_FILTERS: JobFilter[] = ['today', 'upcoming', 'all'];
export const FORM_FILTERS: FormFilter[] = ['open', 'done', 'all'];

export const cacheKeys = {
  jobs: (filter: JobFilter) => `saha.cache.jobs.${filter}`,
  job: (id: number) => `saha.cache.job.${id}`,
  forms: (filter: FormFilter) => `saha.cache.forms.${filter}`,
  form: (id: number) => `saha.cache.form.${id}`,
};

export const OUTBOX_KEY = 'saha.outbox.v1';
