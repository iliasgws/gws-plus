import net from 'node:net';
import ipaddr from 'ipaddr.js';

export const DEFAULT_BOTI_BASE_URL = 'https://boti.education/p/greenwood/botiapi/';

/** Loopback, RFC1918/ULA private LAN, and local-only host names. */
export function isPrivateLanHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') ||
      host.endsWith('.lan') || host.endsWith('.internal') || host.endsWith('.home.arpa')) {
    return true;
  }
  const family = net.isIP(host);
  if (family === 4) {
    try {
      const range = (ipaddr.parse(host) as ipaddr.IPv4).range();
      return range === 'private' || range === 'loopback' || range === 'linkLocal';
    } catch { return false; }
  }
  if (family === 6) {
    try {
      const parsed = ipaddr.parse(host) as ipaddr.IPv6;
      if (parsed.isIPv4MappedAddress()) return isPrivateLanHost(parsed.toIPv4Address().toString());
      const range = parsed.range();
      return range === 'uniqueLocal' || range === 'loopback';
    } catch { return false; }
  }
  return false;
}

/**
 * Validates the school API base URL. HTTPS is the production default. Plain
 * HTTP requires both the explicit BOTI_ALLOW_INSECURE_HTTP=true opt-in and a
 * private-LAN, loopback, or local-only host.
 */
export function validateSchoolBaseUrl(raw: string | undefined, env: NodeJS.ProcessEnv = process.env): URL {
  const value = (raw ?? DEFAULT_BOTI_BASE_URL).trim();
  let url: URL;
  try { url = new URL(value); } catch { throw new Error('BOTI_BASE_URL is not a valid URL'); }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error('BOTI_BASE_URL must not include credentials, query, or fragment');
  }
  if (url.protocol === 'https:') {
    // Default and production-safe path.
  } else if (url.protocol === 'http:') {
    if (env.BOTI_ALLOW_INSECURE_HTTP !== 'true') {
      throw new Error('BOTI_BASE_URL must use HTTPS (set BOTI_ALLOW_INSECURE_HTTP=true only for a private-LAN or development school server)');
    }
    if (!isPrivateLanHost(url.hostname)) {
      throw new Error('BOTI_BASE_URL over HTTP is only allowed for a private-LAN, loopback, or local host');
    }
  } else {
    throw new Error('BOTI_BASE_URL must use HTTPS');
  }
  if (!url.hostname) throw new Error('BOTI_BASE_URL must include a host');
  return url;
}

/** Returns the validated base URL with a trailing slash so flat routes append cleanly. */
export function resolveSchoolBaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const url = validateSchoolBaseUrl(env.BOTI_BASE_URL, env);
  if (!url.pathname.endsWith('/')) url.pathname = `${url.pathname}/`;
  return url.toString();
}

/** Builds a Boti-compatible flat endpoint URL under the configured base path. */
export function joinBotiEndpoint(baseUrl: string, route: string): URL {
  return new URL(route, baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`);
}
