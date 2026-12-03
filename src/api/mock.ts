import type {
  Bootstrap,
  Capability,
  FormDetail,
  FormFilter,
  FormPhoto,
  FormSchema,
  FormSummary,
  Job,
  JobFilter,
  LoginInput,
  Session,
  Tenant,
  User,
} from './types';
import { MAX_FORM_PHOTOS } from '@/src/media/limits';
import { formatTime, isToday } from '@/src/utils/date';

const CAPABILITIES: Capability[] = [
  'jobs.view',
  'jobs.execute',
  'forms.view',
  'forms.fill',
  'forms.sign',
  'forms.close',
  'forms.create',
  'stock.consume',
  'gps.track',
  'media.upload',
  'media.view',
];

const TENANT: Tenant = {
  code: 'musteri-a',
  name: 'Müşteri A',
  serverUrl: 'https://musteri-a.example.com',
  database: 'musteri_a',
  branding: { primaryColor: '#0F766E' },
};

const USER: User = {
  id: 7,
  name: 'Ali Veli',
  email: 'saha@example.com',
};

const PEST_TYPES = [
  { value: 'cockroach', label: 'Hamamböceği' },
  { value: 'rodent', label: 'Fare' },
  { value: 'mosquito', label: 'Sivrisinek' },
  { value: 'ant', label: 'Karınca' },
];

const DICTIONARY_PEST_TYPES = PEST_TYPES.map((item, index) => ({
  id: index + 1,
  name: item.label,
}));

const DICTIONARY_PRODUCTS = [
  { id: 1, name: 'Biyosidal Ürün A' },
  { id: 2, name: 'Dezenfektan B' },
  { id: 3, name: 'Kanal Temizleyici C' },
];

