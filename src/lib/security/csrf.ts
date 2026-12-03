/**
 * Verifies that state-changing requests originate from the same host/origin.
 */
export function verifyCsrfOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;

  if (!origin) {
    // Allow non-browser server-to-server calls only if explicitly no origin?
    // For browser state-changing requests, Origin is always sent.
    return false;
  }

  try {
    const originHost = new URL(origin).host;
    if (host && originHost === host) {
      return true;
    }
    if (appUrl && originHost === new URL(appUrl).host) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
