import type { FormFilter, JobFilter } from './types';

export const qk = {
  jobs: (filter: JobFilter) => ['jobs', filter] as const,
  jobsAll: ['jobs'] as const,
  job: (id: number) => ['job', id] as const,
  forms: (filter: FormFilter) => ['forms', filter] as const,
  formsAll: ['forms'] as const,
  form: (id: number) => ['form', id] as const,
  bootstrap: ['bootstrap'] as const,
};
