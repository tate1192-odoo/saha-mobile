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

export async function cacheFormDetail(form: FormDetail): Promise<void> {
  await writeCache(cacheKeys.form(form.id), form);
}

export async function cacheForm(form: FormDetail): Promise<void> {
  await cacheFormDetail(form);
  await Promise.all(
    FORM_FILTERS.map((filter) =>
      replaceInList(cacheKeys.forms(filter), form, (item) =>
        formMatchesFilter(item, filter),
      ),
    ),
  );
}
