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

import { mockApi } from '@/src/api/mock';
import { useAuthStore } from '@/src/auth/store';
import { cacheForm, cacheJob } from './cache';
import {
  getOutbox,
  OutboxOperation,
  removeOperation,
  subscribeOutbox,
} from './outbox';

interface SyncContextValue {
  online: boolean;
  pending: number;
  syncing: boolean;
  lastError: string | null;
  syncNow: () => void;
}

const SyncContext = createContext<SyncContextValue | null>(null);

async function processOperation(operation: OutboxOperation): Promise<void> {
  if (operation.type === 'job.status') {
    const job = await mockApi.updateJobStatus(operation.jobId, operation.action);
    await cacheJob(job);
    return;
  }

  if (operation.type === 'form.save') {
    const form = await mockApi.saveForm(operation.formId, operation.fields);
    await cacheForm(form);
    return;
  }

  if (operation.type === 'form.sign') {
    const form = await mockApi.signForm(
      operation.formId,
      operation.signType,
      operation.name,
    );
    await cacheForm(form);
    return;
  }

  if (operation.type === 'form.complete') {
    const form = await mockApi.completeForm(operation.formId);
    await cacheForm(form);
    return;
  }

  if (operation.type === 'form.close') {
    const form = await mockApi.closeForm(operation.formId);
    await cacheForm(form);
  }
}

export function SyncProvider({ children }: PropsWithChildren) {
  const networkState = Network.useNetworkState();
  const online =
    networkState.isConnected !== false &&
    networkState.isInternetReachable !== false;
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const [pending, setPending] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);
  const syncingRef = useRef(false);

  const refreshPending = useCallback(async () => {
    const operations = await getOutbox();
    setPending(operations.length);
  }, []);

  const flush = useCallback(async () => {
    if (syncingRef.current || !online || !token) return;

    const operations = await getOutbox();
    if (operations.length === 0) {
      setPending(0);
      return;
    }

    syncingRef.current = true;
    setSyncing(true);
    setLastError(null);

    let failed = false;
    for (const operation of operations) {
      try {
        await processOperation(operation);
        await removeOperation(operation.id);
      } catch (caught) {
        failed = true;
        setLastError(
          caught instanceof Error ? caught.message : 'Senkronizasyon başarısız.',
        );
        break;
      }
    }

    syncingRef.current = false;
    setSyncing(false);
    await refreshPending();

    if (!failed) {
      void queryClient.invalidateQueries();
    }
  }, [online, queryClient, refreshPending, token]);

  useEffect(() => {
    void refreshPending();
    return subscribeOutbox(() => {
      void refreshPending();
    });
  }, [refreshPending]);

  useEffect(() => {
    if (online && token && pending > 0) {
      void flush();
    }
  }, [flush, online, pending, token]);

  const value = useMemo<SyncContextValue>(
    () => ({
      online,
      pending,
      syncing,
      lastError,
      syncNow: () => {
        void flush();
      },
    }),
    [flush, lastError, online, pending, syncing],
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
