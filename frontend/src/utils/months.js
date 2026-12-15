const LOCALES = { nl: 'nl-NL', en: 'en-GB' };

const toMonth = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

// This month and the 12 before it, newest first, like "2026-11".
export function recentMonths(now = new Date()) {
  return Array.from({ length: 13 }, (_, back) => toMonth(new Date(now.getFullYear(), now.getMonth() - back, 1)));
}

export const lastMonth = () => recentMonths()[1];

// "2026-11" becomes "November 2026", or "november 2026" in Dutch.
export function monthLabel(month, language = 'en') {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString(LOCALES[language], { month: 'long', year: 'numeric' });
}
