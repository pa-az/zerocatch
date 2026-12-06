import type { ScanLogEntry } from "@/lib/types";

export function ScanTransparency({ entries }: { entries: ScanLogEntry[] }) {
  if (entries.length === 0) return null;

  const latestDate = entries[0]?.checkedAt.slice(0, 10) ?? "";

  return (
    <details className="group border-t border-[#e3dfd6] pt-5 text-xs text-[#57534e]">
      <summary className="flex cursor-pointer list-none items-center justify-between font-mono-num text-[11px] text-[#8c867c] hover:text-[#141413] transition-colors">
        <span>
          Sources · {entries.length} Canadian institutions verified {latestDate}
        </span>
        <span className="group-open:hidden">Show log</span>
        <span className="hidden group-open:inline">Hide log</span>
      </summary>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <tbody className="divide-y divide-[#ebebee]">
            {entries.map((entry) => (
              <tr key={entry.sourceId}>
                <td className="py-2 pr-4 font-medium text-[#111113] whitespace-nowrap">
                  <a
                    href={entry.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:underline"
                  >
                    {entry.institution}
                  </a>
                </td>
                <td className="py-2 pr-4 text-[#68686f] whitespace-nowrap">
                  {entry.status === "updated"
                    ? "Live page"
                    : entry.status === "unchanged"
                      ? "Unchanged"
                      : entry.status === "fallback_search"
                        ? "Search verified"
                        : "Retry pending"}
                </td>
                <td className="py-2 pr-4 text-[#9a9aa2] whitespace-nowrap tabular-nums">
                  {entry.checkedAt.slice(0, 10)}
                </td>
                <td className="py-2 text-[#9a9aa2]">{entry.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
