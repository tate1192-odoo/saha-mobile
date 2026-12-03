export type JobStatus = 'draft' | 'planned' | 'progress' | 'done' | 'cancel';
export type FormStatus = 'new' | 'completed' | 'done' | 'cancel';
export type ServiceType = 'pest' | 'disinfect' | 'grease_duct' | 'general';
export type JobFilter = 'today' | 'upcoming' | 'all';
export type FormFilter = 'open' | 'done' | 'all';

export type Capability =
  | 'jobs.view'
  | 'jobs.execute'
  | 'forms.view'
  | 'forms.fill'
  | 'forms.sign'
  | 'forms.close'
  | 'forms.create'
  | 'stock.consume'
  | 'gps.track'
  | 'media.upload'
  | 'media.view';

export interface Tenant {
  code: string;
  name: string;
  serverUrl?: string;
  database?: string;
  branding?: {
    primaryColor?: string;
    logoUrl?: string;
  };
}

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Customer {
  id: number;
  name: string;
  phone?: string;
}

export interface Address {
  id: number;
  name: string;
  street?: string;
  district?: string;
  city?: string;
  lat?: number;
  lng?: number;
}

export interface Team {
  id: number;
  name: string;
}

export interface FormSummary {
  id: number;
  name: string;
  subject: string;
  status: FormStatus;
  service_type: ServiceType;
  customer_name: string;
  signed: boolean;
  write_date: string;
  operation_id?: number;
}

export interface Job {
  id: number;
  name: string;
  subject: string;
  status: JobStatus;
  priority: '0' | '1' | '2' | '3';
  start_date: string;
  end_date?: string;
  customer: Customer;
  address: Address;
  team: Team;
  description?: string;
  forms: FormSummary[];
  /** Location captured on the device when the crew starts the job. */
  location?: GeoPoint;
  write_date: string;
}

export interface LoginInput {
  serverUrl: string;
  database: string;
  email: string;
  password: string;
  deviceName?: string;
}

export interface Session {
  token: string;
  user: User;
  tenant: Tenant;
  capabilities: Capability[];
  expires_at: string;
}

export interface Option {
  value: string;
  label: string;
}

export interface IdName {
  id: number;
  name: string;
}

export interface Bootstrap {
  tenant: Tenant;
  user: User;
  capabilities: Capability[];
  dictionaries: {
    pest_types: IdName[];
    products: IdName[];
  };
  api_version: string;
  min_app_version: string;
}

export type FormValue = string | number | boolean | string[] | FormLine[] | undefined;

export interface FormLine {
  [key: string]: string | number;
}

export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'boolean'
  | 'select'
  | 'multiselect'
  | 'date'
  | 'lines'
  | 'signature';

export interface LineColumn {
  key: string;
  label: string;
  type: 'text' | 'number';
  editable?: boolean;
  flex?: number;
}

export interface FormField {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  readonly?: boolean;
  options?: Option[];
  columns?: LineColumn[];
  placeholder?: string;
  help?: string;
}

export interface FormSection {
  title: string;
  fields: FormField[];
}

export interface FormSchema {
  service_type: ServiceType;
  version: number;
  sections: FormSection[];
}

export interface SignatureInfo {
  signed: boolean;
  name?: string;
  signed_on?: string;
  /** PNG data URL (`data:image/png;base64,...`) drawn on the device. */
  image?: string;
}

export interface GeoPoint {
  lat: number;
  lng: number;
  /** Accuracy radius in metres, when the device reports it. */
  accuracy?: number;
  captured_at: string;
  /** `last_known` is only used when the fresh fix times out. */
  source?: 'device' | 'last_known';
}

export interface FormPhoto {
  /** Client-generated id so offline photos stay idempotent. */
  id: string;
  name: string;
  /**
   * JPEG data URL (`data:image/jpeg;base64,...`). Pending photos keep the
   * bytes in the blob store instead, so this is optional until the server
   * returns an inline/remote image.
   */
  data_url?: string;
  mime?: string;
  /** Decoded byte size, used for storage budgeting. */
  bytes?: number;
  width?: number;
  height?: number;
  created_at: string;
}

export interface FormDetail extends FormSummary {
  subject: string;
  description?: string;
  fields: Record<string, FormValue>;
  schema: FormSchema;
  signatures: {
    customer: SignatureInfo;
    staff: SignatureInfo;
  };
  photos?: FormPhoto[];
}
