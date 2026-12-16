import { useCallback, useEffect, useState } from 'react';
import { Sparkle, Icon } from '@/components/icons';
import { Button, Textarea } from '@/components/ui/primitives';
import { useBrand } from '@/lib/brand';

/**
 * "Draft with Sixth" composer (U14, spec §5 node 228:12).
 *
 * Produces an editable, attributed draft. The draft is NEVER auto-sent or
 * auto-saved — the user reviews/edits it and explicitly chooses Insert (hand the
 * text to the host field), Regenerate, or Discard. The actual send/save is the
 * host's responsibility and goes through the adopted server-write standard
 * (SX-DESIGN-DS-STD-001); this component only drafts.
 */

export interface DraftWithSixthProps {
  /** Produce a draft. Synchronous in the local demo; async-ready for a backend. */
  generate: () => string | Promise<string>;
  /** Hand the (possibly edited) draft to the host field. Does not send or save. */
  onInsert: (text: string) => void;
  /** Dismiss the composer without inserting. */
  onDiscard: () => void;
  /** Accessible context, e.g. "note for Jordan Rivera". */
  context?: string;
}

export function DraftWithSixth({ generate, onInsert, onDiscard, context }: DraftWithSixthProps) {
  const { brand } = useBrand();
  const [draft, setDraft] = useState('');
  const [generating, setGenerating] = useState(false);

  const run = useCallback(async () => {
    setGenerating(true);
    try {
      const text = await generate();
      setDraft(text);
    } finally {
      setGenerating(false);
    }
  }, [generate]);

  useEffect(() => {
    void run();
  }, [run]);

  const label = `Draft with ${brand.ai}`;
  const textareaLabel = context ? `${label} — ${context}` : label;

  return (
    <div className="rounded-xl border border-ai-border bg-ai-surface p-3">
      <div className="mb-2 flex items-center gap-1.5">
        <Sparkle size={14} className="text-ai-accent" aria-hidden />
        <span className="text-xs font-semibold text-ai-text">{label}</span>
        {/* Attribution + review cue for assistive tech (not colour-only). */}
        <span className="sr-only">AI-generated draft — review before use</span>
      </div>

      {generating ? (
        <div className="flex items-center gap-2 py-6 text-sm text-ai-text-2" role="status" aria-live="polite">
          <Icon.refresh size={14} className="animate-spin" aria-hidden />
          Drafting…
        </div>
      ) : (
        <Textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label={textareaLabel}
          className="min-h-[88px] w-full"
        />
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="primary"
          disabled={generating || !draft.trim()}
          onClick={() => onInsert(draft.trim())}
        >
          Insert
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={generating}
          aria-busy={generating}
          leading={<Icon.refresh size={14} aria-hidden />}
          onClick={() => void run()}
        >
          Regenerate
        </Button>
        <Button size="sm" variant="ghost" disabled={generating} onClick={onDiscard}>
          Discard
        </Button>
      </div>
    </div>
  );
}
