import { describe, expect, it } from 'vitest';

import type { FormDetail, Job } from '@/src/api/types';
import { applyFormOperation, applyJobAction } from './optimistic';

const job = {
  id: 101,
  status: 'planned',
  start_date: '2026-12-03T09:00:00.000Z',
  end_date: undefined,
  write_date: '2026-12-03T08:00:00.000Z',
  forms: [],
} as unknown as Job;

const form = {
  id: 55,
  status: 'new',
  signed: false,
  write_date: '2026-12-03T08:00:00.000Z',
  fields: { application_method: 'Püskürtme' },
  signatures: {
    customer: { signed: false },
    staff: { signed: false },
  },
  schema: { service_type: 'pest', version: 1, sections: [] },
} as unknown as FormDetail;

const now = new Date('2026-12-03T10:00:00.000Z');

describe('offline optimistic updates', () => {
  it('applies a job start action', () => {
    const updated = applyJobAction(job, 'start', now);
    expect(updated.status).toBe('progress');
    expect(updated.write_date).toBe(now.toISOString());
  });

  it('applies a job done action and stamps the end date', () => {
    const updated = applyJobAction({ ...job, status: 'progress' }, 'done', now);
    expect(updated.status).toBe('done');
    expect(updated.end_date).toBe(now.toISOString());
  });

  it('merges offline form fields', () => {
    const updated = applyFormOperation(
      form,
      {
        id: '1',
        type: 'form.save',
        formId: 55,
        fields: { application_method: 'UDS' },
        createdAt: now.toISOString(),
      },
      now,
    );
    expect(updated.fields.application_method).toBe('UDS');
    expect(updated.write_date).toBe(now.toISOString());
  });

  it('marks the form signed after both signatures', () => {
    const customer = applyFormOperation(
      form,
      {
        id: '1',
        type: 'form.sign',
        formId: 55,
        signType: 'customer',
        name: 'Müşteri',
        createdAt: now.toISOString(),
      },
      now,
    );
    const both = applyFormOperation(
      customer,
      {
        id: '2',
        type: 'form.sign',
        formId: 55,
        signType: 'staff',
        name: 'Personel',
        createdAt: now.toISOString(),
      },
      now,
    );

    expect(both.signed).toBe(true);
    expect(both.signatures.customer.name).toBe('Müşteri');
    expect(both.signatures.staff.name).toBe('Personel');
  });

  it('applies complete and close statuses', () => {
    const completed = applyFormOperation(
      form,
      { id: '1', type: 'form.complete', formId: 55, createdAt: now.toISOString() },
      now,
    );
    const closed = applyFormOperation(
      completed,
      { id: '2', type: 'form.close', formId: 55, createdAt: now.toISOString() },
      now,
    );

    expect(completed.status).toBe('completed');
    expect(closed.status).toBe('done');
  });
});
