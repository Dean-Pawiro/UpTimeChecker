import dns from 'node:dns';
import net from 'node:net';
import { isProduction } from '../config/environment.js';

const blocked = new net.BlockList();
[
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['224.0.0.0', 4], ['240.0.0.0', 4],
].forEach(([address, prefix]) => blocked.addSubnet(address, prefix, 'ipv4'));
[
  ['::', 127], ['64:ff9b::', 96], ['64:ff9b:1::', 48], ['2002::', 16], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8],
].forEach(([address, prefix]) => blocked.addSubnet(address, prefix, 'ipv6'));

// Lets you monitor a local test site during development. Never works in production.
const privateAllowed = () => process.env.ALLOW_PRIVATE_ADDRESSES === 'true' && !isProduction();

export function isPublicAddress(address) {
  return privateAllowed() || !blocked.check(address, net.isIPv6(address) ? 'ipv6' : 'ipv4');
}

const stripBrackets = (hostname) => hostname.replace(/^\[|\]$/g, '');

// Only spots what can be seen from the name itself; lookupPublic does the rest.
export function isObviouslyPrivateHost(hostname) {
  const host = stripBrackets(hostname).toLowerCase().replace(/\.$/, '');
  if (net.isIP(host)) return !isPublicAddress(host);
  return (host === 'localhost' || host.endsWith('.localhost')) && !privateAllowed();
}

const notPublicError = () => new Error('the address is not public');

// A replacement for dns.lookup that only returns public addresses. The connection
// uses exactly these, so a name cannot change its answer after the check.
export function lookupPublic(hostname, options, callback, lookup = dns.lookup) {
  lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error);
    const allowed = addresses.filter(({ address }) => isPublicAddress(address));
    if (allowed.length === 0) return callback(notPublicError());
    if (options.all) return callback(null, allowed);
    return callback(null, allowed[0].address, allowed[0].family);
  });
}

// For an undici Agent. Runs for every connection, so also after a redirect.
export function guardConnector(connect) {
  return (options, callback) => {
    if (isObviouslyPrivateHost(options.hostname)) {
      callback(notPublicError(), null);
      return;
    }
    connect(options, callback);
  };
}
