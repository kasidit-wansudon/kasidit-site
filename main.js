/**
 * Cloudflare Worker: kasi.kasion.dev
 *
 * Smart routing:
 * - curl, wget, PowerShell, fetch tools → shell script installer
 * - everyone else (browsers, link preview bots, crawlers) → the page
 */

import installScript from './install-script.js';

const HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    // Cloudflare adds its visitor counter to the page.
    "script-src 'self' https://static.cloudflareinsights.com",
    "connect-src 'self' https://cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000',
};

export default {
  async fetch(request, env) {
    const userAgent = request.headers.get('User-Agent') || '';
    const url = new URL(request.url);
    const path = url.pathname;
    // Root only. Name the command line clients: anything unknown gets the page,
    // so link previews work. PowerShell sends a Mozilla UA, hence the second test.
    const isCli = /^(curl|wget2?|httpie|xh|fetch|libfetch)\b|PowerShell\//i.test(userAgent);
    const isCurl = path === '/' && isCli;

    if (isCurl) {
      // Terminal: return shell script (imported from ./install.sh)
      return new Response(installScript, {
        status: 200,
        headers: {
          'Content-Type': 'application/x-sh; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    }
    // Not for the script: `curl kasi.kasion.dev | sh` does not follow redirects. Not for a local `wrangler dev`.
    if (url.protocol === 'http:' && url.hostname === 'kasi.kasion.dev') {
      url.protocol = 'https:';
      return Response.redirect(url.href, 301);
    }

    const page = await env.ASSETS.fetch(request);
    const response = new Response(page.body, page);
    for (const [name, value] of Object.entries(HEADERS)) response.headers.set(name, value);
    // The names of built files change with their content.
    if (page.ok && /^\/assets\/index-[\w-]+\.(js|css)$/.test(path)) response.headers.set('Cache-Control', 'public, max-age=31536000, immutable');
    return response;
  },
};