function isoAt(dayOffset: number, hour: number, minute = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function todayAgo(hours: number): string {
  const now = new Date();
  const target = new Date(now.getTime() - hours * 60 * 60 * 1000);
  if (target.getDate() !== now.getDate()) {
    target.setHours(0, 0, 1, 0);
  }
  return target.toISOString();
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

const pestSchema: FormSchema = {
  service_type: 'pest',
  version: 1,
  sections: [
    {
      title: 'Denetim',
      fields: [
        { key: 'hygiene', label: 'Hijyen uygun', type: 'boolean' },
        { key: 'infestation', label: 'Zararlı görüldü', type: 'boolean' },
        { key: 'insulation', label: 'Yalıtım uygun', type: 'boolean' },
        { key: 'storage', label: 'Depolama uygun', type: 'boolean' },
        { key: 'monitors', label: 'Monitör kontrolü yapıldı', type: 'boolean' },
        { key: 'others', label: 'Diğer bulgular', type: 'boolean' },
      ],
    },
    {
      title: 'Alan bilgisi',
      fields: [
        { key: 'residence', label: 'Konut sayısı', type: 'number' },
        { key: 'place', label: 'Alan (m²)', type: 'number' },
        { key: 'application_method', label: 'Uygulama yöntemi', type: 'text', required: true },
        {
          key: 'application_place',
          label: 'Uygulama yeri',
          type: 'select',
          required: true,
          options: [
            { value: 'inside', label: 'İç alan' },
            { value: 'outside', label: 'Dış alan' },
            { value: 'both', label: 'İç + dış' },
          ],
        },
        { key: 'responsible_manager_id', label: 'Sorumlu yönetici', type: 'text' },
        { key: 'security_precautions', label: 'Güvenlik önlemleri', type: 'textarea' },
      ],
    },
    {
      title: 'Zararlı türleri',
      fields: [
        {
          key: 'pest_type_ids',
          label: 'Görülen türler',
          type: 'multiselect',
          options: PEST_TYPES,
        },
      ],
    },
    {
      title: 'Kullanılan ürünler',
      fields: [
        {
          key: 'pesticide_ids',
          label: 'Pestisit satırları',
          type: 'lines',
          columns: [
            { key: 'product_name', label: 'Ürün', type: 'text', flex: 2 },
            { key: 'quantity', label: 'Miktar', type: 'number', editable: true, flex: 1 },
            { key: 'unit', label: 'Birim', type: 'text', flex: 1 },
          ],
        },
      ],
    },
    {
      title: 'İmzalar',
      fields: [
        { key: 'customer_signature', label: 'Müşteri imzası', type: 'signature' },
        { key: 'staff_signature', label: 'Personel imzası', type: 'signature' },
      ],
    },
  ],
};

const disinfectSchema: FormSchema = {
  service_type: 'disinfect',
  version: 1,
  sections: [
    {
      title: 'Ölçümler',
      fields: [
        { key: 'before_ph', label: 'Önce pH', type: 'text', required: true },
        { key: 'after_ph', label: 'Sonra pH', type: 'text', required: true },
        { key: 'before_cl', label: 'Önce CL', type: 'text' },
        { key: 'after_cl', label: 'Sonra CL', type: 'text' },
      ],
    },
    {
      title: 'İşlemler',
      fields: [
        { key: 'cleaning', label: 'Temizlik yapıldı', type: 'boolean' },
        { key: 'disinfection', label: 'Dezenfeksiyon yapıldı', type: 'boolean' },
        { key: 'ozone', label: 'Ozon uygulandı', type: 'boolean' },
        { key: 'filter_change', label: 'Filtre değişti', type: 'boolean' },
      ],
    },
    {
      title: 'Ürünler',
      fields: [
        {
          key: 'disinfect_ids',
          label: 'Ürün satırları',
          type: 'lines',
          columns: [
            { key: 'product_name', label: 'Ürün', type: 'text', flex: 2 },
            { key: 'tank_dimensions', label: 'Tank ölçüsü', type: 'text', flex: 2 },
            { key: 'quantity', label: 'Miktar', type: 'number', editable: true, flex: 1 },
            { key: 'unit', label: 'Birim', type: 'text', flex: 1 },
          ],
        },
      ],
    },
    {
      title: 'İmzalar',
      fields: [
        { key: 'customer_signature', label: 'Müşteri imzası', type: 'signature' },
        { key: 'staff_signature', label: 'Personel imzası', type: 'signature' },
      ],
    },
  ],
};

const greaseSchema: FormSchema = {
  service_type: 'grease_duct',
  version: 1,
  sections: [
    {
      title: 'Kanal bilgisi',
      fields: [
        { key: 'grease_duct_no', label: 'Kanal / sertifika no', type: 'text', required: true },
        {
          key: 'access_status',
          label: 'Erişim durumu',
          type: 'select',
          required: true,
          options: [
            { value: 'open', label: 'Açık' },
            { value: 'partial', label: 'Kısmi' },
            { value: 'closed', label: 'Kapalı' },
          ],
        },
        { key: 'access_note', label: 'Erişim notu', type: 'textarea' },
        { key: 'next_cleaning_date', label: 'Sonraki temizlik', type: 'date', placeholder: 'YYYY-AA-GG' },
      ],
    },
    {
      title: 'Ölçümler',
      fields: [
        {
          key: 'grease_duct_ids',
          label: 'Kanal satırları',
          type: 'lines',
          columns: [
            { key: 'duct_type', label: 'Kanal tipi', type: 'text', flex: 2 },
            { key: 'quantity', label: 'Adet', type: 'number', editable: true, flex: 1 },
            { key: 'length', label: 'Metre', type: 'number', editable: true, flex: 1 },
            { key: 'note', label: 'Not', type: 'text', editable: true, flex: 2 },
          ],
        },
      ],
    },
    {
      title: 'İmzalar',
      fields: [
        { key: 'customer_signature', label: 'Müşteri imzası', type: 'signature' },
        { key: 'staff_signature', label: 'Personel imzası', type: 'signature' },
      ],
    },
  ],
};

const seedForms: FormDetail[] = [
  {
    id: 55,
    name: 'FOF-00055',
    status: 'new',
    service_type: 'pest',
    customer_name: 'Örnek Gıda A.Ş.',
    signed: false,
    write_date: isoAt(0, 8, 15),
    operation_id: 101,
    subject: 'Haşere kontrolü',
    description: 'Depo ve üretim alanı periyodik kontrolü.',
    fields: {
      hygiene: true,
      infestation: false,
      insulation: true,
      storage: true,
      monitors: true,
      others: false,
      residence: 0,
      place: 1200,
      application_method: 'Püskürtme',
      application_place: 'inside',
      responsible_manager_id: 'Mehmet Yılmaz',
      security_precautions: 'Ürünler kapalı alanda uygulanacak; gıda temasından korunacak.',
      pest_type_ids: ['cockroach'],
      pesticide_ids: [{ product_name: 'Biyosidal Ürün A', quantity: 0.5, unit: 'L' }],
    },
    schema: pestSchema,
    signatures: {
      customer: { signed: false },
      staff: { signed: false },
    },
  },
  {
    id: 56,
    name: 'FOF-00056',
    status: 'completed',
    service_type: 'disinfect',
    customer_name: 'Örnek Otel',
    signed: true,
    write_date: isoAt(0, 13, 45),
    operation_id: 102,
    subject: 'Su deposu dezenfeksiyonu',
    description: 'Otel ana su deposu ve filtre hattı.',
    fields: {
      before_ph: '7.2',
      after_ph: '6.8',
      before_cl: '0.6',
      after_cl: '0.4',
      cleaning: true,
      disinfection: true,
      ozone: false,
      filter_change: true,
      disinfect_ids: [
        { product_name: 'Dezenfektan B', tank_dimensions: '3x2x2 m', quantity: 2, unit: 'L' },
      ],
    },
    schema: disinfectSchema,
    signatures: {
      customer: { signed: true, name: 'Ayşe Kaya', signed_on: isoAt(0, 13, 50) },
      staff: { signed: true, name: 'Ali Veli', signed_on: isoAt(0, 13, 48) },
    },
  },
  {
    id: 57,
    name: 'FOF-00057',
    status: 'done',
    service_type: 'grease_duct',
    customer_name: 'Örnek Restoran',
    signed: true,
    write_date: isoAt(-1, 11, 40),
    operation_id: 103,
    subject: 'Yağlı kanal temizliği',
    description: 'Mutfak davlumbaz ve dikey kanal.',
    fields: {
      grease_duct_no: 'GRD-2026-00057',
      access_status: 'open',
      access_note: 'Kanal kapağı açıldı, erişim sorunsuz.',
      next_cleaning_date: '2027-06-01',
      grease_duct_ids: [
        { duct_type: 'Davlumbaz', quantity: 1, length: 2.5, note: 'Filtre temizlendi' },
        { duct_type: 'Dikey kanal', quantity: 1, length: 6, note: '' },
      ],
    },
    schema: greaseSchema,
    signatures: {
      customer: { signed: true, name: 'Murat Demir', signed_on: isoAt(-1, 11, 35) },
      staff: { signed: true, name: 'Ali Veli', signed_on: isoAt(-1, 11, 30) },
    },
  },
  {
    id: 58,
    name: 'FOF-00058',
    status: 'new',
    service_type: 'pest',
    customer_name: 'Örnek Site Yönetimi',
    signed: false,
    write_date: isoAt(0, 7, 50),
    subject: 'Ortak alan ilaçlama',
    description: 'Site ortak alanları; iş emri olmadan form merkezli örnek.',
    fields: {
      hygiene: true,
      infestation: true,
      insulation: false,
      storage: false,
      monitors: false,
      others: false,
      residence: 48,
      place: 900,
      application_method: 'UDS',
      application_place: 'both',
      responsible_manager_id: 'Site Müdürü',
      security_precautions: 'Ortak alan kullanım saatleri dışında uygulanacak.',
      pest_type_ids: ['mosquito', 'ant'],
      pesticide_ids: [{ product_name: 'Biyosidal Ürün A', quantity: 1, unit: 'L' }],
    },
    schema: pestSchema,
    signatures: {
      customer: { signed: false },
      staff: { signed: false },
    },
  },
];

const seedJobs: Job[] = [
  {
    id: 101,
    name: 'FO-2026-00101',
    subject: 'Haşere kontrolü',
    status: 'planned',
    priority: '1',
    start_date: todayAgo(1),
    end_date: hoursFromNow(1),
    customer: { id: 5, name: 'Örnek Gıda A.Ş.', phone: '+90 532 000 00 01' },
    address: {
      id: 6,
      name: 'Merkez Depo',
      street: 'Atatürk Cad. No:12',
      district: 'Kadıköy',
      city: 'İstanbul',
      lat: 40.9903,
      lng: 29.027,
    },
    team: { id: 2, name: 'Ekip A' },
    description: 'Depo ve üretim alanında periyodik ilaçlama. Gıda temas yüzeyleri korunacak.',
    forms: [],
    write_date: isoAt(0, 7, 30),
  },
  {
    id: 102,
    name: 'FO-2026-00102',
    subject: 'Su deposu dezenfeksiyonu',
    status: 'progress',
    priority: '2',
    start_date: todayAgo(2),
    end_date: hoursFromNow(1),
    customer: { id: 7, name: 'Örnek Otel', phone: '+90 212 000 00 02' },
    address: {
      id: 8,
      name: 'Ana Bina',
      street: 'Barbaros Bulvarı No:45',
      district: 'Beşiktaş',
      city: 'İstanbul',
      lat: 41.0422,
      lng: 29.0094,
    },
    team: { id: 3, name: 'Ekip B' },
    description: 'Ana su deposu, hidrofor ve filtre hattı dezenfeksiyonu.',
    forms: [],
    write_date: isoAt(0, 12, 10),
  },
  {
    id: 103,
    name: 'FO-2026-00103',
    subject: 'Yağlı kanal temizliği',
    status: 'done',
    priority: '0',
    start_date: isoAt(-1, 10),
    end_date: isoAt(-1, 11, 30),
    customer: { id: 9, name: 'Örnek Restoran', phone: '+90 212 000 00 03' },
    address: {
      id: 10,
      name: 'Mutfak',
      street: 'Halaskargazi Cad. No:8',
      district: 'Şişli',
      city: 'İstanbul',
      lat: 41.0602,
      lng: 28.9877,
    },
    team: { id: 2, name: 'Ekip A' },
    description: 'Davlumbaz ve dikey kanal temizliği; sertifika düzenlendi.',
    forms: [],
    write_date: isoAt(-1, 12),
  },
  {
    id: 104,
    name: 'FO-2026-00104',
    subject: 'Periyodik ilaçlama',
    status: 'planned',
    priority: '1',
    start_date: isoAt(1, 11),
    end_date: isoAt(1, 12),
    customer: { id: 11, name: 'Örnek Plaza', phone: '+90 212 000 00 04' },
    address: {
      id: 12,
      name: 'B Blok',
      street: 'Levent Cad. No:20',
      district: 'Levent',
      city: 'İstanbul',
      lat: 41.0814,
      lng: 29.009,
    },
    team: { id: 4, name: 'Ekip C' },
    description: 'Ortak alan ve otopark periyodik ilaçlama.',
    forms: [],
    write_date: isoAt(0, 9, 5),
  },
  {
    id: 105,
    name: 'FO-2026-00105',
    subject: 'Acil haşere müdahalesi',
    status: 'done',
    priority: '3',
    start_date: todayAgo(3),
    end_date: todayAgo(2),
    customer: { id: 13, name: 'Örnek Market', phone: '+90 216 000 00 05' },
    address: {
      id: 14,
      name: 'Şube 3',
      street: 'Bağdat Cad. No:110',
      district: 'Üsküdar',
      city: 'İstanbul',
      lat: 41.0255,
      lng: 29.015,
    },
    team: { id: 3, name: 'Ekip B' },
    description: 'Depo raf arkasında hamamböceği şikâyeti üzerine acil müdahale.',
    forms: [],
    write_date: isoAt(0, 9, 10),
  },
];

let jobs: Job[] = clone(seedJobs);
let forms: FormDetail[] = clone(seedForms);

export function resetMockState(): void {
  jobs = clone(seedJobs);
  forms = clone(seedForms);
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function delay(ms = 320): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toSummary(form: FormDetail): FormSummary {
  return {
    id: form.id,
    name: form.name,
    subject: form.subject,
    status: form.status,
    service_type: form.service_type,
    customer_name: form.customer_name,
    signed: form.signed,
    write_date: form.write_date,
    operation_id: form.operation_id,
  };
}

function attachForms(job: Job): Job {
  return {
    ...job,
    forms: forms.filter((form) => form.operation_id === job.id).map(toSummary),
  };
}

function normalizeServerUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

function serverIsValid(serverUrl: string): boolean {
  return /^https?:\/\/[^\s]+$/i.test(serverUrl);
}

export async function listDatabases(serverUrl: string): Promise<string[]> {
  await delay(500);
  const normalized = normalizeServerUrl(serverUrl);
  if (!serverIsValid(normalized)) {
    throw new Error('Geçerli bir sunucu adresi gir (https://...).');
  }
  return ['musteri_a', 'musteri_b', 'demo'];
}

export async function login(input: LoginInput): Promise<Session> {
  await delay(450);

  const serverUrl = normalizeServerUrl(input.serverUrl);
  const database = input.database.trim();

  if (!serverIsValid(serverUrl)) {
    throw new Error('Geçerli bir sunucu adresi gir (https://...).');
  }
  if (!database) {
    throw new Error('Veritabanı adı zorunlu.');
  }
  if (!input.email.trim() || !input.password.trim()) {
    throw new Error('E-posta ve şifre zorunlu.');
  }

  const tenant: Tenant = {
    ...TENANT,
    code: database,
    name: database === 'musteri_a' ? 'Müşteri A' : database === 'demo' ? 'Demo' : database,
    serverUrl,
    database,
  };

  return {
    token: `mock-token-${Date.now()}`,
    user: USER,
    tenant,
    capabilities: CAPABILITIES,
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

export async function logout(): Promise<void> {
  await delay(120);
}

export async function bootstrap(): Promise<Bootstrap> {
  await delay();
  return {
    tenant: TENANT,
    user: USER,
    capabilities: CAPABILITIES,
    dictionaries: {
      pest_types: DICTIONARY_PEST_TYPES,
      products: DICTIONARY_PRODUCTS,
    },
    api_version: 'v1',
    min_app_version: '1.0.0',
  };
}

export async function listJobs(filter: JobFilter): Promise<Job[]> {
  await delay();
  const now = new Date();

  const filtered = jobs
    .filter((job) => {
      if (filter === 'all') return true;
      if (filter === 'today') return isToday(job.start_date);
      return (
        new Date(job.start_date).getTime() > now.getTime() &&
        job.status !== 'done' &&
        job.status !== 'cancel'
      );
    })
    .sort((a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime())
    .map(attachForms);

  return clone(filtered);
}

export async function getJob(id: number): Promise<Job> {
  await delay(220);
  const job = jobs.find((item) => item.id === id);
  if (!job) throw new Error('İş bulunamadı.');
  return clone(attachForms(job));
}

export async function updateJobStatus(
  id: number,
  action: 'start' | 'done' | 'cancel',
): Promise<Job> {
  await delay(380);
  const job = jobs.find((item) => item.id === id);
  if (!job) throw new Error('İş bulunamadı.');

  if (action === 'start' && job.status !== 'planned') {
    throw new Error('Bu iş yalnızca planlandı durumundayken başlatılabilir.');
  }
  if (action === 'done' && job.status !== 'progress') {
    throw new Error('Bu iş yalnızca devam ediyorken bitirilebilir.');
  }
  if (
    (action === 'start' || action === 'done') &&
    new Date(job.start_date).getTime() > Date.now()
  ) {
    throw new Error(
      `Bu işin saatine daha var. Planlanan başlangıç: ${formatTime(job.start_date)}`,
    );
  }
  if (action === 'cancel' && ['done', 'cancel'].includes(job.status)) {
    throw new Error('Bu iş artık iptal edilemez.');
  }

  job.status = action === 'start' ? 'progress' : action === 'done' ? 'done' : 'cancel';
  if (action === 'done') {
    job.end_date = new Date().toISOString();
  }
  job.write_date = new Date().toISOString();

  return clone(attachForms(job));
}

export async function listForms(filter: FormFilter): Promise<FormDetail[]> {
  await delay();

  const filtered = forms
    .filter((form) => {
      if (filter === 'all') return true;
      if (filter === 'open') return ['new', 'completed'].includes(form.status);
      return form.status === 'done';
    })
    .sort((a, b) => new Date(b.write_date).getTime() - new Date(a.write_date).getTime());

  return clone(filtered);
}

export async function getForm(id: number): Promise<FormDetail> {
  await delay(220);
  const form = forms.find((item) => item.id === id);
  if (!form) throw new Error('Form bulunamadı.');
  return clone(form);
}

export async function saveForm(
  id: number,
  fields: Record<string, unknown>,
): Promise<FormDetail> {
  await delay(420);
  const form = forms.find((item) => item.id === id);
  if (!form) throw new Error('Form bulunamadı.');
  if (['done', 'cancel'].includes(form.status)) {
    throw new Error('Kapanmış form değiştirilemez.');
  }

  form.fields = { ...form.fields, ...fields } as FormDetail['fields'];
  form.write_date = new Date().toISOString();
  return clone(form);
}

export async function signForm(
  id: number,
  type: 'customer' | 'staff',
  name: string,
  image?: string,
): Promise<FormDetail> {
  await delay(500);
  const form = forms.find((item) => item.id === id);
  if (!form) throw new Error('Form bulunamadı.');
  if (['done', 'cancel'].includes(form.status)) {
    throw new Error('Kapanmış form imzalanamaz.');
  }

  form.signatures[type] = {
    signed: true,
    name: name || 'İmza',
    signed_on: new Date().toISOString(),
    ...(image ? { image } : {}),
  };
  form.signed = form.signatures.customer.signed && form.signatures.staff.signed;
  form.write_date = new Date().toISOString();

  return clone(form);
}

export async function addFormPhoto(
  id: number,
  photo: FormPhoto,
): Promise<FormDetail> {
  await delay(350);
  const form = forms.find((item) => item.id === id);
  if (!form) throw new Error('Form bulunamadı.');
  if (['done', 'cancel'].includes(form.status)) {
    throw new Error('Kapanmış forma fotoğraf eklenemez.');
  }

  const photos = form.photos ?? [];
  if (!photos.some((item) => item.id === photo.id)) {
    if (photos.length >= MAX_FORM_PHOTOS) {
      throw new Error(`Bir forma en fazla ${MAX_FORM_PHOTOS} fotoğraf eklenebilir.`);
    }
    form.photos = [...photos, photo];
  }
  form.write_date = new Date().toISOString();
  return clone(form);
}

export async function saveJobLocation(
  id: number,
  location: NonNullable<Job['location']>,
): Promise<Job> {
  await delay(300);
  const job = jobs.find((item) => item.id === id);
  if (!job) throw new Error('İş bulunamadı.');
  if (['done', 'cancel'].includes(job.status)) {
    throw new Error('Kapanmış iş için konum güncellenemez.');
  }

  job.location = location;
  job.write_date = new Date().toISOString();
  return clone(attachForms(job));
}

function missingRequiredLabels(form: FormDetail): string[] {
  const missing: string[] = [];

  for (const section of form.schema.sections) {
    for (const field of section.fields) {
      if (!field.required || field.type === 'signature') continue;
      const value = form.fields[field.key];
      const empty =
        value == null ||
        value === '' ||
        (Array.isArray(value) && value.length === 0);
      if (empty) missing.push(field.label);
    }
  }

  return missing;
}

export async function completeForm(id: number): Promise<FormDetail> {
  await delay(420);
  const form = forms.find((item) => item.id === id);
  if (!form) throw new Error('Form bulunamadı.');
  if (form.status === 'done') return clone(form);
  if (form.status === 'cancel') throw new Error('İptal edilmiş form tamamlanamaz.');

  const missing = missingRequiredLabels(form);
  if (missing.length > 0) {
    throw new Error(`Zorunlu alanlar eksik: ${missing.join(', ')}`);
  }

  form.status = 'completed';
  form.write_date = new Date().toISOString();
  return clone(form);
}

export async function closeForm(id: number): Promise<FormDetail> {
  await delay(420);
  const form = forms.find((item) => item.id === id);
  if (!form) throw new Error('Form bulunamadı.');
  if (form.status === 'cancel') throw new Error('İptal edilmiş form kapatılamaz.');
  if (!form.signed) throw new Error('Form imzalanmadan kapatılamaz.');

  form.status = 'done';
  form.write_date = new Date().toISOString();
  return clone(form);
}

export const mockApi = {
  listDatabases,
  login,
  logout,
  bootstrap,
  listJobs,
  getJob,
  updateJobStatus,
  saveJobLocation,
  listForms,
  getForm,
  saveForm,
  signForm,
  addFormPhoto,
  completeForm,
  closeForm,
};
