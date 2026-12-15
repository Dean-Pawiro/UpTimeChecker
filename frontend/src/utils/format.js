// For example "2d 3h 5m".
export const formatDuration = (ms) => {
  if (!Number.isFinite(ms) || ms <= 0) return '0m';
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

export const formatDateTime = (value) => (value ? new Date(value).toLocaleString() : 'N/A');

// The value of a date input: YYYY-MM-DD.
export const toDateInput = (date) => date.toISOString().slice(0, 10);

// For example "1 minute" or "5 minutes".
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
