import type { Density, Span } from './layout';
import type { AccentSet, ViewKind } from './components';

/**
 * Hub composition contract (SX-DS-01 §8).
 *
 * Sixth may compose a Hub only from what the design system has registered:
 * components, capabilities, views, accent tokens and density modes. It may
 * arrange, title, size (within the grid) and choose among those. It may not
 * redefine accessibility, navigation, responsive behaviour, interaction
 * patterns, security or raw styling. Anything else is rejected with a coded
 * error, never silently dropped.
 */

export const COMPOSITION_VERSION = 1 as const;

export type PropSpec =
  | { type: 'string'; max?: number; required?: boolean }
  | { type: 'number'; min?: number; max?: number; required?: boolean }
  | { type: 'boolean'; required?: boolean }
  | { type: 'enum'; values: readonly string[]; required?: boolean }
  | { type: 'dataset'; required?: boolean };

export interface ComponentSpec {
  kind: string;
  label: string;
  description: string;
  props: Record<string, PropSpec>;
  /** Smallest span on the 12-column tier. */
  minSpanLg?: number;
  /** True when the block runs a registered capability (it then needs `capability`). */
  acceptsCapability?: boolean;
}

export interface CompositionRegistry {
  components: ComponentSpec[];
  capabilities: string[];
  views: ViewKind[];
  accents: Record<string, AccentSet>;
  datasets: string[];
}

export interface HubBlock {
  id: string;
  component: string;
  span?: Span;
  props?: Record<string, unknown>;
  capability?: string;
}

export interface HubSection {
  id: string;
  title?: string;
  blocks: HubBlock[];
}

export interface HubComposition {
  version: typeof COMPOSITION_VERSION;
  id: string;
  title: string;
  description?: string;
  density?: Density;
  accent?: string;
  view?: ViewKind;
  sections: HubSection[];
}

export type ForbiddenCategory = 'accessibility' | 'navigation' | 'responsive' | 'interaction' | 'security' | 'styling';

export type CompositionErrorCode =
  | 'invalid_shape'
  | 'unsupported_version'
  | 'unknown_field'
  | 'unknown_component'
  | 'unknown_capability'
  | 'unknown_view'
  | 'unknown_token'
  | 'unknown_dataset'
  | 'forbidden_override'
  | 'invalid_value'
  | 'missing_value'
  | 'duplicate_id'
  | 'limit_exceeded';

export interface CompositionError {
  code: CompositionErrorCode;
  path: string;
  message: string;
  category?: ForbiddenCategory;
}

export type ValidatedComposition = HubComposition & { readonly __validated: true };

export type CompositionResult = { ok: true; value: ValidatedComposition } | { ok: false; errors: CompositionError[] };

export const COMPOSITION_LIMITS = { sections: 6, blocksPerSection: 12, title: 80, description: 240, id: 48 } as const;

const DENSITIES: readonly Density[] = ['compact', 'comfortable', 'spacious'];

/** Keys Sixth may never set, at any depth, with the standard each one would bypass. */
const FORBIDDEN: Record<ForbiddenCategory, readonly string[]> = {
  accessibility: ['role', 'tabindex', 'alt', 'focus', 'focusorder', 'autofocus', 'skiplink', 'announce', 'contrast', 'reducedmotion', 'hidden', 'srOnly'],
  navigation: ['nav', 'navigation', 'routes', 'route', 'href', 'to', 'url', 'menu', 'sidebar', 'rail', 'bottomnav', 'redirect'],
  responsive: ['breakpoint', 'breakpoints', 'media', 'columns', 'grid', 'gridtemplate', 'width', 'height', 'minwidth', 'maxwidth', 'position', 'top', 'left', 'right', 'bottom', 'zindex', 'overflow', 'hideon', 'mobile', 'tablet', 'desktop', 'sticky'],
  interaction: ['keyboard', 'shortcut', 'shortcuts', 'gesture', 'drag', 'animation', 'transition', 'motion', 'confirm', 'confirmation', 'skipconfirm', 'autorun', 'autoapply', 'timeout'],
  security: ['permission', 'permissions', 'actor', 'bypass', 'auth', 'token', 'secret', 'apikey', 'tenant'],
  styling: ['style', 'classname', 'class', 'css', 'html', 'innerhtml', 'dangerouslysetinnerhtml', 'script', 'color', 'background', 'font', 'fontsize', 'fontfamily', 'padding', 'margin', 'gap', 'spacing', 'radius', 'shadow', 'border', 'opacity'],
};

