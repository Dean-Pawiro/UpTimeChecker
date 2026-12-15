import {
  createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual,
} from 'node:crypto';

const PREFIX = 'enc:v1:';
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

const sha256 = (value) => createHash('sha256').update(value).digest();

// Takes equally long wherever the values differ.
export function secretsMatch(given, expected) {
  return timingSafeEqual(sha256(String(given ?? '')), sha256(String(expected ?? '')));
}

export const canEncrypt = () => Boolean(process.env.ENCRYPTION_KEY);
export const isEncrypted = (value) => String(value ?? '').startsWith(PREFIX);

// Without an ENCRYPTION_KEY the value is returned as it is.
export function encryptSecret(value) {
  if (!value || !canEncrypt()) return value;
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv('aes-256-gcm', sha256(process.env.ENCRYPTION_KEY), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return PREFIX + Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64');
}

export function decryptSecret(value) {
  if (!isEncrypted(value)) return value;
  try {
    const data = Buffer.from(value.slice(PREFIX.length), 'base64');
    const decipher = createDecipheriv(
      'aes-256-gcm',
      sha256(process.env.ENCRYPTION_KEY),
      data.subarray(0, IV_LENGTH),
      { authTagLength: TAG_LENGTH },
    );
    decipher.setAuthTag(data.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH));
    return Buffer.concat([decipher.update(data.subarray(IV_LENGTH + TAG_LENGTH)), decipher.final()]).toString('utf8');
  } catch (_err) {
    throw new Error('The saved SMTP password cannot be read, because ENCRYPTION_KEY is missing or has changed. Enter the password again in Settings.');
  }
}
