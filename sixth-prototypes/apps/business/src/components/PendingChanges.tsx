import { useState } from 'react';
import { Button, Card, ConfirmDialog, Icon, PermissionNote, WriteStatus } from '@px/design-system';
import { businessRegistry } from '../config/capabilities';
import { diffConfig } from '../data/config';
import { useBusiness } from '../data/store';
import { commitDraft, discardDraft, setPreviewing } from '../domain/actions';
import { useActor, useCan, useRole } from '../hooks/access';
import { useWrite } from '../hooks/io';

export const capLabel = (id: string) => businessRegistry.get(id)?.label ?? id;

export function usePendingChanges(): string[] {
  const { config, draft } = useBusiness((s) => ({ config: s.config, draft: s.draft }));
  return draft ? diffConfig(config, draft, capLabel) : [];
}

/**
 * The draft → preview → commit bar shared by Configuration, Branding and
 * Workspace settings. One draft covers all three, so a branding change and a
 * module change preview and commit together.
 */
export function PendingChanges() {
  const changes = usePendingChanges();
  const previewing = useBusiness((s) => s.previewing);
  const actor = useActor();
  const role = useRole();
  const canCommit = useCan('business.config.commit').allowed;
  const write = useWrite();
  const [confirming, setConfirming] = useState<'commit' | 'discard' | null>(null);

  if (!canCommit) return <PermissionNote role={role.label} what="Changing configuration" />;

  return (
    <div id="review" className="sticky top-0 z-10">
      <Card as="section" label="Pending changes" className="gap-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="pending-h" className="flex items-center gap-2 text-card-title text-ink">
            <Icon name="edit" size={16} className="text-muted" />
            {changes.length ? `${changes.length} pending change${changes.length === 1 ? '' : 's'}` : 'No pending changes'}
          </h2>
          {changes.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Button variant="quiet" onClick={() => setConfirming('discard')}>
                Discard
              </Button>
              <Button icon="eye" aria-pressed={previewing} onClick={() => setPreviewing(!previewing)}>
                {previewing ? 'Exit preview' : 'Preview'}
              </Button>
              <Button variant="primary" onClick={() => setConfirming('commit')} loading={write.busy} loadingLabel="Committing…">
                Commit
              </Button>
            </div>
          )}
        </div>
        {changes.length > 0 ? (
          <ul aria-label="Pending changes" className="mt-2 list-disc pl-5 text-body text-ink-strong">
            {changes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-body text-muted">Edits below are drafted here first. Preview shows them across the app; nothing applies until you commit.</p>
        )}
        <div className="mt-1">
          <WriteStatus phase={write.phase} onRetry={write.retry} />
        </div>
        <ConfirmDialog
          open={confirming === 'commit'}
          title="Commit these changes?"
          description={`Applies ${changes.length} change${changes.length === 1 ? '' : 's'} for everyone in this workspace and saves a new version. You can restore an earlier version later.`}
          confirmLabel="Commit changes"
          onCancel={() => setConfirming(null)}
          onConfirm={() => {
            setConfirming(null);
            const list = changes;
            void write.run(() => (commitDraft(list, actor.name), true), { success: 'Configuration committed' });
          }}
        />
        <ConfirmDialog
          open={confirming === 'discard'}
          tone="danger"
          title="Discard pending changes?"
          description="Your draft is thrown away. The committed configuration stays as it is."
          confirmLabel="Discard changes"
          onCancel={() => setConfirming(null)}
          onConfirm={() => {
            setConfirming(null);
            discardDraft();
          }}
        />
      </Card>
    </div>
  );
}
