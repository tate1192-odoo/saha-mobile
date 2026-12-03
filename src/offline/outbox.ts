import type { FormValue } from '@/src/api/types';
import { getLocal, setLocal } from '@/src/storage/local';
import { OUTBOX_KEY } from './keys';

export type JobAction = 'start' | 'done' | 'cancel';
export type FormSignType = 'customer' | 'staff';

export type OutboxOperation =
  | {
      id: string;
      type: 'job.status';
      jobId: number;
      action: JobAction;
      createdAt: string;
    }
  | {
      id: string;
      type: 'form.save';
      formId: number;
      fields: Record<string, FormValue>;
      createdAt: string;
    }
  | {
      id: string;
      type: 'form.sign';
      formId: number;
      signType: FormSignType;
      name: string;
      createdAt: string;
    }
  | { id: string; type: 'form.complete'; formId: number; createdAt: string }
  | { id: string; type: 'form.close'; formId: number; createdAt: string };

type Listener = () => void;

const listeners = new Set<Listener>();
let writeChain: Promise<void> = Promise.resolve();

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeOutbox(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function getOutbox(): Promise<OutboxOperation[]> {
  const raw = await getLocal(OUTBOX_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw) as OutboxOperation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeOutbox(items: OutboxOperation[]): Promise<void> {
  await setLocal(OUTBOX_KEY, JSON.stringify(items));
  notify();
}

function mutate<T>(fn: (items: OutboxOperation[]) => T | Promise<T>): Promise<T> {
  const run = writeChain.then(async () => {
    const items = await getOutbox();
    const result = await fn(items);
    await writeOutbox(items);
    return result;
  });

  writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function createOperationId(): string {
  return `op-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function enqueueOperation(operation: OutboxOperation): Promise<void> {
  return mutate((items) => {
    items.push(operation);
  });
}

export function removeOperation(id: string): Promise<void> {
  return mutate((items) => {
    const index = items.findIndex((item) => item.id === id);
    if (index >= 0) items.splice(index, 1);
  });
}

export async function clearOutbox(): Promise<void> {
  await writeOutbox([]);
}
