/**
 * Cloudflare Worker: kasi.kasion.dev
 *
 * Smart routing:
 * - curl, wget, PowerShell, fetch tools → shell script installer
 * - everyone else (browsers, link preview bots, crawlers) → the page
 */

import installScript from './install-script.js';

export default {
  async fetch(request, env) {
    const userAgent = request.headers.get('User-Agent') || '';
    const path = new URL(request.url).pathname;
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
        },
      });
    }
    return await env.ASSETS.fetch(request);
  },
};
