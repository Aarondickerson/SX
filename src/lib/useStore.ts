import { useSyncExternalStore } from 'react';
import { storeApi, type Db } from './store';

/** Reactive read of the whole demo DB. */
export function useDb(): Db {
  return useSyncExternalStore(storeApi.subscribe, storeApi.snapshot, storeApi.snapshot);
}

export { storeApi };
