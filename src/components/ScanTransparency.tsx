import type { ScanLogEntry } from "@/lib/types";

export function ScanTransparency({ entries }: { entries: ScanLogEntry[] }) {
  if (entries.length === 0) return null;

  const latestDate = entries[0]?.checkedAt.slice(0, 10) ?? "";

  return (
    <details className="group border-t border-[var(--border)] pt-5 text-xs text-[var(--ink-secondary)]">
      <summary className="flex cursor-pointer list-none items-center justify-between font-mono-num text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors">
        <span>
          Sources · {entries.length} Canadian institutions verified {latestDate}
        </span>
        <span className="group-open:hidden">Show log</span>
        <span className="hidden group-open:inline">Hide log</span>
      </summary>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <tbody className="divide-y divide-[var(--border)]">
            {entries.map((entry) => (
              <tr key={entry.sourceId}>
                <td className="py-2 pr-4 font-semibold text-[var(--ink)] whitespace-nowrap">
                  <a
                    href={entry.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    {entry.institution}
                  </a>
                </td>
                <td className="py-2 pr-4 text-[var(--ink-secondary)] whitespace-nowrap">
                  {entry.status === "updated"
                    ? "Live page"
                    : entry.status === "unchanged"
                      ? "Unchanged"
                      : entry.status === "fallback_search"
                        ? "Search verified"
                        : "Retry pending"}
                </td>
                <td className="py-2 pr-4 font-mono-num text-[var(--ink-muted)] whitespace-nowrap">
                  {entry.checkedAt.slice(0, 10)}
                </td>
                <td className="py-2 text-[var(--ink-muted)]">{entry.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
