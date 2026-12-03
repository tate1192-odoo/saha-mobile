// The app only talks to this object. HTTP implementation can replace it later;
// screens and hooks stay as-is.
import { offlineApi } from '@/src/offline/api';

export const api = offlineApi;
