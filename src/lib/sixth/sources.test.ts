import { describe, it, expect, vi } from 'vitest';
import { loadSources, type SixthSource, type SourcesRequest } from './sources';

const candidates: SixthSource[] = [
  { id: 's1', label: 'Unconfirmed visit — Jordan Rivera, 2:00 PM', kind: 'appointment' },
  { id: 's2', label: 'Overdue follow-up — Dana Platt', kind: 'task', freshness: 'overdue' },
];

const req = (over: Partial<SourcesRequest> = {}): SourcesRequest => ({
  module: 'patients',
  candidates,
  ...over,
});

describe('loadSources — authorization-enforced evidence retrieval', () => {
  it('returns the evidence when the viewer is authorized for the module', async () => {
    const gate = { canAccess: vi.fn(() => true) };
    const out = await loadSources(req(), gate);
    expect(gate.canAccess).toHaveBeenCalledWith('patients');
    expect(out).toEqual({ status: 'ok', sources: candidates });
  });

  it('denies without disclosing the protected records (not even their count)', async () => {
    const gate = { canAccess: vi.fn(() => false) };
    const out = await loadSources(req(), gate);
    expect(out).toEqual({ status: 'denied' });
    // The denial object carries no source data.
    expect(JSON.stringify(out)).not.toContain('Jordan Rivera');
    expect(JSON.stringify(out)).not.toContain('sources');
  });

  it('reports empty (authorized) distinctly from denied', async () => {
    const gate = { canAccess: () => true };
    const out = await loadSources(req({ candidates: [] }), gate);
    expect(out).toEqual({ status: 'empty' });
  });

  it('checks authorization against the request module, not a fixed one', async () => {
    const gate = { canAccess: vi.fn(() => true) };
    await loadSources(req({ module: 'growth' }), gate);
    expect(gate.canAccess).toHaveBeenCalledWith('growth');
  });
});