const FORBIDDEN_LOOKUP = new Map<string, ForbiddenCategory>();
for (const [cat, keys] of Object.entries(FORBIDDEN) as [ForbiddenCategory, readonly string[]][]) for (const k of keys) FORBIDDEN_LOOKUP.set(k.toLowerCase(), cat);

/** Which standard a key would redefine, or null when the key is not forbidden. */
export function forbiddenCategory(key: string): ForbiddenCategory | null {
  const k = key.toLowerCase().replace(/[-_]/g, '');
  if (k.startsWith('aria')) return 'accessibility';
  if (/^on[A-Z]/.test(key)) return 'interaction';
  if (/^data[A-Z-]/.test(key)) return 'styling';
  return FORBIDDEN_LOOKUP.get(k) ?? null;
}

const ROOT_KEYS = new Set(['version', 'id', 'title', 'description', 'density', 'accent', 'view', 'sections']);
const SECTION_KEYS = new Set(['id', 'title', 'blocks']);
const BLOCK_KEYS = new Set(['id', 'component', 'span', 'props', 'capability']);
const SPAN_KEYS: Record<keyof Span, number> = { sm: 4, md: 8, lg: 12 };
const ID_RE = /^[a-z][a-z0-9-]*$/;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Validates an untrusted composition (for example, one Sixth proposed) against
 * the registry. Returns every error found, not just the first, so the review
 * screen can show the whole picture.
 */
export function validateComposition(input: unknown, registry: CompositionRegistry): CompositionResult {
  const errors: CompositionError[] = [];
  const err = (code: CompositionErrorCode, path: string, message: string, category?: ForbiddenCategory) => errors.push({ code, path, message, ...(category ? { category } : {}) });

  const scanForbidden = (obj: Record<string, unknown>, path: string) => {
    for (const key of Object.keys(obj)) {
      const cat = forbiddenCategory(key);
      if (cat) {
        err('forbidden_override', `${path}.${key}`, `“${key}” would redefine ${cat}; Sixth cannot change that.`, cat);
      }
    }
  };

  if (!isObj(input)) return { ok: false, errors: [{ code: 'invalid_shape', path: '$', message: 'A composition must be an object.' }] };
  const c = input;

  scanForbidden(c, '$');
  for (const k of Object.keys(c)) if (!ROOT_KEYS.has(k) && !forbiddenCategory(k)) err('unknown_field', `$.${k}`, `“${k}” is not part of a Hub composition.`);

  if (c.version !== COMPOSITION_VERSION) err('unsupported_version', '$.version', `Version must be ${COMPOSITION_VERSION}.`);
  checkId(c.id, '$.id', err);
  checkText(c.title, '$.title', COMPOSITION_LIMITS.title, true, err);
  if (c.description !== undefined) checkText(c.description, '$.description', COMPOSITION_LIMITS.description, false, err);
  if (c.density !== undefined && !DENSITIES.includes(c.density as Density)) err('invalid_value', '$.density', `Density must be one of ${DENSITIES.join(', ')}.`);
  if (c.accent !== undefined && (typeof c.accent !== 'string' || !(c.accent in registry.accents))) {
    err('unknown_token', '$.accent', `“${String(c.accent)}” is not a registered accent token. Raw colours are not accepted.`);
  }
  if (c.view !== undefined && !registry.views.includes(c.view as ViewKind)) err('unknown_view', '$.view', `“${String(c.view)}” is not a registered view.`);

  const seen = new Set<string>();
  const sections = c.sections;
  if (!Array.isArray(sections) || sections.length === 0) {
    err('missing_value', '$.sections', 'A Hub needs at least one section.');
  } else {
    if (sections.length > COMPOSITION_LIMITS.sections) err('limit_exceeded', '$.sections', `At most ${COMPOSITION_LIMITS.sections} sections.`);
    sections.forEach((s, si) => {
      const sp = `$.sections[${si}]`;
      if (!isObj(s)) return err('invalid_shape', sp, 'A section must be an object.');
      scanForbidden(s, sp);
      for (const k of Object.keys(s)) if (!SECTION_KEYS.has(k) && !forbiddenCategory(k)) err('unknown_field', `${sp}.${k}`, `“${k}” is not part of a section.`);
      if (checkId(s.id, `${sp}.id`, err)) dedupe(s.id as string, `${sp}.id`, seen, err);
      if (s.title !== undefined) checkText(s.title, `${sp}.title`, COMPOSITION_LIMITS.title, false, err);
      const blocks = s.blocks;
      if (!Array.isArray(blocks) || blocks.length === 0) return err('missing_value', `${sp}.blocks`, 'A section needs at least one block.');
      if (blocks.length > COMPOSITION_LIMITS.blocksPerSection) err('limit_exceeded', `${sp}.blocks`, `At most ${COMPOSITION_LIMITS.blocksPerSection} blocks per section.`);
      blocks.forEach((b, bi) => validateBlock(b, `${sp}.blocks[${bi}]`, registry, seen, err, scanForbidden));
    });
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, value: c as unknown as ValidatedComposition };
}

