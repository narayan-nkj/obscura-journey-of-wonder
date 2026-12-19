import { ORIGIN } from './_shared.mjs';

export default async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://local');
    const r = await fetch(`${ORIGIN}/api/optimized-image${url.search}`, {
      signal: AbortSignal.timeout(45000),
    });
    res.statusCode = r.status;
    res.setHeader('Content-Type', r.headers.get('content-type') || 'image/webp');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.end(Buffer.from(await r.arrayBuffer()));
  } catch (err) {
    console.error(err.message);
    res.statusCode = 502;
    return res.end('Image temporarily unavailable.');
  }
}
