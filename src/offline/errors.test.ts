import { describe, expect, it } from 'vitest';

import { isNetworkError } from './errors';

describe('isNetworkError', () => {
  it('treats fetch TypeError as a network error', () => {
    expect(isNetworkError(new TypeError('Failed to fetch'))).toBe(true);
  });

  it('treats abort errors as network errors', () => {
    const error = new Error('aborted');
    error.name = 'AbortError';
    expect(isNetworkError(error)).toBe(true);
  });

  it('treats 5xx, 408 and 429 as retryable', () => {
    expect(isNetworkError({ status: 503 })).toBe(true);
    expect(isNetworkError({ status: 408 })).toBe(true);
    expect(isNetworkError({ response: { status: 429 } })).toBe(true);
  });

  it('does not retry a business validation error', () => {
    expect(isNetworkError(new Error('Bu işin saatine daha var.'))).toBe(false);
    expect(isNetworkError({ status: 400 })).toBe(false);
  });
});
