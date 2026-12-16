import { escapeHtml } from '../utils/emailFormat.js';

const COPY = {
  nl: {
    heading: 'Uw maandelijkse website update',
    greeting: 'Beste',
    intro: 'Hierbij ontvangt u de maandelijkse update van uw website voor',
    status: 'Website status: Alles werkt goed',
    checked: 'Gecontroleerd, bijgewerkt en stabiel & veilig.',
    statusAttention: 'Website status: Er is een aandachtspunt',
    checkedAttention: 'Zie het technisch overzicht hieronder.',
    visitsLabel: 'WEBSITEBEZOEK DEZE MAAND',
    visitors: 'bezoekers',
    workTitle: 'Wat hebben we gedaan',
    work: ['Alle updates uitgevoerd', 'Beveiligingscontrole gedaan', 'Back-ups gecontroleerd', 'Kleine aanpassingen uitgevoerd waar nodig'],
    changes: 'Kleine aanpassing deze maand:',
    recommendation: 'Aanbeveling:',
    none: 'Geen bijzonderheden',
    overview: 'Technisch overzicht',
    component: 'Onderdeel',
    statusHeader: 'Status',
    note: 'Opmerking',
    attention: 'Aandacht nodig',
    security: 'Beveiliging',
    backup: 'Back-up',
    updates: 'Updates',
    ssl: 'SSL',
    uptime: 'Bereikbaarheid',
    visitorRow: 'Bezoekers',
    backupNote: 'Laatste back-up succesvol',
    updatesNote: 'Core, thema en plug-ins bijgewerkt',
    validUntil: 'Geldig tot',
    uptimeThisMonth: 'online deze maand',
    noOutages: 'geen storingen',
    oneOutage: (duration) => `1 storing van ${duration}`,
    outages: (count, duration) => `${count} storingen, samen ${duration}`,
    durationUnits: { day: ['dag', 'dagen'], hour: ['uur', 'uur'], minute: ['minuut', 'minuten'] },
    and: 'en',
    visitorsThisMonth: 'bezoekers deze maand',
    time: 'Bestede tijd:',
    hour: 'uur',
    hours: 'uur',
    attachment: 'In de bijlage vindt u de bezoekersstatistieken van deze maand.',
    questions: 'Heeft u vragen of wilt u aanpassingen laten uitvoeren? Laat het gerust weten.',
    regards: 'Met vriendelijke groet,',
  },
  en: {
    heading: 'Your monthly website update',
    greeting: 'Dear',
    intro: 'Here is your monthly website update for',
    status: 'Website status: Everything is working well',
    checked: 'Checked, updated, stable and secure.',
    statusAttention: 'Website status: One or more points need attention',
    checkedAttention: 'See the technical overview below.',
    visitsLabel: 'WEBSITE VISITORS THIS MONTH',
    visitors: 'visitors',
    workTitle: 'What we did',
    work: ['All updates completed', 'Security check completed', 'Backups checked', 'Minor adjustments made where needed'],
    changes: 'Small change this month:',
    recommendation: 'Recommendation:',
    none: 'Nothing to report',
    overview: 'Technical overview',
    component: 'Component',
    statusHeader: 'Status',
    note: 'Notes',
    attention: 'Needs attention',
    security: 'Security',
    backup: 'Backup',
    updates: 'Updates',
    ssl: 'SSL',
    uptime: 'Uptime',
    visitorRow: 'Visitors',
    backupNote: 'Latest backup successful',
    updatesNote: 'Core, theme and plugins updated',
    validUntil: 'Valid until',
    uptimeThisMonth: 'online this month',
    noOutages: 'no outages',
    oneOutage: (duration) => `1 outage of ${duration}`,
    outages: (count, duration) => `${count} outages, ${duration} in total`,
    durationUnits: { day: ['day', 'days'], hour: ['hour', 'hours'], minute: ['minute', 'minutes'] },
    and: 'and',
    visitorsThisMonth: 'visitors this month',
    time: 'Time spent:',
    hour: 'hour',
    hours: 'hours',
    attachment: 'The visitor statistics for this month are attached.',
    questions: 'If you have any questions or would like changes made, please let us know.',
    regards: 'Kind regards,',
  },
};

