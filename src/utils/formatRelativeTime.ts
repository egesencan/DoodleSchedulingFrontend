const RTF = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

const UNITS: { unit: Intl.RelativeTimeFormatUnit; ms: number }[] = [
  { unit: "year", ms: 31536000000 },
  { unit: "month", ms: 2592000000 },
  { unit: "day", ms: 86400000 },
  { unit: "hour", ms: 3600000 },
  { unit: "minute", ms: 60000 },
  { unit: "second", ms: 1000 },
];

export function formatRelativeTime(isoString: string): string {
  const diffMs = new Date(isoString).getTime() - Date.now();

  for (const { unit, ms } of UNITS) {
    if (Math.abs(diffMs) >= ms || unit === "second") {
      return RTF.format(Math.round(diffMs / ms), unit);
    }
  }

  return RTF.format(0, "second");
}
