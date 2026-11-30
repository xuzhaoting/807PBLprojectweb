# English Edition — Independent QA Report

Reviewer: `qa-review-2` · 2026-11-17 · Site root: `C:\Users\Erin Xu\Desktop\web`
Scope: `index-en.html`, `reports/{yue,su,xiang,lu,zhe}-cai-en.html`, shared `en.css` / `script-en.js` (read-only review).
Reference: `index.html`, `reports/{yue,su,xiang,lu,zhe}-cai.html`, `.translation-guide.md`.
Source state: the Chinese site was updated to the **5-poster** version (`artifact--shaguo` / 砂锅双鱼) at 16:34–16:35, and `index-en.html` / `script-en.js` were synced by the Lead at 16:40. This review targets that current state.

## Checker results

`_check_en.py <en> --source <zh> --final`, run from the workspace root after the sync — **all six PASS**:

| Page | Result |
|---|---|
| `index-en.html` | `RESULT: PASS (0 warning(s))` |
| `reports/yue-cai-en.html` | `RESULT: PASS (0 warning(s))` |
| `reports/su-cai-en.html` | `RESULT: PASS (0 warning(s))` |
| `reports/xiang-cai-en.html` | `RESULT: PASS (0 warning(s))` |
| `reports/lu-cai-en.html` | `RESULT: PASS (0 warning(s))` |
| `reports/zhe-cai-en.html` | `RESULT: PASS (0 warning(s))` |

`node --check script-en.js` → exit 0. A transient failure seen mid-review (index 5-poster source vs still-4-poster English, `source=1138 english=1088`) disappeared after the Lead's sync; the current English index really does contain the 5th artifact, five-poster meta/og/h2/intro, `data-count` 05 and lightbox `01 / 05`.

Independent scans: no Chinese characters outside the allow-list `味食记汇寻鲁川粤苏浙闽湘徽知` (only the two `中文` switches remain); no full-width punctuation; all numeric tokens match the Chinese source page-for-page; all alt/aria-label/title attributes are translated; all speaker notes are translated and none is missing (text-presence is covered per element by the checker).

## Must-fix

1. `reports/su-cai-en.html:46` — group member is rendered **Zhang Luyi**, but the Chinese original (`reports/su-cai.html:43`) says **张隽怡** (pinyin: Zhang Junyi). The task brief and guide §2 also say 张鹭怡/Zhang Luyi, so the two references disagree rather than showing an obvious typo. One of the two must be corrected before delivery; if the Chinese page is authoritative, change the English to `Zhang Junyi`. This is the only factual mismatch found.

## Should-fix (minor, low risk)

1. `index-en.html:50` — header meta `<span>PBL</span> Exhibition · 2026` omits “Research”. Source: `PBL 研学成果展 · 2026`; guide §5 requires `<span>PBL</span> Research Exhibition · 2026`. Restore “Research”.
2. `index-en.html:783` — the tiny secondary label is `ON SITE`, but the Chinese source explicitly supplies `FIELDWORK RECORDS` (`index.html:780`, `jg-en`) and guide §5 requires `FIELDWORK RECORDS`. Replace `ON SITE`.
3. `index-en.html:1138` — `What We Found / TAKEAWAYS`: source (`index.html:1135`) and guide §5 both say `WHAT WE FOUND`. Replace `TAKEAWAYS`.
4. `index-en.html:247` vs `script-en.js:176` — the static Sichuan panel says “…generation after generation they layered…”, while the JS data says “…generation after generation **then** layered…”. The panel text visibly changes after switching cuisine and back. Remove `then` from `script-en.js:176` (the static copy also matches guide §5).
5. `script-en.js:261` vs `index-en.html:242` — JS re-renders the focus badge as `<em class="cp-focus">Focus Sample</em>` while the static panel uses `FOCUS SAMPLE`; `.cp-focus` has no `text-transform`, so the case changes on re-render. Emit `FOCUS SAMPLE` in the JS template.
6. `reports/yue-cai-en.html:172` — “What changes is the form; what does not is the **eight characters** — clear, fresh, tender, silky, and respect for true flavor.” Literal rendering of 清鲜嫩滑、尊重本味这八个字; in English “eight characters” enumerates only five concepts and reads like machine output. Suggest e.g. “the eight characters of its creed — clear, fresh, tender, silky, and a respect for true flavor.”
7. `reports/yue-cai-en.html:206` — “hailed as **the finest palate** in Cantonese cuisine” for 百粤美食第一人. 第一人 is the foremost person, not a palate; “finest palate” shifts the meaning. Suggest “hailed as the foremost figure in Cantonese cuisine”.
8. `reports/yue-cai-en.html:93` — “**Ground tone**: the food customs of the Baiyue” for 底色 is non-idiomatic. Suggest “Underlying character” / “Grounding”.
9. `reports/yue-cai-en.html:274` — “a small family teahouse in **Wufeng village, Wucun**, on the outskirts of Guangzhou” reverses the source hierarchy 广州市郊伍村五凤乡 (Wucun, Wufeng township). Low-confidence place detail; worth a quick check.
10. (Index title only, non-blocking) `index-en.html:6` uses `—` where guide §5 specifies `|` (`Savor China · The Eight Great Cuisines of China | PBL Research Exhibition`). Browser-tab cosmetic only.

