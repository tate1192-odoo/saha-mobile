import { beforeEach, describe, expect, it } from 'vitest';

import {
  closeForm,
  completeForm,
  login,
  resetMockState,
  saveForm,
  signForm,
  updateJobStatus,
} from './mock';

describe('mock API state machine', () => {
  beforeEach(() => {
    resetMockState();
  });

  it('rejects an unknown tenant code', async () => {
    await expect(
      login({ tenantCode: 'bilinmeyen', email: 'a@example.com', password: 'x' }),
    ).rejects.toThrow(/Demo tenant kodu/);
  });

  it('moves a planned job to progress', async () => {
    const job = await updateJobStatus(101, 'start');
    expect(job.status).toBe('progress');
  });

  it('does not allow a job before its scheduled start', async () => {
    await expect(updateJobStatus(104, 'start')).rejects.toThrow(/saatine daha var/);
  });

  it('allows finishing a job that has already started', async () => {
    const job = await updateJobStatus(102, 'done');
    expect(job.status).toBe('done');
  });

  it('does not close a form without both signatures', async () => {
    await completeForm(55);
    await expect(closeForm(55)).rejects.toThrow(/imzalanmadan/);
  });

  it('closes a form after both signatures', async () => {
    await signForm(55, 'customer', 'Müşteri');
    await signForm(55, 'staff', 'Personel');
    await completeForm(55);
    const form = await closeForm(55);
    expect(form.status).toBe('done');
    expect(form.signed).toBe(true);
  });

  it('rejects completion when required fields are empty', async () => {
    await saveForm(58, { application_method: '', application_place: '' });
    await expect(completeForm(58)).rejects.toThrow(/Zorunlu alanlar eksik/);
  });
});
