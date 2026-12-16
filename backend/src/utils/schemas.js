import { z } from 'zod';
import { isValidEmail } from './emailFormat.js';
import { isObviouslyPrivateHost } from './publicAddress.js';

const MIN_PASSWORD_LENGTH = 10;
// bcrypt ignores everything after 72 bytes.
const MAX_PASSWORD_BYTES = 72;

const text = (label, max = 255) => z.string(`${label} is required`)
  .trim()
  .min(1, `${label} is required`)
  .max(max, `${label} can be at most ${max} characters`);
const optionalText = (label, max = 255) => z.string(`${label} must be text`)
  .trim()
  .max(max, `${label} can be at most ${max} characters`)
  .nullish()
  .transform((value) => (value === undefined ? undefined : value || null));

const email = (label = 'Email') => text(label).refine(isValidEmail, `${label} must be a valid email address`);
const optionalEmail = (label) => optionalText(label)
  .refine((value) => !value || isValidEmail(value), `${label} must be a valid email address`);

const wholeNumber = (message, min, max) => z.coerce.number(message).int(message).min(min, message).max(max, message);
const oneOf = (values, message) => z.enum(values, message);

const userRole = oneOf(['user', 'admin'], 'Role must be user or admin');
const shareRole = oneOf(['viewer', 'admin'], 'Role must be admin or viewer');

const password = z.string('Password is required')
  .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`)
  .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, `Password can be at most ${MAX_PASSWORD_BYTES} characters`);

// Accepts "example.com" and turns it into a full http(s) address.
const siteUrl = z.string('A valid URL is required').trim().transform((value, ctx) => {
  const fail = (message) => {
    ctx.addIssue({ code: 'custom', message });
    return z.NEVER;
  };
  const scheme = /^([a-z][a-z0-9+.-]*):\/\//i.exec(value)?.[1].toLowerCase();
  if (scheme && !['http', 'https'].includes(scheme)) return fail('The URL must start with http:// or https://');

  const address = scheme ? value : `https://${value}`;
  if (!value || !URL.canParse(address)) return fail('A valid URL is required');
  const url = new URL(address);
  if (url.href.length > 2048) return fail('The URL can be at most 2048 characters');
  if (isObviouslyPrivateHost(url.hostname)) return fail('The URL must be a public website, not a local or internal address');
  return url.href;
});

const INTERVAL_MESSAGE = 'Interval must be an integer between 1 and 1440 minutes';
const THRESHOLD_MESSAGE = 'Alert threshold must be a whole number from 1 to 10';

const LANGUAGES = ['nl', 'en'];
const language = oneOf(LANGUAGES, 'Language must be nl or en');

// Accepts addresses separated by commas or semicolons.
const emailList = (label) => optionalText(label, 2000).transform((value, ctx) => {
  if (!value) return value;
  const addresses = [...new Set(value.split(/[,;]/).map((part) => part.trim()).filter(Boolean))];
  const invalid = addresses.find((address) => !isValidEmail(address));
  if (invalid) {
    ctx.addIssue({ code: 'custom', message: `${label}: "${invalid}" is not a valid email address` });
    return z.NEVER;
  }
  return addresses.join(', ') || null;
});

const clientDetails = {
  website: optionalText('Website or company'),
  cc: emailList('CC'),
  notes: optionalText('Notes', 5000),
};
export const newClientSchema = z.object({
  name: text('Client name'),
  email: email('Client email'),
  language: language.default('nl'),
  ...clientDetails,
});
export const clientChangesSchema = z.object({
  name: text('Client name').optional(),
  email: email('Client email').optional(),
  language: language.optional(),
  ...clientDetails,
});

export const monthSchema = z.string('Choose a month').regex(/^20\d\d-(0[1-9]|1[0-2])$/, 'Choose a month');

