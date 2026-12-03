import type { FormStatus, JobStatus, ServiceType } from '@/src/api/types';
import type { AppColors } from '@/src/theme';

export const JOB_STATUS: Record<JobStatus, { label: string; variant: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }> = {
  draft: { label: 'Taslak', variant: 'neutral' },
  planned: { label: 'Planlandı', variant: 'info' },
  progress: { label: 'Devam ediyor', variant: 'warning' },
  done: { label: 'Tamamlandı', variant: 'success' },
  cancel: { label: 'İptal', variant: 'danger' },
};

export const FORM_STATUS: Record<FormStatus, { label: string; variant: 'neutral' | 'info' | 'warning' | 'success' | 'danger' }> = {
  new: { label: 'Yeni', variant: 'info' },
  completed: { label: 'İmza bekliyor', variant: 'warning' },
  done: { label: 'Tamamlandı', variant: 'success' },
  cancel: { label: 'İptal', variant: 'danger' },
};

export const SERVICE_TYPE: Record<ServiceType, string> = {
  pest: 'Haşere',
  disinfect: 'Dezenfeksiyon',
  grease_duct: 'Yağlı Kanal',
  general: 'Genel',
};

export function priorityColor(priority: string, colors: AppColors): string {
  switch (priority) {
    case '3':
      return colors.dangerText;
    case '2':
      return colors.warning;
    case '1':
      return colors.info;
    default:
      return colors.muted;
  }
}
