import { describe, expect, it } from 'vitest';
import { validateReport } from '../api/_generate-report';

const now = new Date('2026-12-18T15:00:00Z');
const seen = new Map([
  ['https://a.example/report', 'A report'],
  ['javascript:alert(1)', 'Not a web page'],
]);
const entry = (overrides: Record<string, unknown> = {}) => ({
  species: 'Redfish',
  detail: 'Caught on the flats.',
  reported_on: '2026-12-10',
  source_urls: ['https://a.example/report'],
  ...overrides,
});

describe('validateReport', () => {
  it('keeps a catch with a real, recent source and titles it from the search result', () => {
    const report = validateReport({ summary: 'Redfish are biting.', catches: [entry()] }, seen, now);
    expect(report.summary).toBe('Redfish are biting.');
    expect(report.catches).toEqual([
      {
        species: 'Redfish',
        detail: 'Caught on the flats.',
        reportedOn: '2026-12-10',
        sources: [{ url: 'https://a.example/report', title: 'A report' }],
      },
    ]);
  });

  it.each([
    ['a link that was never in the search results', { source_urls: ['https://made-up.example'] }],
    ['a link that is not a web page', { source_urls: ['javascript:alert(1)'] }],
    ['no links at all', { source_urls: [] }],
    ['a report that is too old', { reported_on: '2026-10-01' }],
    ['a report dated in the future', { reported_on: '2027-01-10' }],
    ['an impossible date', { reported_on: '2026-13-45' }],
    ['a date that is not a date', { reported_on: 'recently' }],
  ])('drops a catch with %s', (_why, overrides) => {
    const report = validateReport({ summary: 'x', catches: [entry(), entry(overrides)] }, seen, now);
    expect(report.catches).toHaveLength(1);
  });

  it('ignores malformed catches without failing', () => {
    const report = validateReport({ summary: 'x', catches: [null, 5, { species: 1 }, entry()] }, seen, now);
    expect(report.catches).toHaveLength(1);
  });

  it('replaces the summary when no catch survives, so it cannot describe fish nobody reported', () => {
    const report = validateReport({ summary: 'Tarpon everywhere!', catches: [entry({ source_urls: ['https://made-up.example'] })] }, seen, now);
    expect(report.catches).toEqual([]);
    expect(report.summary).toMatch(/not enough recent public reports/i);
  });

  it('keeps at most six catches', () => {
    const catches = Array.from({ length: 9 }, (_, i) => entry({ species: `Fish ${i}` }));
    expect(validateReport({ summary: 'x', catches }, seen, now).catches).toHaveLength(6);
  });

  it('rejects output that is not a report at all', () => {
    expect(() => validateReport({}, seen, now)).toThrow();
    expect(() => validateReport(null, seen, now)).toThrow();
  });
});
