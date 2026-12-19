import { sql, type AnyColumn, type SQL } from "drizzle-orm";

export type AnalyticsRange = "today" | "7d" | "30d" | "year";
export type TimeBucket = "hour" | "day" | "month";

export interface ResolvedRange {
  range: AnalyticsRange;
  start: Date;
  end: Date;
  bucket: TimeBucket;
}

export function resolveRange(rangeRaw: string | null | undefined): ResolvedRange {
  const now = new Date();
  const end = new Date(now);
  let start: Date;
  let bucket: TimeBucket;
  let range: AnalyticsRange = "30d";

  if (rangeRaw === "today") {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    bucket = "hour";
    range = "today";
  } else if (rangeRaw === "7d") {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    bucket = "day";
    range = "7d";
  } else if (rangeRaw === "year") {
    start = new Date(now.getFullYear(), 0, 1);
    bucket = "month";
    range = "year";
  } else {
    start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
    bucket = "day";
    range = "30d";
  }

  return { range, start, end, bucket };
}

const pad = (n: number) => String(n).padStart(2, "0");

export function timeBucketSql(
  bucket: TimeBucket,
  column: AnyColumn | SQL
): SQL<string> {
  const fmt =
    bucket === "hour"
      ? "YYYY-MM-DD HH24"
      : bucket === "month"
      ? "YYYY-MM"
      : "YYYY-MM-DD";
  return sql<string>`to_char(date_trunc(${sql.raw(`'${bucket}'`)}, ${column}), ${sql.raw(
    `'${fmt}'`
  )})`;
}

export function buildBucketKeys(
  start: Date,
  end: Date,
  bucket: TimeBucket
): { key: string; label: string }[] {
  if (bucket === "hour") {
    const y = start.getFullYear();
    const m = start.getMonth();
    const d = start.getDate();
    return Array.from({ length: 24 }, (_, h) => ({
      key: `${y}-${pad(m + 1)}-${pad(d)} ${pad(h)}`,
      label: `${pad(h)}:00`,
    }));
  }

  if (bucket === "day") {
    const out: { key: string; label: string }[] = [];
    const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const last = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    while (cursor <= last) {
      out.push({
        key: `${cursor.getFullYear()}-${pad(cursor.getMonth() + 1)}-${pad(cursor.getDate())}`,
        label: cursor.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    return out;
  }

  const out: { key: string; label: string }[] = [];
  const year = start.getFullYear();
  const lastMonth = end.getFullYear() === year ? end.getMonth() : 11;
  for (let m = 0; m <= lastMonth; m++) {
    out.push({
      key: `${year}-${pad(m + 1)}`,
      label: new Date(year, m, 1).toLocaleDateString("en-US", { month: "short" }),
    });
  }
  return out;
}

export function mergeSeries(
  keys: { key: string; label: string }[],
  rows: { bucket: string; value: number }[]
): { label: string; value: number }[] {
  const map = new Map<string, number>();
  for (const row of rows) {
    map.set(row.bucket, Number(row.value ?? 0));
  }
  return keys.map((k) => ({
    label: k.label,
    value: Math.round(map.get(k.key) ?? 0),
  }));
}
