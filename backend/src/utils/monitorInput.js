// Without a name, a monitor is named after its site.
export function monitorNameFor(name, url) {
  const value = String(name ?? '').trim();
  return value || new URL(url).hostname.replace(/^www\./i, '');
}

// Accepts YYYY-MM-DD and returns the start or end of that day, or null.
export function parseDay(input, time) {
  const date = new Date(`${input}T${time}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}
