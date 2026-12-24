import type { ReactNode } from 'react';
import { Icon } from '@/components/icons';
import { Badge, Button, Field, IconButton, Input, Textarea } from '@/components/ui/primitives';

/**
 * Dev-only reference of the D04-4 shared component state matrix (Figma
 * `408:169`), rendered with the real primitives. Hover, focus and active are
 * live — use the pointer and Tab key on the "Default" column. Routed only in
 * `import.meta.env.DEV`; synthetic copy only.
 */

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-2">
      {children}
      <span className="text-xs text-ink-ter">{label}</span>
    </div>
  );
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-[120px_1fr] items-start gap-6 border-t border-line py-5 first:border-t-0">
      <h2 className="pt-2 text-sm font-semibold text-ink-sec">{title}</h2>
      <div className="flex flex-wrap items-start gap-5">{children}</div>
    </section>
  );
}

export default function ComponentStates() {
  return (
    <main className="min-h-full bg-canvas p-8">
      <div className="card mx-auto max-w-5xl p-6">
        <h1 className="font-display text-xl font-bold text-ink-pri">Component states</h1>
        <p className="mt-1 text-sm text-ink-sec">D04-4 state matrix rendered with the shared primitives.</p>

        <div className="mt-4">
          <Row title="Button">
            <Cell label="Default">
              <Button>Call</Button>
            </Cell>
            <Cell label="Disabled">
              <Button disabled>Call</Button>
            </Cell>
            <Cell label="Loading">
              <Button loading>Call</Button>
            </Cell>
            <Cell label="Secondary · disabled">
              <Button variant="secondary" disabled>
                Call
              </Button>
            </Cell>
            <Cell label="Secondary · loading">
              <Button variant="secondary" loading loadingLabel="Adding…">
                Call
              </Button>
            </Cell>
            <Cell label="Danger · disabled">
              <Button variant="danger" disabled>
                Remove
              </Button>
            </Cell>
          </Row>

          <Row title="Icon button">
            <Cell label="Default">
              <IconButton label="Close">
                <Icon.close size={16} />
              </IconButton>
            </Cell>
            <Cell label="Disabled">
              <IconButton label="Close" disabled>
                <Icon.close size={16} />
              </IconButton>
            </Cell>
          </Row>

          <Row title="Input">
            <Cell label="Default">
              <Input aria-label="Name" defaultValue="Jordan Rivera" className="w-56" />
            </Cell>
            <div className="w-56">
              <Field error="Enter a 10-digit phone">
                <Input aria-label="Phone" defaultValue="(281) 555" invalid className="w-full" />
              </Field>
              <span className="mt-1 block text-xs text-ink-ter">Error</span>
            </div>
            <Cell label="Disabled">
              <Input aria-label="Locked field" defaultValue="—" disabled className="w-56" />
            </Cell>
          </Row>

          <Row title="Textarea">
            <Cell label="Default">
              <Textarea aria-label="Note" defaultValue="Prefers mornings." className="w-56" />
            </Cell>
            <div className="w-56">
              <Field error="Add a note before saving">
                <Textarea aria-label="Note (error)" invalid className="w-full" />
              </Field>
              <span className="mt-1 block text-xs text-ink-ter">Error</span>
            </div>
            <Cell label="Disabled">
              <Textarea aria-label="Locked note" defaultValue="Read-only" disabled className="w-56" />
            </Cell>
          </Row>

          <Row title="Badge">
            <Cell label="Accent">
              <Badge tone="accent" dot>
                New
              </Badge>
            </Cell>
            <Cell label="Good">
              <Badge tone="green" dot>
                Confirmed
              </Badge>
            </Cell>
            <Cell label="Warn">
              <Badge tone="amber" dot>
                Due today
              </Badge>
            </Cell>
            <Cell label="Bad">
              <Badge tone="red" dot>
                Overdue
              </Badge>
            </Cell>
            <Cell label="Neutral">
              <Badge tone="neutral" dot>
                Draft
              </Badge>
            </Cell>
          </Row>
        </div>
      </div>
    </main>
  );
}
