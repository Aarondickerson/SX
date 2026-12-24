import { useReducer, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
  type ScreenReaderInstructions,
} from '@dnd-kit/core';
import { Avatar, Badge, ConfidenceBar } from '@/components/ui/primitives';
import { StaleBanner } from '@/components/ui/states';
import { WriteStatus } from '@/components/ui/WriteStatus';
import { TypeBadge } from '@/components/contact-bits';
import { useSession } from '@/lib/session';
import { STAGES, STAGE_LABEL } from '@/lib/config';
import { useMoveStage } from '@/lib/data';
import { ConflictError, PermissionError } from '@/lib/backend';
import { writeReducer, IDLE } from '@/lib/writeState';
import { fullName, initials, relTime } from '@/lib/format';
import type { Contact, PipelineStageKey } from '@/lib/types';
import { cn } from '@/lib/cn';

/**
 * Reusable, industry-neutral acquisition-pipeline board.
 *
 * Extracted from the retired standalone `/pipeline` page so the "group by
 * stage" board survives as a *view inside* the records directory (Patients)
 * per SX-DESIGN-NAV-001 §9.2. The architecture is deliberately generic: it
 * renders any `Contact[]` into stage columns with drag-and-drop + a full
 * keyboard-equivalent stage control, and never hardcodes a vertical's copy —
 * so Guest/Member/Patient tenants reuse it unchanged.
 *
 * Server-authoritative move: the board renders from the caller's query data,
 * so a failed move reverts by `refetch()` (never a silent overwrite) and a
 * refresh-to-compare affordance is surfaced (DS server-write standard §2/§4).
 */

function Card({ c, onOpen }: { c: Contact; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: c.id });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onOpen}
      className={cn(
        'cursor-grab rounded-xl border border-line bg-surface p-3 active:cursor-grabbing',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
        isDragging && 'opacity-30',
      )}
    >
      <div className="flex items-center gap-2.5">
        <Avatar initials={initials(c)} size={30} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-ink-pri">{fullName(c)}</div>
          <div className="truncate text-xs text-ink-sec">{c.serviceInterest ?? '—'}</div>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-between">
        <TypeBadge type={c.type} />
        <span className="font-mono text-[10px] text-ink-ter">{relTime(c.lastActivityAt)}</span>
      </div>
      <div className="mt-2">
        <ConfidenceBar value={c.confidence} width={120} />
      </div>
    </div>
  );
}

function Column({
  stage,
  label,
  cards,
  onOpen,
}: {
  stage: PipelineStageKey;
  label: string;
  cards: Contact[];
  onOpen: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div className="flex w-[260px] shrink-0 flex-col">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="text-sm font-semibold text-ink-pri">{label}</span>
        <Badge tone="neutral">{cards.length}</Badge>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          'flex min-h-[120px] flex-1 flex-col gap-2 rounded-xl border border-dashed p-2 transition-colors',
          isOver ? 'border-accent-solid bg-accent-subtle/40' : 'border-line bg-canvas',
        )}
      >
        {cards.map((c) => (
          <Card key={c.id} c={c} onOpen={() => onOpen(c.id)} />
        ))}
        {cards.length === 0 && (
          <div className="flex flex-1 items-center justify-center py-6 text-center text-xs text-ink-ter">
            Drop here
          </div>
        )}
      </div>
    </div>
  );
}

export interface PipelineBoardProps {
  /** Records to group into stage columns (already scoped/filtered by the caller). */
  contacts: Contact[];
  /** Open a record (e.g. navigate to its detail route). */
  onOpenRecord: (id: string) => void;
  /** Reconcile to the server after a failed/stale move (query invalidation). */
  refetch: () => void;
}

