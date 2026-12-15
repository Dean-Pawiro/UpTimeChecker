// Each parser returns the cleaned value, or null when the input is not valid.

export function parseUrl(input) {
  const value = String(input || '').trim();
  if (!value) return null;

  const withProtocol = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    return new URL(withProtocol).toString();
  } catch (_err) {
    return null;
  }
}

function parseWholeNumber(input, min, max) {
  const value = Number(input);
  return Number.isInteger(value) && value >= min && value <= max ? value : null;
}

export const parseInterval = (input) => parseWholeNumber(input, 1, 1440);

export const parseAlertThreshold = (input) => parseWholeNumber(input, 1, 10);

// Without a name, a monitor is named after its site.
export function monitorNameFor(name, url) {
  const value = String(name ?? '').trim();
  return value || new URL(url).hostname.replace(/^www\./i, '');
}

// Accepts YYYY-MM-DD and returns the start or end of that day.
export function parseDay(input, time) {
  const date = new Date(`${input}T${time}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}
