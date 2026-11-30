import io, json
from difflib import SequenceMatcher
from lxml import html as LH

src = LH.parse('index.html').getroot()
en = LH.parse('index-en.html').getroot()


def sig(el):
    return (el.tag, el.get('id') or '', tuple(sorted((el.get('class') or '').split())),
            tuple(sorted((k, v) for k, v in el.attrib.items() if k.startswith('data-'))),
            el.get('aria-label') is not None or el.get('alt') is not None)


def seq(root):
    out = []
    for el in root.iter():
        if isinstance(el.tag, str):
            out.append(el)
    return out


s, e = seq(src), seq(en)
ss = [sig(x) for x in s]
es = [sig(x) for x in e]
sm = SequenceMatcher(None, ss, es, autojunk=False)
lines = []
for tag, i1, i2, j1, j2 in sm.get_opcodes():
    if tag == 'equal':
        continue
    if tag == 'insert':
        lines.append('SOURCE-ONLY (%d elements):' % (i2 - i1))
        for x in s[i1:i2]:
            attrs = dict(x.attrib)
            txt = (x.text or '').strip()
            lines.append('  <%s %s> text=%r' % (x.tag, json.dumps(attrs, ensure_ascii=True)[:400], txt[:80]))
    elif tag == 'delete':
        lines.append('ENGLISH-ONLY (%d elements):' % (j2 - j1))
        for x in e[j1:j2]:
            lines.append('  <%s class=%r>' % (x.tag, x.get('class')))
    else:
        lines.append('REPLACE source %d..%d vs english %d..%d' % (i1, i2, j1, j2))
        for x, y in zip(s[i1:i2], e[j1:j2]):
            if sig(x) != sig(y):
                lines.append('  source <%s %s> / english <%s %s>' % (
                    x.tag, dict(x.attrib), y.tag, dict(y.attrib)))
io.open('.review/sync.txt', 'w', encoding='utf-8').write('\n'.join(lines))
print('\n'.join(lines))
