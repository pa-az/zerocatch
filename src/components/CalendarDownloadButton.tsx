"use client";

import { useState } from "react";
import { CalendarPlus, Check } from "lucide-react";
import { generateOfferReminderIcs } from "@/lib/ics";
import type { ScoredOffer } from "@/lib/types";

export function CalendarDownloadButton({ scored }: { scored: ScoredOffer }) {
  const [openDate, setOpenDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [downloaded, setDownloaded] = useState(false);

  function handleDownload() {
    const parsedDate = new Date(`${openDate}T12:00:00Z`);
    const ics = generateOfferReminderIcs(
      scored,
      Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate
    );
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zerocatch-${scored.raw.slug}-reminders.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  }

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-zinc-900">
            Never get hit by a clawback or sneaky fee
          </p>
          <p className="text-xs text-zinc-500 mt-0.5">
            Downloads two calendar events: bonus payout check + safe exit date (with a 10-day buffer).
          </p>
          <label className="mt-3 flex items-center gap-2 text-xs font-medium text-zinc-700">
            <span>Account opened on:</span>
            <input
              type="date"
              value={openDate}
              onChange={(e) => setOpenDate(e.target.value)}
              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs text-zinc-900"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 transition-colors cursor-pointer shrink-0"
        >
          {downloaded ? (
            <>
              <Check className="h-4 w-4" />
              Downloaded .ics
            </>
          ) : (
            <>
              <CalendarPlus className="h-4 w-4" />
              Add Exit Reminders (.ics)
            </>
          )}
        </button>
      </div>
    </div>
  );
}
