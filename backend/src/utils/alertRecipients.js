// Monitors store their chosen alert recipients as a JSON list of user ids.
// Older rows only have the single-recipient column, used here as the fallback.
export function parseAlertRecipientUserIds(rawValue, fallbackId = null) {
  try {
    const parsed = rawValue ? JSON.parse(rawValue) : [];
    if (Array.isArray(parsed)) {
      const ids = parsed
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0);
      if (ids.length > 0) {
        return [...new Set(ids)];
      }
    }
  } catch (_err) {
    // ignore invalid persisted JSON and fall back
  }

  return Number.isInteger(fallbackId) && fallbackId > 0 ? [fallbackId] : [];
}
