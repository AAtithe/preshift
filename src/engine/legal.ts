// The published legal pages, and the version a business accepts when it signs up.
//
// What the app and the API need, and nothing else: the page generator is src/engine/legalPages.ts,
// which only npm run legal and server/legal.test.ts import, so a build of one brand carries none of
// the other brand's legal text.
//
// Each page's text lives in legal/*.md (legal/<brand>/*.md for a white-label brand such as Edify
// Rota), the one place it is written and reviewed. Everything above the first line of three dashes
// is an internal note and is never published. `npm run legal` turns the rest into a static page in
// the brand's site folder (site/, site/edify/), and server/legal.test.ts fails if a page drifts from
// its source, so the words on the website are always the words that were approved.
//
// Sign-up records LEGAL_VERSION against the new organisation. Bump it for any material change to
// the Terms, the Data Processing Agreement or the Privacy Notice, and give account owners the 30
// days' notice clause 15 of the Terms promises.

export const LEGAL_VERSION = '2026-11-04';
/** The date the current version took effect, as printed on every page. */
export const LEGAL_EFFECTIVE = '4 November 2026';

/** The device flag that stops Vercel Web Analytics counting a visit (read in src/main.tsx). */
export const ANALYTICS_OFF_KEY = 'preshift.analytics.off';