const HOURS_MESSAGE = 'Time spent must be a number from 0 to 1000';
export const updateContentSchema = z.object({
  greetingName: text('Greeting name'),
  language,
  month: monthSchema,
  visitors: text('Visitors', 50),
  sslExpiry: text('SSL expiry date', 50),
  changes: text('Changes this month', 2000),
  recommendation: text('Recommendation', 2000),
  hours: z.coerce.number(HOURS_MESSAGE).min(0, HOURS_MESSAGE).max(1000, HOURS_MESSAGE),
  securityOk: z.boolean(),
  securityNote: optionalText('Security note'),
  backupOk: z.boolean(),
  backupNote: optionalText('Backup note'),
  updatesOk: z.boolean(),
  updatesNote: optionalText('Updates note'),
  // Left out of the email when empty.
  uptime: optionalText('Uptime', 50),
  outages: optionalText('Outages', 100),
});
export const sendUpdateSchema = updateContentSchema.extend({
  to: email('To'),
  cc: emailList('CC'),
  // Confirms a second update for the same month.
  sendAgain: z.boolean().default(false),
});
// Shows what is still missing as "...", so the preview works while typing.
const draftText = z.string().max(5000).transform((value) => value.trim() || '...');
export const previewUpdateSchema = updateContentSchema.extend({
  greetingName: draftText,
  visitors: draftText,
  sslExpiry: draftText,
  changes: draftText,
  recommendation: draftText,
  hours: z.coerce.number().catch(0),
  hasAttachments: z.boolean(),
});

const CHOOSE_CLIENT = 'Choose a client or add a new one';
const clientId = wholeNumber(CHOOSE_CLIENT, 1, 2 ** 31 - 1);

export const loginSchema = z.object({
  email: text('Email'),
  password: z.string('Password is required').min(1, 'Password is required').max(1000, 'Password is too long'),
});
export const firstAdminSchema = z.object({ email: email(), password, name: text('Name') });
export const newUserSchema = firstAdminSchema.extend({ role: userRole.default('user') });
export const userRoleSchema = z.object({ role: userRole });

export const newMonitorSchema = z.object({
  url: siteUrl,
  name: optionalText('Name'),
  intervalMinutes: wholeNumber(INTERVAL_MESSAGE, 1, 1440).default(5),
  alertThreshold: wholeNumber(THRESHOLD_MESSAGE, 1, 10).optional(),
  // An existing client, or the details of a new one.
  clientId: clientId.optional(),
  client: newClientSchema.optional(),
}).refine((values) => Boolean(values.clientId) !== Boolean(values.client), CHOOSE_CLIENT);
export const monitorChangesSchema = z.object({
  url: siteUrl.optional(),
  name: optionalText('Name'),
  intervalMinutes: wholeNumber(INTERVAL_MESSAGE, 1, 1440).optional(),
  alertThreshold: wholeNumber(THRESHOLD_MESSAGE, 1, 10).optional(),
  // null leaves the monitor without a client.
  clientId: clientId.nullable().optional(),
  client: newClientSchema.optional(),
}).refine((values) => values.clientId === undefined || !values.client, CHOOSE_CLIENT);

const NO_RECIPIENTS = 'At least one valid user must be selected';
export const alertRecipientsSchema = z.object({
  userIds: z.array(wholeNumber(NO_RECIPIENTS, 1, 2 ** 31 - 1), NO_RECIPIENTS)
    .min(1, NO_RECIPIENTS)
    .max(100, 'Select at most 100 users'),
});

export const newShareSchema = z.object({ email: text('Email'), role: shareRole.default('viewer') });
export const shareRoleSchema = z.object({ role: shareRole });

export const emailSettingsSchema = z.object({
  smtpHost: optionalText('SMTP host'),
  smtpPort: wholeNumber('SMTP port must be a number from 1 to 65535', 1, 65535).optional(),
  smtpUser: optionalText('SMTP username'),
  // Encrypted, this still has to fit the 255 characters of its column.
  smtpPassword: z.string('SMTP password must be text')
    .refine((value) => Buffer.byteLength(value) <= 128, 'SMTP password can be at most 128 characters')
    .optional(),
  smtpFrom: optionalEmail('From email'),
  fromName: optionalText('From name'),
  replyTo: optionalEmail('Reply-To'),
  smtpSecure: z.boolean('TLS/SSL must be on or off').optional(),
  notificationsEnabled: z.boolean('Notifications must be on or off').optional(),
});
export const testEmailSchema = z.object({ to: optionalEmail('Test recipient') });
