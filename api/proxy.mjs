import { ORIGIN } from './_shared.mjs';

export default async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://local');
    const prefix = url.searchParams.get('prefix') || '';
    const assetPath = url.searchParams.get('path') || '';
    if (!['static', 'media'].includes(prefix) || !assetPath) {
      res.statusCode = 404;
      return res.end('Not found');
    }

    const r = await fetch(`${ORIGIN}/${prefix}/${assetPath}`, {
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
  } catch (err) {
    console.error(err.message);
    res.statusCode = 502;
    return res.end('Asset temporarily unavailable.');
  }
}
