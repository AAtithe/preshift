// Vercel entry point. scripts/build-vercel.mjs bundles this file into a single
// CommonJS serverless function, so __dirname is the function's own directory.
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { buildApp } from './app';
import { loadApiKeys } from './auth';

// The hosted app is behind sign-in: people reach the API with their session cookie, and
// integrations with keys from PRESHIFT_API_KEYS. People, the session key and the Claude key all
// live in the database and are managed in the app. There is no public fallback key.
// Started as the function loads, so a warm instance answers at once. Fastify's start-up timer is off
// (pluginTimeout 0): Vercel can pause an instance part-way through start-up, and on waking that timer
// would fire at once and fail a start that was never slow.
const start = async () => {
  const { app } = await buildApp({
    apiKeys: loadApiKeys({ ...process.env, NODE_ENV: 'production' }),
    docsBaseDir: path.join(__dirname, 'static'),
    loginPage: path.join(__dirname, 'login.html'),
    demoPage: path.join(__dirname, 'demo.html'),
    appDir: path.join(__dirname, 'app'),
    staffDir: path.join(__dirname, 'staff'),
    kioskDir: path.join(__dirname, 'kiosk'),
    pluginTimeout: 0,
  });
  await app.ready();
  return app;
};

let ready: ReturnType<typeof start> | null = start();
// A start that fails is not kept: the next request starts again, rather than every request on this
// instance failing until Vercel retires it.
ready.catch(() => {});

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  let app;
  try {
    app = await (ready ??= start());
  } catch (err) {
    ready = null;
    console.error('Start-up failed; the next request tries again', err);
    res.statusCode = 503;
    res.setHeader('retry-after', '1');
    res.setHeader('content-type', 'text/plain; charset=utf-8');
    res.end('Starting up. Please try again in a moment.');
    return;
  }
  // Routes rewrite the API, sign-in, app and assistant paths to this function with the original
  // path in __p. Put it back so Fastify routes on the path the client asked for.
  const url = new URL(req.url ?? '/', 'http://localhost');
  const original = url.searchParams.get('__p');
  if (original) {
    url.searchParams.delete('__p');
    req.url = original + url.search;
  }
  app.server.emit('request', req, res);
}
