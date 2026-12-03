export interface OfflineScope {
  tenant: string;
  user: number;
}

let currentScope: OfflineScope | null = null;

function safeSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function setOfflineScope(scope: OfflineScope | null): void {
  currentScope = scope;
}

export function getOfflineScope(): OfflineScope | null {
  return currentScope;
}

export function scopePrefix(scope: OfflineScope | null = currentScope): string {
  if (!scope) {
    throw new Error('Offline scope is not set.');
  }
  return `saha.${safeSegment(scope.tenant)}.${scope.user}.`;
}
