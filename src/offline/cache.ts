import type { FormDetail, Job } from '@/src/api/types';
import { getLocal, removeLocal, setLocal } from '@/src/storage/local';
import { formMatchesFilter, jobMatchesFilter } from './filters';
import { cacheKeys, FORM_FILTERS, JOB_FILTERS } from './keys';

export async function readCache<T>(key: string): Promise<T | null> {
  const raw = await getLocal(key);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function writeCache<T>(key: string, value: T): Promise<void> {
  await setLocal(key, JSON.stringify(value));
}

export async function removeCache(key: string): Promise<void> {
  await removeLocal(key);
}

async function replaceInList<T extends { id: number }>(
  key: string,
  entity: T,
  belongs: (item: T) => boolean,
) {
  const list = await readCache<T[]>(key);
  if (!list) return;

  const next = list.filter((item) => item.id !== entity.id);
  if (belongs(entity)) next.push(entity);
  await writeCache(key, next);
}

export async function cacheJobDetail(job: Job): Promise<void> {
  await writeCache(cacheKeys.job(job.id), job);
}

export async function cacheJob(job: Job): Promise<void> {
  await cacheJobDetail(job);
  await Promise.all(
    JOB_FILTERS.map((filter) =>
      replaceInList(cacheKeys.jobs(filter), job, (item) =>
        jobMatchesFilter(item, filter),
      ),
    ),
  );
}

/**
 * Photo bytes stay in the blob store. Cache records keep only the metadata so
 * a form is not duplicated as 4 inline copies (detail + 3 filter lists).
 */
function withoutPhotoBytes(form: FormDetail): FormDetail {
  if (!form.photos?.length) return form;
  return {
    ...form,
    photos: form.photos.map(({ data_url: _dataUrl, ...photo }) => photo),
  };
}

/** Lists only need status/customer badges, so drop the photo metadata too. */
function listFormView(form: FormDetail): FormDetail {
  const detail = withoutPhotoBytes(form);
  if (!detail.photos?.length) return detail;
  return { ...detail, photos: undefined };
}

export async function cacheFormDetail(form: FormDetail): Promise<void> {
  await writeCache(cacheKeys.form(form.id), withoutPhotoBytes(form));
}

export async function cacheForm(form: FormDetail): Promise<void> {
  const detail = withoutPhotoBytes(form);
  await writeCache(cacheKeys.form(detail.id), detail);

  const listView = listFormView(detail);
  await Promise.all(
    FORM_FILTERS.map((filter) =>
      replaceInList(cacheKeys.forms(filter), listView, (item) =>
        formMatchesFilter(item, filter),
      ),
    ),
  );
}
