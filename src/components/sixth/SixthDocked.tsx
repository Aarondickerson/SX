import { useState, type ReactNode } from 'react';
import { Sparkle, Icon } from '@/components/icons';
import { Button, IconButton, Textarea } from '@/components/ui/primitives';
import { useBrand } from '@/lib/brand';

/**
 * Sixth contextual launcher — docked panel (U14, spec §5 node 228:49 / §7).
 *
 * A labelled complementary region with the Sixth title, the record context, a
 * minimal response-first answer, suggested prompts and an ask input. Actions
 * stack on narrow widths and nothing truncates (node 232:131). Advisory only —
 * asking does not autonomously mutate data.
 */

export interface SixthDockedProps {
  /** Record context line, e.g. "Jordan Rivera · Patient". */
  recordContext: string;
  /** Minimal response-first answer (e.g. a SixthAnswer). */
  answer?: ReactNode;
  prompts?: string[];
  onPrompt?: (prompt: string) => void;
  onAsk?: (question: string) => void;
  onClose?: () => void;
}

export function SixthDocked({
  recordContext,
  answer,
  prompts,
  onPrompt,
  onAsk,
  onClose,
}: SixthDockedProps) {
  const { brand } = useBrand();
  const [ask, setAsk] = useState('');

  function submit() {
    const q = ask.trim();
    if (!q) return;
    onAsk?.(q);
    setAsk('');
  }

  return (
    <aside
      role="complementary"
      aria-label={brand.ai}
      className="flex w-full flex-col gap-3 rounded-xl border border-ai-border bg-ai-surface p-4"
    >
      <div className="flex items-center gap-2">
        <Sparkle size={16} className="text-ai-accent" aria-hidden />
        <span className="flex-1 text-sm font-semibold text-ai-text">{brand.ai}</span>
        {onClose && (
          <IconButton label={`Close ${brand.ai}`} className="h-8 w-8" onClick={onClose}>
            <Icon.close size={16} />
          </IconButton>
        )}
      </div>

      <p className="text-xs text-ai-text-3">{recordContext}</p>

      {answer && <div>{answer}</div>}

      {prompts && prompts.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-ai-text-2">Suggested</span>
          <div className="flex flex-wrap gap-2">
            {prompts.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onPrompt?.(p)}
                className="rounded-lg border border-ai-border px-3 py-1.5 text-left text-sm text-ai-text transition-colors hover:border-ai-accent"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Textarea
          value={ask}
          onChange={(e) => setAsk(e.target.value)}
          aria-label={`Ask ${brand.ai}`}
          placeholder={`Ask ${brand.ai}…`}
          className="min-h-[60px] w-full"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <Button size="sm" variant="primary" block disabled={!ask.trim()} onClick={submit}>
          {`Ask ${brand.ai}`}
        </Button>
      </div>
    </aside>
  );
}
