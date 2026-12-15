import net from 'node:net';
import tls from 'node:tls';
import { isObviouslyPrivateHost, lookupPublic } from '../utils/publicAddress.js';

const TIMEOUT_MS = 8000;

// Reads until when the certificate of a website is valid. Returns null when the
// site cannot be reached or has no certificate.
export function getCertificateExpiry(siteUrl) {
  const { protocol, hostname, port } = new URL(siteUrl);
  if (isObviouslyPrivateHost(hostname)) return Promise.resolve(null);
  const host = hostname.replace(/^\[|\]$/g, '');

  return new Promise((resolve) => {
    const socket = tls.connect({
      host,
      port: protocol === 'https:' && port ? Number(port) : 443,
      servername: net.isIP(host) ? undefined : host,
      lookup: lookupPublic,
      // An expired certificate must be readable too. Nothing is sent to the site.
      rejectUnauthorized: false,
    });
    const finish = (expiry) => {
      clearTimeout(timer);
      socket.destroy();
      resolve(expiry);
    };
    const timer = setTimeout(() => finish(null), TIMEOUT_MS);
    socket.on('error', () => finish(null));
    socket.on('secureConnect', () => {
      const expiry = new Date(socket.getPeerCertificate().valid_to);
      finish(Number.isNaN(expiry.getTime()) ? null : expiry);
    });
  });
}

// The certificate that expires first, as { host, expiresAt }, or null.
export async function findFirstExpiringCertificate(siteUrls) {
  const certificates = await Promise.all(siteUrls.map(async (url) => ({
    host: new URL(url).hostname,
    expiresAt: await getCertificateExpiry(url),
  })));
  const [first] = certificates
    .filter(({ expiresAt }) => expiresAt)
    .sort((a, b) => a.expiresAt - b.expiresAt);
  return first || null;
}
