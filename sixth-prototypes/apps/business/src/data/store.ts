import { collection, createLocalStore, useStore } from '@px/prototype-data';
import { seedBusiness } from './seed';
import type { BusinessState, WorkspaceConfig } from './types';

/** v2: configuration moved to a versioned, previewable `config`. v1 data is ignored, not migrated. */
export const businessStore = createLocalStore<BusinessState>({ app: 'business', version: 2, seed: seedBusiness });

export const customers = collection(businessStore, 'customers', 'cus');
export const inquiries = collection(businessStore, 'inquiries', 'inq');
export const tasks = collection(businessStore, 'tasks', 'tsk');
export const appointments = collection(businessStore, 'appointments', 'apt');
export const activity = collection(businessStore, 'activity', 'act');

export function useBusiness<T>(select: (s: BusinessState) => T): T {
  return useStore(businessStore, select);
}

/** The configuration the app renders: the draft while previewing, otherwise the committed one. */
export function effectiveConfig(s: BusinessState): WorkspaceConfig {
  return s.previewing && s.draft ? s.draft : s.config;
}

export function useConfig(): WorkspaceConfig {
  return useBusiness(effectiveConfig);
}
