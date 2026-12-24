import {
  forwardRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import {
  RadioGroup as AriaRadioGroup,
  Radio as AriaRadio,
  Switch as AriaSwitch,
} from 'react-aria-components';
import { Icon } from '@/components/icons';
import { cn } from '@/lib/cn';

/**
 * Shared focus-visible ring (SX tokens only) so keyboard focus is clearly
 * visible across both themes without affecting pointer interactions.
 */
const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas';

/* ---------------------------------- Button --------------------------------- */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'subtle';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leading?: ReactNode;
  trailing?: ReactNode;
  block?: boolean;
  /**
   * Server write in flight. The button keeps its fill and focus but ignores
   * clicks, so a pending write can never be submitted twice.
   */
  loading?: boolean;
  loadingLabel?: ReactNode;
}

const btnVariants: Record<ButtonVariant, string> = {
  primary: 'bg-accent-solid text-white hover:bg-accent-hover active:bg-accent-hover',
  secondary:
    'bg-surface text-ink-pri border border-line hover:bg-elev hover:border-ink-ter',
  ghost: 'text-ink-sec hover:bg-elev hover:text-ink-pri',
  danger: 'bg-bad/15 text-bad-text border border-bad/30 hover:bg-bad/25',
  subtle: 'bg-elev text-ink-pri hover:bg-line',
};

/* D04-4 disabled: `--elev` fill + `--muted` label, not a faded copy of the variant. */
const btnDisabled: Record<ButtonVariant, string> = {
  primary: 'disabled:bg-elev disabled:text-ink-ter',
  secondary: 'disabled:bg-elev disabled:text-ink-ter disabled:border-line',
  ghost: 'disabled:bg-transparent disabled:text-ink-ter',
  danger: 'disabled:bg-elev disabled:text-ink-ter disabled:border-line',
  subtle: 'disabled:bg-elev disabled:text-ink-ter',
};

const btnSizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-[11px]',
  lg: 'h-12 px-5 text-[15px] gap-2 rounded-[11px]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    leading,
    trailing,
    block,
    loading = false,
    loadingLabel = 'Saving…',
    className,
    children,
    onClick,
    'aria-busy': ariaBusy,
    'aria-disabled': ariaDisabled,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      aria-busy={loading || ariaBusy || undefined}
      aria-disabled={loading || ariaDisabled || undefined}
      data-loading={loading || undefined}
      className={cn(
        'inline-flex items-center justify-center font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:pointer-events-none',
        focusRing,
        btnVariants[variant],
        btnDisabled[variant],
        btnSizes[size],
        block && 'w-full',
        loading && 'cursor-progress',
        className,
      )}
      {...rest}
      onClick={(e) => {
        if (loading) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
    >
      {loading ? (
        <>
          <Icon.refresh size={size === 'sm' ? 14 : 16} className="animate-spin" aria-hidden="true" />
          {loadingLabel}
        </>
      ) : (
        <>
          {leading}
          {children}
          {trailing}
        </>
      )}
    </button>
  );
});

/* -------------------------------- IconButton ------------------------------- */

export const IconButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { label: string }
>(function IconButton({ className, label, children, ...rest }, ref) {
  return (
    <button
      ref={ref}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-line bg-surface text-ink-sec transition-colors hover:bg-elev hover:text-ink-pri',
        'disabled:cursor-not-allowed disabled:pointer-events-none disabled:bg-elev disabled:text-ink-ter',
        focusRing,
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
});

/* ---------------------------------- Input ---------------------------------- */

interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}

export function Field({ label, hint, error, required, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1.5">
      {label && (
        <span className="eyebrow flex items-center gap-1">
          {label}
          {required && <span className="text-accent">*</span>}
        </span>
      )}
      {children}
      {error ? (
        <span className="text-xs text-bad-text">{error}</span>
      ) : hint ? (
        <span className="text-xs text-ink-ter">{hint}</span>
      ) : null}
    </label>
  );
}

/*
 * D04-4 field states. Error is a 2 px `--bad` border (padding drops 1 px so the
 * text doesn't shift) and stays red while focused; `aria-invalid` carries the
 * meaning for assistive tech. Disabled is an `--elev` fill with `--muted` text.
 */
const fieldState = (invalid?: boolean) =>
  cn(
    invalid
      ? 'border-2 border-bad px-[13px] focus:border-bad'
      : 'border border-line px-3.5 hover:border-ink-ter focus:border-accent',
    'disabled:cursor-not-allowed disabled:bg-elev disabled:text-ink-ter',
    !invalid && 'disabled:hover:border-line',
  );

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  function Input({ className, invalid, ...rest }, ref) {
    return (
      <input
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          'h-11 rounded-[11px] bg-surface text-[15px] text-ink-pri placeholder:text-ink-ter transition-colors',
          fieldState(invalid),
          focusRing,
          className,
        )}
        {...rest}
      />
    );
  },
);

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        'min-h-[88px] rounded-[11px] bg-surface py-2.5 text-[15px] text-ink-pri placeholder:text-ink-ter transition-colors',
        fieldState(invalid),
        focusRing,
        className,
      )}
      {...rest}
    />
  );
});