const LOCALES = { nl: 'nl-NL', en: 'en-GB' };
const TIME_ZONE = 'America/Paramaribo';

// The same value written in each language, for the form to fill in.
const inEachLanguage = (write) => Object.fromEntries(Object.keys(COPY).map((language) => [language, write(language)]));

// "2026-11" becomes "november 2026" or "November 2026".
export function formatMonth(month, language) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Intl.DateTimeFormat(LOCALES[language], { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(year, monthNumber - 1, 1)));
}

export const dateInEachLanguage = (date) => inEachLanguage((language) => (
  new Intl.DateTimeFormat(LOCALES[language], { dateStyle: 'long', timeZone: TIME_ZONE }).format(date)
));

export const percentageInEachLanguage = (percentage) => inEachLanguage((language) => (
  `${percentage.toLocaleString(LOCALES[language], { maximumFractionDigits: 2 })}%`
));

// The two largest units, such as "2 hours and 5 minutes".
function formatDuration(ms, { durationUnits, and }) {
  const minutes = Math.max(1, Math.round(ms / 60000));
  const amounts = { day: Math.floor(minutes / 1440), hour: Math.floor(minutes / 60) % 24, minute: minutes % 60 };
  return Object.entries(amounts)
    .filter(([, amount]) => amount > 0)
    .slice(0, 2)
    .map(([unit, amount]) => `${amount} ${durationUnits[unit][amount === 1 ? 0 : 1]}`)
    .join(` ${and} `);
}

export const outagesInEachLanguage = ({ outageCount, downtimeMs }) => inEachLanguage((language) => {
  const copy = COPY[language];
  if (outageCount === 0) return copy.noOutages;
  const duration = formatDuration(downtimeMs, copy);
  return outageCount === 1 ? copy.oneOutage(duration) : copy.outages(outageCount, duration);
});

// The texts the form starts with.
export const DEFAULT_TEXTS = inEachLanguage((language) => {
  const { none, backupNote, updatesNote } = COPY[language];
  return { changes: none, recommendation: none, securityNote: none, backupNote, updatesNote };
});

/**
 * Builds the monthly update for a client. The Dutch and English texts, the layout
 * and the inline styles come from the template that was used by hand before, and
 * are known to look right in email programs.
 */
