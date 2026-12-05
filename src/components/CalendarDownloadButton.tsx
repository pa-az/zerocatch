"use client";

import { useState } from "react";
import { Calendar, Check } from "lucide-react";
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
    <div className="flex flex-col gap-3 rounded-xl bg-[#f7f7f8] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <p className="text-[13px] font-medium text-[#111113]">
          Calendar reminders for payout &amp; safe exit
        </p>
        <div className="flex items-center gap-2 text-xs text-[#68686f]">
          <label htmlFor="open-date-input">Opened on</label>
          <input
            id="open-date-input"
            type="date"
            value={openDate}
            onChange={(e) => setOpenDate(e.target.value)}
            className="rounded-md border border-[#d8d8de] bg-white px-2 py-0.5 text-xs text-[#111113]"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleDownload}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#111113] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2a2a2e] transition-colors cursor-pointer shrink-0"
      >
        {downloaded ? (
          <>
            <Check className="h-3.5 w-3.5" />
            Downloaded .ics
          </>
        ) : (
          <>
            <Calendar className="h-3.5 w-3.5" />
            Download .ics
          </>
        )}
      </button>
    </div>
  );
}
