// Postgres date columns arrive as "YYYY-MM-DD" strings. new Date("YYYY-MM-DD") reads them as
// UTC midnight (the previous day in US time zones), so use parseDateString instead.

export function isDateString(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = parseDateString(value);
  return toDateString(date) === value;
}

export function parseDateString(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function daysFromToday(days: number): string {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return toDateString(date);
}

export function daysUntil(value: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Math.round(
    (parseDateString(value).getTime() - today.getTime()) /
      (1000 * 60 * 60 * 24),
  );
}