export function PipelineBoard({ contacts, onOpenRecord, refetch }: PipelineBoardProps) {
  const { user } = useSession();
  const [activeId, setActiveId] = useState<string | null>(null);
  const { move } = useMoveStage();
  // Move write-state (server-authoritative; the board renders from query data,
  // so a failed move reverts by refetch — never a silent overwrite).
  const [moveState, moveDispatch] = useReducer(writeReducer, IDLE);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    // Keyboard operability (WFD-02.04 / acquisition-pipeline spec): pick up with
    // Space/Enter, move with arrow keys, drop with Space/Enter, cancel with Escape.
    useSensor(KeyboardSensor),
  );

  const active = contacts.find((c) => c.id === activeId) ?? null;

  const cardName = (id: unknown) => {
    const c = contacts.find((x) => x.id === String(id));
    return c ? fullName(c) : 'card';
  };
  const stageName = (id: unknown) =>
    STAGE_LABEL[id as PipelineStageKey] ?? String(id ?? '');

  const screenReaderInstructions: ScreenReaderInstructions = {
    draggable:
      'To move a record between stages, press Space or Enter to pick it up, use the arrow keys to choose a stage, then press Space or Enter to drop. Press Escape to cancel.',
  };

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${cardName(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over
        ? `${cardName(active.id)} is over the ${stageName(over.id)} stage.`
        : `${cardName(active.id)} is no longer over a stage.`,
    onDragEnd: ({ active, over }) =>
      over
        ? `Moved ${cardName(active.id)} to the ${stageName(over.id)} stage.`
        : `${cardName(active.id)} was dropped.`,
    onDragCancel: ({ active }) => `Move cancelled. ${cardName(active.id)} returned.`,
  };

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }
  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const overId = e.over?.id as PipelineStageKey | undefined;
    const c = contacts.find((x) => x.id === e.active.id);
    if (c && overId && c.stage !== overId && STAGES.some((s) => s.key === overId)) {
      // Stage history (actor + time) is recorded server-side. Booked/attended
      // are never inferred from a move — they reconcile to Eaglesoft.
      moveDispatch({ type: 'submit' });
      moveDispatch({ type: 'valid' });
      move(c, overId, user?.id)
        .then(() =>
          moveDispatch({ type: 'succeed', message: `Moved ${fullName(c)} to ${STAGE_LABEL[overId]}.` }),
        )
        .catch((e: unknown) => {
          // Revert to the server truth (no silent overwrite) and surface a
          // refresh-to-compare affordance; a denial reports its own reason.
          if (e instanceof PermissionError) {
            moveDispatch({ type: 'deny', message: `You can’t move ${fullName(c)} here.` });
          } else if (e instanceof ConflictError) {
            // A concurrent move advanced this card; reconcile, don't overwrite.
            moveDispatch({
              type: 'conflict',
              message: `${fullName(c)} was moved elsewhere — refreshed to the latest. Compare and try again.`,
            });
          } else {
            moveDispatch({
              type: 'fail',
              message: `Couldn’t move ${fullName(c)} — refreshed to the latest. Compare and try again.`,
            });
          }
          refetch();
        });
    }
  }

  return (
    <div>
      <WriteStatus state={moveState} className="px-1 pb-2" />
      {(moveState.status === 'error' || moveState.status === 'conflict') && (
        <div className="pb-3">
          <StaleBanner
            message={
              moveState.status === 'conflict'
                ? 'This card was moved elsewhere. The board was refreshed — compare and try the move again.'
                : 'The board was refreshed to the latest. Compare and try the move again.'
            }
            onRetry={() => {
              refetch();
              moveDispatch({ type: 'reset' });
            }}
          />
        </div>
      )}

      <DndContext
        sensors={sensors}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        accessibility={{ announcements, screenReaderInstructions }}
      >
        <div className="flex gap-3 overflow-x-auto pb-4">
          {STAGES.map((s) => (
            <Column
              key={s.key}
              stage={s.key}
              label={s.label}
              cards={contacts.filter((c) => c.stage === s.key)}
              onOpen={onOpenRecord}
            />
          ))}
        </div>
        <DragOverlay>
          {active && (
            <div className="w-[244px] rotate-2">
              <Card c={active} onOpen={() => {}} />
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
