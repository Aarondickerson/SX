/**
 * Typed capability contracts (PRD §6, S6-05; P03-D06 risk-based authority).
 * One capability can be invoked from a direct control or from contextual
 * intelligence; each surface is checked independently. Prototype-only: the
 * permission result shapes the UI, it is not proof of real isolation.
 */

export type Product = 'business' | 'personal';

/** Data context a record or action lives in (P06-D03). */
export type DataContext = 'business' | 'personal' | 'household';

/** L0 read, L1 draft, L2 reversible internal change, L3 consequential/external. */
export type RiskLevel = 'read' | 'draft' | 'reversible' | 'consequential';

export type Surface = 'direct' | 'intelligence' | 'public';

export interface CapabilityInput {
  key: string;
  label: string;
  type: 'text' | 'date' | 'datetime' | 'number' | 'select' | 'boolean' | 'reference';
  required?: boolean;
  options?: string[];
  /** Record collection for `reference` inputs. */
  ref?: string;
}

export interface IllustrativeCost {
  /** Usage units consumed (prototype metering). */
  units: number;
  /** Display string, always shown with the "illustrative" label. */
  display: string;
}

export interface CapabilityContract {
  id: string;
  version: number;
  product: Product | 'shared';
  label: string;
  /** Plain-language description of what it does, shown before confirmation. */
  summary: string;
  context: DataContext;
  risk: RiskLevel;
  surfaces: Surface[];
  inputs: CapabilityInput[];
  /** Permission keys the actor must hold (role capabilities or household permissions). */
  requires: string[];
  /** Overrides the risk default for confirmation. */
  confirm?: boolean;
  idempotent: boolean;
  /** Cost when invoked through intelligence; direct use of a core capability is free. */
  intelligenceCost?: IllustrativeCost;
  /** True when the effect is faked (PMS sync, imports, payments, sends). */
  simulated?: boolean;
  /** Set when the capability is visible but intentionally not built yet. */
  deferred?: { reason: string; phase?: string };
}

export interface Actor {
  id: string;
  name: string;
  product: Product;
  /** Role key in Business; household role in Personal. */
  role: string;
  roleLabel: string;
  permissions: string[] | '*';
  contexts: DataContext[];
}

export type PermissionResult =
  | { allowed: true; needsConfirmation: boolean }
  | { allowed: false; reason: 'deferred' | 'surface' | 'context' | 'permission'; message: string };

export function needsConfirmation(c: CapabilityContract): boolean {
  if (c.confirm !== undefined) return c.confirm;
  return c.risk === 'consequential';
}

export function checkPermission(c: CapabilityContract, actor: Actor, surface: Surface): PermissionResult {
  if (c.deferred) return { allowed: false, reason: 'deferred', message: `${c.label} isn't built in this prototype yet.` };
  if (!c.surfaces.includes(surface))
    return { allowed: false, reason: 'surface', message: `${c.label} can't be started from ${surface === 'intelligence' ? 'Sixth' : 'here'}.` };
  if (!actor.contexts.includes(c.context))
    return { allowed: false, reason: 'context', message: `${c.label} belongs to the ${c.context} context, which ${actor.name} can't access.` };
  if (actor.permissions !== '*') {
    const missing = c.requires.filter((p) => !(actor.permissions as string[]).includes(p));
    if (missing.length)
      return { allowed: false, reason: 'permission', message: `The ${actor.roleLabel} role can't ${c.label.toLowerCase()}.` };
  }
  return { allowed: true, needsConfirmation: needsConfirmation(c) };
}

export function validateInputs(c: CapabilityContract, inputs: Record<string, unknown>): string[] {
  const errors: string[] = [];
  for (const i of c.inputs) {
    const v = inputs[i.key];
    const empty = v === undefined || v === null || (typeof v === 'string' && v.trim() === '');
    if (i.required && empty) {
      errors.push(`${i.label} is required.`);
      continue;
    }
    if (empty) continue;
    if ((i.type === 'date' || i.type === 'datetime') && Number.isNaN(Date.parse(String(v)))) errors.push(`${i.label} isn't a valid date.`);
    if (i.type === 'number' && Number.isNaN(Number(v))) errors.push(`${i.label} must be a number.`);
    if (i.type === 'select' && i.options && !i.options.includes(String(v))) errors.push(`${i.label} must be one of: ${i.options.join(', ')}.`);
  }
  return errors;
}

export interface CapabilityRegistry {
  all(): CapabilityContract[];
  get(id: string): CapabilityContract | undefined;
  forProduct(p: Product): CapabilityContract[];
}

export function createRegistry(contracts: CapabilityContract[]): CapabilityRegistry {
  const map = new Map<string, CapabilityContract>();
  for (const c of contracts) {
    if (map.has(c.id)) throw new Error(`Duplicate capability id: ${c.id}`);
    map.set(c.id, c);
  }
  return {
    all: () => Array.from(map.values()),
    get: (id) => map.get(id),
    forProduct: (p) => Array.from(map.values()).filter((c) => c.product === p || c.product === 'shared'),
  };
}

export const RISK_LABEL: Record<RiskLevel, string> = {
  read: 'Read only',
  draft: 'Draft — nothing changes until you save',
  reversible: 'Reversible change',
  consequential: 'Needs your confirmation',
};
