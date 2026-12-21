// Watch This Cam: the make_wall tool behind /mcp. It turns a few places, or a ready-made theme, into a link to the cam wall.
// It names at most 4 cams, within the site's limit of 5 per question. A theme gives a link only, never the list behind it.
import { find, byId, SITE, CREDIT } from './find.js';
import WALLS from '../fn-data/walls.js';

export const MAXWALL = 4;
const SAY = { mix: 'a mix from everywhere', sun: 'places where the sun is rising or setting now', beach: 'beaches', surf: 'surf', ski: 'ski and snow', animals: 'animals', city: 'city streets',
  christmas: 'Christmas markets and squares', newyear: 'follows midnight round the world on 31 December' };
export const MODES = Object.fromEntries(WALLS.filter(k => SAY[k]).map(k => [k, SAY[k]]));

export function makeWall(a) {
  const want = (Array.isArray(a.cams) ? a.cams : typeof a.cams === 'string' ? [a.cams] : []).filter(x => typeof x === 'string' && x.trim()), show = a.slideshow === true ? '&zoom=60' : '';
  if (!want.length) {
    if (!Object.prototype.hasOwnProperty.call(MODES, a.theme)) return { error: 'Pass cams with 1 to ' + MAXWALL + ' places or kinds of camera, or a theme: ' + Object.keys(MODES).join(', ') + '.' };
    return { url: SITE + '/wall#mode=' + a.theme + '&n=6' + show + '&screen=1', note: 'A ready-made wall: ' + MODES[a.theme] + '. It shows 6 cams at once.' };
  }
  const got = [], missed = [];
  for (const q of want.slice(0, MAXWALL)) {
    const known = byId(q);
    // The best match that is live video and not on the wall already; a photo cam only if there is nothing else.
    const list = known ? [known] : (find(q, {}).results || []), free = list.filter(c => !got.some(g => g.url === c.url));
    const c = free.find(x => x.type === 'live video') || free[0];
    if (c) got.push(c); else missed.push(q.slice(0, 80));
  }
  if (!got.length) return { error: 'No camera on Watch This Cam matches that. Try towns, countries, or kinds of camera such as beach, harbour or ski.' };
  const notes = [];
  if (missed.length) notes.push('Nothing more found for: ' + missed.join(', ') + '.');
  if (want.length > MAXWALL) notes.push('This tool puts up to ' + MAXWALL + ' cams on a wall. People can add more, up to 24, at ' + SITE + '/wall under My own wall.');
  return { url: SITE + '/wall#cams=' + got.map(c => c.url.split('/').pop()).join(',') + '&n=' + (got.length > 1 ? 4 : 1) + show + '&screen=1',
    cams: got.map(c => ({ name: c.name, place: c.place, url: c.url })), ...(notes.length ? { note: notes.join(' ') } : {}) };
}
export function wallText(w) {
  return 'Wall of live cams: ' + w.url + '\n' + (w.cams ? '\nOn it:\n' + w.cams.map(c => '- ' + c.name + (c.place ? ' (' + c.place + ')' : '') + ': ' + c.url).join('\n') + '\n' : '') + (w.note ? '\n' + w.note + '\n' : '') +
    '\nOpen the link on the TV, tablet or computer that will show it. It is free and needs no account. Credit: ' + CREDIT + '.';
}
