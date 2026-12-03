import { mockApi } from './mock';

// Single raw API reference. `offlineApi` wraps this, and the sync worker calls
// it directly so queued operations do not re-enter the offline wrapper.
export const rawApi = mockApi;