export function buildClientUpdateEmail(update, { hasAttachments }) {
  const { language, visitors } = update;
  const copy = COPY[language];
  const month = formatMonth(update.month, language);
  const subject = `${copy.heading} - ${month}`;
  const time = `${update.hours.toLocaleString(LOCALES[language])} ${update.hours === 1 ? copy.hour : copy.hours}`;

  const uptimeNote = `${update.uptime} ${copy.uptimeThisMonth}${update.outages ? ` (${update.outages})` : ''}`;

  const rows = [
    [copy.security, update.securityOk, update.securityNote],
    [copy.backup, update.backupOk, update.backupNote],
    [copy.updates, update.updatesOk, update.updatesNote],
    [copy.ssl, true, `${copy.validUntil} ${update.sslExpiry}`],
    ...(update.uptime ? [[copy.uptime, true, uptimeNote]] : []),
    [copy.visitorRow, true, `${visitors} ${copy.visitorsThisMonth}`],
  ];
  const allOk = rows.every(([, ok]) => ok);
  const status = allOk ? copy.status : copy.statusAttention;
  const checked = allOk ? copy.checked : copy.checkedAttention;

  const text = [
    subject,
    'Bit Dynamics Web Service & Support',
    '',
    `${copy.greeting} ${update.greetingName},`,
    '',
    `${copy.intro} ${month}.`,
    '',
    status,
    checked,
    '',
    `${copy.visitsLabel}: ${visitors} ${copy.visitors}`,
    '',
    copy.workTitle,
    ...copy.work.map((item) => `- ${item}`),
    '',
    `${copy.changes} ${update.changes}`,
    `${copy.recommendation} ${update.recommendation}`,
    '',
    copy.overview,
    ...rows.map(([item, ok, note]) => `- ${item}: ${ok ? 'OK' : copy.attention}${note ? ` - ${note}` : ''}`),
    '',
    `${copy.time} ${time}`,
    ...(hasAttachments ? [copy.attachment] : []),
    '',
    copy.questions,
    '',
    copy.regards,
    'Bit Dynamics Support Team',
  ].join('\n');

  const safe = escapeHtml;
  const safeLines = (value) => safe(value).replace(/\r?\n/g, '<br>');
  const tableCell = 'padding:10px 12px;border-top:1px solid #e5e7eb;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#111827;';
  const bannerColors = allOk
    ? 'background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;'
    : 'background:#fffbeb;border:1px solid #fde68a;color:#92400e;';
  const icon = (ok) => (ok ? '&#9989;' : '&#9888;&#65039;');
  const html = `<!doctype html>
<html lang="${language}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safe(subject)}</title></head>
<body style="margin:0;padding:0;background:#f5f7fb;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f5f7fb;padding:24px 0;">
    <tr><td align="center" style="padding:0 12px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="640" style="max-width:640px;width:100%;background:#ffffff;border-radius:14px;overflow:hidden;">
        <tr><td style="padding:16px 16px 12px;border-bottom:1px solid #e8edf5;font-family:Arial,Helvetica,sans-serif;">
          <div style="font-size:18px;line-height:24px;font-weight:700;color:#111827;">${copy.heading} - ${safe(month)}</div>
          <div style="font-size:13px;line-height:18px;color:#6b7280;margin-top:2px;">Bit Dynamics Web Service &amp; Support</div>
        </td></tr>
        <tr><td style="padding:14px 16px 10px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;color:#111827;">
          <div>${copy.greeting} <strong>${safe(update.greetingName)}</strong>,</div>
          <div style="margin-top:12px;">${copy.intro} <strong>${safe(month)}</strong>.</div>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;"><tr>
            <td style="${bannerColors}padding:8px 10px;border-radius:4px;font-size:13px;line-height:18px;">
              <div style="font-weight:700;">${icon(allOk)} ${status}</div>
              <div style="margin-top:2px;">${checked}</div>
            </td>
          </tr></table>
          <br>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:8px;background:#f9fafb;border:1px solid #e5e7eb;">
            <tr><td style="padding:12px 10px;">
              <div style="font-size:11px;line-height:16px;color:#6b7280;text-transform:uppercase;">${copy.visitsLabel}</div>
              <div style="font-size:22px;line-height:28px;font-weight:800;color:#111827;margin-top:4px;">${safe(visitors)} ${copy.visitors}</div>
            </td></tr>
          </table>
          <br>
          <div style="margin-top:10px;font-weight:700;">${copy.workTitle}</div>
          <ul style="margin:4px 0 0 18px;padding:0;line-height:19px;">${copy.work.map((item) => `<li>${item}</li>`).join('')}</ul>
          <br>
          <div style="margin-top:8px;"><strong>${copy.changes}</strong> ${safeLines(update.changes)}<br><strong>${copy.recommendation}</strong> ${safeLines(update.recommendation)}</div>
          <br>
          <div style="margin-top:10px;font-weight:700;">${copy.overview}</div>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-top:4px;border:1px solid #e5e7eb;border-collapse:collapse;">
            <tr style="background:#f3f4f6;">
              <td style="padding:8px 9px;font-size:12px;font-weight:700;">${copy.component}</td>
              <td style="padding:8px 9px;font-size:12px;font-weight:700;">${copy.statusHeader}</td>
              <td style="padding:8px 9px;font-size:12px;font-weight:700;">${copy.note}</td>
            </tr>
            ${rows.map(([item, ok, note]) => `<tr>
              <td style="${tableCell}">${item}</td>
              <td style="${tableCell}">${icon(ok)} ${ok ? 'OK' : copy.attention}</td>
              <td style="${tableCell}">${safe(note)}</td>
            </tr>`).join('')}
          </table>
          <br>
          <div style="margin-top:10px;"><strong>${copy.time}</strong> ${time}${hasAttachments ? `<br>${copy.attachment}` : ''}</div>
          <div style="margin-top:8px;">${copy.questions}</div>
          <div style="margin-top:12px;">${copy.regards}<br><strong>Bit Dynamics Support Team</strong></div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}
