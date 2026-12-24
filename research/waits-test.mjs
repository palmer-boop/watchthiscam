// node research/waits-test.mjs [bwt.xml bwt-eng.csv]   Tests for fn-lib/waits.js (waiting times at the border). No request goes out; with the two files it also shows what it reads in them.
import fs from 'node:fs';
import { usTime, readUS, readCA } from '../fn-lib/waits.js';
let bad = 0, n = 0; const is = (what, got, want) => { n++; const a = JSON.stringify(got), b = JSON.stringify(want); if (a !== b) { bad++; console.log('WRONG', what, '\n  got ', a, '\n  want', b); } };
const now = Date.UTC(2026, 11, 24, 4, 2), sec = (...a) => Date.UTC(...a) / 1000;

is('7 pm Pacific', usTime('At 7:00 pm PST', now), sec(2026, 11, 24, 3));
is('7 am Pacific, half a day ago', usTime('At 7:00 am PST', now), sec(2026, 11, 23, 15));
is('noon', usTime('At Noon EST', now), sec(2026, 11, 23, 17));
is('midnight', usTime('At Midnight EST', Date.UTC(2026, 11, 24, 5, 20)), sec(2026, 11, 24, 5));
is('an office that is an hour ahead of itself counts as now', usTime('At 11:00 pm CST', now), now / 1000);
is('summer time', usTime('At 3:00 pm MDT', Date.UTC(2026, 6, 1, 22)), sec(2026, 6, 1, 21));
is('nothing', [usTime('', now), usTime('Update Pending', now), usTime('At 7:00 pm XYZ', now)], [0, 0, 0]);

const lane = (tag, st, t, m) => `<${tag}><operational_status>${st}</operational_status>${t ? `<update_time>${t}</update_time>` : '<update_time />'}${m === '' ? '<delay_minutes />' : `<delay_minutes>${m}</delay_minutes>`}<lanes_open>1</lanes_open></${tag}>`;
const port = (id, a, b, c, open = 'Open') => `<port><port_number>${id}</port_number><port_status>${open}</port_status><commercial_vehicle_lanes>${lane('standard_lanes', 'delay', 'At 7:00 pm PST', 99)}</commercial_vehicle_lanes><passenger_vehicle_lanes><maximum_lanes>9</maximum_lanes>${a}${b}${c}</passenger_vehicle_lanes><pedestrian_lanes>${lane('standard_lanes', 'delay', 'At 7:00 pm PST', 77)}</pedestrian_lanes></port>`;
const N = 'NEXUS_SENTRI_lanes', xml = '<border_wait_time>' + [
  port('300402', lane('standard_lanes', 'delay', 'At 7:00 pm PST', 15), lane(N, 'no delay', 'At 7:00 pm PST', 0), lane('ready_lanes', 'Lanes Closed', '', '')),
  port('240201', lane('standard_lanes', 'delay', 'At 8:00 pm MST', 85), lane(N, 'N/A', '', ''), lane('ready_lanes', 'delay', 'At 8:00 pm MST', 75)),
  port('240204', lane('standard_lanes', 'Lanes Closed', '', ''), lane(N, 'no delay', 'At 8:00 pm MST', 1), lane('ready_lanes', 'N/A', '', '')),
  port('300401', lane('standard_lanes', 'Update Pending', '', ''), lane(N, 'Update Pending', '', ''), lane('ready_lanes', 'Update Pending', '', '')),
  port('240401', lane('standard_lanes', 'no delay', 'At 8:00 pm MST', 0), lane(N, 'N/A', '', ''), lane('ready_lanes', 'N/A', '', ''), 'Closed'),
  port('999999', lane('standard_lanes', 'delay', 'At 7:00 pm PST', 5), '', '')].join('') + '</border_wait_time>';
