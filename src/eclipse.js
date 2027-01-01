// The two solar eclipses of 2027, worked out for any spot on Earth: when the Moon starts to cover the Sun there, when it is at its deepest, how much is covered,
// how long the total (or ring) part lasts and how high the Sun stands.
// The numbers below are the Besselian elements from NASA (Fred Espenak, Goddard Space Flight Center, in the public domain):
//   eclipse.gsfc.nasa.gov/SEbeselm/SEbeselm2001/SE2027Feb06Abeselm.html and SE2027Aug02Tbeselm.html
// They are given in Terrestrial Time. Clocks (UTC) run 69.2 seconds behind it: 32.184 + the 37 leap seconds there have been.
const DT = 69.2, RAD = Math.PI / 180;
const ECLIPSES = {
  'ring-february-2027': { day: '2027-02-06', t0: 16, x: [0.111743, 0.4664823, -0.0000325, -0.0000032], y: [-0.273277, 0.2031840, 0.0001025, -0.0000025], d: [-15.54794, 0.012383, 0.000004],
    l1: [0.571927, -0.0000653, -0.0000101], l2: [0.025661, -0.0000650, -0.0000100], mu: [56.49306, 15.000512], f1: 0.0047426, f2: 0.0047190 },
  'total-august-2027': { day: '2027-08-02', t0: 10, x: [-0.019645, 0.5447105, -0.0000444, -0.0000091], y: [0.160063, -0.2111569, -0.0001217, 0.0000037], d: [17.76247, -0.010181, -0.000004],
    l1: [0.530596, 0.0000138, -0.0000128], l2: [-0.015464, 0.0000137, -0.0000128], mu: [328.42249, 15.002093], f1: 0.0046064, f2: 0.0045834 },
};
const poly = (a, t) => a.reduceRight((s, k) => s * t + k, 0), slope = (a, t) => a.slice(1).reduceRight((s, k, i) => s * t + k * (i + 1), 0);
// What the eclipse looks like from one place at one moment (t: hours of Terrestrial Time from t0).
function look(E, la, lo, t, h = 0) {
  const u = Math.atan(0.99664719 * Math.tan(la * RAD)), ps = 0.99664719 * Math.sin(u) + h / 6378140 * Math.sin(la * RAD), pc = Math.cos(u) + h / 6378140 * Math.cos(la * RAD);
  const d = poly(E.d, t) * RAD, dd = slope(E.d, t) * RAD, H = (poly(E.mu, t) + lo - 0.00417807 * DT) * RAD, dm = E.mu[1] * RAD;
  const xi = pc * Math.sin(H), eta = ps * Math.cos(d) - pc * Math.cos(H) * Math.sin(d), zeta = ps * Math.sin(d) + pc * Math.cos(H) * Math.cos(d);
  const U = poly(E.x, t) - xi, V = poly(E.y, t) - eta, a = slope(E.x, t) - dm * pc * Math.cos(H), b = slope(E.y, t) - (dm * xi * Math.sin(d) - zeta * dd);
  const L1 = poly(E.l1, t) - zeta * E.f1, L2 = poly(E.l2, t) - zeta * E.f2, m = Math.hypot(U, V);
  const sin = Math.sin(d) * Math.sin(la * RAD) + Math.cos(d) * Math.cos(la * RAD) * Math.cos(H);
  return { U, V, a, b, L1, L2, m, n: Math.hypot(a, b), sun: Math.asin(sin) / RAD };
}
// The part of the Sun's face that is covered (0 to 1), from the two radii (Sun = 1, Moon = r) and the distance between the middles.
const covered = (r, s) => { if (s >= 1 + r) return 0; if (s <= Math.abs(1 - r)) return Math.min(1, r * r); const A = Math.acos((s * s + 1 - r * r) / (2 * s)), B = Math.acos((s * s + r * r - 1) / (2 * s * r)); return (A - Math.sin(2 * A) / 2 + r * r * (B - Math.sin(2 * B) / 2)) / Math.PI; };
function eclipseAt(key, la, lo, h = 0) {
  const E = ECLIPSES[key]; let t = 0, k;
  for (let i = 0; i < 30; i++) { k = look(E, la, lo, t, h); const step = -(k.U * k.a + k.V * k.b) / (k.n * k.n); t += Math.max(-1, Math.min(1, step)); if (Math.abs(step) < 1e-7) break; }
  k = look(E, la, lo, t, h); if (k.m >= k.L1 || Math.abs(t) > 3.5) return null;
  // The start and the end: where the distance is just the radius of the shadow.
  const edge = (side, L) => { let x = t; for (let i = 0; i < 40; i++) { const q = look(E, la, lo, x, h), R = Math.abs(q[L]), S = (q.a * q.V - q.U * q.b) / (q.n * R); if (Math.abs(S) > 1 && i) return null; const step = -(q.U * q.a + q.V * q.b) / (q.n * q.n) + side * R / q.n * Math.sqrt(Math.max(0, 1 - S * S)); x += step; if (Math.abs(step) < 1e-7) break; } return x; };
  const utc = x => x == null ? null : new Date(Date.parse(E.day + 'T00:00:00Z') + (E.t0 + x) * 36e5 - DT * 1000), sun = x => x == null ? null : look(E, la, lo, x, h).sun;
  const inside = k.m < Math.abs(k.L2), a = edge(-1, 'L1'), z = edge(1, 'L1'), p = inside ? edge(-1, 'L2') : null, q = inside ? edge(1, 'L2') : null;
  const ratio = (k.L1 - k.L2) / (k.L1 + k.L2);   // the Moon's width against the Sun's
  return { inside, kind: inside ? (k.L2 < 0 ? 'total' : 'ring') : 'partial', max: utc(t), start: utc(a), end: utc(z), deepFrom: utc(p), deepTo: utc(q), seconds: inside ? (q - p) * 3600 : 0,
    covered: covered(ratio, 2 * k.m / (k.L1 + k.L2)), sunMax: k.sun, sunStart: sun(a), sunEnd: sun(z) };
}
// For the maps (research/share-cards.py): hours from t0 for a moment; how much of the Sun is covered somewhere at that moment; the spot in the middle of the shadow (after J. Meeus), or null before and after it touches the Earth.
const hours = (E, when) => (when - Date.parse(E.day + 'T00:00:00Z')) / 36e5 + DT / 3600 - E.t0;
const coveredAt = (key, la, lo, when) => { const E = ECLIPSES[key], k = look(E, la, lo, hours(E, when)); return covered((k.L1 - k.L2) / (k.L1 + k.L2), 2 * k.m / (k.L1 + k.L2)); };
function middleAt(key, when) {
  const E = ECLIPSES[key], t = hours(E, when), x = poly(E.x, t), d = poly(E.d, t) * RAD, w = 1 / Math.sqrt(1 - 0.006694385 * Math.cos(d) ** 2), y = w * poly(E.y, t), b1 = w * Math.sin(d), b2 = 0.99664719 * w * Math.cos(d), q = 1 - x * x - y * y;
  if (q < 0) return null;
  const B = Math.sqrt(q), la = Math.asin(B * b1 + y * b2), H = Math.atan2(x, B * b2 - y * b1);
  return [Math.atan(1.00336409 * Math.tan(la)) / RAD, ((H / RAD - poly(E.mu, t) + 0.00417807 * DT) % 360 + 540) % 360 - 180];
}
const sunOver = (key, when) => { const E = ECLIPSES[key], t = hours(E, when); return [poly(E.d, t), ((0.00417807 * DT - poly(E.mu, t)) % 360 + 540) % 360 - 180]; };   // where the Sun stands straight overhead
module.exports = { eclipseAt, ECLIPSES, covered, coveredAt, middleAt, sunOver };
