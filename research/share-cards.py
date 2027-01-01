# Share pictures (1200x630) for the pages people pass on: the same panel as share.jpg on the left, a globe on the right. python -W ignore research/share-cards.py [name ...]
# The globe is drawn here from NASA's Blue Marble and Black Marble pictures (public domain, the same files as the globe on the front page). No camera pictures, no names of others.
# src/static/share-<name>.jpg; build.js uses it for a guide or a news page with  share: '<name>'.
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, os, sys, math
R0 = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); S = os.path.join(R0, 'src', 'static'); Z = 2   # drawn at twice the size
W, H, LEFT = 1200, 630, 500
f = lambda name, size: ImageFont.truetype(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts', name), size)
tex = lambda n: np.asarray(Image.open(os.path.join(S, 'globe', n)).convert('RGB'), dtype=np.float32) / 255
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def globe(w, h, cx, cy, r, lon0, lat0, sunlon, sunlat, seed=4, night=2.1, land=.17, sunat=None, shade=None):      # shade: a function of latitude and longitude (degrees), the part of the daylight that is missing
    day, dark = tex('earth-4k.jpg'), tex('earth-night-2k.jpg'); w, h, cx, cy, r = [int(v * Z) for v in (w, h, cx, cy, r)]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); X, Y = (x - cx) / r, (cy - y) / r; q = X * X + Y * Y; on = q <= 1; Zc = np.sqrt(np.clip(1 - q, 0, 1))
    a, b = math.radians(lat0), math.radians(lon0); lat = np.arcsin(np.clip(Zc * math.sin(a) + Y * math.cos(a), -1, 1)); lon = b + np.arctan2(X, Zc * math.cos(a) - Y * math.sin(a))
    u, v = (np.degrees(lon) / 360 + .5) % 1, np.clip(.5 - np.degrees(lat) / 180, 0, .9999)
    at = lambda t: t[(v * t.shape[0]).astype(int), (u * t.shape[1]).astype(int) % t.shape[1]]
    sl, sn = math.radians(sunlat), math.radians(sunlon); mu = np.sin(lat) * math.sin(sl) + np.cos(lat) * math.cos(sl) * np.cos(lon - sn)
    d, n = at(day), at(dark); lit = step(-.1, .2, mu)[..., None]; warm = np.exp(-((mu - .03) / .09) ** 2)[..., None]
    col = d * (.18 + 1.05 * np.clip(mu, 0, 1)[..., None]) * lit + (np.clip(n - .02, 0, 1) * night * np.array([1.05, .96, .8]) + d * land * np.array([.62, .8, 1.25])) * (1 - lit) + warm * d * np.array([.55, .26, .06])
    if shade: col = col * (1 - lit * shade(np.degrees(lat), (np.degrees(lon) + 180) % 360 - 180)[..., None])
    rim = np.clip(q, 0, 1)[..., None] ** 7; col = col + rim * (np.array([.22, .42, .8]) * (.18 + .8 * lit))
    sky = np.zeros((h, w, 3), np.float32) + np.array([.027, .055, .13]); sky += (y / h)[..., None] * np.array([.015, .03, .07])
    rng = np.random.default_rng(seed)
    for _ in range(170): px, py, br, sz = rng.integers(0, w), rng.integers(0, h), rng.uniform(.25, .95), rng.choice([1, 1, 2, 3]); sky[py:py + sz, px:px + sz] = np.maximum(sky[py:py + sz, px:px + sz], br)
    s = np.array([math.cos(sl) * math.sin(sn - b), math.sin(sl) * math.cos(a) - math.cos(sl) * math.sin(a) * math.cos(sn - b)]); s = s / max(1e-6, math.hypot(*s)); side = np.clip((X * s[0] + Y * s[1]) / np.sqrt(np.maximum(q, 1e-6)), -1, 1)
    halo = np.exp(-(np.sqrt(np.maximum(q, 1)) - 1) / .045)[..., None] * (.2 + .8 * step(-.35, .9, side))[..., None]; sky = sky * (1 - .0 * halo) + halo * np.array([.2, .42, .8]) * .75
    edge = np.clip((1 - np.sqrt(q)) * r / 1.5 + .5, 0, 1)[..., None]
    if sunat:      # the sun just behind the rim: a white disc in the sky, a warm line along the rim, a soft glow over all
        sx, sy, sr = [v * Z for v in sunat]; e = np.hypot(x - sx, y - sy) / sr; sky = sky + (np.exp(-(e / 1.0) ** 6) * 1.6 + np.exp(-e * .55) * .75)[..., None] * np.array([1, .8, .5])
        col = col + (np.exp(-e * .34) * np.clip(q, 0, 1) ** 9)[..., None] * np.array([1.5, .72, .24]) + (np.exp(-e * .42) * .34)[..., None] * np.array([1, .55, .22])
    out = sky * (1 - edge) + col * edge
    return Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)), (lambda lo, la: (cx + r * math.cos(math.radians(la)) * math.sin(math.radians(lo) - b), cy - r * (math.cos(a) * math.sin(math.radians(la)) - math.sin(a) * math.cos(math.radians(la)) * math.cos(math.radians(lo) - b))))

