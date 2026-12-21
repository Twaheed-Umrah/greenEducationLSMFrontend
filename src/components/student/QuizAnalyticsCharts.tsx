"use client";

type PieSlice = {
  label: string;
  value: number;
  color: string;
};

export function DonutPieChart({
  title,
  subtitle,
  centerValue,
  centerLabel,
  slices,
}: {
  title: string;
  subtitle?: string;
  centerValue: string;
  centerLabel: string;
  slices: PieSlice[];
}) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const segments = slices.reduce<{ label: string; value: number; color: string; dash: number; offset: number }[]>((acc, s) => {
    const pct = total > 0 ? s.value / total : 0;
    const dash = pct * circumference;
    const prevOffset = acc.reduce((sum, item) => sum + item.dash, 0);
    acc.push({ ...s, dash, offset: prevOffset });
    return acc;
  }, []);

  return (
    <div className="rounded-none border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-heading text-base font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>

      <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative flex h-36 w-36 flex-none items-center justify-center">
          <svg className="h-36 w-36 -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r={radius} stroke="#e2e8f0" strokeWidth="14" fill="none" />
            {total > 0 &&
              segments.map((seg) =>
                seg.value > 0 ? (
                  <circle
                    key={seg.label}
                    cx="60"
                    cy="60"
                    r={radius}
                    stroke={seg.color}
                    strokeWidth="14"
                    fill="none"
                    strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
                    strokeDashoffset={-seg.offset}
                  />
                ) : null,
              )}
          </svg>
          <div className="absolute text-center">
            <p className="font-heading text-xl font-bold text-slate-900">{centerValue}</p>
            <p className="text-[11px] text-slate-500">{centerLabel}</p>
          </div>
        </div>

        <div className="w-full flex-1 space-y-2.5">
          {slices.map((s) => {
            const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
            return (
              <div key={s.label} className="flex items-center justify-between border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <span className="h-2.5 w-2.5 flex-none" style={{ backgroundColor: s.color }} />
                  {s.label}
                </span>
                <span className="font-semibold text-slate-900">
                  {s.value} <span className="text-slate-400">({pct}%)</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type BarItem = {
  label: string;
  value: number;
  maxValue?: number;
  color?: string;
  hint?: string;
};

export function VerticalBarChart({
  title,
  subtitle,
  items,
  valueSuffix = "%",
  referenceLine,
  referenceLabel,
}: {
  title: string;
  subtitle?: string;
  items: BarItem[];
  valueSuffix?: string;
  referenceLine?: number | null;
  referenceLabel?: string;
}) {
  const maxVal = Math.max(1, ...items.map((i) => i.maxValue ?? i.value), referenceLine ?? 0);

  return (
    <div className="rounded-none border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-heading text-base font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
        {referenceLine !== null && referenceLine !== undefined && referenceLabel && (
          <span className="border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
            {referenceLabel}: {referenceLine}
            {valueSuffix}
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <p className="mt-6 text-sm text-slate-500">No data available yet.</p>
      ) : (
        <div className="relative mt-5">
          {referenceLine !== null && referenceLine !== undefined && (
            <div
              className="pointer-events-none absolute left-0 right-0 z-10 border-t-2 border-dashed border-amber-500/80"
              style={{ bottom: `${28 + Math.min(100, (referenceLine / maxVal) * 100) * 1.28}px` }}
            />
          )}
          <div className="flex h-36 items-end gap-2 overflow-x-auto pb-1">
            {items.map((item, idx) => {
              const pct = Math.max(4, Math.min(100, Math.round((item.value / maxVal) * 100)));
              return (
                <div key={`${item.label}-${idx}`} className="flex h-full min-w-[38px] flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="text-[10px] font-semibold text-slate-600">
                    {item.value}
                    {valueSuffix}
                  </span>
                  <div className="flex h-full w-full items-end bg-slate-100 p-0.5">
                    <div
                      title={item.hint ?? `${item.label}: ${item.value}${valueSuffix}`}
                      className="w-full transition-all"
                      style={{ height: `${pct}%`, backgroundColor: item.color ?? "#059669" }}
                    />
                  </div>
                  <span className="max-w-full truncate text-[11px] text-slate-500">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function HorizontalBreakdownChart({
  title,
  subtitle,
  rows,
}: {
  title: string;
  subtitle?: string;
  rows: { label: string; solved: number; correct: number; total: number }[];
}) {
  return (
    <div className="rounded-none border border-slate-200 bg-white p-5">
      <h3 className="font-heading text-base font-bold text-slate-900">{title}</h3>
      {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      <div className="mt-4 space-y-3">
        {rows.map((row) => {
          const acc = row.solved > 0 ? Math.round((row.correct / row.solved) * 100) : 0;
          const correctPct = row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0;
          const incorrectPct = row.total > 0 ? Math.round(((row.solved - row.correct) / row.total) * 100) : 0;
          return (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold capitalize text-slate-800">{row.label.replaceAll("_", " ")}</span>
                <span className="text-slate-500">
                  {row.correct}/{row.total} correct · <strong className="text-emerald-700">{acc}% accuracy</strong>
                </span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden bg-slate-100">
                <div className="h-full bg-emerald-600" style={{ width: `${correctPct}%` }} />
                <div className="h-full bg-rose-500" style={{ width: `${incorrectPct}%` }} />
              </div>
            </div>
          );
        })}
        {rows.length === 0 && <p className="text-sm text-slate-500">No breakdown data available.</p>}
      </div>
    </div>
  );
}
