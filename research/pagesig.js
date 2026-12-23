// A page's signature for "did it really change?": its title, description and main heading, plus what it is built around.
// List pages (countries, cities, themes, guides, news) count the set of cams they link to. A cam page counts its own
// feed and place, not the neighbours shown beside it. The home page shows a different cam every build, so it counts
// only its words. Used by build.js (sitemap lastmod) and by nothing that needs it to stay secret.
const crypto = require('crypto');
module.exports = function pageSig(rel, html) {
  const g = re => ((html.match(re) || [])[1] || '').trim();
  const parts = [g(/<title>([^<]*)/), g(/name="description" content="([^"]*)/), g(/<h1[^>]*>([\s\S]*?)<\/h1>/)];
  if (/^cam\//.test(rel)) parts.push(g(/(window\.CAM=\{[^}]*\})/), g(/class="about placenote">([^<]*)/));
  else if (/^(place|region|city|state|kind|theme|ski|guide|news)\//.test(rel) || rel === 'new.html')
    parts.push([...new Set([...html.matchAll(/href="\/cam\/([^"#?]+?)(?:\.html)?"/g)].map(m => m[1]))].sort().join(','));
  // Hand-written guide text (src/city-guides.js) counts too. Only added when present, so pages without it keep their signature.
  const guide = [...html.matchAll(/<(?:p class="citylede"|section class="cityguide")>([\s\S]*?)<\/(?:p|section)>/g)].map(m => m[1]).join('\n');
  if (guide) parts.push(guide);
  return crypto.createHash('sha1').update(parts.join('\n')).digest('hex').slice(0, 12);
};
