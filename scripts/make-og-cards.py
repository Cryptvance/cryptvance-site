#!/usr/bin/env python3
"""Generate one 1200x630 social card per fact, security, glossary, guide and scam page.
Run from the site root:  python3 scripts/make-og-cards.py
Needs Pillow and the Inter OTF fonts (https://rsms.me/inter/). Output goes to /og/<folder>-<slug>.png
and each page's og:image / twitter:image / Article image are pointed at its card."""
import re, glob, os, html as H, json, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
SITE = 'https://cryptvance.netlify.app'
FD = os.environ.get('INTER_DIR', '/usr/share/fonts/opentype/inter')
def font(w, size): return ImageFont.truetype(f'{FD}/Inter-{w}.otf', size)

BG, TEAL, GOLD, INK, MUTED = '#0b1020', '#2de2c4', '#e0bf7a', '#e6fffa', '#9aa7c0'
RED = '#ff7b7b'
FOLDERS = {  # folder: (badge text, default colour)
  'facts': (None, TEAL), 'security': ('SECURITY TIP', TEAL), 'g': ('GLOSSARY', GOLD),
  'guides': ('GUIDE', TEAL), 'scams': ('SCAM ALERT', RED)}
VERDICT = {'Myth': RED, 'Scam': RED, 'Misleading': GOLD, 'True': TEAL, 'Mostly true': TEAL}

def base():
    W, Hh = 1200, 630
    im = Image.new('RGB', (W, Hh), BG)
    # soft top-left glow like og-image.png
    glow = Image.new('RGB', (W, Hh), '#1a2250')
    mask = Image.radial_gradient('L').resize((1500, 1500)).crop((0, 0, W, Hh)).point(lambda p: max(0, 255 - p) // 2)
    mask = mask.resize((W, Hh))
    im.paste(glow, (0, 0), mask)
    return im

def wrap(draw, text, f, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines

def fit_title(draw, text, maxw=1070, maxh=300):
    for size in range(120, 47, -4):
        f = font('ExtraBold', size)
        lines = wrap(draw, text, f, maxw)
        if len(lines) <= 3 and len(lines) * size * 1.12 <= maxh: return f, lines, size
    f = font('ExtraBold', 48); return f, wrap(draw, text, f, maxw)[:3], 48

def pill(draw, xy_right, y, text, colour):
    f = font('ExtraBold', 26); tw = draw.textlength(text, font=f) + len(text) * 2.6
    pad = 26; x1 = xy_right; x0 = x1 - tw - pad * 2
    draw.rounded_rectangle((x0, y, x1, y + 58), radius=29, outline=colour, width=3)
    # letter-spaced text
    x = x0 + pad
    for ch in text:
        draw.text((x, y + 13), ch, font=f, fill=colour); x += draw.textlength(ch, font=f) + 2.6

def card(title, desc, badge, colour, out):
    im = base(); d = ImageDraw.Draw(im)
    mark = Image.open('assets/logo-mark-156.png').convert('RGBA').resize((84, 84), Image.LANCZOS)
    im.paste(mark, (64, 52), mark)
    f = font('ExtraBold', 34); x = 170
    for ch in 'CRYPTVANCE':
        d.text((x, 72), ch, font=f, fill=INK); x += d.textlength(ch, font=f) + 7
    pill(d, 1136, 62, badge, colour)
    # Layout: title + description are measured first, then centred in the band between header and footer.
    df = font('Medium', 31)
    dl = wrap(d, desc, df, 1050)
    if len(dl) > 2:
        dl = dl[:2]; dl[1] = dl[1].rstrip(' ,;:.') + '…'
    desc_h = len(dl) * 44
    top, bottom = 165, 535
    tf, lines, size = fit_title(d, title, maxh=(bottom - top) - desc_h - 30)
    title_h = int(len(lines) * size * 1.12)
    y = top + ((bottom - top) - (title_h + 30 + desc_h)) // 2
    for ln in lines:
        d.text((64, y), ln, font=tf, fill=INK); y += int(size * 1.12)
    y += 30
    for ln in dl:
        d.text((64, y), ln, font=df, fill=MUTED); y += 44
    d.text((64, 560), 'cryptvance.netlify.app', font=font('Bold', 32), fill=GOLD)
    d.text((1136 - d.textlength('Crypto, decoded.', font=font('Bold', 28)), 562), 'Crypto, decoded.', font=font('Bold', 28), fill=MUTED)
    # 8-bit palette keeps each card around 20-35 KB
    q = im.quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q.save(out, optimize=True)

def sub(pattern, repl, s, count=1):
    return re.sub(pattern, repl, s, count=count)

def main():
    done = 0
    for folder, (fixed, colour) in FOLDERS.items():
        for f in sorted(glob.glob(f'{folder}/*.html')):
            s = open(f, encoding='utf8').read()
            slug = os.path.basename(f)[:-5]
            title = H.unescape(re.sub('<[^>]+>', '', re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S).group(1))).strip()
            desc = H.unescape(re.search(r'<meta name="description" content="([^"]*)"', s).group(1))
            badge, col = fixed, colour
            if folder == 'facts':
                m = re.search(r'"alternateName": "([^"]+)"', s)
                label = m.group(1) if m else 'Fact check'
                badge, col = label.upper(), VERDICT.get(label, TEAL)
            out = f'og/{folder}-{slug}.png'
            card(title, desc, badge, col, out)
            url = f'{SITE}/{out}'
            s2 = re.sub(r'(<meta property="og:image" content=")[^"]*', r'\g<1>' + url, s)
            s2 = re.sub(r'(<meta name="twitter:image" content=")[^"]*', r'\g<1>' + url, s2)
            s2 = s2.replace(f'"image": ["{SITE}/og-image.png"]', f'"image": ["{url}"]')
            s2 = s2.replace(f'"image": ["{SITE}/og/{folder}-{slug}.png"]', f'"image": ["{url}"]')
            if s2 != s: open(f, 'w', encoding='utf8').write(s2)
            done += 1
    print('cards:', done)

if __name__ == '__main__': main()
