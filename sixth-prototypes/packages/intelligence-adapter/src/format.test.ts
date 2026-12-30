import { formatInputValue } from './ui';

describe('formatInputValue', () => {
  it('never shows a raw ISO timestamp', () => {
    const iso = '2026-12-31T09:00:00.000Z';
    const out = formatInputValue(iso, { key: 'due', label: 'Due', type: 'datetime' });
    expect(out).not.toContain('T09');
    expect(out).toBe(new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso)));
    expect(formatInputValue(iso)).toBe(out);
  });

  it('shows dates without a time for date inputs', () => {
    expect(formatInputValue('2027-01-04T00:00:00.000Z', { key: 'd', label: 'Day', type: 'date' })).not.toMatch(/\d:\d\d/);
  });

  it('leaves ordinary text alone and reads booleans and lists naturally', () => {
    expect(formatInputValue('Follow up with Dana Lowe', { key: 't', label: 'Task', type: 'text' })).toBe('Follow up with Dana Lowe');
    expect(formatInputValue('2', { key: 'n', label: 'Count', type: 'number' })).toBe('2');
    expect(formatInputValue(true)).toBe('Yes');
    expect(formatInputValue(['a', 'b'])).toBe('a, b');
  });
});
