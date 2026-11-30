import io, re, glob

for p in sorted(glob.glob('reports/*-en.html')):
    t = io.open(p, encoding='utf-8').read()
    print('=====', p)
    print(' labels:', [re.sub(r'<[^>]+>', ' | ', m).replace('  ', ' ') for m in re.findall(r'<p class="rpt-label">.*?</p>', t)])
    print(' summary:', set(re.findall(r'<summary>(.*?)</summary>', t)))
    print(' dt:', re.findall(r'<dt>(.*?)</dt>', t)[:6])
    print(' counts:', re.findall(r'rpt-ch-count">(.*?)<', t), re.findall(r'rpt-chapter-count">(.*?)<', t))
    print(' data-labels:', re.findall(r'rpt-data-label">(.*?)<', t))
    print(' closing cite:', re.findall(r'<cite>(.*?)</cite>', t))
    print(' footer:', re.findall(r'<footer class="rpt-footer">(.*?)</footer>', t, re.S)[0][:400].replace('\n', ' '))
