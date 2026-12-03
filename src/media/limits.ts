import type { FormPhoto } from '@/src/api/types';

/** Keeps one form's media under the web localStorage budget. */
export const MAX_FORM_PHOTOS = 6;

/** Drops the heavy inline bytes before writing to the outbox or form cache. */
export function storedFormPhoto(photo: FormPhoto): FormPhoto {
  const { data_url: _dataUrl, ...metadata } = photo;
  return metadata;
}
