import { Agent, buildConnector, fetch } from 'undici';
import { guardConnector, lookupPublic } from '../utils/publicAddress.js';
import { VERSION } from '../utils/version.js';

const REQUEST_TIMEOUT_MS = 15000;
const RETRY_DELAYS_MS = [2000, 5000];

// The server answered but refuses automated visitors (login wall, bot protection,
// rate limit). The site itself is running, so this is not an outage.
const REACHABLE_STATUSES = new Set([401, 403, 429]);

// Users choose these addresses, so they must not reach the server's own network.
const publicOnly = new Agent({ connect: guardConnector(buildConnector({ lookup: lookupPublic })) });

const REQUEST_HEADERS = {
  'User-Agent': `Mozilla/5.0 (compatible; UpTimeChecker/${VERSION})`,
  Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
};

const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

function describeError(err) {
  if (err?.name === 'AbortError') return 'Request timeout';
  const message = err?.message || 'Request failed';
  // fetch reports every network problem as "fetch failed"; the cause says which one.
  const cause = err?.cause?.code || err?.cause?.message;
  return cause ? `${message} (${cause})` : message;
}

async function requestOnce(url, fetchImpl) {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, {
      method: 'GET',
      redirect: 'follow',
      headers: REQUEST_HEADERS,
      signal: controller.signal,
      dispatcher: publicOnly,
    });
    const responseTimeMs = Date.now() - startedAt;
    res.body?.cancel().catch(() => {});

    if (res.ok) {
      return { status: 'UP', responseTimeMs, error: null };
    }
    const httpStatus = `HTTP ${res.status} ${res.statusText}`.trim();
    if (REACHABLE_STATUSES.has(res.status)) {
      return { status: 'UP', responseTimeMs, error: `${httpStatus} (site is reachable but blocks automated checks)` };
    }
    return { status: 'DOWN', responseTimeMs: null, error: httpStatus };
  } catch (err) {
    return { status: 'DOWN', responseTimeMs: null, error: describeError(err) };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function checkSite(url, { fetchImpl = fetch, sleep = wait } = {}) {
  let result = await requestOnce(url, fetchImpl);
  for (const delayMs of RETRY_DELAYS_MS) {
    if (result.status === 'UP') break;
    await sleep(delayMs);
    result = await requestOnce(url, fetchImpl);
  }
  return result;
}
