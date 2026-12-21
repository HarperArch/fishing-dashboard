import { describe, expect, it } from 'vitest';
import { REGIONS, regionFor } from '../api/_regions';

describe('regionFor', () => {
  it.each([
    ['Jacksonville', 30.33, -81.65, 'northeast'],
    ['Nassau Sound', 30.502, -81.436, 'northeast'],
    ['Cocoa Beach', 28.32, -80.6, 'space-coast'],
    ['Miami', 25.77, -80.19, 'southeast'],
    ['Key West', 24.55, -81.78, 'keys'],
    ['Naples', 26.14, -81.8, 'southwest'],
    ['Tampa', 27.95, -82.46, 'tampa-bay'],
    ['Cedar Key', 29.14, -83.04, 'big-bend'],
    ['Pensacola', 30.4, -87.2, 'panhandle'],
  ])('puts %s in %s', (_place, lat, lon, expected) => {
    expect(regionFor(lat, lon)?.id).toBe(expected);
  });

  it('returns nothing for places far from Florida', () => {
    expect(regionFor(40.7, -74)).toBeNull();
    expect(regionFor(33.7, -118)).toBeNull();
  });

  it('has unique region ids with at least one anchor each', () => {
    expect(new Set(REGIONS.map((r) => r.id)).size).toBe(REGIONS.length);
    for (const r of REGIONS) expect(r.anchors.length).toBeGreaterThan(0);
  });
});
