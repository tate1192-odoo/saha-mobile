import type { FormDetail, Job } from '@/src/api/types';
import type { JobAction, OutboxOperation } from './outbox';

export function applyJobAction(
  job: Job,
  action: JobAction,
  now = new Date(),
): Job {
  return {
    ...job,
    status: action === 'start' ? 'progress' : action === 'done' ? 'done' : 'cancel',
    end_date: action === 'done' ? now.toISOString() : job.end_date,
    write_date: now.toISOString(),
  };
}

export function applyFormOperation(
  form: FormDetail,
  operation: OutboxOperation,
  now = new Date(),
): FormDetail {
  const timestamp = now.toISOString();

  if (operation.type === 'form.save') {
    return {
      ...form,
      fields: { ...form.fields, ...operation.fields },
      write_date: timestamp,
    };
  }

  if (operation.type === 'form.sign') {
    const signatures = {
      ...form.signatures,
      [operation.signType]: {
        signed: true,
        name: operation.name,
        signed_on: timestamp,
      },
    };
    return {
      ...form,
      signatures,
      signed: signatures.customer.signed && signatures.staff.signed,
      write_date: timestamp,
    };
  }

  if (operation.type === 'form.complete') {
    return { ...form, status: 'completed', write_date: timestamp };
  }

  if (operation.type === 'form.close') {
    return { ...form, status: 'done', write_date: timestamp };
  }

  return form;
}
