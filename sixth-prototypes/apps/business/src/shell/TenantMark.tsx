import type { Workspace } from '../data/types';

/** White-label by default: the workspace shows the tenant's mark, never a forced Sixth logo. */
export function TenantMark({ workspace }: { workspace: Workspace }) {
  return (
    <span
      role="img"
      aria-label={workspace.name}
      className="inline-flex h-9 w-9 items-center justify-center rounded-input bg-ink font-display text-[12px] font-bold tracking-[0.02em] text-bg"
    >
      {workspace.short}
    </span>
  );
}
