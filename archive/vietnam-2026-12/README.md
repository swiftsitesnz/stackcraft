# Vietnam-era pages and languages, archived 31/12/2026

Eli re-focused both sites on New Zealand on 30/12/2026: English is the main language, with French,
Spanish and German as the only other options. Everything here was live on `main` until then.
It came from stackcraft `main` at `e7fda99d08100481e2b52417e75dbd0229d6f49b`. The files were moved with `git mv`, so `git log --follow`
shows their history. Nothing in this folder is imported, built or served.

## What is here

| Path | What it was |
| --- | --- |
| `locales/*.json` | Vietnamese, Russian, Simplified Chinese, Korean, Japanese and Afrikaans dictionaries (`premium/locales/`) |
| `premium/restored-locales.retired.json`, `premium/update-options-locales.retired.json` | the same six languages' sections of `premium/restored-locales.json` and `premium/update-options-locales.json` |
| `premium/guide-locales.json` | all nine languages of the `/website-seo-vietnam` guide |
| `premium/danang-offer.mjs`, `public/premium/danang-offer.css` | the Da Nang launch offer (closed 30/11/2026) |
| `premium/VI-REVIEW-pricing-2026-10-29.md`, `premium/translations-pricing-2026-10-29/`, `premium/copy-pricing-2026-10-29.en.json` | copy and translation working files for the 29/10/2026 pricing release, including the French and Spanish drafts. Record only; nothing imported them |
| `public/premium/fonts/`, `public/premium/fonts.retired.css` | Be Vietnam Pro (Vietnamese), Manrope (Russian) and Playfair Display (both), their licences and CSS rules |

The dictionaries are as they stood on 30/12/2026. They still say "Currently in Vietnam" and contain
`danangPrice`, which the live dictionaries no longer have.

## Restore a language

Shared files are edited in swift-sites and copied here, so do steps 1 to 4 there first.

1. `git mv` its file from `locales/` back to `premium/locales/`. Remove `danangPrice`, add any keys that
   `en.json` has gained, and update the location wording (`current`, `swiftMeta`, `founderGlobal`,
   `locationLabel`, `vietnam`, `locationSupport`, `international`, `fourContinents`).
2. Copy its section from the two `*.retired.json` files into `premium/restored-locales.json` and
   `premium/update-options-locales.json`.
3. In `premium/languages.mjs`, add it to `published` and remove it from `retiredLocales`. Remove it from the
   `redirects` in Stackcraft's `vercel.json`. Browsers cache permanent redirects, so earlier visitors may
   still be sent to English for a while.
4. Run `node scripts/build-locales.mjs`, then `node scripts/sync-pricing.mjs <stackcraft-checkout>`.
5. Add its code to the allow-list in the analytics runtime in both repositories and rename that file
   to its new hash (see `premium/ANALYTICS.md`).
6. Vietnamese and Russian: move the fonts back to `public/premium/fonts/` and append the matching rules
   from `fonts.retired.css` to `public/premium/fonts.css` in both repositories. Japanese and Russian also
   had hero-size rules at the end of `public/premium/polish.css`; see the commit below.
7. Update the tests that assert the language is withdrawn: in SwiftSites `tests/premium/locales.test.mjs`,
   `redirects.test.mjs` and `analytics.test.mjs`; in Stackcraft `test/locales.test.mjs`, `redirects.test.mjs`
   and `analytics.test.mjs`. Search both test folders for `retiredLocales`, the language code and the list of labels.
8. Build and run the tests in both repositories.

## Restore the guide page or the offer

The code that rendered them was in `premium/render.mjs` (`guide()`, `guideTeaser()`, `promoLine()`),
`premium/pricing.mjs`, `public/premium/site.js`, `site.css` and `polish.css`. Recover it from the last commit that had it:

    git show e7fda99:premium/render.mjs

For the guide: move `guide-locales.json` back to `premium/`, restore its import, the `pages` entry, the two
functions, their CSS and the footer link, return it to the list in `scripts/sync-pricing.mjs`, and remove the
`/website-seo-vietnam` redirects from SwiftSites' `next.config.mjs`. Only SwiftSites ever published the page.
