/** Formats a date as YYYY-MM-DD in local time. toISOString() would use UTC,
 * which is already tomorrow on a Florida evening. */
export function toDateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Reads the calendar day from YYYY-MM-DD, with or without a time after it, as
 * local midnight. new Date() would read it as UTC midnight, which is the day
 * before in Florida. */
export function parseDateKey(value: string): Date {
  return new Date(`${value.slice(0, 10)}T00:00:00`);
}