type Err = (code: CompositionErrorCode, path: string, message: string, category?: ForbiddenCategory) => void;

function validateBlock(
  b: unknown,
  bp: string,
  registry: CompositionRegistry,
  seen: Set<string>,
  err: Err,
  scanForbidden: (obj: Record<string, unknown>, path: string) => void,
) {
  if (!isObj(b)) return err('invalid_shape', bp, 'A block must be an object.');
  scanForbidden(b, bp);
  for (const k of Object.keys(b)) if (!BLOCK_KEYS.has(k) && !forbiddenCategory(k)) err('unknown_field', `${bp}.${k}`, `“${k}” is not part of a block.`);
  if (checkId(b.id, `${bp}.id`, err)) dedupe(b.id as string, `${bp}.id`, seen, err);

  const spec = registry.components.find((x) => x.kind === b.component);
  if (!spec) {
    err('unknown_component', `${bp}.component`, `“${String(b.component)}” is not a registered component. Sixth composes from the library; it does not create components.`);
  }

  if (b.span !== undefined) {
    if (!isObj(b.span)) err('invalid_shape', `${bp}.span`, 'Span must be an object of sm / md / lg columns.');
    else {
      for (const [k, v] of Object.entries(b.span)) {
        const max = SPAN_KEYS[k as keyof Span];
        if (!max) {
          const cat = forbiddenCategory(k);
          if (cat) err('forbidden_override', `${bp}.span.${k}`, `“${k}” would redefine ${cat}; spans use the sm / md / lg grid tiers only.`, cat);
          else err('unknown_field', `${bp}.span.${k}`, `Span tiers are sm, md and lg.`);
        } else if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > max) {
          err('invalid_value', `${bp}.span.${k}`, `${k} must be a whole number of columns from 1 to ${max}.`);
        }
      }
      const lg = (b.span as Span).lg;
      if (spec?.minSpanLg && typeof lg === 'number' && lg < spec.minSpanLg) err('invalid_value', `${bp}.span.lg`, `${spec.label} needs at least ${spec.minSpanLg} of 12 columns.`);
    }
  }

  if (b.capability !== undefined) {
    if (spec && !spec.acceptsCapability) err('invalid_value', `${bp}.capability`, `${spec.label} does not run capabilities.`);
    if (typeof b.capability !== 'string' || !registry.capabilities.includes(b.capability)) {
      err('unknown_capability', `${bp}.capability`, `“${String(b.capability)}” is not a registered capability.`);
    }
  } else if (spec?.acceptsCapability) {
    err('missing_value', `${bp}.capability`, `${spec.label} needs a registered capability.`);
  }

  const props = b.props;
  if (props !== undefined && !isObj(props)) return err('invalid_shape', `${bp}.props`, 'Props must be an object.');
  const given = (props ?? {}) as Record<string, unknown>;
  for (const [k, v] of Object.entries(given)) {
    const pp = `${bp}.props.${k}`;
    const cat = forbiddenCategory(k);
    if (cat) {
      err('forbidden_override', pp, `“${k}” would redefine ${cat}; Sixth cannot change that.`, cat);
      continue;
    }
    if (!spec) continue;
    const ps = spec.props[k];
    if (!ps) {
      err('unknown_field', pp, `${spec.label} has no “${k}” setting.`);
      continue;
    }
    checkProp(v, ps, pp, registry, err);
  }
  if (spec) for (const [k, ps] of Object.entries(spec.props)) if (ps.required && given[k] === undefined) err('missing_value', `${bp}.props.${k}`, `${spec.label} needs “${k}”.`);
}