is('the American list: only cars, only our crossings', readUS(xml, ['300402', '240201', '240204', '300401', '240401'], now), { 300402: [15, -1, 0, sec(2026, 11, 24, 3)], 240201: [85, 75, -2, sec(2026, 11, 24, 3)], 240204: [-1, -2, 1, sec(2026, 11, 24, 3)], 240401: [-1, -1, -1, 0] });
const csv = '\uFEFFCustoms Office;; Location;; Last updated;; Commercial Flow - Canada bound;; Commercial Flow - U.S. bound;; Travellers Flow - Canada bound;; Travellers Flow - U.S. bound;;\r\n'
  + 'Douglas;; Surrey, BC/Blaine, WA;; 2026-12-23 20:40 PDT;; Not Applicable;; --;; 5 minutes;; --;; \r\nAldergrove;; Aldergrove, BC/Lynden, WA;; 2026-12-23 17:03 PDT;; No Delay;; --;; 1 hour, 15 minutes;; --;; \r\nPeace Bridge;; Fort Erie, ON/Buffalo, NY;; 2026-12-23 22:40 EST;; 5 minutes;; --;; No Delay;; --;; \r\nRainbow Bridge;; Niagara Falls;; ;; --;; --;; --;; --;;\r\nEmerson;; Emerson, MB/Pembina, ND;; 2026-12-23 21:15 CDT;; No Delay;; --;; No Delay;; --;;';
is('the Canadian list', readCA(csv, ['Douglas', 'Aldergrove', 'Peace Bridge', 'Rainbow Bridge'], now), { Douglas: [5, sec(2026, 11, 24, 3, 40)], Aldergrove: [75, sec(2026, 11, 24, 0, 3)], 'Peace Bridge': [0, sec(2026, 11, 24, 3, 40)] });

// The memory: each list is asked for once in five minutes, a failure keeps the last figures, a refusal is respected for an hour, and nothing older than six hours goes out.
const fresh = async () => (await import('../fn-lib/waits.js?' + Math.random())).waits, want = { us: ['300402'], ca: ['Douglas'] }, ok = t => ({ ok: true, status: 200, text: async () => t });
{ const waits = await fresh(); let asked = 0; const get = async u => { asked++; return ok(/xml/.test(u) ? xml : csv); }, at = m => ({ now: now + m * 6e4, get });
  is('first visitor', await waits(want, at(0)), { now: now / 1000, us: { 300402: [15, -1, 0, sec(2026, 11, 24, 3)] }, ca: { Douglas: [5, sec(2026, 11, 24, 3, 40)] } });
  await waits(want, at(1)); await waits(want, at(4)); is('asked once in five minutes', asked, 2); await waits(want, at(6)); is('then again', asked, 4); }
{ const waits = await fresh(); let asked = 0, mode = 'ok'; const get = async u => { asked++; if (mode === 'down') throw new Error('down'); if (mode === 'no') return { ok: false, status: 403 }; return ok(/xml/.test(u) ? xml : csv); }, at = m => ({ now: now + m * 6e4, get });
  await waits(want, at(0)); mode = 'down'; const x = await waits(want, at(10)); is('no answer: the last figures stay, with their own time', [x.us[300402][0], x.ca.Douglas], [15, [5, sec(2026, 11, 24, 3, 40)]]);
  await waits(want, at(11)); is('and no new question within two minutes', asked, 4); await waits(want, at(13)); is('then one more try', asked, 6);
  mode = 'no'; await waits(want, at(20)); is('turned away', asked, 8); await waits(want, at(50)); is('not asked again for an hour', asked, 8);
  is('after six hours without an answer: no figures', await waits(want, at(6 * 60 + 5)).then(r => [r.us, r.ca]), [{}, {}]); }
{ const waits = await fresh(), store = new Map(); let asked = 0; const get = async u => { asked++; return ok(/xml/.test(u) ? xml : csv); }, box = { get: async k => store.get(k) || null, put: async (k, v) => { store.set(k, JSON.parse(JSON.stringify(v))); } };
  await waits(want, { now, get, box }); const other = await fresh(), y = await other(want, { now: now + 6e4, get, box }); is('a second worker uses the shared memory', [asked, y.us[300402][0]], [2, 15]);
  const jobs = [], z = await other(want, { now: now + 7 * 6e4, get, box, later: p => jobs.push(p) }); is('a little old: at once, and new ones for the next visitor', [z.us[300402][0], jobs.length], [15, 2]); await Promise.all(jobs); is('asked after the answer', asked, 4); }
{ const waits = await fresh(), get = async () => ok('<html>something else</html>'); is('a page that is no list', await waits(want, { now, get }).then(r => [r.us, r.ca]), [{}, {}]); }

if (process.argv[3]) { const w = await import('../fn-data/borders.js'); console.log('american file:', readUS(fs.readFileSync(process.argv[2], 'utf8'), w.default.us), '\ncanadian file:', readCA(fs.readFileSync(process.argv[3], 'utf8'), w.default.ca)); }
console.log(bad ? bad + ' of ' + n + ' WRONG' : 'all ' + n + ' right'); process.exitCode = bad ? 1 : 0;
