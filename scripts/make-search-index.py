#!/usr/bin/env python3
"""Rebuilds assets/search-index.json from the pages (title, meta description, first ~1500 characters of <main> text).
Run from the site root before a release:  python3 scripts/make-search-index.py"""
import glob, html, json, re
SKIP = {'offline.html', '404.html', 'search.html'}
out = []
for p in sorted(glob.glob('*.html') + glob.glob('*/*.html')):
    if p in SKIP: continue
    s = open(p, encoding='utf8').read()
    t = re.search(r'<title>(.*?)</title>', s, re.S); d = re.search(r'name="description" content="([^"]*)"', s)
    m = re.search(r'<main[^>]*>(.*?)</main>', s, re.S)
    if not (t and d and m): continue
    body = re.sub(r'<(script|style|svg|noscript)\b.*?</\1>', ' ', m.group(1), flags=re.S)
    x = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', body))).strip()[:1500]
    out.append({'u': '/' if p == 'index.html' else '/' + p, 't': html.unescape(t.group(1)).strip(), 'd': html.unescape(d.group(1)).strip(), 'x': x})
json.dump(out, open('assets/search-index.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'pages indexed')
