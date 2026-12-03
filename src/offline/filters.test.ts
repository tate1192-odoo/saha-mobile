import { describe, expect, it } from 'vitest';

import type { FormDetail, Job } from '@/src/api/types';
import { formMatchesFilter, jobMatchesFilter } from './filters';

const today = new Date();
const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);

const job = {
  id: 1,
  status: 'planned',
  start_date: today.toISOString(),
} as unknown as Job;

const doneJob = {
  ...job,
  status: 'done',
} as unknown as Job;

const form = {
  id: 1,
  status: 'new',
} as unknown as FormDetail;

const completedForm = {
  ...form,
  status: 'completed',
} as unknown as FormDetail;

const doneForm = {
  ...form,
  status: 'done',
} as unknown as FormDetail;

describe('offline list filters', () => {
  it('keeps today jobs and removes finished upcoming jobs', () => {
    expect(jobMatchesFilter(job, 'today')).toBe(true);
    expect(jobMatchesFilter(job, 'upcoming', today)).toBe(false);
    expect(
      jobMatchesFilter({ ...job, start_date: tomorrow.toISOString() }, 'upcoming', today),
    ).toBe(true);
    expect(jobMatchesFilter(doneJob, 'upcoming', today)).toBe(false);
  });

  it('moves open forms to the done list after closing', () => {
    expect(formMatchesFilter(form, 'open')).toBe(true);
    expect(formMatchesFilter(completedForm, 'open')).toBe(true);
    expect(formMatchesFilter(doneForm, 'open')).toBe(false);
    expect(formMatchesFilter(doneForm, 'done')).toBe(true);
    expect(formMatchesFilter(doneForm, 'all')).toBe(true);
  });
});
