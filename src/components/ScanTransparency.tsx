import { CheckCircle2, Globe, Search, AlertCircle } from "lucide-react";
import type { ScanLogEntry } from "@/lib/types";

export function ScanTransparency({ entries }: { entries: ScanLogEntry[] }) {
  if (entries.length === 0) return null;

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-5 sm:p-6 shadow-2xs">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-zinc-900">
            Watcher Transparency Log
          </h2>
          <p className="text-xs text-zinc-500">
            Exact Canadian institution sources checked in the latest scan, how each was verified, and when.
          </p>
        </div>
        <span className="text-xs font-medium text-zinc-400 tabular-nums">
          {entries.length} sources monitored
        </span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-500">
              <th className="py-2 pr-4 font-semibold">Institution</th>
              <th className="py-2 pr-4 font-semibold">Method</th>
              <th className="py-2 pr-4 font-semibold">Checked</th>
              <th className="py-2 font-semibold">Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {entries.map((entry) => (
              <tr key={entry.sourceId} className="text-zinc-700">
                <td className="py-2 pr-4 font-semibold text-zinc-900 whitespace-nowrap">
                  <a
                    href={entry.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-emerald-700 hover:underline"
                  >
                    {entry.institution}
                  </a>
                </td>
                <td className="py-2 pr-4 whitespace-nowrap">
                  {entry.status === "updated" && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                      <Globe className="h-3.5 w-3.5" /> Live HTML
                    </span>
                  )}
                  {entry.status === "unchanged" && (
                    <span className="inline-flex items-center gap-1 text-zinc-600 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Unchanged
                    </span>
                  )}
                  {entry.status === "fallback_search" && (
                    <span className="inline-flex items-center gap-1 text-sky-700 font-medium">
                      <Search className="h-3.5 w-3.5" /> Search grounded
                    </span>
                  )}
                  {entry.status === "error" && (
                    <span className="inline-flex items-center gap-1 text-rose-600 font-medium">
                      <AlertCircle className="h-3.5 w-3.5" /> Retry pending
                    </span>
                  )}
                </td>
                <td className="py-2 pr-4 text-zinc-500 whitespace-nowrap tabular-nums">
                  {entry.checkedAt.slice(0, 10)}
                </td>
                <td className="py-2 text-zinc-500">{entry.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
