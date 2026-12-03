import type { FormDetail, FormFilter, Job, JobFilter } from '@/src/api/types';
import { isToday } from '@/src/utils/date';

export function jobMatchesFilter(
  job: Job,
  filter: JobFilter,
  now = new Date(),
): boolean {
  if (filter === 'all') return true;
  if (filter === 'today') return isToday(job.start_date);
  return (
    new Date(job.start_date).getTime() > now.getTime() &&
    job.status !== 'done' &&
    job.status !== 'cancel'
  );
}

export function formMatchesFilter(form: FormDetail, filter: FormFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'open') return form.status === 'new' || form.status === 'completed';
  return form.status === 'done';
}
