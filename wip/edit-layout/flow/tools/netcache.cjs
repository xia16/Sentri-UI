// NETCACHE=<folder>: what the page loads from the internet (its fonts, the 3D library) is kept there after the first time, so that a slow connection does not stop fifty test runs. Without NETCACHE nothing changes.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
exports.keep = async (page) => {
  const dir = process.env.NETCACHE; if (!dir) return; fs.mkdirSync(dir, { recursive: true });
  await page.route((u) => /^https?:$/.test(u.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(u.hostname), async (route) => {
    const q = route.request(); if (q.method() !== 'GET') return route.continue(); const f = path.join(dir, crypto.createHash('sha1').update(q.url()).digest('hex')), read = () => { try { const h = JSON.parse(fs.readFileSync(f + '.json', 'utf8')); return { status: 200, headers: h.headers, body: fs.readFileSync(f) }; } catch (e) { return null; } };
    const had = read(); if (had) return route.fulfill(had).catch(() => 0);
    try { const r = await route.fetch({ timeout: 60000 }), b = await r.body(), t = r.headers()['content-type'] || 'application/octet-stream', headers = { 'content-type': t, 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=86400' }; if (r.status() === 200) { const n = f + '.' + process.pid; fs.writeFileSync(n, b); fs.renameSync(n, f); fs.writeFileSync(n, JSON.stringify({ url: q.url(), headers })); fs.renameSync(n, f + '.json'); } await route.fulfill({ status: r.status(), headers, body: b }); } catch (e) { await route.abort().catch(() => 0); }
  });
};
