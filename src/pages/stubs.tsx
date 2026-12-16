import { ModuleStub } from './ModuleStub';

export function SmileStudio() {
  return (
    <ModuleStub
      icon="smile"
      priority="WFD-07 · P1"
      title="Smile Studio"
      subtitle="Staff-led image & video smile simulation with a private, consent-gated media library."
      bullets={[
        'Staff-led upload with patient/consultation association and consent evidence',
        'Image generation, whitening/shade edits, before/after compare & version history',
        'Video generation from an approved prior result',
        'Private location-filtered library with expiring signed URLs',
        'Staff/public credit meter with 70/90/100% alerts',
      ]}
    />
  );
}

export function Billing() {
  return (
    <ModuleStub
      icon="billing"
      priority="WFD-10 · P0/P1"
      title="Usage & Billing"
      subtitle="Measured usage, reservations, budget alerts and limits — no silent auto-top-up."
      bullets={[
        'Authorized usage, reservations and spend visibility',
        'Alerts and hard limits with human/emergency fallback preserved',
        'Call minutes, messaging, and Smile Studio credit ledgers',
      ]}
    />
  );
}

export function Support() {
  return (
    <ModuleStub
      icon="support"
      priority="WFD-10 · P0/P1"
      title="Support"
      subtitle="Report issues with non-sensitive context; see status and owner."
      bullets={[
        'Integration health and status registry',
        'Support requests with escalation and ownership',
        'Audit trail that ordinary users cannot alter',
      ]}
    />
  );
}

export function ServiceRequests() {
  return (
    <ModuleStub
      icon="service"
      priority="WFD-10 · P1"
      title="Service requests"
      subtitle="Customer-facing entry to the managed services The Ward runs on your behalf — request work, track status and ownership."
      bullets={[
        'Request managed-service work with non-sensitive context',
        'Track request status, owner and SLA without leaving the workspace',
        'Scoped to your tenant, locations and role — enforced on the server',
        'Audit trail that ordinary users cannot alter',
      ]}
    />
  );
}

export function Insurance() {
  return (
    <ModuleStub
      icon="insurance"
      priority="WFD-09 · P0 discovery / P2 conditional"
      title="Insurance & Payments"
      subtitle="In discovery. Released only if eligibility, payment and reconciliation gates pass — otherwise the incumbent is retained."
      bullets={[
        'Eligibility/benefits integration with freshness and exceptions',
        'Payment processing & hardware with reconciliation — no raw card storage',
        'Financial reporting reconciled to authoritative sources',
      ]}
    />
  );
}
