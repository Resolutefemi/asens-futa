"use client";

import { useEffect, useState } from "react";

type Remaining = { d: number; h: number; m: number; s: number } | null;

function remainingFrom(iso: string): Remaining {
  const end = new Date(iso).getTime();
  const diff = end - Date.now();
  if (diff <= 0) return null;
  const s = Math.floor(diff / 1000);
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

export function Countdown({
  endDate,
  cycleLabel,
}: {
  endDate: string;
  cycleLabel: string;
}) {
  const [left, setLeft] = useState<Remaining>(null);

  useEffect(() => {
    const tick = () => setLeft(remainingFrom(endDate));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [endDate]);

  const cells: Array<[string, number]> = [
    ["Days", left?.d ?? 0],
    ["Hours", left?.h ?? 0],
    ["Mins", left?.m ?? 0],
    ["Secs", left?.s ?? 0],
  ];

  return (
    <div className="w-full sm:w-auto" aria-label={`Time remaining in ${cycleLabel}`}>
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-subtle">
        {left === null ? "Voting window" : "Voting closes in"}
      </p>
      <div className="mt-3 flex w-full items-stretch justify-between gap-1 sm:w-auto sm:justify-center sm:gap-3">
        {cells.map(([label, value], i) => (
          <div key={label} className="flex min-w-0 flex-1 items-center gap-1 sm:flex-none sm:gap-3">
            <div className="glass flex w-full min-w-0 flex-col items-center rounded-2xl px-2 py-2 sm:min-w-[74px] sm:px-4 sm:py-2.5">
              <span className="font-mono text-lg font-medium tabular-nums leading-none sm:text-2xl">
                {left ? String(value).padStart(2, "0") : "--"}
              </span>
              <span className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-subtle sm:tracking-[0.2em]">
                {label}
              </span>
            </div>
            {i < cells.length - 1 && (
              <span className="shrink-0 font-mono text-base text-subtle sm:text-lg" aria-hidden>
                :
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
