# The picture people see when somebody shares a link to a page that has no picture of its own (home, map, wall ...): src/static/share.jpg, 1200x630.
# Four of our own small daylight pictures of US park and river cams (public domain), our logo and one line.   python research/share-picture.py
from PIL import Image, ImageDraw, ImageFont
import os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = os.path.join(R, 'src', 'static')
W, H, G = 1200, 630, 10
img = Image.new('RGB', (W, H), '#fbfaf6'); d = ImageDraw.Draw(img)
left = 500                                                        # the words stand here, the pictures to the right of it
pics = [('lake-mcdonald-glacier-np', .55), ('grand-canyon-yavapai-point', .6), ('point-reyes-national-seashore', .5), ('santa-cruz-beach-and-wharf', .5)]
w, h = (W - left - G) // 2, (H - G) // 2
for n, (i, at) in enumerate(pics):
    m = Image.open(os.path.join(S, 'thumbs', i + '.jpg')).convert('RGB')
    m = m.crop((0, int(m.height * .09), m.width, int(m.height * .9)))   # without the date and the stamp of the operator
    k = max(w / m.width, h / m.height); m = m.resize((round(m.width * k), round(m.height * k)), Image.LANCZOS)
    x, y = round((m.width - w) * at), (m.height - h) // 2
    img.paste(m.crop((x, y, x + w, y + h)), (left + (n % 2) * (w + G), (n // 2) * (h + G)))
f = lambda name, size: ImageFont.truetype(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts', name), size)
icon = Image.open(os.path.join(S, 'logo-icon.png')).convert('RGBA'); word = Image.open(os.path.join(S, 'logo-word.png')).convert('RGBA')
icon = icon.resize((71, 77), Image.LANCZOS); ww = 340; word = word.resize((ww, round(word.height * ww / word.width)), Image.LANCZOS)
img.paste(icon, (44, 120), icon); img.paste(word, (44 + 71 + 12, 120 + (77 - word.height) // 2), word)
y = 240
for line in ['Live webcams', 'from all over', 'the world']:
    d.text((44, y), line, font=f('segoeuib.ttf', 58), fill='#18212f'); y += 70
d.text((44, y + 22), 'Pick a place, or press Surprise me', font=f('segoeui.ttf', 26), fill='#4b5568')
img.save(os.path.join(S, 'share.jpg'), quality=86, optimize=True, progressive=True)
print('share.jpg', os.path.getsize(os.path.join(S, 'share.jpg')) // 1024, 'kB')
