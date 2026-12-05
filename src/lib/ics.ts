import type { ScoredOffer } from "./types";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function formatIcsDate(date: Date): string {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
}

function formatIcsTimestamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function addMonths(base: Date, months: number, extraDays = 0): Date {
  const d = new Date(base.getTime());
  d.setUTCMonth(d.getUTCMonth() + Math.ceil(months));
  d.setUTCDate(d.getUTCDate() + extraDays);
  return d;
}

/**
 * Generates a downloadable .ics calendar reminder file with:
 * 1) Payout check reminder
 * 2) Safe exit / downgrade reminder (after clawback window + 10-day buffer)
 */
export function generateOfferReminderIcs(
  scored: ScoredOffer,
  openedOn: Date = new Date()
): string {
  const { raw, recommendedExitMonths } = scored;
  const nowStamp = formatIcsTimestamp(new Date());

  const events: string[] = [];

  // Event 1: Check bonus payout
  const payoutDays = raw.payoutTimelineDays ?? 90;
  const payoutCheckDate = new Date(openedOn.getTime() + payoutDays * 86400_000);
  const payoutEndDate = new Date(payoutCheckDate.getTime() + 86400_000);

  events.push(
    [
      "BEGIN:VEVENT",
      `UID:zerocatch-${raw.slug}-payout-${formatIcsDate(openedOn)}@zerocatch.ca`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${formatIcsDate(payoutCheckDate)}`,
      `DTEND;VALUE=DATE:${formatIcsDate(payoutEndDate)}`,
      `SUMMARY:${escapeIcsText(`Check $${raw.headlineBonus} ${raw.institution} bonus payout`)}`,
      `DESCRIPTION:${escapeIcsText(
        `Verify your $${raw.headlineBonus} bonus for ${raw.accountName} has posted. Official promo: ${raw.promoUrl}`
      )}`,
      "END:VEVENT",
    ].join("\r\n")
  );

  // Event 2: Safe exit / downgrade date
  const exitMonths = Math.max(recommendedExitMonths, 1);
  const exitDate = addMonths(openedOn, exitMonths, 10); // 10-day safety buffer past clawback window
  const exitEndDate = new Date(exitDate.getTime() + 86400_000);

  events.push(
    [
      "BEGIN:VEVENT",
      `UID:zerocatch-${raw.slug}-exit-${formatIcsDate(openedOn)}@zerocatch.ca`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${formatIcsDate(exitDate)}`,
      `DTEND;VALUE=DATE:${formatIcsDate(exitEndDate)}`,
      `SUMMARY:${escapeIcsText(`Safe exit date: ${raw.institution} ${raw.accountName}`)}`,
      `DESCRIPTION:${escapeIcsText(
        `Your ${exitMonths}-month holding/clawback window (+10-day buffer) has passed. Next step: ${raw.exitInstruction}`
      )}`,
      "END:VEVENT",
    ].join("\r\n")
  );

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//ZeroCatch//Offer Exit Reminders//EN",
    "CALSCALE:GREGORIAN",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
