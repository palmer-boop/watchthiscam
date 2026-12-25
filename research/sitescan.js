// Our own site scan, for the checks Bing Webmaster's Site Scan and Search Console make. Bing's scan of 30 Nov 2026 stopped
// after one page (the bare address redirects to www), so this reads every built page instead.
//   node build.js && node research/sitescan.js          summary
//   node research/sitescan.js <check name>               list the pages behind one check (first 40)
const fs = require('fs'), path = require('path');
const D = path.join(__dirname, '..', 'dist'), SITE = 'https://www.watchthiscam.com', want = process.argv[2];
const dec = t => String(t || '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const pages = [], FILES = new Set();   // every built file, so that a link is checked against this list and not on the disk (that took a million questions)
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else { const rel = path.relative(D, p).replace(/\\/g, '/'); FILES.add('/' + rel); if (f.name.endsWith('.html')) pages.push(rel); } } })(D);
const sitemap = new Set([...fs.readFileSync(path.join(D, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));
const urlOf = rel => SITE + '/' + (rel === 'index.html' ? '' : rel.endsWith('/index.html') ? rel.slice(0, -10) : rel.slice(0, -5));
const exists = u => { const f = path.posix.normalize(decodeURIComponent(u)); return FILES.has(f) || FILES.has(f + '.html') || FILES.has(f.replace(/\/$/, '') + '/index.html'); };
const redirects = new Set(fs.readFileSync(path.join(D, '_redirects'), 'utf8').split('\n').map(l => l.split(' ')[0]).filter(Boolean));
const issues = {}, add = (k, rel, extra) => (issues[k] = issues[k] || []).push(rel + (extra ? '  [' + extra + ']' : ''));
const titles = {}, descs = {};
let indexable = 0;
(async () => {   // sixteen pages are read side by side, and looked at in order
for (let at = 0; at < pages.length; at += 16) { const part = pages.slice(at, at + 16), texts = await Promise.all(part.map(rel => fs.promises.readFile(path.join(D, rel), 'utf8')));
for (const [i, rel] of part.entries()) {
  const h = texts[i];
  const robots = (h.match(/<meta name="robots" content="([^"]*)/) || [])[1] || '';
  const noindex = /noindex/.test(robots), url = urlOf(rel);
  const title = dec((h.match(/<title>([^<]*)/) || [])[1]), desc = dec((h.match(/name="description" content="([^"]*)/) || [])[1]);
  const canon = (h.match(/<link rel="canonical" href="([^"]*)/) || [])[1] || '';
  const h1 = (h.match(/<h1[\s>]/g) || []).length;
  if (!noindex && canon && canon !== url) { add('page that names another page as the main one (fine if meant)', rel, canon.replace(SITE, '')); }
  else if (!noindex) {
    indexable++;
    if (!title) add('title missing', rel); else { if (title.length > 70) add('title over 70 characters', rel, title.length); if (title.length < 15) add('title under 15 characters', rel, title); (titles[title] = titles[title] || []).push(rel); }
    if (!desc) add('description missing', rel); else { if (desc.length < 120) add('description under 120 characters', rel, desc.length); if (desc.length > 320) add('description over 320 characters', rel, desc.length); (descs[desc] = descs[desc] || []).push(rel); }
    if (h1 === 0) add('no main heading (h1)', rel); if (h1 > 1) add('more than one main heading (h1)', rel, h1);
    if (!canon) add('canonical missing', rel);
    if (!sitemap.has(url)) add('indexable page not in the sitemap', rel);
    if (!/<html[^>]* lang="/.test(h)) add('no language set on the page', rel);
    if (!/name="viewport"/.test(h)) add('no mobile viewport tag', rel);
    if (!/property="og:title"/.test(h)) add('no share title (og:title)', rel);
    if (!/property="og:image"/.test(h)) add('no share image (og:image)', rel);
  } else if (sitemap.has(url)) add('noindex page listed in the sitemap', rel);
  for (const m of h.matchAll(/<img\b[^>]*>/g)) { if (!/\balt="/.test(m[0]) && !/['+]/.test((m[0].match(/src="([^"]*)/) || [])[1] || '')) { add('image with no alt text', rel, (m[0].match(/src="([^"]{0,60})/) || [])[1]); break; } }
  for (const m of h.matchAll(/<a\b[^>]*href="(\/(?!\/)[^"#?]*)[^"]*"/g)) {
    const u = m[1]; if (u === '/' || /['`$+{]/.test(u)) continue;
    if (!exists(u)) { add(redirects.has(u) ? 'internal link goes through a redirect' : 'broken internal link', rel, u); break; }
  }
  if (/<a\b[^>]*href="http:\/\//.test(h)) add('link to a plain http address', rel, (h.match(/<a\b[^>]*href="(http:\/\/[^"]{0,50})/) || [])[1]);
  if (Buffer.byteLength(h) > 500000) add('page over 500 KB of HTML', rel, Math.round(Buffer.byteLength(h) / 1024) + ' KB');
} }
for (const [t, list] of Object.entries(titles)) if (list.length > 1) add('duplicate title', list.join(' = '), t.slice(0, 60));
for (const [t, list] of Object.entries(descs)) if (list.length > 1) add('duplicate description', list.slice(0, 4).join(' = ') + (list.length > 4 ? ' +' + (list.length - 4) : ''), t.slice(0, 50));
for (const u of sitemap) { const rel = u === SITE + '/' ? 'index.html' : u.replace(SITE + '/', ''); if (!exists('/' + rel)) add('sitemap address with no page', u); }
if (want) { for (const x of (issues[want] || []).slice(0, 40)) console.log(x); console.log((issues[want] || []).length, 'in all'); }
else { console.log('pages', pages.length, '| indexable', indexable, '| in sitemap', sitemap.size); for (const [k, v] of Object.entries(issues).sort((a, b) => b[1].length - a[1].length)) console.log(String(v.length).padStart(5), k, '| e.g.', v[0].slice(0, 110)); if (!Object.keys(issues).length) console.log('no issues found'); }
})();
