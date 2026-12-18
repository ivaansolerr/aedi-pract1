// Test-only host for exercising a Service Worker update against two generated builds.
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';

import { build } from 'vite';

const directory = await mkdtemp(join(tmpdir(), 'aedi-pwa-'));
const versions = [join(directory, 'first'), join(directory, 'second')];
const original = process.env.PWA_TEST_API_URL;
let active = versions[0];

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};

try {
  for (const [index, outDir] of versions.entries()) {
    // The trailing slash changes the built JS while preserving the same API.
    process.env.VITE_API_BASE_URL = index === 0 ? original : original + '/';
    await build({ mode: 'pwa-test', build: { outDir, emptyOutDir: true } });
  }
} catch (error) {
  await rm(directory, { recursive: true, force: true });
  throw error;
}

const site = new URL(process.env.PWA_URL);
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, site).pathname;
  if (req.method === 'POST' && pathname === '/_test/release-2') {
    active = versions[1];
    res.writeHead(204).end();
    return;
  }
  if (req.method === 'POST' && pathname === '/_test/release-1') {
    active = versions[0];
    res.writeHead(204).end();
    return;
  }
  const route = extname(pathname) ? pathname : '/index.html';
  const file = resolve(active, '.' + route);
  if (!file.startsWith(active + sep)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, {
      'Content-Type': types[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-cache',
    }).end(data);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(site.port, site.hostname);
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(async () => {
      await rm(directory, { recursive: true, force: true });
    });
    server.closeAllConnections();
  });
}
