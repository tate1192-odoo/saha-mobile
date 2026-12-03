// The app only talks to this object. When `field_operation_mobile` is ready,
// replace `mockApi` with the HTTP implementation; screens and hooks stay as-is.
import { mockApi } from './mock';

export const api = mockApi;
