"use client";

import React from "react";

export interface ChartPoint {
  label: string;
  value: number;
}

function pickLabels(data: ChartPoint[]): string[] {
  if (data.length === 0) return [];
  if (data.length <= 5) return data.map((d) => d.label);
  const idxs = [
    0,
    Math.floor((data.length - 1) / 3),
    Math.floor((2 * (data.length - 1)) / 3),
    data.length - 1,
  ];
  return Array.from(new Set(idxs)).map((i) => data[i].label);
}

/** Lightweight dependency-free responsive area chart (pure SVG). */
export function AreaChart({
  data,
  color = "#8B5CF6",
  emptyLabel = "No data in this period yet",
}: {
  data: ChartPoint[];
  color?: string;
  emptyLabel?: string;
}) {
  const gradientId = React.useId().replace(/[:]/g, "");
  const raw = data.length === 1 ? [data[0], data[0]] : data;
  const values = raw.map((d) => Math.max(0, Number(d.value) || 0));
  const max = Math.max(1, ...values);
  const hasData = values.some((v) => v > 0);
  const lastIndex = Math.max(values.length - 1, 1);

  const coords = values.map((v, i) => ({
    x: (i / lastIndex) * 100,
    y: 38 - (v / max) * 36,
  }));

  const linePath = coords
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(2)},${p.y.toFixed(2)}`)
    .join(" ");
  const areaPath = `${linePath} L100,40 L0,40 Z`;

  return (
    <div>
      <div className="relative">
        <svg
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          className="h-52 w-full overflow-visible"
          role="img"
          aria-label="Trend chart"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.42" />
              <stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {[10, 20, 30, 40].map((y) => (
            <line
              key={y}
              x1="0"
              x2="100"
              y1={y}
              y2={y}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="0.4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {hasData && (
            <>
              <path d={areaPath} fill={`url(#${gradientId})`} />
              <path
                d={linePath}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </>
          )}
          {!hasData && (
            <line
              x1="0"
              x2="100"
              y1="38"
              y2="38"
              stroke="rgba(148,163,184,0.35)"
              strokeWidth="1"
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        {!hasData && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-slate-500">
            {emptyLabel}
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-slate-500">
        {pickLabels(raw).map((label, i) => (
          <span key={`${label}-${i}`}>{label}</span>
        ))}
      </div>
    </div>
  );
}

/** Lightweight dependency-free responsive bar chart (pure SVG). */
export function BarChart({
  data,
  color = "#3B82F6",
  emptyLabel = "No data in this period yet",
}: {
  data: ChartPoint[];
  color?: string;
  emptyLabel?: string;
}) {
  const values = data.map((d) => Math.max(0, Number(d.value) || 0));
  const max = Math.max(1, ...values);
  const hasData = values.some((v) => v > 0);
  const n = Math.max(values.length, 1);
  const slot = 100 / n;
  const barWidth = Math.max(slot * 0.58, 0.6);

  return (
    <div>
      <div className="relative">
        <svg
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          className="h-52 w-full overflow-visible"
          role="img"
          aria-label="Bar chart"
        >
          {[10, 20, 30, 40].map((y) => (
            <line
              key={y}
              x1="0"
              x2="100"
              y1={y}
              y2={y}
              stroke="rgba(255,255,255,0.06)"
              strokeWidth="0.4"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {data.map((d, i) => {
            const value = Math.max(0, Number(d.value) || 0);
            const height = (value / max) * 36;
            const x = i * slot + (slot - barWidth) / 2;
            return (
              <rect
                key={`${d.label}-${i}`}
                x={x}
                y={38 - height}
                width={barWidth}
                height={Math.max(height, value > 0 ? 0.8 : 0)}
                rx="0.7"
                fill={color}
                opacity={0.85}
              >
                <title>{`${d.label}: ${value.toLocaleString("en-IN")}`}</title>
              </rect>
            );
          })}
        </svg>
        {!hasData && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[11px] text-slate-500">
            {emptyLabel}
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-between text-[10px] text-slate-500">
        {pickLabels(data).map((label, i) => (
          <span key={`${label}-${i}`}>{label}</span>
        ))}
      </div>
    </div>
  );
}

/** Simple horizontal proportional bar list used for popular pages/products. */
export function HBarList({
  items,
  color = "from-violet-600 to-blue-500",
}: {
  items: { label: string; value: number; sublabel?: string }[];
  color?: string;
}) {
  if (items.length === 0) {
    return <p className="py-6 text-center text-xs text-slate-500">No records yet.</p>;
  }
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={`${item.label}-${i}`}>
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="truncate font-medium text-slate-200">
              {item.label}
            </span>
            <span className="shrink-0 font-mono text-[11px] text-slate-400">
              {item.value.toLocaleString("en-IN")}
              {item.sublabel ? ` · ${item.sublabel}` : ""}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${color}`}
              style={{ width: `${Math.max(4, (item.value / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
