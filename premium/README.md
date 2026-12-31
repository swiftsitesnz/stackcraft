# Premium site implementation

The versioned catalogue and the locale dictionaries live in `premium/`. The published languages are listed once, in `premium/languages.mjs`, in selector order; its comment says what a new language also needs. Withdrawn languages, the Vietnam guide and the Da Nang offer are in `archive/`.
USD is canonical; NZD, EUR and AUD are display conversions using server-side validated reference rates. The HTML carries USD and `site.js` converts on load: NZD unless the visitor has saved another choice, and USD when rates are unavailable. Currency and language are independent. The public UI does not state an unconfirmed billing entity or tax registration.

SwiftSites uses Next.js. Run `npm run build` and `npm run test:premium`.
Stackcraft uses the shared renderer to build static pages into `dist` and Vercel root `api` functions for contact/prices. Run `npm run build` and `npm run test:api` there.

Edit shared files in the SwiftSites worktree, run `node scripts/build-locales.mjs`, then `node scripts/sync-pricing.mjs <stackcraft-checkout>`. It copies only the shared files and refreshes the lock both test suites check. Everything else (build script, analytics IDs, fonts, `api/`, `vercel.json`) is edited in each repository. Do not use the older `scripts/prepare-stack.mjs`: it copies whole folders over those differences. `site.js` and `motion.js` (and Stackcraft's CSS) get a content-versioned URL from `premium/asset-url.mjs` at build time; nothing to rename by hand. Rebuild and test both. Never transplant a whole runtime from another client site.

The contact path requires existing Resend configuration; Swift chat requires its existing Anthropic configuration. Tests mock email requests and do not establish real inbox delivery. Do not send test leads without the required authority. Never commit environment values.

Portfolio screenshots are existing public work, with illustrative records explicitly labelled. The approved Eli portrait remains unchanged. Fonts retain their original SIL OFL notices in `public/premium/fonts`.

No operational PO, ACC or CMS instructions or records are part of this site work. Client anonymity is intentional. The validator example describes software Eli built and a reported result, not a personal-use tool or independently audited guarantee.

The previous website-review endpoint remains retired. Existing signed agreements retain their terms. Original source/public archives and restore verification are held in the canonical business archive.

Google Analytics configuration, automatic collection and verification checks: [ANALYTICS.md](ANALYTICS.md).
