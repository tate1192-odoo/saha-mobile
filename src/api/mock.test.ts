import { beforeEach, describe, expect, it } from 'vitest';

import {
  addFormPhoto,
  closeForm,
  completeForm,
  listDatabases,
  login,
  resetMockState,
  saveForm,
  saveJobLocation,
  signForm,
  updateJobStatus,
} from './mock';

describe('mock API state machine', () => {
  beforeEach(() => {
    resetMockState();
  });

  it('rejects an invalid server URL', async () => {
    await expect(
      login({
        serverUrl: 'not-a-url',
        database: 'demo',
        email: 'a@example.com',
        password: 'x',
      }),
    ).rejects.toThrow(/sunucu adresi/);
  });

  it('lists databases for a valid server URL', async () => {
    const databases = await listDatabases('https://musteri-a.example.com');
    expect(databases).toEqual(['musteri_a', 'musteri_b', 'demo']);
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

  it('stores the drawn signature image', async () => {
    const image = 'data:image/png;base64,abc';
    const form = await signForm(55, 'customer', 'Müşteri', image);
    expect(form.signatures.customer.image).toBe(image);
  });

  it('adds a photo once and keeps the form writable', async () => {
    const photo = {
      id: 'photo-1',
      name: 'Fotoğraf',
      data_url: 'data:image/jpeg;base64,abc',
      created_at: new Date().toISOString(),
    };

    await addFormPhoto(55, photo);
    const form = await addFormPhoto(55, photo);
    expect(form.photos).toHaveLength(1);
  });

  it('stores a captured job location', async () => {
    const location = {
      lat: 41.0082,
      lng: 28.9784,
      accuracy: 8,
      captured_at: new Date().toISOString(),
    };

    const job = await saveJobLocation(101, location);
    expect(job.location).toEqual(location);
  });

  it('does not change the location of a closed job', async () => {
    await expect(
      saveJobLocation(103, {
        lat: 41,
        lng: 29,
        captured_at: new Date().toISOString(),
      }),
    ).rejects.toThrow(/Kapanmış iş/);
  });

  it('rejects completion when required fields are empty', async () => {
    await saveForm(58, { application_method: '', application_place: '' });
    await expect(completeForm(58)).rejects.toThrow(/Zorunlu alanlar eksik/);
  });
});
