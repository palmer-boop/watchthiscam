// Every page that is live today must still open after the next publish: as a page, or through a redirect.
// node research/urlcheck.js [folder of the live build]   lists addresses that would be lost (cams that ended are allowed when _redirects or gone.json covers them)
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), OLD = process.argv[2] || 'C:/Users/admin/work/watchthiscam-new/dist', NEW = path.join(R, 'dist');
const list = d => { const o = []; const w = p => { for (const f of fs.readdirSync(path.join(d, p), { withFileTypes: true })) { const q = p + '/' + f.name; if (f.isDirectory()) w(q); else o.push(q); } }; w(''); return o; };
const now = new Set(list(NEW)), red = fs.existsSync(NEW + '/_redirects') ? fs.readFileSync(NEW + '/_redirects', 'utf8').split('\n').map(l => l.trim().split(/\s+/)).filter(l => l.length > 1 && l[0][0] === '/') : [];
const from = red.map(l => l[0]), covered = u => from.some(f => f === u || f === u.replace(/\.html$/, '') || (f.endsWith('*') && u.startsWith(f.slice(0, -1))));
// /wc/<id>.json is no file any more: functions/wc/[id].js answers it out of fn-data/wc.js.
const WC = path.join(R, 'fn-data', 'wc.js'); if (fs.existsSync(WC)) for (const id of Object.keys(JSON.parse(JSON.parse(fs.readFileSync(WC, 'utf8').slice(15).replace(/;\s*$/, ''))))) now.add('/wc/' + id + '.json');
let mv = {}; try { mv = JSON.parse(fs.readFileSync(path.join(R, 'research/moved.json'))); } catch (e) {}
const lost = list(OLD).filter(f => !now.has(f) && !covered(f)), by = {}; for (const f of lost) { const k = f.split('/')[1]; (by[k] = by[k] || []).push(f); }
console.log('live files', list(OLD).length, '| new', now.size, '| redirects', red.length, '| lost', lost.length); for (const [k, v] of Object.entries(by)) console.log(k, v.length, v.slice(0, 14).join(' '));
