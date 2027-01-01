// Every address of the site map, with the day it last changed: [[address, day], ...].
// /sitemap.xml lists the parts (/sitemap-pages.xml, /sitemap-cams-video.xml and so on); until January 2027 it held every address itself. This reads both.
// A part that is missing or empty is an error and never just a shorter list: indexnow.js forgets every address that is not in the list.
const fs = require('fs'), path = require('path');
const parse = xml => [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>\s*(?:<lastmod>([^<]+)<\/lastmod>\s*)?<\/url>/g)].map(m => [m[1], m[2] || '']);
const partsOf = xml => [...xml.matchAll(/<sitemap>\s*<loc>([^<]+)<\/loc>/g)].map(m => new URL(m[1]).pathname);
const rowsOf = (p, xml) => { const l = parse(xml); if (!l.length) throw new Error(p + ' has no addresses'); return l; };
exports.fromFolder = dir => { const get = p => fs.readFileSync(path.join(dir, p), 'utf8'), root = get('/sitemap.xml'), parts = partsOf(root); return parts.length ? parts.flatMap(p => rowsOf(p, get(p))) : rowsOf('/sitemap.xml', root); };
exports.fromWeb = async (site, opts) => {
  const get = async p => { const r = await fetch(site + p, opts); if (r.status !== 200) throw new Error(p + ' answers ' + r.status); return r.text(); };
  const root = await get('/sitemap.xml'), parts = partsOf(root); if (!parts.length) return rowsOf('/sitemap.xml', root);
  const out = []; for (const p of parts) out.push(...rowsOf(p, await get(p))); return out;
};
