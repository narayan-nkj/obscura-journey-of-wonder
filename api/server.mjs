import path from 'node:path';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';

const ROOT = process.cwd();
const ORIGIN = 'https://d3m0q7z5oju837.cloudfront.net';

async function readRawBody(req) {
  if (req.body !== undefined) {
    return typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
  }
  let body = '';
  for await (const part of req) {
    body += part;
    if (body.length > 2_000_000) {
      throw Object.assign(new Error('Payload too large'), { status: 413 });
    }
  }
  return body;
}

async function handleContent(req, res) {
  let body;
  try {
    body = await readRawBody(req);
  } catch (err) {
    res.statusCode = err.status || 400;
    return res.end(err.message);
  }

  let input;
  try {
    input = JSON.parse(body);
  } catch {
    res.statusCode = 400;
    return res.end('Invalid JSON');
  }

  if (/\bmutation\b/i.test(input.query || '')) {
    res.statusCode = 403;
    return res.end('This local recreation exposes read-only content queries.');
  }

  const key = createHash('sha256').update(body).digest('hex');
  const cached = path.join(ROOT, 'data', 'responses', `${key}.json`);
  try {
    const data = await fs.readFile(cached, 'utf8');
    res.setHeader('Content-Type', 'application/json');
    return res.end(data);
  } catch {
    // Cache miss — try upstream
  }

  try {
    const upstream = await fetch(`${ORIGIN}/api/content`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
      signal: AbortSignal.timeout(25000),
    });
    if (!upstream.ok) {
      throw new Error(`Content response ${upstream.status}`);
    }
    const text = await upstream.text();
    JSON.parse(text);
    res.setHeader('Content-Type', 'application/json');
    return res.end(text);
  } catch (err) {
    const fallback = /GetGiftFinderPage/.test(input.query || '')
      ? 'gift-finder.json'
      : /GetGlobalSettings/.test(input.query || '')
        ? 'global.json'
        : null;
    if (fallback) {
      const data = await fs.readFile(path.join(ROOT, 'data', fallback), 'utf8');
      res.setHeader('Content-Type', 'application/json');
      return res.end(data);
    }
    throw err;
  }
}

export default async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://local');
    const pathname = decodeURIComponent(url.pathname);

    if (pathname === '/health') {
      res.setHeader('Content-Type', 'application/json');
      return res.end(
        JSON.stringify({
          ok: true,
          application: 'A Journey of Wonder',
          mode: 'hosted frontend with cached public content',
        }),
      );
    }

    if (pathname === '/api/content' && req.method === 'POST') {
      return await handleContent(req, res);
    }

    if (!['GET', 'HEAD'].includes(req.method)) {
      res.statusCode = 405;
      return res.end('Method not allowed');
    }

    if (pathname.startsWith('/api/optimized-image')) {
      const r = await fetch(ORIGIN + url.pathname + url.search, {
        signal: AbortSignal.timeout(45000),
      });
      res.statusCode = r.status;
      res.setHeader('Content-Type', r.headers.get('content-type') || 'image/webp');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.end(Buffer.from(await r.arrayBuffer()));
    }

    if (pathname.startsWith('/static/') || pathname.startsWith('/media/')) {
      const r = await fetch(ORIGIN + pathname, {
        signal: AbortSignal.timeout(90000),
      });
      if (!r.ok) {
        res.statusCode = r.status;
        return res.end(`Upstream ${r.status}`);
      }
      const ct = r.headers.get('content-type');
      if (ct) res.setHeader('Content-Type', ct);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      if (req.method === 'HEAD') return res.end();
      return res.end(Buffer.from(await r.arrayBuffer()));
    }

    res.statusCode = 404;
    return res.end('Not found');
  } catch (err) {
    console.error(err.message);
    if (!res.headersSent) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'text/plain');
    }
    return res.end('An original asset is temporarily unavailable. Please reload.');
  }
}
