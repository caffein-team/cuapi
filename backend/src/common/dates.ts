export const nowIso = () => new Date().toISOString();

const jakartaFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Tanggal hari ini menurut zona waktu Asia/Jakarta dalam format YYYY-MM-DD. */
export function todayJakarta(offsetDays = 0): string {
  return jakartaFormatter.format(new Date(Date.now() + offsetDays * 86_400_000));
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function dayDiff(from: string, to: string): number {
  return Math.floor((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export function listDates(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

export function isValidDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export type Period = { from: string; to: string; days: number; prevFrom: string; prevTo: string; label: string };

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function formatTanggal(date: string, withYear = true): string {
  const [y, m, d] = date.split("-").map(Number);
  const base = `${d} ${BULAN[(m || 1) - 1]}`;
  return withYear ? `${base} ${y}` : base;
}

export function resolvePeriod(fromRaw?: string, toRaw?: string): Period {
  const to = isValidDate(toRaw) ? toRaw : todayJakarta();
  const from = isValidDate(fromRaw) ? fromRaw : addDays(to, -29);
  const [start, end] = from <= to ? [from, to] : [to, from];
  const days = Math.min(366, dayDiff(start, end) + 1);
  const safeEnd = addDays(start, days - 1);
  const prevTo = addDays(start, -1);
  const prevFrom = addDays(prevTo, -(days - 1));
  const label = start === safeEnd ? formatTanggal(start) : `${formatTanggal(start, start.slice(0, 4) !== safeEnd.slice(0, 4))} – ${formatTanggal(safeEnd)}`;
  return { from: start, to: safeEnd, days, prevFrom, prevTo, label };
}

export function addMonthsIso(fromIso: string, months: number): string {
  const base = new Date(fromIso);
  const d = new Date(base);
  d.setUTCMonth(d.getUTCMonth() + months, 1);
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
  d.setUTCDate(Math.min(base.getUTCDate(), end.getUTCDate()));
  return d.toISOString();
}

export const pct = (current: number, previous: number): number | null => {
  if (!previous) return current ? 100 : null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
};

export const safeDiv = (a: number, b: number): number => (b ? a / b : 0);
