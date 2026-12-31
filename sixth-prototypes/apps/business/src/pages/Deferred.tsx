import { Link } from 'react-router-dom';
import { DeferredNote, PageHeader } from '@px/design-system';
import { ReadingPage } from '../components/Page';

export interface DeferredSpec {
  title: string;
  what: string;
  why: string;
  requirement: string;
  instead?: { label: string; href: string };
}

export const DEFERRED: Record<'campaigns' | 'services', DeferredSpec> = {
  campaigns: {
    title: 'Campaigns',
    what: 'Plan, preview and publish patient recall and marketing campaigns.',
    why: 'Campaigns send real messages to patients. PX-01 sends nothing, and the founder brief puts Growth & marketing after the inquiry-to-follow-up core.',
    requirement: 'U12 (Marketing) · business.campaign.publish is registered as deferred, so Sixth refuses it too.',
    instead: { label: 'Use Tasks & follow-ups for recall calls', href: '/tasks' },
  },
  services: {
    title: 'Service requests',
    what: 'Ask the Sixth service team for quoted work (for example a website change), approve the quote and track status.',
    why: 'Shared service requests are staged after the core and need quoting and billing that PX-01 does not simulate.',
    requirement: 'U10 (Services) · business.service.request is registered as deferred.',
  },
};

/** An honest placeholder: what the module is, why it isn't here, and what to use instead. */
export function DeferredPage({ spec }: { spec: DeferredSpec }) {
  return (
    <ReadingPage>
      <PageHeader title={spec.title} eyebrow="Not in this prototype" description={spec.what} />
      <DeferredNote feature={spec.title} phase="a later phase" />
      <dl className="grid gap-3 text-body">
        <div>
          <dt className="font-medium text-ink">Why it is deferred</dt>
          <dd className="mt-0.5 text-ink-strong">{spec.why}</dd>
        </div>
        <div>
          <dt className="font-medium text-ink">Requirement</dt>
          <dd className="mt-0.5 text-ink-strong">{spec.requirement}</dd>
        </div>
      </dl>
      {spec.instead && (
        <Link to={spec.instead.href} className="text-body font-medium text-accent underline-offset-2 hover:underline">
          {spec.instead.label}
        </Link>
      )}
    </ReadingPage>
  );
}
