import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTableFromMigration, db } from './helpers/db';
import { request } from './helpers/request';

vi.mock('@neondatabase/serverless', async () => (await import('./helpers/db')).neonModule);
vi.mock('@clerk/backend', () => ({ verifyToken: async (token: string) => ({ sub: token }) }));
const blob = vi.hoisted(() => ({ uploaded: [] as string[], deleted: [] as string[], deleteFails: false }));
vi.mock('@vercel/blob', () => ({
  put: async (pathname: string) => {
    blob.uploaded.push(pathname);
    return { url: `https://blob.example/${pathname}` };
  },
  del: async (url: string) => {
    if (blob.deleteFails) throw new Error('storage is down');
    blob.deleted.push(url);
  },
}));

import { POST as addCatch, DELETE as deleteCatch } from '../api/catches';

const photo = `data:image/jpeg;base64,${Buffer.from('not really a photo').toString('base64')}`;
const log = async (user: string, extra: Record<string, unknown> = {}) =>
  (await addCatch(request(user, { species: 'redfish', date: '2026-12-18', ...extra }))).json();
const remove = (user: string, id: string) => deleteCatch(request(user, undefined, { method: 'DELETE', query: `?id=${id}` }));
const catchCount = async () => (await db.query('select * from catch_log')).rows.length;

beforeAll(async () => {
  await createTableFromMigration('spots');
  await createTableFromMigration('gear_lists');
  await createTableFromMigration('catch_log');
});

beforeEach(async () => {
  await db.exec('delete from catch_log');
  Object.assign(blob, { uploaded: [], deleted: [], deleteFails: false });
});

describe('catch photos', () => {
  it('stores each photo under a random name that cannot be guessed from the upload time', async () => {
    const first = await log('anna', { photoDataUrl: photo });
    const second = await log('anna', { photoDataUrl: photo });
    expect(first.photoUrl).toMatch(/\/catches\/[0-9a-f-]{36}\.jpg$/);
    expect(first.photoUrl).not.toBe(second.photoUrl);
    expect(blob.uploaded.every((name) => !/\d{13}/.test(name))).toBe(true);
  });

  it('rejects files that are not images', async () => {
    const res = await addCatch(request('anna', { species: 'redfish', date: '2026-12-18', photoDataUrl: 'data:text/html;base64,PGI+' }));
    expect(res.status).toBe(400);
    expect(blob.uploaded).toEqual([]);
  });

  it("deletes a catch's photo along with the catch", async () => {
    const withPhoto = await log('anna', { photoDataUrl: photo });
    const without = await log('anna');
    expect((await remove('anna', withPhoto.id)).status).toBe(200);
    expect(blob.deleted).toEqual([withPhoto.photoUrl]);
    expect((await remove('anna', without.id)).status).toBe(200);
    expect(blob.deleted).toHaveLength(1);
    expect(await catchCount()).toBe(0);
  });

  it("doesn't let another user delete a catch or its photo", async () => {
    const mine = await log('anna', { photoDataUrl: photo });
    await remove('ben', mine.id);
    expect(blob.deleted).toEqual([]);
    expect(await catchCount()).toBe(1);
  });

  it('keeps the catch when its photo cannot be deleted, so deleting can be retried', async () => {
    const mine = await log('anna', { photoDataUrl: photo });
    blob.deleteFails = true;
    await expect(remove('anna', mine.id)).rejects.toThrow('storage is down');
    expect(await catchCount()).toBe(1);
    blob.deleteFails = false;
    await remove('anna', mine.id);
    expect(await catchCount()).toBe(0);
  });
});
