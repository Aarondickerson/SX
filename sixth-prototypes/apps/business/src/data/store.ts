import { collection, createLocalStore, useStore } from '@px/prototype-data';
import { seedBusiness } from './seed';
import type { BusinessState } from './types';

export const businessStore = createLocalStore<BusinessState>({ app: 'business', version: 1, seed: seedBusiness });

export const customers = collection(businessStore, 'customers', 'cus');
export const inquiries = collection(businessStore, 'inquiries', 'inq');
export const tasks = collection(businessStore, 'tasks', 'tsk');
export const appointments = collection(businessStore, 'appointments', 'apt');
export const activity = collection(businessStore, 'activity', 'act');

export function useBusiness<T>(select: (s: BusinessState) => T): T {
  return useStore(businessStore, select);
}
