import { describe, expect, it } from 'vitest';

import type { FormDetail, GeoPoint, Job } from '@/src/api/types';
import {
  applyFormOperation,
  applyJobAction,
  applyJobLocation,
} from './optimistic';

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

  it('keeps the drawn signature image on the signer', () => {
    const updated = applyFormOperation(
      form,
      {
        id: '1',
        type: 'form.sign',
        formId: 55,
        signType: 'customer',
        name: 'Müşteri',
        image: 'data:image/png;base64,abc',
        createdAt: now.toISOString(),
      },
      now,
    );

    expect(updated.signatures.customer.image).toBe('data:image/png;base64,abc');
  });

  it('appends a photo once even if the operation is applied twice', () => {
    const photo = {
      id: 'photo-1',
      name: 'Fotoğraf',
      data_url: 'data:image/jpeg;base64,abc',
      created_at: now.toISOString(),
    };
    const operation = {
      id: '1',
      type: 'form.photo' as const,
      formId: 55,
      photo,
      createdAt: now.toISOString(),
    };

    const once = applyFormOperation(form, operation, now);
    const twice = applyFormOperation(once, operation, now);

    expect(once.photos).toHaveLength(1);
    expect(twice.photos).toHaveLength(1);
  });

  it('applies a captured job location', () => {
    const location: GeoPoint = {
      lat: 41.0082,
      lng: 28.9784,
      accuracy: 8,
      captured_at: now.toISOString(),
    };

    const updated = applyJobLocation(job, location, now);
    expect(updated.location).toEqual(location);
    expect(updated.write_date).toBe(now.toISOString());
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
