// Moon position (low-precision, ~0.3deg accuracy) and solunar period calculations.
// Formulas: low-precision lunar ephemeris (Astronomical Almanac truncated series) +
// brute-force altitude/hour-angle sampling for rise/set/transit. Good enough for
// "feeding window" guidance, not celestial navigation.

const DEG = Math.PI / 180;

function toJulianDay(date: Date): number {
  return date.getTime() / 86400000 + 2440587.5;
}

interface MoonEq {
  raDeg: number;
  decDeg: number;
  distanceKm: number;
}

function moonEquatorial(date: Date): MoonEq {
  const jd = toJulianDay(date);
  const d = jd - 2451545.0;

  const L = normalizeDeg(218.316 + 13.176396 * d);
  const M = normalizeDeg(134.963 + 13.064993 * d);
  const F = normalizeDeg(93.272 + 13.22935 * d);

  const lon = L + 6.289 * Math.sin(M * DEG);
  const lat = 5.128 * Math.sin(F * DEG);
  const distanceKm = 385001 - 20905 * Math.cos(M * DEG);

  const obliquity = 23.439 - 0.0000004 * d;
  const lonR = lon * DEG;
  const latR = lat * DEG;
  const oblR = obliquity * DEG;

  const raRad = Math.atan2(
    Math.sin(lonR) * Math.cos(oblR) - Math.tan(latR) * Math.sin(oblR),
    Math.cos(lonR)
  );
  const decRad = Math.asin(
    Math.sin(latR) * Math.cos(oblR) + Math.cos(latR) * Math.sin(oblR) * Math.sin(lonR)
  );

  return {
    raDeg: normalizeDeg(raRad / DEG),
    decDeg: decRad / DEG,
    distanceKm,
  };
}

