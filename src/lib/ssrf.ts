/**
 * SSRF (Server-Side Request Forgery) guards.
 *
 * RepoReader forwards prompts to AI providers whose base URL can be supplied by
 * the client (via the `x-ai-base-url` header / custom provider). Without a check,
 * a malicious caller could point the server at internal services, cloud metadata
 * endpoints (169.254.169.254), or loopback addresses. These helpers block that.
 */
import dns from 'node:dns';
import net from 'node:net';

/**
 * Returns true if the given IP address is private / non-routable / internal.
 * Handles IPv4, IPv6, and IPv4-mapped IPv6.
 *
 * @param allowLoopback when true, loopback addresses (127.0.0.0/8, ::1) are
 *        treated as public. Used only for explicitly local providers (Ollama /
 *        LM Studio) which legitimately run on the user's own machine.
 */
export function isPrivateIp(ip: string, allowLoopback = false): boolean {
  // IPv4
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 127) {
      return !allowLoopback; // loopback — allowed only for local providers
    }
    if (a === 0) return true; // "this" network
    if (a === 10) return true; // RFC 1918 private
    if (a === 169 && b === 254) return true; // link-local (incl. cloud metadata)
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC 1918 private
    if (a === 192 && b === 168) return true; // RFC 1918 private
    if (a >= 224) return true; // multicast / reserved / broadcast
    return false;
  }

  // IPv6
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') {
      return !allowLoopback; // loopback / unspecified
    }
    if (lower.startsWith('fe80')) return true; // link-local
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // unique-local
    if (lower.startsWith('::ffff:')) {
      // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1)
      return isPrivateIp(lower.substring(7), allowLoopback);
    }
    return false;
  }

  // Unknown address family — fail safe (treat as unsafe).
  return true;
}

/**
 * Validates an outbound URL before the server fetches it.
 * Rejects (throws) unsafe URLs; resolves with the parsed URL on success.
 *
 * Checks:
 *  - must be a valid URL
 *  - scheme must be http: or https: (blocks file:, gopher:, etc.)
 *  - hostname must resolve to a public IP (no loopback / private / link-local)
 *
 * @param allowLoopback permit loopback targets (only for local providers).
 */
export async function assertSafeUrl(
  rawUrl: string,
  opts: { allowLoopback?: boolean } = {},
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`Invalid URL: ${rawUrl}`);
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Blocked non-http(s) scheme: ${parsed.protocol}`);
  }

  const hostname = parsed.hostname;
  if (!hostname) {
    throw new Error('URL is missing a hostname');
  }

  // Resolve all A/AAAA records and reject if any are internal.
  const addresses = await dns.promises.lookup(hostname, { all: true });
  if (!addresses || addresses.length === 0) {
    throw new Error(`Could not resolve hostname: ${hostname}`);
  }
  for (const { address } of addresses) {
    if (isPrivateIp(address, opts.allowLoopback)) {
      throw new Error(`Blocked request to internal address: ${hostname} (${address})`);
    }
  }

  return parsed;
}