def burst(img, x, y, r, col, n=26, seed=1):      # one firework: two rings of falling sparks that get brighter outwards, a bright heart and a soft glow
    rng = np.random.default_rng(seed); x, y, r = x * Z, y * Z, r * Z; lay = Image.new('RGBA', img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for ring, share in ((1, n), (.62, n - 6), (.3, n // 2)):
        for k in range(share):
            t = 2 * math.pi * (k + rng.uniform(-.28, .28)) / share + ring * 2; q = r * ring * rng.uniform(.82, 1.08); drop = r * .2 * ring; last = None
            for i in range(15):
                m = .1 + .9 * i / 14; e = (x + math.cos(t) * q * m, y + math.sin(t) * q * m + drop * m * m); a = int(18 + 215 * m ** 1.6)
                if last: d.line([last, e], fill=tuple(int(c + (255 - c) * .35 * m) for c in col) + (a,), width=Z if m < .8 else Z + 1)
                last = e
            s = rng.uniform(1.1, 2.1) * Z; d.ellipse([last[0] - s, last[1] - s, last[0] + s, last[1] + s], fill=(255, 250, 235, 245))
    d.ellipse([x - 5 * Z, y - 5 * Z, x + 5 * Z, y + 5 * Z], fill=(255, 245, 225, 150))
    g1, g2 = lay.filter(ImageFilter.GaussianBlur(4 * Z)), lay.filter(ImageFilter.GaussianBlur(14 * Z)); img = img.convert('RGBA')
    for g in (g2, g2, g2, g1, g1, g1, lay): img = Image.alpha_composite(img, g)
    return img.convert('RGB')

def card(name, right, head, sub, top=214, size=56):
    img = Image.new('RGB', (W, H), '#fbfaf6'); d = ImageDraw.Draw(img); img.paste(right.resize((W - LEFT, H), Image.LANCZOS), (LEFT, 0))
    icon = Image.open(os.path.join(S, 'logo-icon.png')).convert('RGBA').resize((71, 77), Image.LANCZOS); word = Image.open(os.path.join(S, 'logo-word.png')).convert('RGBA'); word = word.resize((340, round(word.height * 340 / word.width)), Image.LANCZOS)
    img.paste(icon, (44, 84), icon); img.paste(word, (127, 84 + (77 - word.height) // 2), word); y = top
    for line in head:
        assert d.textlength(line, font=f('segoeuib.ttf', size)) < LEFT - 60, line; d.text((44, y), line, font=f('segoeuib.ttf', size), fill='#18212f'); y += round(size * 1.2)
    y += 20
    for line in sub:
        assert d.textlength(line, font=f('segoeui.ttf', 27)) < LEFT - 60, line; d.text((44, y), line, font=f('segoeui.ttf', 27), fill='#4b5568'); y += 37
    p = os.path.join(S, 'share-' + name + '.jpg'); img.save(p, quality=86, optimize=True, progressive=True); print(os.path.basename(p), os.path.getsize(p) // 1024, 'kB')

def newyear():
    g, at = globe(W - LEFT, H, 352, 452, 340, 137, -2, -12, -23)
    for x, y, r, c, k, n in [(158, 124, 104, (255, 188, 66), 26, 3), (392, 82, 74, (96, 176, 255), 22, 5), (586, 156, 98, (255, 116, 96), 26, 8)]: g = burst(g, x, y, r, c, k, n)
    card('new-year', g, ['Watch the', 'new year arrive,', 'city by city'], ['Live cams, with a countdown', 'to every midnight'])

def sunrise():
    g, at = globe(W - LEFT, H, 290, 372, 330, 158, -16, 284, -23, sunat=(613, 452, 40))
    card('first-sunrise', g, ['The first', 'sunrise of 2027,', 'live'], ['Follow it round the world, from', 'New Zealand to Hawaii'], size=54)

def anyday():      # the sunrise page on the other days of the year
    g, at = globe(W - LEFT, H, 290, 372, 330, -20, 14, 98, 6, sunat=(613, 340, 40))
    card('sunrise', g, ['Where the', 'sun comes up', 'next, live'], ['Live cams that look into', 'the morning, all day long'])

def dots(g, at, pts, col, s, alpha=235):      # pts: [lat, lon]; only those on this side
    lay = Image.new('RGBA', g.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay); r = s * Z
    for la, lo in pts:
        p = at(lo, la)
        if p: d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=col + (alpha,))
    glow = lay.filter(ImageFilter.GaussianBlur(3 * Z)); g = Image.alpha_composite(g.convert('RGBA'), glow); return Image.alpha_composite(g, lay).convert('RGB')

def side(at, lon0, lat0):      # the same as at(), but nothing for a place on the far side
    a, b = math.radians(lat0), math.radians(lon0)
    return lambda lo, la: at(lo, la) if math.sin(a) * math.sin(math.radians(la)) + math.cos(a) * math.cos(math.radians(la)) * math.cos(math.radians(lo) - b) > .06 else None

def world():      # every cam of the site as a dot; the places come from the list that build.js writes with WTC_DUMP=<file>
    import json, tempfile
    L = json.load(open(os.environ.get('WTC_DUMP') or os.path.join(tempfile.gettempdir(), 'x9.json'), encoding='utf-8')); pts = [(c['lat'], c['lon']) for c in L if c.get('lat') is not None and c.get('lon') is not None]
    g, at = globe(W - LEFT, H, 350, 330, 292, -28, 30, -46, 12); g = dots(g, side(at, -28, 30), pts, (255, 84, 64), 1.7)
    card('map', g, ['Live webcam', 'map of', 'the world'], ['Every dot is a cam you can', 'open. Pick a place and look'])

def california():
    g, at = globe(W - LEFT, H, 330, 372, 372, -112, 33, -128, 2); x, y = [v / Z for v in at(-120.2, 38.6)]; d = ImageDraw.Draw(g)
    for r, w in ((13, 5), (30, 3), (50, 2)): d.ellipse([(x - r) * Z, (y - r) * Z, (x + r) * Z, (y + r) * Z], outline=(255, 92, 70), width=w * Z)
    d.ellipse([(x - 5) * Z, (y - 5) * Z, (x + 5) * Z, (y + 5) * Z], fill=(255, 255, 255)); card('california-storm', g, ['California’s', 'New Year', 'storm, live'], ['Mountain passes, ski slopes', 'and the coast, cam by cam'])

def wall():      # a television with six of our own small daylight pictures of US park and river cams (public domain)
    w, h = (W - LEFT) * Z, H * Z; y = np.linspace(0, 1, h)[:, None, None]; g = np.zeros((h, w, 3)) + np.array([232, 224, 211]) * (1 - y) + np.array([206, 194, 177]) * y; g = Image.fromarray(g.astype(np.uint8)); d = ImageDraw.Draw(g)
    X, Y, TW, TH, B, G = 36 * Z, 96 * Z, 628 * Z, 372 * Z, 12 * Z, 6 * Z; sh = Image.new('RGBA', g.size, (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([X + 6 * Z, Y + 20 * Z, X + TW - 6 * Z, Y + TH + 26 * Z], 16 * Z, fill=(60, 45, 30, 120))
    g = Image.alpha_composite(g.convert('RGBA'), sh.filter(ImageFilter.GaussianBlur(16 * Z))).convert('RGB'); d = ImageDraw.Draw(g)
    d.rounded_rectangle([X + 52 * Z, H * Z - 98 * Z, X + TW - 52 * Z, H * Z - 90 * Z], 3 * Z, fill=(150, 122, 92)); d.rectangle([0, H * Z - 90 * Z, w, h], fill=(171, 143, 112)); d.rectangle([0, H * Z - 90 * Z, w, H * Z - 87 * Z], fill=(134, 108, 80))
    d.polygon([(X + TW // 2 - 90 * Z, H * Z - 98 * Z), (X + TW // 2 + 90 * Z, H * Z - 98 * Z), (X + TW // 2 + 50 * Z, Y + TH), (X + TW // 2 - 50 * Z, Y + TH)], fill=(38, 41, 48)); d.rounded_rectangle([X, Y, X + TW, Y + TH], 12 * Z, fill=(24, 27, 33))
    ids = [('lake-mcdonald-glacier-np', .5), ('grand-canyon-yavapai-point', .5), ('north-cascades-national-park', .5), ('point-reyes-national-seashore', .6), ('kilauea-summit-v1cam-west-halema', .5), ('colorado-river-at-lees-ferry-red', .5)]
    names = os.listdir(os.path.join(S, 'thumbs')); tw, th = (TW - 2 * B - 2 * G) // 3, (TH - 2 * B - G) // 2
    for n, (i, ax) in enumerate(ids):
        m = Image.open(os.path.join(S, 'thumbs', next(x for x in names if x.startswith(i)))).convert('RGB'); m = m.crop((0, int(m.height * .09), m.width, int(m.height * .89))); k = max(tw / m.width, th / m.height); m = m.resize((math.ceil(m.width * k), math.ceil(m.height * k)), Image.LANCZOS)
        x, yy = round((m.width - tw) * ax), (m.height - th) // 2; g.paste(m.crop((x, yy, x + tw, yy + th)), (X + B + (n % 3) * (tw + G), Y + B + (n // 3) * (th + G)))
    card('wall', g, ['A wall of', 'live cams', 'for your TV'], ['Pick your own or let it run.', 'Free, nothing to install'])

def eclipse(key, when, size, cx, cy, r, lon0, lat0, labels=()):      # the Earth with the shadow of the Moon at that moment and the path of the middle of the shadow, in its real width; the sums are in src/eclipse.js
    import json, subprocess
    js = "const E=require('./src/eclipse.js'),[k,w]=process.argv.slice(1),t=Date.parse(w),g=[],p=[];for(let a=90;a>=-90;a-=.25){const r=[];for(let o=-180;o<=180;o+=.25)r.push(Math.round(1000*E.coveredAt(k,a,o,t)));g.push(r)}for(let m=-240;m<=240;m+=.5){const c=E.middleAt(k,t+m*6e4);if(c)p.push(c)}console.log(JSON.stringify({g,p,s:E.sunOver(k,t)}))"
    J = json.loads(subprocess.run(['node', '-e', js, key, when], cwd=R0, capture_output=True, text=True, check=True).stdout); G = np.asarray(J['g'], dtype=np.float32) / 1000
    shade = lambda la, lo: .95 * G[np.clip(np.round((90 - la) * 4), 0, 720).astype(int), np.clip(np.round((lo + 180) * 4), 0, 1440).astype(int)] ** 1.7
    g, at = globe(size[0], size[1], cx, cy, r, lon0, lat0, J['s'][1], J['s'][0], shade=shade); see = side(at, lon0, lat0); pts = [q for q in (see(lo, la) for la, lo in J['p']) if q]; wide = max(3, round(r * Z * {'ring': 281.5, 'tota': 257.7}[key[:4]] / 6371))
    for w, c in ((wide, (255, 190, 70, 105)), (max(3, 2 * Z), (255, 214, 120, 255))):
        m = Image.new('L', g.size, 0); k = ImageDraw.Draw(m); k.line(pts[::4] + pts[-1:], fill=c[3], width=w)      # a mask, so that the joints do not show; a dot on every joint closes the gaps
        for q in pts[4:-4]: k.ellipse([q[0] - w / 2, q[1] - w / 2, q[0] + w / 2, q[1] + w / 2], fill=c[3])
        g.paste(Image.new('RGB', g.size, c[:3]), (0, 0), m)
    d = ImageDraw.Draw(g)
    for t, la, lo, *dot in labels:
        if dot: x, y = at(dot[1], dot[0]); d.ellipse([x - 8 * Z, y - 8 * Z, x + 8 * Z, y + 8 * Z], fill='#ffffff', outline='#101a2b', width=3 * Z)
        x, y = at(lo, la); d.text((x, y), t, font=f('segoeuib.ttf', 44 * Z), fill='#ffffff', anchor='mm', stroke_width=3 * Z, stroke_fill='#101a2b')
    return g

def path(name, g):      # a picture for the page itself
    g = g.resize((g.width // Z, g.height // Z), Image.LANCZOS); p = os.path.join(S, name + '.jpg'); g.save(p, quality=84, optimize=True, progressive=True); print(os.path.basename(p), g.size, os.path.getsize(p) // 1024, 'kB')

def storms():      # the US cams that the page /live/storms watches, as lights on the evening side of the Earth
    import json, tempfile
    L = json.load(open(os.environ.get('WTC_DUMP') or os.path.join(tempfile.gettempdir(), 'x9.json'), encoding='utf-8')); pts = [(c['lat'], c['lon']) for c in L if c.get('country') == 'US' and c.get('lat') is not None]
    g, at = globe(W - LEFT, H, 350, 400, 430, -98, 33, -196, -8, night=.9); g = dots(g, side(at, -98, 33), pts, (255, 206, 84), 2)
    card('storms', g, ['Live storm', 'cams'], ['Every dot is a live cam. See', 'which are in a storm warning'], top=236, size=64)

RING, TOTAL = ('ring-february-2027', '2027-02-06T15:28:00Z'), ('total-august-2027', '2027-08-02T08:48:00Z')
def ring():
    path('ring-eclipse-2027', eclipse(*RING, (900, 620), 430, 290, 560, -36, -18, [('Argentina', -27.5, -64), ('Brazil', -9, -52), ('Ghana', 11.5, -2)]))
    card('ring-eclipse', eclipse(*RING, (W - LEFT, H), 400, 300, 470, -38, -20), ['Ring of fire', 'eclipse, live:', '6 February'], ['Cams in its path, and the', 'minute it gets to each one'])

def total():
    path('total-eclipse-2027', eclipse(*TOTAL, (900, 620), 440, 330, 620, 15, 27, [('Spain', 42, -3.5), ('Egypt', 22, 26.5), ('Mecca', 26, 45, 21.42, 39.83)]))
    card('total-eclipse', eclipse(*TOTAL, (W - LEFT, H), 350, 330, 450, 14, 27), ['The day it', 'goes dark:', '2 August 2027'], ['Live cams in the path of the', 'eclipse, with the exact times'])

CARDS = {'storms': storms, 'ring-eclipse': ring, 'total-eclipse': total, 'new-year': newyear, 'first-sunrise': sunrise, 'sunrise': anyday, 'map': world, 'california-storm': california, 'wall': wall}
for n in (sys.argv[1:] or CARDS): CARDS[n]()
