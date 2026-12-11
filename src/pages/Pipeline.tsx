import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { Page, PageHeader } from '@/components/PageHeader';
import { Avatar, Badge, ConfidenceBar } from '@/components/ui/primitives';
import { Segmented } from '@/components/ui/primitives';
import { TypeBadge } from '@/components/contact-bits';
import { useDb } from '@/lib/useStore';
import { useSession } from '@/lib/session';
import { STAGES } from '@/lib/config';
import { scopedContacts } from '@/lib/selectors';
import { moveStage } from '@/lib/actions';
import { fullName, initials, relTime } from '@/lib/format';
import type { Contact, PipelineStageKey } from '@/lib/types';
import { cn } from '@/lib/cn';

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
          isOver ? 'border-plum bg-plum-dim/40' : 'border-line bg-canvas',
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

export default function Pipeline() {
  const db = useDb();
  const { locationId, user } = useSession();
  const nav = useNavigate();
  const [filter, setFilter] = useState<'all' | 'inquiry' | 'patient'>('all');
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  let contacts = scopedContacts(db, locationId);
  if (filter !== 'all') contacts = contacts.filter((c) => c.type === filter);

  const active = contacts.find((c) => c.id === activeId) ?? null;

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id));
  }
  function onDragEnd(e: DragEndEvent) {
    setActiveId(null);
    const overId = e.over?.id as PipelineStageKey | undefined;
    const c = contacts.find((x) => x.id === e.active.id);
    if (c && overId && STAGES.some((s) => s.key === overId)) {
      moveStage(c, overId, user?.id);
    }
  }

  return (
    <Page className="max-w-none">
      <PageHeader
        eyebrow="Patients · Acquisition pipeline"
        title="Pipeline"
        subtitle="Drag cards between stages. Booked & attended reconcile to Eaglesoft — never inferred from a note."
        actions={
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'inquiry', label: 'Inquiries' },
              { value: 'patient', label: 'Patients' },
            ]}
          />
        }
      />

      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-4">
          {STAGES.map((s) => (
            <Column
              key={s.key}
              stage={s.key}
              label={s.label}
              cards={contacts.filter((c) => c.stage === s.key)}
              onOpen={(id) => nav(`/patients/${id}`)}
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
    </Page>
  );
}