Accepted deviations (checked, **not** issues): `index-en.html:153` “Begin with a meal, and read a whole land.” is a clearer, more accurate rendering of 从一顿饭开始，读懂一片土地 than the guide's literal “It begins with a meal…” — keep it. The guide-mandated secondary caps that differ from the old Chinese labels (`WHY WE STARTED`, `FIVE REPORTS`, `FROM QUESTION TO WORK`) are consistent with the guide and fine. The new 5th-artifact copy (`Claypot Twin Fish`, “Two fish, one pot — the freshness sealed inside.”, notes I–III, pins/alt) is accurate to `index.html:529–583` and reads naturally.

## Wiring

- **Report switch bars** — each of the five pages has the five links in order `01 Cantonese` … `05 Zhejiang` pointing to the matching `-cai-en.html`; exactly one `class="is-current" aria-current="page"` on the page itself. ✅
- **Back links** — header `← Back to the exhibition` and footer `Back to Group Reports ↗` both resolve to `../index-en.html#reports` on all five pages. ✅
- **Language switches** — each report links to its own Chinese page (`yue-cai.html`, `su-cai.html`, `xiang-cai.html`, `lu-cai.html`, `zhe-cai.html`); index has the header and footer `中文` links to `index.html`. No other English→Chinese links anywhere. ✅
- **Index report routing** — `reports/<cuisine>-cai-en.html` appears twice per cuisine (overview table + card, 10 links total), all `-en`; pagers on reports wrap correctly (`prev`/`next` = previous/next group, 05 wraps to 01). ✅
- **Assets / CSS / JS** — all local `src`/`href` targets exist, including the new `images/shaguo-shuangyu.jpg`; index loads `styles.css`, `pbl.css`, `en.css`, `script-en.js` only; reports load `../styles.css`, `../pbl.css`, `../en.css`, `../reports.js` only (no `script.js` / `script-en.js`); each `-en` page has `lang="en"`, `en.css` and the `rel="alternate"` hreflang link. `node --check script-en.js` passes. ✅
- **HTML/JS contract** — all queried nodes exist: `#loader`, `#siteHeader`, `#siteNav`, `#navToggle`, `#sealOrbit`, `#cuisinePanel`, six `spySections` ids, 8 tabs with `data-key` (`lu…hui`), 5 `.poster-img[data-artwork=0..4]`, 15 `.pin`, 27 `.jg-open`/`.jg-cap-text`, lightbox ids (`lbImage/lbMissing/lbCount/lbEyebrow/lbTitle/lbDesc/lbOriginal/lbPrev/lbNext` + `.lb-close`), photo-viewer ids (`pvImage/pvCount/pvCaption/pvPrev/pvNext` + `.pv-close`). Static lightbox count `01 / 05` matches the 5-entry `artworks` array and static eyebrow/title follow guide §5; JS overwrites them on open, which is by design and not a data contradiction. Only the two static-vs-JS text mismatches in Should-fix 4–5 were found.

## Layout risks (advisory — Lead is doing the browser render pass)

1. **Report chapter list** — `pbl.css:551` fixes the name column at `108px`; English names such as “The Project and the Team” wrap to 2–3 lines (tall rows, not overflow). If renders look cramped, use e.g. `grid-template-columns:58px minmax(140px,190px) minmax(0,1fr) 62px` at ≥761px.
2. **Cuisine panel region** — `.cp-region` is `white-space:nowrap` (`styles.css:706`); JS data has long values (“Guangdong · Guangfu / Chaoshan / Shunde”, ~300px). It can crowd the `h3` in `#cuisinePanel`. A justified fix would be `.cp-region{white-space:normal;text-align:right}` in `en.css`.
3. **Hero tags** — `.hero-tag` is absolutely positioned and `nowrap` (`styles.css:381,393`); “Sichuan · The Many Shades of Mala” is much wider than the Chinese tag. Hidden below 761px and below 460px, but at ~761–980px it can extend past the orbit. Consider a `max-width`/smaller type in that band.
4. **Report bar** — five English switch labels plus back link are the widest chrome on the site; `en.css` already drops the title span <1320px, the title <1100px and compacts switches/paddings. Residual risk is around 1100–1250px — verify in the render.
5. **`.origin-quote`** — the Chinese `white-space:nowrap` (`styles.css:539`) is correctly overridden by `en.css:78–86` (`white-space:normal`), so no action; confirmed.
6. **Tables / buttons / hero name** — `.reports-table` has `overflow-x:auto` with `min-width:720px`; English header cells are `nowrap` but short, and structure cells wrap, so fine. `hero-actions` wraps and stacks <760px. `en.css` already reduces `.rpt-hero-name` to `clamp(41px,5.6vw,76px)`, which fits the 1080px inner width. `.artifact-plaque` strong wraps to two lines for the long Zhejiang title (cosmetic only).
7. Note: the current Chinese `index.html:1206` static lightbox count still says `01 / 04` while the English says `01 / 05` — an artifact of the Chinese source's unfinished 5-poster update, not an English defect (the JS recomputes the count).

## Verdict

**PASS with minor fixes — the English edition is faithful, complete and shippable after the one must-fix (member-name discrepancy) and the nine small should-fixes above.** All six pages pass the final checker with zero warnings against the current 5-poster source; the 5th-artifact sync is complete and consistent; navigation, language switching, CSS/JS loading, assets and the `script-en.js` DOM contract are all sound; no untranslated Chinese, full-width punctuation, invented content or dropped slide/notes content was found. Remaining items are one name to reconcile, four small label/copy restorations, two static-vs-JS text mismatches, and four phrasing nits in the Cantonese report — none structural.
