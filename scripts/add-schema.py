#!/usr/bin/env python3
"""Add missing JSON-LD. Safe to re-run: pages that already have the markup are skipped.
- facts/*.html and g/*.html: BreadcrumbList (they already carry ClaimReview / DefinedTerm)
- hub and legal pages with no JSON-LD: a WebPage-family type plus BreadcrumbList
Run from the site root:  python3 scripts/add-schema.py"""
import re, os, glob, json, html as H
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
SITE = 'https://cryptvance.netlify.app'

def crumbs(items):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': u} for i, (n, u) in enumerate(items)]}

def block(data):
    return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + '</script>'

def inject(s, data):
    return s.replace('</head>', block(data) + '</head>', 1)

def h1(s):
    return H.unescape(re.sub('<[^>]+>', '', re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S).group(1))).strip()

n = 0
for folder, label, hub in (('facts', 'Fact checks', 'facts.html'), ('g', 'Glossary', 'glossary.html')):
    for f in sorted(glob.glob(f'{folder}/*.html')):
        s = open(f, encoding='utf8').read()
        if 'BreadcrumbList' in s: continue
        data = {'@context': 'https://schema.org', **crumbs([('Home', SITE + '/'), (label, f'{SITE}/{hub}'), (h1(s), f'{SITE}/{f}')])}
        open(f, 'w', encoding='utf8').write(inject(s, data)); n += 1

HUBS = {  # page: (schema type, breadcrumb label)
 'about': 'AboutPage', 'contact': 'ContactPage', 'support': 'WebPage', 'privacy': 'WebPage', 'disclaimer': 'WebPage',
 'course': 'CollectionPage', 'quizzes': 'CollectionPage', 'news': 'CollectionPage', 'halving': 'WebPage',
 'security': 'CollectionPage', 'scams': 'CollectionPage', 'facts': 'CollectionPage', 'guides': 'CollectionPage', 'glossary': 'CollectionPage'}
for name, typ in HUBS.items():
    f = f'{name}.html'; s = open(f, encoding='utf8').read()
    if 'ld+json' in s: continue
    title = H.unescape(re.search(r'<title>(.*?)</title>', s, re.S).group(1)).split(' | ')[0].strip()
    desc = H.unescape(re.search(r'<meta name="description" content="([^"]*)"', s).group(1))
    url = f'{SITE}/{f}'
    data = {'@context': 'https://schema.org', '@graph': [
        {'@type': typ, 'name': title, 'description': desc, 'url': url, 'inLanguage': 'en',
         'isPartOf': {'@type': 'WebSite', 'name': 'Cryptvance', 'url': SITE + '/'}},
        crumbs([('Home', SITE + '/'), (title, url)])]}
    open(f, 'w', encoding='utf8').write(inject(s, data)); n += 1
print('pages updated:', n)
