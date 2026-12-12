"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Funnel as Funnel, X } from "@phosphor-icons/react/ssr";
import { DISCIPLINE_TRACKS } from "@/lib/excos";
import { cn } from "@/lib/utils";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export function ArchiveFilters({
  years,
  months,
  weeks,
  techs,
}: {
  years: number[];
  months: number[];
  weeks: number[];
  techs: string[];
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [techInput, setTechInput] = useState(params.get("tech") ?? "");

  function update(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value === null || value === "") next.delete(key);
    else next.set(key, value);
    router.push(`/archive${next.toString() ? `?${next.toString()}` : ""}`);
  }

  const activeCount = ["month", "year", "week", "winners", "tech", "track"].filter((k) =>
    params.get(k)
  ).length;

  return (
    <div className="glass rounded-3xl p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-subtle">
          <Funnel className="h-3.5 w-3.5" /> Filters
          {activeCount > 0 && (
            <span className="rounded-full bg-foreground px-1.5 py-0.5 font-mono text-[10px] font-medium text-background">
              {activeCount}
            </span>
          )}
        </span>

        <PillSelect
          value={params.get("month") ?? ""}
          onChange={(v) => update("month", v)}
          placeholder="Month"
          options={months.map((m) => ({ value: String(m), label: MONTHS[m - 1] }))}
        />
        <PillSelect
          value={params.get("year") ?? ""}
          onChange={(v) => update("year", v)}
          placeholder="Year"
          options={years.map((y) => ({ value: String(y), label: String(y) }))}
        />
        <PillSelect
          value={params.get("week") ?? ""}
          onChange={(v) => update("week", v)}
          placeholder="Week"
          options={weeks.map((w) => ({ value: String(w), label: `Week ${w}` }))}
        />
        <PillSelect
          value={params.get("track") ?? ""}
          onChange={(v) => update("track", v)}
          placeholder="Track"
          options={DISCIPLINE_TRACKS.map((t) => ({ value: t.code, label: t.name }))}
        />
        <PillSelect
          value={params.get("tech") ?? ""}
          onChange={(v) => {
            setTechInput(v);
            update("tech", v);
          }}
          placeholder="Tech stack"
          options={techs.map((t) => ({ value: t, label: t }))}
          editable
          inputValue={techInput}
          onInputValueChange={setTechInput}
        />

        <button
          type="button"
          onClick={() => update("winners", params.get("winners") === "1" ? null : "1")}
          aria-pressed={params.get("winners") === "1"}
          className={cn(
            "glass-btn rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
            params.get("winners") === "1"
              ? "border-foreground bg-foreground text-background"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          Winners only
        </button>

        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => router.push("/archive")}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-subtle transition-colors hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" /> Clear
          </button>
        )}
      </div>
    </div>
  );
}

function PillSelect({
  value,
  onChange,
  placeholder,
  options,
  editable = false,
  inputValue,
  onInputValueChange,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: Array<{ value: string; label: string }>;
  editable?: boolean;
  inputValue?: string;
  onInputValueChange?: (v: string) => void;
}) {
  return (
    <label className="relative inline-flex items-center">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder}
        className={cn(
          "glass-btn appearance-none rounded-full py-1.5 pl-3.5 pr-8 text-xs font-medium outline-none",
          value ? "text-foreground" : "text-muted-foreground"
        )}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
        {editable && value && !options.some((o) => o.value === value) && (
          <option value={value}>{value}</option>
        )}
      </select>
      {editable && (
        <input
          type="text"
          aria-hidden
          tabIndex={-1}
          className="pointer-events-none absolute inset-0 opacity-0"
          value={inputValue ?? ""}
          onChange={(e) => onInputValueChange?.(e.target.value)}
        />
      )}
      <svg
        className="pointer-events-none absolute right-3 h-3 w-3 text-subtle"
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden
      >
        <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </label>
  );
}