/* ---------------------------------- Badge ---------------------------------- */

type Tone = 'accent' | 'green' | 'amber' | 'red' | 'neutral';

const toneMap: Record<Tone, string> = {
  accent: 'bg-accent-subtle text-accent',
  green: 'bg-good/15 text-good-text',
  amber: 'bg-warn/15 text-warn-text',
  red: 'bg-bad/15 text-bad-text',
  neutral: 'bg-elev text-ink-sec',
};

export function Badge({
  tone = 'neutral',
  children,
  dot,
  className,
}: {
  tone?: Tone;
  children: ReactNode;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
        toneMap[tone],
        className,
      )}
    >
      {dot && <StatusDot tone={tone} />}
      {children}
    </span>
  );
}

export function StatusDot({ tone = 'neutral', size = 7 }: { tone?: Tone; size?: number }) {
  const bg: Record<Tone, string> = {
    accent: 'bg-accent',
    green: 'bg-good',
    amber: 'bg-warn',
    red: 'bg-bad',
    neutral: 'bg-ink-ter',
  };
  // Decorative: callers always pair the dot with text that carries the meaning.
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block rounded-full', bg[tone])}
      style={{ width: size, height: size }}
    />
  );
}

/* ---------------------------------- Avatar --------------------------------- */

export function Avatar({ initials, size = 36, tone = 'accent' }: { initials: string; size?: number; tone?: Tone }) {
  const styles: Record<Tone, string> = {
    accent: 'bg-accent-subtle text-accent',
    green: 'bg-good/15 text-good-text',
    amber: 'bg-warn/15 text-warn-text',
    red: 'bg-bad/15 text-bad-text',
    neutral: 'bg-elev text-ink-sec',
  };
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', styles[tone])}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  );
}

/* ------------------------------- ConfidenceBar ----------------------------- */

export function ConfidenceBar({ value, width = 56 }: { value: number; width?: number }) {
  const tone = value >= 0.75 ? 'bg-good' : value >= 0.5 ? 'bg-warn' : 'bg-bad';
  const pct = Math.round(value * 100);
  return (
    <div
      role="meter"
      aria-label="Confidence"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-valuetext={`${pct}%`}
      className="flex items-center gap-2"
    >
      <div className="h-1.5 rounded-full bg-elev" style={{ width }}>
        <div className={cn('h-1.5 rounded-full', tone)} style={{ width: `${Math.max(6, value * 100)}%` }} />
      </div>
    </div>
  );
}

/* --------------------------------- Segmented ------------------------------- */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label = 'Options',
}: {
  options: { value: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <AriaRadioGroup
      aria-label={label}
      orientation="horizontal"
      value={value}
      onChange={(v) => onChange(v as T)}
      className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1"
    >
      {options.map((o) => (
        <AriaRadio
          key={o.value}
          value={o.value}
          className={({ isSelected }) =>
            cn(
              'cursor-pointer rounded-full px-3 py-1 text-[13px] font-medium transition-colors outline-none',
              'data-[focus-visible]:ring-2 data-[focus-visible]:ring-accent data-[focus-visible]:ring-offset-2 data-[focus-visible]:ring-offset-surface',
              isSelected ? 'bg-accent-subtle font-semibold text-accent' : 'text-ink-sec hover:text-ink-pri',
            )
          }
        >
          {o.label}
        </AriaRadio>
      ))}
    </AriaRadioGroup>
  );
}

/* ---------------------------------- Card ----------------------------------- */

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('card', className)}>{children}</div>;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} />;
}

export function Toggle({
  checked,
  onChange,
  label = 'Toggle',
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <AriaSwitch
      isSelected={checked}
      onChange={onChange}
      aria-label={label}
      className="group inline-flex cursor-pointer items-center outline-none"
    >
      <span
        className={cn(
          'relative h-6 w-11 rounded-full transition-colors',
          'group-data-[focus-visible]:ring-2 group-data-[focus-visible]:ring-accent group-data-[focus-visible]:ring-offset-2 group-data-[focus-visible]:ring-offset-canvas',
          checked ? 'bg-accent-solid' : 'bg-elev',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform',
            checked ? 'translate-x-[22px]' : 'translate-x-0.5',
          )}
        />
      </span>
    </AriaSwitch>
  );
}
