import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const MIN_SECRET_LENGTH = 32;
const GENERATE_HINT = `Generate one with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`;

export const isProduction = (env = process.env) => env.NODE_ENV === 'production';

// Lists what is wrong with the security settings. Any problem stops the startup.
export function findEnvironmentProblems(env = process.env) {
  const problems = [];
  if ((env.JWT_SECRET || '').length < MIN_SECRET_LENGTH) {
    problems.push(`JWT_SECRET must be set to at least ${MIN_SECRET_LENGTH} characters. ${GENERATE_HINT}`);
  }
  if (env.ENCRYPTION_KEY && env.ENCRYPTION_KEY.length < MIN_SECRET_LENGTH) {
    problems.push(`ENCRYPTION_KEY must be at least ${MIN_SECRET_LENGTH} characters. ${GENERATE_HINT}`);
  }
  if (isProduction(env) && !env.CRON_SECRET) {
    problems.push('CRON_SECRET must be set in production.');
  }
  return problems;
}

// Websites that may call this API from the browser. The live frontend is on the
// same address as the API, so it does not depend on this.
export function getAllowedOrigins(env = process.env) {
  return (env.CORS_ORIGINS || env.APP_URL || 'http://localhost:3002')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}
