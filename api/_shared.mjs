import path from 'node:path';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';

export const ROOT = process.cwd();
export const ORIGIN = 'https://d3m0q7z5oju837.cloudfront.net';

export async function readRawBody(req) {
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

export async function handleContentQuery(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    return res.end('Method not allowed');
  }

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
    console.error(err.message);
    res.statusCode = 502;
    return res.end('Content temporarily unavailable.');
  }
}
