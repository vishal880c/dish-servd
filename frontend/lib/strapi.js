const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337";
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN;

/**
 * Checks whether a reachable, configured Strapi backend is available.
 * In cloud runtimes (Vercel/Netlify), skips localhost URLs immediately so requests never stall.
 */
export function isStrapiEnabled() {
  if (!STRAPI_API_TOKEN || STRAPI_API_TOKEN === "your-strapi-api-token-here") {
    return false;
  }

  const isCloud = Boolean(process.env.VERCEL || process.env.NETLIFY);
  const isLocalUrl =
    STRAPI_URL.includes("localhost") || STRAPI_URL.includes("127.0.0.1");

  if (isCloud && isLocalUrl) {
    return false;
  }

  return true;
}

/**
 * Performs a bounded-timeout fetch against the configured Strapi instance.
 */
export async function strapiFetch(path, options = {}, timeoutMs = 2500) {
  const headers = {
    Authorization: `Bearer ${STRAPI_API_TOKEN}`,
    ...(options.headers || {}),
  };

  return fetch(`${STRAPI_URL}${path}`, {
    ...options,
    headers,
    signal: options.signal || AbortSignal.timeout(timeoutMs),
  });
}

export { STRAPI_URL, STRAPI_API_TOKEN };
