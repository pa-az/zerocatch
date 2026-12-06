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
    <div className="flex flex-col gap-3 rounded-xl border border-[#e3dfd6] bg-[#f6f4ef] p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <p className="text-[13px] font-medium text-[#141413]">
          Calendar reminders for payout &amp; safe exit
        </p>
        <div className="flex items-center gap-2 text-xs text-[#57534e]">
          <label htmlFor="open-date-input">Opened on</label>
          <input
            id="open-date-input"
            type="date"
            value={openDate}
            onChange={(e) => setOpenDate(e.target.value)}
            className="rounded-lg border border-[#d6d1c6] bg-[#fdfcf9] px-2 py-0.5 font-mono-num text-xs text-[#141413]"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={handleDownload}
        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#141413] px-4 py-2 text-xs font-medium text-[#fdfcf9] hover:bg-[#2a2926] transition-colors cursor-pointer shrink-0"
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
