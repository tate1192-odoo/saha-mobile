export function isNetworkError(error: unknown): boolean {
  if (error instanceof TypeError) return true;

  if (error && typeof error === 'object') {
    const candidate = error as {
      name?: string;
      status?: number;
      response?: { status?: number };
    };
    if (candidate.name === 'AbortError') return true;

    const status = candidate.status ?? candidate.response?.status;
    if (typeof status === 'number' && (status >= 500 || status === 408 || status === 429)) {
      return true;
    }
  }

  if (error instanceof Error) {
    return /network|fetch|offline|timeout|internet/i.test(error.message);
  }

  return false;
}
