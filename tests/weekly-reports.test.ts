import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTableFromMigration, db } from './helpers/db';
import { request } from './helpers/request';

vi.mock('@neondatabase/serverless', async () => (await import('./helpers/db')).neonModule);
vi.mock('@clerk/backend', () => ({ verifyToken: async (token: string) => ({ sub: token }) }));
// handleSchedule only adds Vercel's scheduling checks around the handler.
vi.mock('@vercel/schedules', () => ({ handleSchedule: (handler: unknown) => handler }));
const generateReport = vi.hoisted(() => vi.fn());
vi.mock('../api/_generate-report', () => ({ generateReport }));

import { POST as runWeeklyJob } from '../api/weekly-reports';
import { GET as getReports } from '../api/fishing-reports';

const runJob = () => runWeeklyJob(new Request('http://test/', { method: 'POST' }));
const saveReport = (region: string, summary: string, ageDays = 0) =>
  db.query(
    `insert into fishing_reports (region, summary, catches, generated_at)
     values ($1, $2, $3::jsonb, now() - make_interval(days => $4))`,
    [region, summary, JSON.stringify([{ species: 'Redfish', detail: 'd "quoted"', reportedOn: '2026-12-14', sources: [] }]), ageDays]
  );
const savedRegions = async () =>
  ((await db.query('select region from fishing_reports order by region')).rows as { region: string }[]).map((r) => r.region);

beforeAll(async () => {
  await createTableFromMigration('spots');
  await createTableFromMigration('fishing_reports');
  await db.exec(`insert into spots (name, type, lat, lon) values
    ('Nassau Sound', 'inlet', 30.502, -81.436),
    ('Fernandina', 'jetty', 30.7, -81.43),
    ('Key West', 'flats', 24.6, -81.7),
    ('New York', 'other', 40.7, -74)`);
});

beforeEach(async () => {
  await db.exec('truncate fishing_reports');
  generateReport.mockReset();
  generateReport.mockImplementation(async (region: { id: string }) => ({
    summary: `Summary for ${region.id}`,
    catches: [{ species: 'Redfish', detail: 'd', reportedOn: '2026-12-14', sources: [] }],
  }));
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('weekly reports job', () => {
  it('writes one report per region that has a saved spot, once each', async () => {
    await runJob();
    const asked = generateReport.mock.calls.map(([region]) => region.id).sort();
    expect(asked).toEqual(['keys', 'northeast']); // two spots share northeast; New York has no region
    expect(await savedRegions()).toEqual(['keys', 'northeast']);
  });

  it('keeps going when one region fails, keeps its old report, and reports the failure', async () => {
    await saveReport('keys', 'Old keys report', 7);
    generateReport.mockImplementation(async (region: { id: string }) => {
      if (region.id === 'keys') throw new Error('boom');
      return { summary: 'New northeast report', catches: [] };
    });
    await expect(runJob()).rejects.toThrow(/1 of 2/);
    const rows = (await db.query('select region, summary from fishing_reports order by region')).rows;
    expect(rows).toEqual([
      { region: 'keys', summary: 'Old keys report' },
      { region: 'northeast', summary: 'New northeast report' },
    ]);
  });

  it('skips regions written in the last three days, in case a run is delivered twice', async () => {
    await saveReport('keys', 'Fresh keys report', 1);
    await runJob();
    expect(generateReport.mock.calls.map(([region]) => region.id)).toEqual(['northeast']);
    await runJob();
    expect(generateReport).toHaveBeenCalledTimes(1);
  });

  it("replaces last week's report instead of adding another", async () => {
    await saveReport('northeast', 'Old', 7);
    await runJob();
    const rows = (await db.query("select summary from fishing_reports where region = 'northeast'")).rows;
    expect(rows).toEqual([{ summary: 'Summary for northeast' }]);
  });
});

describe('reports API', () => {
  const get = (user: string | null, query = '') => getReports(request(user, undefined, { method: 'GET', query }));

  it('requires sign-in', async () => {
    expect((await get(null)).status).toBe(401);
  });

  it("returns every region's report plus the region of the given spot", async () => {
    await saveReport('northeast', 'N');
    await saveReport('keys', 'K');
    const body = await (await get('user-1', '?lat=30.7&lon=-81.43')).json();
    expect(body.spotRegion).toEqual({ id: 'northeast', name: 'Northeast Florida' });
    expect(body.reports.map((r: { id: string }) => r.id)).toEqual(['northeast', 'keys']);
    expect(body.reports[0].catches[0].detail).toBe('d "quoted"');
    expect(Date.parse(body.reports[0].generatedAt)).not.toBeNaN();
  });

  it('says so when the spot is outside every region, and skips regions with no report yet', async () => {
    await saveReport('keys', 'K');
    const body = await (await get('user-1', '?lat=40.7&lon=-74')).json();
    expect(body.spotRegion).toBeNull();
    expect(body.reports.map((r: { id: string }) => r.id)).toEqual(['keys']);
  });
});
