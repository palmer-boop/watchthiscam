// Watch This Cam: the list pages (a country, region, state, town or kind of cam).
// 1. "It is 18:34 in Vienna, and dark. Daylight there: 07:43 to 16:03."   2. The button "Surprise me in Scotland" or "Random beach cam" opens one of the cams on this page.
(function () {
  var line = document.getElementById('hubtime'), pick = document.getElementById('pickone'), R = Math.PI / 180;
  // Sunrise and sunset (ms) at a spot, for the day it is there now. The same sums as on the cam pages, good to a minute or two.
  function sun(la, ln, now) {
    var J = Math.round(now / 864e5 + 2440587.5 - 2451545 - 0.0009 + ln / 360) + 0.0009 - ln / 360, M = (357.5291 + 0.98560028 * J) % 360 * R;
    var L = M + (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M) + 102.9372 + 180) * R, noon = 2451545 + J + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    var sd = Math.sin(L) * Math.sin(23.44 * R), cd = Math.cos(Math.asin(sd)), h = (Math.sin(-0.833 * R) - Math.sin(la * R) * sd) / (Math.cos(la * R) * cd), ms = function (j) { return (j - 2440587.5) * 864e5; };
    if (h > 1) return { never: true }; if (h < -1) return { always: true };
    h = Math.acos(h) / (2 * Math.PI); return { up: ms(noon - h), down: ms(noon + h) };
  }
  if (line) try {
    var p = line.dataset.p.split(','), zone = line.dataset.z, place = line.dataset.n, mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
    var clock = function (ms, z) { return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', timeZone: z }); };
    var draw = function () {
      var now = Date.now(), s = sun(+p[0], +p[1], now), here = clock(now, zone), same = clock(now, mine) === here, light = s.always || (!s.never && now > s.up && now < s.down), t = 'It is ' + here + ' in ' + place + ', and ';
      if (s.always) t += 'the sun stays up all day and night at the moment.';
      else if (s.never) t += 'the sun does not come up there today.';
      else if (light) t += 'light until ' + clock(s.down, zone) + (same ? '.' : ' (' + clock(s.down, mine) + ' your time).');
      else { if (now > s.down) s = sun(+p[0], +p[1], now + 864e5); t += 'dark. Daylight there: ' + clock(s.up, zone) + ' to ' + clock(s.down, zone) + (same ? '.' : ' (' + clock(s.up, mine) + ' to ' + clock(s.down, mine) + ' your time).'); }
      line.textContent = t + ' ';
      if (!light) { var a = document.createElement('a'); a.href = '/browse?day=1'; a.textContent = 'See cams in daylight now'; line.appendChild(a); }
    };
    draw(); setInterval(draw, 60000);
  } catch (e) { line.remove(); }
  // A cam where there is something to see now: in daylight, for city streets also in the evening, for the northern lights in the dark (the same rule as the order of the cards, see sunGrid in build.js).
  // Only when at least three cams on the page are; the ones without data-at we cannot tell. The link itself gets the new address, so opening it in a new tab works too.
  function good(a, how, now) {
    var at = (a.closest('.card').dataset.at || '').split(','); if (at.length < 2) return false;
    var s = sun(+at[0], +at[1], now), up = !s.never && (s.always || (now > s.up && now < s.down)), hour = ((now / 36e5 + at[1] / 15) % 24 + 24) % 24;
    return how === 'dark' ? !s.always && (!!s.never || now > s.down + 36e5 || now < s.up - 36e5) : up || (how === 'evening' && hour > 15 && hour < 22.5);
  }
  function roll() {
    var l = [].filter.call(document.querySelectorAll('.grid a.card, .grid .card a.meta'), function (a) { return a.offsetParent && !/RESTING/.test(a.closest('.card').textContent); });
    var s = document.querySelector('script[data-how]'), how = s ? s.dataset.how : 'light', now = Date.now(), best = l.filter(function (a) { return good(a, how, now); });
    // Not where only a few cards say where their cam is (New Zealand: just the three big ones), or the button would open the same three cams for ever.
    var told = l.filter(function (a) { return a.closest('.card').dataset.at; }).length;
    if (best.length > 2 && told > l.length * 0.66) l = best;
    if (l.length) pick.href = l[Math.floor(Math.random() * l.length)].href;
  }
  if (pick) ['click', 'auxclick'].forEach(function (t) { pick.addEventListener(t, roll); });
})();
