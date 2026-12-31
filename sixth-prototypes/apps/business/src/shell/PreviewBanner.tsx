import { Link } from 'react-router-dom';
import { Button, Icon } from '@px/design-system';
import { setPreviewing } from '../domain/actions';
import { useBusiness } from '../data/store';

/** Shown on every screen while the app renders uncommitted configuration. */
export function PreviewBanner() {
  const previewing = useBusiness((s) => s.previewing && !!s.draft);
  if (!previewing) return null;
  return (
    <div role="region" aria-label="Configuration preview" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-b border-warn/50 bg-elevated px-4 py-2 text-caption text-ink">
      <span className="inline-flex items-center gap-2 font-medium">
        <Icon name="eye" size={16} className="text-warn-text" />
        Previewing uncommitted configuration. Nothing is saved until you commit.
      </span>
      <span className="flex items-center gap-2">
        <Link to="/admin/configuration#review" className="font-medium text-accent underline-offset-2 hover:underline">
          Review and commit
        </Link>
        <Button size="sm" variant="quiet" onClick={() => setPreviewing(false)}>
          Exit preview
        </Button>
      </span>
    </div>
  );
}