function normalizeDeg(deg: number): number {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

function normalizeSigned(deg: number): number {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function gmstDeg(date: Date): number {
  const jd = toJulianDay(date);
  const d = jd - 2451545.0;
  const T = d / 36525;
  return normalizeDeg(
    280.46061837 + 360.98564736629 * d + 0.000387933 * T * T - (T * T * T) / 38710000
  );
}

function moonAltAndHourAngle(date: Date, latDeg: number, lonDeg: number) {
  const { raDeg, decDeg } = moonEquatorial(date);
  const lst = normalizeDeg(gmstDeg(date) + lonDeg);
  const H = normalizeSigned(lst - raDeg);
  const latR = latDeg * DEG;
  const decR = decDeg * DEG;
  const HR = H * DEG;
  const altRad = Math.asin(
    Math.sin(latR) * Math.sin(decR) + Math.cos(latR) * Math.cos(decR) * Math.cos(HR)
  );
  return { altDeg: altRad / DEG, hourAngleDeg: H };
}

export interface Period {
  start: Date;
  end: Date;
}

export interface SolunarResult {
  major: Period[];
  minor: Period[];
  moonrise: Date | null;
  moonset: Date | null;
}

const RISE_SET_ALT_THRESHOLD = 0.125; // deg, accounts for avg parallax minus refraction

/** Samples moon altitude/hour-angle across the local day (+/- buffer) to find
 * rise, set, and upper/lower transit, then derives major/minor solunar windows. */
export function getSolunarTimes(localDate: Date, latDeg: number, lonDeg: number): SolunarResult {
  const dayStart = new Date(localDate);
  dayStart.setHours(0, 0, 0, 0);

  const stepMinutes = 5;
  const startOffsetMin = -180; // look back 3h in case rise happened just before midnight
  const totalMinutes = 24 * 60 + 360; // through +3h past midnight next day for trailing events

  let prevAlt: number | null = null;
  let prevH: number | null = null;
  let moonrise: Date | null = null;
  let moonset: Date | null = null;
  const transitsUpper: Date[] = [];
  const transitsLower: Date[] = [];

  for (let m = startOffsetMin; m <= totalMinutes; m += stepMinutes) {
    const t = new Date(dayStart.getTime() + m * 60000);
    const { altDeg, hourAngleDeg } = moonAltAndHourAngle(t, latDeg, lonDeg);

    if (prevAlt !== null) {
      const inWindow = m >= 0 && m <= 24 * 60;
      if (inWindow) {
        if (prevAlt < RISE_SET_ALT_THRESHOLD && altDeg >= RISE_SET_ALT_THRESHOLD && !moonrise) {
          moonrise = interpolateTime(t, stepMinutes, prevAlt, altDeg, RISE_SET_ALT_THRESHOLD);
        }
        if (prevAlt >= RISE_SET_ALT_THRESHOLD && altDeg < RISE_SET_ALT_THRESHOLD && !moonset) {
          moonset = interpolateTime(t, stepMinutes, prevAlt, altDeg, RISE_SET_ALT_THRESHOLD);
        }
      }
      // upper transit: hour angle crosses 0 going negative -> positive
      if (prevH !== null && prevH < 0 && hourAngleDeg >= 0 && m >= -60 && m <= 24 * 60 + 60) {
        transitsUpper.push(t);
      }
      // lower transit: hour angle wraps through +/-180
      if (prevH !== null && Math.abs(prevH) > 150 && Math.abs(hourAngleDeg) > 150 && Math.sign(prevH) !== Math.sign(hourAngleDeg)) {
        transitsLower.push(t);
      }
    }
    prevAlt = altDeg;
    prevH = hourAngleDeg;
  }

  const major: Period[] = [...transitsUpper, ...transitsLower]
    .filter((t) => t.getTime() >= dayStart.getTime() && t.getTime() < dayStart.getTime() + 86400000)
    .map((t) => ({ start: new Date(t.getTime() - 60 * 60000), end: new Date(t.getTime() + 60 * 60000) }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const minor: Period[] = [moonrise, moonset]
    .filter((t): t is Date => !!t)
    .map((t) => ({ start: new Date(t.getTime() - 30 * 60000), end: new Date(t.getTime() + 30 * 60000) }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  return { major, minor, moonrise, moonset };
}

function interpolateTime(t: Date, stepMinutes: number, prevAlt: number, alt: number, threshold: number): Date {
  const frac = (threshold - prevAlt) / (alt - prevAlt || 1);
  return new Date(t.getTime() - (1 - frac) * stepMinutes * 60000);
}

export interface MoonPhaseInfo {
  age: number; // days since new moon, 0-29.53
  fraction: number; // 0-1 through the cycle
  illumination: number; // 0-1
  phaseName: string;
  emoji: string;
}

const SYNODIC_MONTH = 29.530588853;
const KNOWN_NEW_MOON_JD = 2451550.1; // 2000-01-06 18:14 UTC

export function getMoonPhase(date: Date): MoonPhaseInfo {
  const jd = toJulianDay(date);
  let age = (jd - KNOWN_NEW_MOON_JD) % SYNODIC_MONTH;
  if (age < 0) age += SYNODIC_MONTH;
  const fraction = age / SYNODIC_MONTH;
  const illumination = (1 - Math.cos(2 * Math.PI * fraction)) / 2;

  const { phaseName, emoji } = phaseNameFor(fraction);

  return { age, fraction, illumination, phaseName, emoji };
}

function phaseNameFor(fraction: number): { phaseName: string; emoji: string } {
  const steps: [number, string, string][] = [
    [0.02, 'New Moon', '🌑'],
    [0.23, 'Waxing Crescent', '🌒'],
    [0.27, 'First Quarter', '🌓'],
    [0.48, 'Waxing Gibbous', '🌔'],
    [0.52, 'Full Moon', '🌕'],
    [0.73, 'Waning Gibbous', '🌖'],
    [0.77, 'Last Quarter', '🌗'],
    [0.98, 'Waning Crescent', '🌘'],
    [1.01, 'New Moon', '🌑'],
  ];
  for (const [upper, name, emoji] of steps) {
    if (fraction <= upper) return { phaseName: name, emoji };
  }
  return { phaseName: 'New Moon', emoji: '🌑' };
}
