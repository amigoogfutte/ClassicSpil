#!/usr/bin/env python3
"""Kør efter hver ændring: laver sw.js med liste over alle filer og nyt versionsnummer."""
import hashlib, json, os, datetime, glob, re
ROOT = os.path.dirname(os.path.abspath(__file__))
SKIP = {'sw.js', 'build.py', 'README.md', 'CLAUDE.md', 'hacs.json'}

# Alle spil skal have luk-knappen med "Er du sikker?" (luk.js). Mangler den, sættes den ind her – før spillets egen kode.
LUK = '<script src="../../luk.js"></script>'
for side in sorted(glob.glob(os.path.join(ROOT, 'games', '*', 'index.html'))):
    t = open(side, encoding='utf-8').read()
    if 'luk.js' in t: continue
    n, antal = re.subn(r'(</title>)', lambda m: m.group(1) + '\n' + LUK, t, count=1)
    if not antal: raise SystemExit('Kan ikke sætte luk-knappen ind i ' + side + ' – der mangler <title>')
    open(side, 'w', encoding='utf-8').write(n)
    print('Luk-knap sat ind i', os.path.basename(os.path.dirname(side)))

files, h = [], hashlib.sha256()
for d, dirs, fs in os.walk(ROOT):
    dirs[:] = sorted(x for x in dirs if not x.startswith('.') and x != 'custom_components')
    for f in sorted(fs):
        rel = os.path.relpath(os.path.join(d, f), ROOT).replace(os.sep, '/')
        if f.startswith('.') or rel in SKIP: continue
        files.append(rel); h.update(rel.encode()); h.update(open(os.path.join(ROOT, rel), 'rb').read())
ver = h.hexdigest()[:10]
stamp = datetime.datetime.now().strftime('%d.%m.%Y %H:%M')
json.dump({'version': ver, 'dato': stamp}, open(os.path.join(ROOT, 'version.json'), 'w'))
files.append('version.json')
tpl = open(os.path.join(ROOT, 'sw.template.js')).read()
files = [f for f in files if f != 'sw.template.js']
open(os.path.join(ROOT, 'sw.js'), 'w').write(tpl.replace('__VERSION__', ver).replace('__FILES__', json.dumps(['./'] + files)))
print('Version', ver, len(files), 'filer')
