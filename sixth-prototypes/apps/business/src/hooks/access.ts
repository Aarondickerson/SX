import { useMemo } from 'react';
import { checkPermission, type PermissionResult } from '@px/shared-capabilities';
import { businessRegistry } from '../config/capabilities';
import { actorFor, roleByKey } from '../config/roles';
import { useBusiness } from '../data/store';

export function useRole() {
  const key = useBusiness((s) => s.roleKey);
  return roleByKey(key);
}

export function useActor() {
  const role = useRole();
  return useMemo(() => actorFor(role), [role]);
}

/** Direct-surface permission for one capability, with the reason when denied. */
export function useCan(capabilityId: string): PermissionResult {
  const actor = useActor();
  const c = businessRegistry.get(capabilityId);
  if (!c) return { allowed: false, reason: 'permission', message: 'Unknown action.' };
  return checkPermission(c, actor, 'direct');
}
