const EMAIL_PATTERN = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;

export function isValidEmail(value) {
  return typeof value === 'string' && EMAIL_PATTERN.test(value);
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const surinameTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Paramaribo',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

// For example "15 dec 2026, 09:45".
export function formatSurinameTime(date) {
  const parts = Object.fromEntries(
    surinameTime.formatToParts(new Date(date)).map((part) => [part.type, part.value]),
  );
  const month = parts.month.slice(0, 3).toLowerCase();
  return `${parts.day} ${month} ${parts.year}, ${parts.hour}:${parts.minute}`;
}

// For example "1d 2h 5m".
export function formatDuration(ms) {
  const totalMinutes = Math.floor(Math.max(0, ms) / 60000);
  if (totalMinutes < 1) return 'less than a minute';
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;
  return [days && `${days}d`, hours && `${hours}h`, minutes && `${minutes}m`].filter(Boolean).join(' ');
}