function checkProp(v: unknown, ps: PropSpec, path: string, registry: CompositionRegistry, err: Err) {
  switch (ps.type) {
    case 'string':
      if (typeof v !== 'string') return err('invalid_value', path, 'Must be text.');
      if (/<[a-z/!]/i.test(v)) return err('forbidden_override', path, 'Markup is not accepted; text only.', 'styling');
      if (ps.max && v.length > ps.max) err('limit_exceeded', path, `At most ${ps.max} characters.`);
      return;
    case 'number':
      if (typeof v !== 'number' || !Number.isFinite(v)) return err('invalid_value', path, 'Must be a number.');
      if ((ps.min !== undefined && v < ps.min) || (ps.max !== undefined && v > ps.max)) err('invalid_value', path, `Must be between ${ps.min ?? '−∞'} and ${ps.max ?? '∞'}.`);
      return;
    case 'boolean':
      if (typeof v !== 'boolean') err('invalid_value', path, 'Must be true or false.');
      return;
    case 'enum':
      if (typeof v !== 'string' || !ps.values.includes(v)) err('invalid_value', path, `Must be one of ${ps.values.join(', ')}.`);
      return;
    case 'dataset':
      if (typeof v !== 'string' || !registry.datasets.includes(v)) err('unknown_dataset', path, `“${String(v)}” is not a registered dataset.`);
      return;
  }
}

function checkId(v: unknown, path: string, err: Err): boolean {
  if (typeof v !== 'string' || !ID_RE.test(v) || v.length > COMPOSITION_LIMITS.id) {
    err('invalid_value', path, 'Ids are lowercase letters, digits and hyphens, starting with a letter.');
    return false;
  }
  return true;
}

function dedupe(id: string, path: string, seen: Set<string>, err: Err) {
  if (seen.has(id)) err('duplicate_id', path, `“${id}” is used twice.`);
  seen.add(id);
}

function checkText(v: unknown, path: string, max: number, required: boolean, err: Err) {
  if (v === undefined || v === '') {
    if (required) err('missing_value', path, 'Required.');
    return;
  }
  if (typeof v !== 'string') return err('invalid_value', path, 'Must be text.');
  if (/<[a-z/!]/i.test(v)) return err('forbidden_override', path, 'Markup is not accepted; text only.', 'styling');
  if (v.length > max) err('limit_exceeded', path, `At most ${max} characters.`);
}

/** Plain-language summary of a rejection for review screens. */
export function describeErrors(errors: CompositionError[]): string[] {
  return errors.map((e) => `${e.path}: ${e.message}`);
}
