import io, os, re, glob
from lxml import html as LH

files = ['index-en.html'] + sorted(glob.glob('reports/*-en.html'))
problems = []
for f in files:
    doc = LH.parse(f).getroot()
    ids = [e.get('id') for e in doc.iter() if isinstance(e.tag, str) and e.get('id')]
    dup = {i for i in ids if ids.count(i) > 1}
    if dup:
        problems.append(f'{f}: duplicate ids {sorted(dup)}')
    base = os.path.dirname(os.path.abspath(f))
    for a in doc.iter('a'):
        href = a.get('href') or ''
        if href.startswith('#') and len(href) > 1:
            if href[1:] not in ids:
                problems.append(f'{f}: anchor {href} missing')
        elif href and not href.startswith(('#', 'http', 'mailto', 'tel', 'javascript:')):
            local = href.split('#')[0]
            if local and not os.path.exists(os.path.normpath(os.path.join(base, local))):
                problems.append(f'{f}: missing local file {href}')

css = io.open('en.css', encoding='utf-8').read()
if css.count('{') != css.count('}'):
    problems.append('en.css: unbalanced braces %d/%d' % (css.count('{'), css.count('}')))
if '@import' in css and css.index('@import') > css.index(':root'):
    problems.append('en.css: @import must come before rules')

print('PROBLEMS:', len(problems))
for p in problems:
    print(' -', p)
print('files checked:', len(files))
