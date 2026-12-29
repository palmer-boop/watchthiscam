// Local server for the preview folder: node serve.js [port]
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const root = path.resolve(process.env.WTC_DIST || path.join(__dirname, 'dist'));
const port = process.argv[2] || process.env.PORT || 5195;
const types = {
  // No charset here: cam pages are Latin-1 and blog pages UTF-8, each page's own meta tag decides.
  '.html': 'text/html', '.php': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.xml': 'application/xml', '.txt': 'text/plain', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2',
};
const clean = s => s.replace(/[<>:"|?*\\]/g, '_').slice(0, 120);

// Same naming the downloader used: pages with a query were saved as name@query.ext
function candidates(p, query) {
  const file = p.endsWith('/') ? p + 'index.html' : p;
  const out = [];
  if (query) {
    const ext = path.extname(file);
    out.push(file.slice(0, file.length - ext.length) + '@' + clean(query) + (ext || '.html'));
  }
  out.push(file);
  if (!path.extname(file)) { out.push(file + '.html'); out.push(file + '/index.html'); }   // clean addresses, as on the live site
  return out;
}

http.createServer((req, res) => {
  const [rawPath, query] = req.url.split('?');
  let p;
  try { p = decodeURIComponent(rawPath); } catch { p = rawPath; }
  // The newest picture of a camera without a fixed address. On the live site functions/pic/[id].js does this; here every page asks this server.
  const pic = /^\/pic\/([a-z]+-\w+)$/.exec(p), none = () => { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('No picture right now'); };
  if (pic) return void import('./fn-lib/pic.js').then(m => m.newest(pic[1])).then(x => { if (!x) return none(); res.writeHead(302, { Location: x.u, 'Cache-Control': 'no-cache' }); res.end(); }).catch(none);
  // The official waiting times at the border, as functions/api/border.js gives them on the live site.
  if (p === '/api/border') return void Promise.all([import('./fn-lib/waits.js'), import('./fn-data/borders.js')]).then(([m, w]) => m.waits(w.default)).catch(() => ({ us: {}, ca: {} })).then(x => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(x)); });
  // The small data of one cam, as functions/wc/[id].js gives it on the live site.
  const wc = /^\/wc\/([a-z0-9-]{1,90})\.json$/.exec(p);
  if (wc) { let x = null; try { const all = JSON.parse(JSON.parse(fs.readFileSync(path.join(__dirname, 'fn-data', 'wc.js'), 'utf8').slice(15).replace(/;\s*$/, ''))); x = Object.hasOwn(all, wc[1]) ? all[wc[1]] : null; } catch (e) {} res.writeHead(x ? 200 : 404, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); return res.end(JSON.stringify(x)); }
  for (const c of candidates(p, query)) {
    const file = path.join(root, c);
    if (!file.startsWith(root)) break;
    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      if (!path.extname(p) && !p.endsWith('/') && c.endsWith('/index.html')) { res.writeHead(301, { Location: p + '/' }); return res.end(); }
      const ext = path.extname(file).toLowerCase(), head = { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' };
      // Packed for the way, as on the live site, so that speed tests tell the truth.
      if (/^\.(html|js|json)$/.test(ext)) { const b = fs.readFileSync(file); if (b.includes('https://www.watchthiscam.com/pic/')) { res.writeHead(200, head); return res.end(Buffer.from(b.toString('latin1').replaceAll('https://www.watchthiscam.com/pic/', '/pic/'), 'latin1')); } }
      if (/^\.(html|js|css|json|svg|xml|txt)$/.test(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) { res.writeHead(200, { ...head, 'Content-Encoding': 'gzip' }); return fs.createReadStream(file).pipe(zlib.createGzip()).pipe(res); }
      res.writeHead(200, head);
      return fs.createReadStream(file).pipe(res);
    }
  }
  res.writeHead(404, { 'Content-Type': 'text/html' });
  res.end('<p style="font-family:Arial">This page was not saved by the Wayback Machine. <a href="/start.html">Back to the start page</a></p>');
}).listen(port, () => console.log(`Serving ${root} on http://localhost:${port}`));
