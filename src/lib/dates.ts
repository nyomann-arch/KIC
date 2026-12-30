const jakartaDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const jakartaPeriodFormatter = new Intl.DateTimeFormat("en", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
});

function formatterParts(
  formatter: Intl.DateTimeFormat,
  date: Date,
  fields: string[],
) {
  return Object.fromEntries(
    formatter
      .formatToParts(date)
      .filter((part) => fields.includes(part.type))
      .map((part) => [part.type, part.value]),
  );
}

export function jakartaDate(now = new Date()) {
  const values = formatterParts(jakartaDateFormatter, now, [
    "year",
    "month",
    "day",
  ]);
  return `${values.year}-${values.month}-${values.day}`;
}

export function jakartaPeriod(now = new Date()) {
  const values = formatterParts(jakartaPeriodFormatter, now, ["year", "month"]);
  return `${values.year}-${values.month}`;
}

export function localDateStamp(now = new Date()) {
  return jakartaDate(now);
}

export function monthDate(period: string) {
  return `${period}-01`;
}

export function previousPeriod(period: string) {
  const [year, month] = period.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 2, 1));
  return date.toISOString().slice(0, 7);
}
