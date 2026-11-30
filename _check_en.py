#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""QA checker for the English edition of the Savor China site.

Usage:
    python _check_en.py <english-file> --source <chinese-source> [--final]

Checks:
  1. DOM structure of the English file mirrors the Chinese source (tags,
     classes, ids, data-*, styles, normalized links, text presence).
  2. No untranslated Chinese left, except the agreed decorative glyphs and
     the deliberate "中文" language-switch link.
  3. No full-width Chinese punctuation in the English text.
  4. Local links / assets resolve (missing -en pages are warnings until --final).
  5. English-edition head wiring: lang="en", en.css, alternate hreflang,
     language switch, script-en.js on the index page.
"""

import argparse
import os
import re
import sys

from lxml import html as LH

CJK = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]")
CJK_PUNCT = re.compile(r"[\u3000-\u303f\uff01-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65]")

DEFAULT_ALLOWED = "味食记汇寻鲁川粤苏浙闽湘徽知"

SKIP_TARGET_TAGS = set()
VALUE_FREE_ATTRS = {"alt", "aria-label", "title", "content", "lang", "hreflang"}


def norm_href(v):
    v = v or ""
    v = re.sub(r"([A-Za-z0-9_-]+)-en\.(html|js)", r"\1.\2", v)
    return v


def ancestor_has_class(el, cls):
    cur = el
    while cur is not None:
        if cls in (cur.get("class") or "").split():
            return True
        cur = cur.getparent()
    return False


def ignored_in_target(el):
    tag = el.tag
    if tag == "link":
        href = el.get("href") or ""
        if href.endswith("en.css") or el.get("rel") == "alternate":
            return True
    if tag == "a" and "lang-switch" in (el.get("class") or "").split():
        return True
    return False


def signature(el):
    attrs = {}
    for k, v in el.attrib.items():
        if k in VALUE_FREE_ATTRS:
            attrs[k] = "<text>"
        elif k in ("href", "src"):
            attrs[k] = norm_href(v)
        else:
            attrs[k] = v
    return (
        el.tag,
        el.get("id") or "",
        tuple(sorted((el.get("class") or "").split())),
        tuple(sorted(attrs.items())),
    )


def elements(doc, target):
    out = []
    for el in doc.iter():
        if not isinstance(el.tag, str):
            continue
        if target and ignored_in_target(el):
            continue
        out.append(el)
    return out


def has_direct_text(el):
    return bool((el.text or "").strip())


def path(el):
    return el.getroottree().getpath(el)


def walk_text(el, hidden, out):
    if not isinstance(el.tag, str):
        return
    cls = (el.get("class") or "").split()
    hidden = hidden or el.get("aria-hidden") == "true" or "lang-switch" in cls
    if el.tag not in ("script", "style") and (el.text or "").strip():
        out.append((path(el), hidden, el.text.strip()))
    for child in el:
        walk_text(child, hidden, out)
        if isinstance(child.tag, str):
            pass
    if el.tail and el.tail.strip():
        out.append((path(el) + "/tail", hidden, el.tail.strip()))


def check(src_path, en_path, allowed, final):
    issues, warnings = [], []

    src_doc = LH.parse(src_path).getroot()
    en_doc = LH.parse(en_path).getroot()

    # ---------- structure ----------
    src_els = elements(src_doc, False)
    en_els = elements(en_doc, True)
    if len(src_els) != len(en_els):
        issues.append("Element count differs: source=%d english=%d" % (len(src_els), len(en_els)))
    else:
        diff = 0
        for i, (a, b) in enumerate(zip(src_els, en_els)):
            if signature(a) != signature(b):
                diff += 1
                if diff <= 8:
                    issues.append(
                        "Element #%d differs:\n  source: %s\n  english: %s\n  path: %s"
                        % (i, signature(a)[:3], signature(b)[:3], path(b))
                    )
        if diff:
            issues.append("Structural mismatches: %d" % diff)
        # text presence (each element that had text must still have text)
        text_diff = 0
        for a, b in zip(src_els, en_els):
            if has_direct_text(a) != has_direct_text(b):
                # The hero headline is a deliberate exception: the English title
                # keeps the same tag structure but may move its text into the
                # nested accent span (e.g. <span><span class="red">Savor</span></span>).
                if ancestor_has_class(b, "hero-title"):
                    continue
                text_diff += 1
                if text_diff <= 8:
                    issues.append("Text presence differs at %s (source_has_text=%s, english_has_text=%s)"
                                  % (path(b), has_direct_text(a), has_direct_text(b)))
        if text_diff:
            issues.append("Text-presence mismatches: %d" % text_diff)

    # ---------- Chinese left over ----------
    src_texts, en_texts = [], []
    walk_text(src_doc, False, src_texts)
    walk_text(en_doc, False, en_texts)
    leftovers = []
    for p, hidden, text in en_texts:
        if hidden:
            continue
        chars = CJK.findall(text)
        bad = [c for c in chars if c not in allowed]
        if bad:
            leftovers.append((p, text, "".join(bad)))
    for p, hidden, text in en_texts:
        if hidden:
            continue
        punch = CJK_PUNCT.findall(text)
        if punch:
            leftovers.append((p + " [punct]", text, "".join(sorted(set(punch)))))
    if leftovers:
        issues.append("Untranslated Chinese / full-width punctuation (%d):" % len(leftovers))
        for p, text, bad in leftovers[:24]:
            issues.append("  %s -> %r  extra=%r" % (p, text[:60], bad))

    # ---------- head wiring ----------
    lang = en_doc.get("lang") or ""
    if lang != "en":
        issues.append('<html lang> is %r, expected "en"' % lang)
    links = [(l.get("href") or "") for l in en_doc.iter("link")]
    if not any(h.endswith("en.css") for h in links):
        issues.append("en.css stylesheet link is missing")
    if not any((l.get("rel") or "") == "alternate" for l in en_doc.iter("link")):
        issues.append('alternate hreflang link is missing')
    switches = [a for a in en_doc.iter("a") if "lang-switch" in (a.get("class") or "").split()]
    if not switches:
        issues.append("language switch link is missing")
    for a in switches:
        if not (a.get("href") or "").endswith(".html"):
            issues.append("language switch does not point to a page")
    title = en_doc.findtext(".//title") or ""
    if CJK.search(title):
        issues.append("Chinese left in <title>: %r" % title)
    for meta in en_doc.iter("meta"):
        if meta.get("name") == "description" and CJK.search(meta.get("content") or ""):
            issues.append("Chinese left in meta description")
        if meta.get("property") in ("og:title", "og:description") and CJK.search(meta.get("content") or ""):
            issues.append("Chinese left in %s" % meta.get("property"))

    # ---------- local links ----------
    base = os.path.dirname(os.path.abspath(en_path))
    for el in en_doc.iter():
        if not isinstance(el.tag, str):
            continue
        for attr in ("href", "src"):
            v = el.get(attr)
            if not v or v.startswith(("#", "http:", "https:", "mailto:", "data:", "tel:")):
                continue
            local = v.split("#")[0].split("?")[0]
            if not local:
                continue
            target = os.path.normpath(os.path.join(base, local))
            if not os.path.exists(target):
                if "-en.html" in local or "index-en" in local:
                    (issues if final else warnings).append("Missing English page (link): %s" % local)
                elif el.tag == "link" and local.endswith("en.css"):
                    issues.append("Missing en.css at %s" % local)
                else:
                    issues.append("Missing local asset: %s" % local)

    # ---------- expected wiring per page ----------
    scripts = [(s.get("src") or "") for s in en_doc.iter("script")]
    if os.path.basename(en_path) == "index-en.html":
        if not any(s.endswith("script-en.js") for s in scripts):
            issues.append("index-en.html must load script-en.js")
        if any(s.endswith("script.js") and "script-en" not in s for s in scripts):
            issues.append("index-en.html should not load the Chinese script.js")
    else:
        if not any(s.endswith("reports.js") for s in scripts):
            issues.append("report page must load reports.js")
        back = [a.get("href") for a in en_doc.iter("a") if a.get("href") and "index-en.html" in a.get("href")]
        if not back:
            issues.append("report page has no link back to index-en.html")

    return issues, warnings


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("file")
    ap.add_argument("--source", required=True)
    ap.add_argument("--allow", default=DEFAULT_ALLOWED)
    ap.add_argument("--final", action="store_true")
    args = ap.parse_args()

    if not os.path.exists(args.file):
        print("FAIL: missing file %s" % args.file)
        return 1
    if not os.path.exists(args.source):
        print("FAIL: missing source %s" % args.source)
        return 1

    issues, warnings = check(args.source, args.file, set(args.allow), args.final)
    for w in warnings:
        print("WARN:", w)
    for i in issues:
        print("ERROR:", i)
    if issues:
        print("RESULT: FAIL (%d issue(s), %d warning(s))" % (len(issues), len(warnings)))
        return 1
    print("RESULT: PASS (%d warning(s))" % len(warnings))
    return 0


if __name__ == "__main__":
    sys.exit(main())
