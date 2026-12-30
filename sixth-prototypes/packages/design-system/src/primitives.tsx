import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from './cn';
import { Icon, type IconName } from './icons';

/* ─── Button ─────────────────────────────────────────────────────────────── */

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingLabel?: string;
  icon?: IconName;
}

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-accent-solid text-accent-on hover:bg-accent-hover',
  secondary: 'border border-line-strong bg-surface text-ink hover:bg-elevated',
  quiet: 'text-ink-strong hover:bg-elevated',
  danger: 'border border-bad/50 bg-surface text-bad-text hover:bg-bad/10',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', loading, loadingLabel = 'Working…', icon, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium transition-colors duration-quick ease-standard',
        'disabled:cursor-not-allowed disabled:border-transparent disabled:bg-elevated disabled:text-muted',
        size === 'sm' ? 'h-control-sm min-w-control-sm px-3 text-[13px]' : 'h-control min-w-control px-4 text-sm',
        buttonVariants[variant],
        className,
      )}
      {...rest}
    >
      {icon && !loading && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {loading ? loadingLabel : children}
    </button>
  );
});

/** Icon-only control: always has an accessible name and a 44px target. */
export const IconButton = forwardRef<
  HTMLButtonElement,
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { icon: IconName; label: string; active?: boolean; badge?: number }
>(function IconButton({ icon, label, active, badge, className, type = 'button', ...rest }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={cn(
        'relative inline-flex h-control w-control items-center justify-center rounded-control text-ink-strong transition-colors duration-quick hover:bg-elevated',
        active && 'bg-accent-subtle text-accent',
        className,
      )}
      {...rest}
    >
      <Icon name={icon} />
      {badge ? (
        <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-solid px-1 font-mono text-[10px] font-semibold text-accent-on tabular">
          {badge}
        </span>
      ) : null}
    </button>
  );
});

/* ─── Form fields ────────────────────────────────────────────────────────── */

export function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean; required?: boolean }) => ReactNode;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium text-ink-strong">
        {label}
        {required && <span className="text-muted"> (required)</span>}
      </label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined, required })}
      {hint && !error && (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="flex items-center gap-1.5 text-xs font-medium text-bad-text">
          <Icon name="alert" size={14} />
          {error}
        </p>
      )}
    </div>
  );
}

const inputBase =
  'w-full rounded-input border bg-surface px-3 text-sm text-ink placeholder:text-muted transition-colors duration-quick focus:outline-none focus-visible:outline-2 focus-visible:outline-accent disabled:bg-elevated disabled:text-muted';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn(inputBase, 'h-control', rest['aria-invalid'] ? 'border-bad' : 'border-line-strong', className)}
      {...rest}
    />
  );
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, rows = 3, ...rest },
  ref,
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(inputBase, 'py-2.5', rest['aria-invalid'] ? 'border-bad' : 'border-line-strong', className)}
      {...rest}
    />
  );
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...rest },
  ref,
) {
  return (
    <select ref={ref} className={cn(inputBase, 'h-control border-line-strong pr-8', className)} {...rest}>
      {children}
    </select>
  );
});

export function Checkbox({
  checked,
  onChange,
  label,
  hideLabel,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  hideLabel?: boolean;
  disabled?: boolean;
}) {
  return (
    <label className={cn('inline-flex min-h-control cursor-pointer items-center gap-2.5 text-sm max-md:min-w-control-sm', disabled && 'cursor-not-allowed opacity-60')}>
      <span className="relative inline-flex h-5 w-5 items-center justify-center max-md:h-6 max-md:w-6">
        <input
          type="checkbox"
          className="peer absolute inset-0 m-0 cursor-pointer appearance-none rounded-[5px] border border-line-strong bg-surface checked:border-accent-solid checked:bg-accent-solid"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <Icon name="check" size={14} strokeWidth={2.5} className="pointer-events-none relative text-accent-on opacity-0 peer-checked:opacity-100" />
      </span>
      <span className={hideLabel ? 'sr-only' : undefined}>{label}</span>
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
}) {
  const id = useId();
  return (
    <div className="flex min-h-control items-center justify-between gap-4">
      <div>
        <div id={`${id}-l`} className="text-sm font-medium text-ink">
          {label}
        </div>
        {description && <div className="text-xs text-muted">{description}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        onClick={() => onChange(!checked)}
        className="inline-flex h-control min-w-control shrink-0 items-center justify-center rounded-full"
      >
        <span
          aria-hidden="true"
          className={cn(
            'relative h-6 w-10 rounded-full border transition-colors duration-quick',
            checked ? 'border-accent-solid bg-accent-solid' : 'border-line-strong bg-elevated',
          )}
        >
          <span
            className={cn(
              'absolute left-0 top-0.5 h-[18px] w-[18px] rounded-full bg-surface shadow transition-transform duration-quick',
              checked ? 'translate-x-[18px]' : 'translate-x-0.5',
            )}
          />
        </span>
      </button>
    </div>
  );
}

/* ─── Status and identity ────────────────────────────────────────────────── */

export type Tone = 'neutral' | 'accent' | 'good' | 'warn' | 'bad';

const dotTone: Record<Tone, string> = {
  neutral: 'bg-muted',
  accent: 'bg-accent',
  good: 'bg-good',
  warn: 'bg-warn',
  bad: 'bg-bad',
};
const textTone: Record<Tone, string> = {
  neutral: 'text-muted',
  accent: 'text-accent',
  good: 'text-good-text',
  warn: 'text-warn-text',
  bad: 'text-bad-text',
};

export function StatusDot({ tone = 'neutral' }: { tone?: Tone }) {
  return <span aria-hidden="true" className={cn('inline-block h-[7px] w-[7px] shrink-0 rounded-full', dotTone[tone])} />;
}

/** Severity is always dot + words (never hue alone, D04). */
export function Status({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', textTone[tone], className)}>
      <StatusDot tone={tone} />
      {children}
    </span>
  );
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-elevated font-medium text-ink-strong"
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials}
    </span>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; icon?: IconName }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-input border border-line bg-elevated p-0.5">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              'inline-flex h-control-sm items-center gap-1.5 rounded-[8px] px-3 text-[13px] font-medium transition-colors duration-quick',
              on ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink',
            )}
          >
            {o.icon && <Icon name={o.icon} size={16} />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Opaque operational surface. Use sparingly; prefer hairlines and spacing over boxes. */
export function Surface({ className, children, as: As = 'div' }: { className?: string; children: ReactNode; as?: 'div' | 'section' | 'article' }) {
  return <As className={cn('rounded-card border border-line bg-surface', className)}>{children}</As>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('skeleton', className)} />;
}

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-line bg-elevated px-1.5 py-0.5 font-mono text-[10.5px] text-muted">{children}</kbd>
  );
}

export function SectionHeading({ title, eyebrow, action, id }: { title: string; eyebrow?: string; action?: ReactNode; id?: string }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="eyebrow mb-1">{eyebrow}</div>}
        <h2 id={id} className="text-[17px] font-semibold tracking-[-0.01em] text-ink">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}
