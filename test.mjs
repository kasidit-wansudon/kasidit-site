import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from './main.js';

const env = { ASSETS: { fetch: async () => new Response('page') } };
const get = async (ua, path = '/') => {
  const headers = ua ? { 'User-Agent': ua } : {};
  const res = await worker.fetch(new Request(`https://kasi.kasion.dev${path}`, { headers }), env);
  return (await res.text()).startsWith('#!/usr/bin/env sh') ? 'script' : 'page';
};

const CLI = [
  'curl/8.7.1',
  'Wget/1.21.4',
  'Wget2/2.1.0',
  'Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.19041.1',
  'Mozilla/5.0 (Macintosh; Darwin 23.0.0) PowerShell/7.4.0',
  'HTTPie/3.2.2',
  'xh/0.22.0',
  'fetch libfetch/2.0',
];
const PAGE = [
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  'Twitterbot/1.0',
  'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  'facebookexternalhit/1.1;line-poker/1.0',
  'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
  'Discordbot/2.0; +https://discordapp.com',
  'LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)',
  'TelegramBot (like TwitterBot)',
  'WhatsApp/2.23.20.0',
  '',
];

test('command line clients get the script', async () => {
  for (const ua of CLI) assert.equal(await get(ua), 'script', ua);
});

test('everything else gets the page', async () => {
  for (const ua of PAGE) assert.equal(await get(ua), 'page', ua || '(no User-Agent)');
});

test('other paths are never the script', async () => {
  assert.equal(await get('curl/8.7.1', '/assets/og.png'), 'page');
});

test('http leads to https, but not for the script', async () => {
  const ask = (ua) => worker.fetch(new Request('http://kasi.kasion.dev/?a=1', { headers: { 'User-Agent': ua } }), env);
  const res = await ask(PAGE[0]);
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('Location'), 'https://kasi.kasion.dev/?a=1');
  assert.equal((await ask('curl/8.7.1')).status, 200);
});

test('the page has safety headers and keeps its status', async () => {
  const missing = { ASSETS: { fetch: async () => new Response('gone', { status: 404 }) } };
  const res = await worker.fetch(new Request('https://kasi.kasion.dev/nope'), missing);
  assert.equal(res.status, 404);
  assert.match(res.headers.get('Content-Security-Policy'), /default-src 'self'/);
  assert.match(res.headers.get('Content-Security-Policy'), /script-src 'self' https:\/\/static\.cloudflareinsights\.com;/);
  assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff');
});

test('only built files are kept by the browser for long', async () => {
  const cache = async (path) => (await worker.fetch(new Request(`https://kasi.kasion.dev${path}`), env)).headers.get('Cache-Control') || '';
  assert.match(await cache('/assets/index-DFL86Ca4.js'), /immutable/);
  assert.equal(await cache('/assets/og.png'), '');
  assert.equal(await cache('/'), '');
});

test('version and command count are the same everywhere on the page', () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
  const version = read('web/src/data/site.ts').match(/VERSION = '(v[\d.]+)'/)[1];
  const html = read('web/index.html');
  const { commands } = JSON.parse(read('web/public/data/catalog.json'));
  assert.ok(html.includes(`(${version})`), 'title in web/index.html');
  assert.ok(html.includes(`${commands.length} commands`), 'description in web/index.html');
  assert.ok(read('web/public/assets/og.svg').includes(version), 'og.svg (then render og.png again)');
});
