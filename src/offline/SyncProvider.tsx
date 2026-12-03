import {
  createContext,
  PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import * as Network from 'expo-network';

import { rawApi } from '@/src/api/raw';
import { useAuthStore } from '@/src/auth/store';
import { cacheForm, cacheJob } from './cache';
import { isNetworkError } from './errors';
import {
  clearFailedOperations,
  getOutbox,
  markOperationAttempt,
  markOperationFailed,
  OutboxOperation,
  removeOperation,
  retryFailedOperations,
  subscribeOutbox,
} from './outbox';

interface SyncContextValue {
  online: boolean;
  pending: number;
  failed: number;
  syncing: boolean;
  lastError: string | null;
  syncNow: () => void;
  retryFailed: () => void;
  clearFailed: () => void;
}

const SyncContext = createContext<SyncContextValue | null>(null);

async function processOperation(operation: OutboxOperation): Promise<void> {
  if (operation.type === 'job.status') {
    const job = await rawApi.updateJobStatus(operation.jobId, operation.action);
    await cacheJob(job);
    return;
  }

  if (operation.type === 'form.save') {
    const form = await rawApi.saveForm(operation.formId, operation.fields);
    await cacheForm(form);
    return;
  }

  if (operation.type === 'form.sign') {
    const form = await rawApi.signForm(
      operation.formId,
      operation.signType,
      operation.name,
    );
    await cacheForm(form);
    return;
  }

  if (operation.type === 'form.complete') {
    const form = await rawApi.completeForm(operation.formId);
    await cacheForm(form);
    return;
  }

  if (operation.type === 'form.close') {
    const form = await rawApi.closeForm(operation.formId);
    await cacheForm(form);
  }
}

function retryDelay(attempts: number): number {
  return Math.min(60_000, 5_000 * 2 ** attempts);
}

export function SyncProvider({ children }: PropsWithChildren) {
  const networkState = Network.useNetworkState();
  const online =
    networkState.isConnected !== false &&
    networkState.isInternetReachable !== false;
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const syncingRef = useRef(false);

  const refreshPending = useCallback(async () => {
    const operations = await getOutbox();
    setPending(operations.filter((item) => !item.failed).length);
    setFailed(operations.filter((item) => item.failed).length);
  }, []);

  const flush = useCallback(async () => {
    if (syncingRef.current || !online || !token) return;

    const operations = await getOutbox();
    if (operations.length === 0) {
      setPending(0);
      setFailed(0);
      return;
    }

    syncingRef.current = true;
    setSyncing(true);
    setLastError(null);

    let changed = false;
    let networkError = false;
    const now = Date.now();

    for (const operation of operations) {
      if (operation.failed) continue;
      if (
        operation.nextAttemptAt &&
        new Date(operation.nextAttemptAt).getTime() > now
      ) {
        continue;
      }

      try {
        await processOperation(operation);
        await removeOperation(operation.id);
        changed = true;
      } catch (caught) {
        const message =
          caught instanceof Error ? caught.message : 'Senkronizasyon başarısız.';

        if (isNetworkError(caught)) {
          await markOperationAttempt(
            operation.id,
            message,
            retryDelay(operation.attempts ?? 0),
          );
          setLastError(message);
          networkError = true;
          break;
        }

        await markOperationFailed(operation.id, message);
        changed = true;
      }
    }

    syncingRef.current = false;
    setSyncing(false);
    await refreshPending();

    if (changed) {
      void queryClient.invalidateQueries();
    }

    if (networkError) {
      setLastError((current) => current ?? 'Bağlantı bekleniyor.');
    }
  }, [online, queryClient, refreshPending, token]);

  useEffect(() => {
    void refreshPending();
    return subscribeOutbox(() => {
      void refreshPending();
    });
  }, [refreshPending, token]);

  useEffect(() => {
    if (online && token && pending > 0) {
      void flush();
    }
  }, [flush, online, pending, token]);

  // Retry delayed operations while the app stays online.
  useEffect(() => {
    if (!online || !token) return;
    const timer = setInterval(() => {
      void flush();
    }, 10_000);
    return () => clearInterval(timer);
  }, [flush, online, token]);

  const value = useMemo<SyncContextValue>(
    () => ({
      online,
      pending,
      failed,
      syncing,
      lastError,
      syncNow: () => {
        void flush();
      },
      retryFailed: () => {
        void (async () => {
          await retryFailedOperations();
          await refreshPending();
          await flush();
        })();
      },
      clearFailed: () => {
        void (async () => {
          await clearFailedOperations();
          await refreshPending();
        })();
      },
    }),
    [failed, flush, lastError, online, pending, refreshPending, syncing],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync(): SyncContextValue {
  const value = useContext(SyncContext);
  if (!value) {
    throw new Error('useSync must be used inside SyncProvider');
  }
  return value;
}
