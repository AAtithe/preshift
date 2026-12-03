/**
 * The brand the product ships under. One codebase, two brands:
 *
 *   preshift  Preshift Rota, with Williams, Stanley & Co. (the default)
 *   edify     Edify Rota, white-labelled for Edify Systems and run by WS Payroll and TeamPay
 *
 * Chosen once per deployment by the BRAND environment variable (BRAND=edify). The API reads it from
 * the environment; the web, staff and kiosk builds get it through Vite as VITE_BRAND, which
 * vite.config.ts copies from BRAND, so one variable sets both halves.
 *
 * Every word a person sees that names the product, the firm behind it or how to reach it comes
 * from here. Code identifiers, database keys and PRESHIFT_* environment variables are not brand
 * and stay as they are.
 */
export type BrandId = 'preshift' | 'edify';

export type Brand = {
  id: BrandId;
  /** The product, as written everywhere a person reads it: "Preshift Rota", "Edify Rota". */
  product: string;
  /** The indefinite article before the product name: "a Preshift Rota", "an Edify Rota". */
  article: 'a' | 'an';
  /** The short name, where the product name would read twice: "Preshift", "Edify". */
  short: string;
  /** The line under the wordmark. */
  byline: string;
  /**
   * The firm that runs the service and holds the firm-side roles (client partner, payroll,
   * customer operations): "Williams, Stanley & Co." or "WS Payroll".
   */
  firm: string;
  /** The firm in a compound such as "WS client partner": "WS" or "WS Payroll". */
  firmShort: string;
  /** Who provides the service, for sign-offs and footers. */
  providedBy: string;
  /** The line closing every email. */
  mailSignoff: string;
  /** The marketing site. */
  siteUrl: string;
  /** Where customers write to. */
  helloEmail: string;
  supportEmail: string;
  securityEmail: string;
  /** The email domain the demo's firm-side people use. */
  demoFirmDomain: string;
  /** The payroll software approved hours go to. */
  payroll: string;
  /** Wording that differs between brands beyond the names above. */
  words: {
    /** The firm's payroll role, and what it does. */
    payrollRole: string;
    payrollRoleAbout: string;
    /** Who runs the close from the labour accrual (feature switch help). */
    closeRunBy: string;
  };
  colours: {
    /** The main brand colour: top bar, buttons, the splash. */
    primary: string;
    /** A deeper shade of it, for gradients and hover. */
    primaryDeep: string;
    /** The quiet tone on the primary (labels on the top bar). */
    onPrimaryQuiet: string;
    /** The highlight colour, used sparingly. */
    accent: string;
    /** The page wash behind content. */
    wash: string;
    /** Browser chrome colour on phones. */
    theme: string;
  };
  /** Google Fonts stylesheet for the brand's typefaces, and the families to use. */
  fonts: { href: string; sans: string; mono: string };
  /** The square mark as inline SVG markup (viewBox 0 0 32 32), drawn on the primary colour. */
  markSvg: string;
};

const PRESHIFT: Brand = {
  id: 'preshift',
  product: 'Preshift Rota',
  article: 'a',
  short: 'Preshift',
  byline: 'with Williams, Stanley & Co.',
  firm: 'Williams, Stanley & Co.',
  firmShort: 'WS',
  providedBy: 'Preshift and Williams, Stanley & Co.',
  mailSignoff: 'Preshift Rota, by Preshift and Williams, Stanley & Co.',
  siteUrl: 'https://preshift.co.uk',
  helloEmail: 'hello@preshift.co.uk',
  supportEmail: 'support@preshift.co.uk',
  securityEmail: 'security@preshift.co.uk',
  demoFirmDomain: 'williamsstanley.example',
  payroll: 'TeamPay',
  words: {
    payrollRole: 'WS payroll',
    payrollRoleAbout: 'Williams, Stanley & Co. payroll bureau: sends approved hours to TeamPay and locks the period.',
    closeRunBy: 'WS runs the 3-day close',
  },
  colours: {
    primary: '#003359',
    primaryDeep: '#00263f',
    onPrimaryQuiet: '#8caec0',
    accent: '#003359',
    wash: '#d9e7f2',
    theme: '#003359',
  },
  fonts: {
    href: 'https://fonts.googleapis.com/css2?family=Geist:wght@400..800&family=Geist+Mono:wght@400;500;600&display=swap',
    sans: "'Geist', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
    mono: "'Geist Mono', ui-monospace, 'SF Mono', Menlo, monospace",
  },
  markSvg:
    '<rect width="32" height="32" rx="8" fill="#003359"/><path d="M11 23V9h6.2a4.6 4.6 0 0 1 0 9.2H11" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
};

const EDIFY: Brand = {
  id: 'edify',
  product: 'Edify Rota',
  article: 'an',
  short: 'Edify',
  byline: 'Run by WS Payroll and TeamPay',
  firm: 'WS Payroll',
  firmShort: 'WS Payroll',
  providedBy: 'WS Payroll and TeamPay',
  mailSignoff: 'Edify Rota, run by WS Payroll and TeamPay.',
  siteUrl: 'https://edifysystems.io',
  // Edify's own mailboxes, confirmed: Edify contracts with the customer and WS Payroll runs the service.
  helloEmail: 'hello@edifysystems.io',
  supportEmail: 'support@edifysystems.io',
  securityEmail: 'security@edifysystems.io',
  demoFirmDomain: 'wspayroll.example',
  payroll: 'TeamPay',
  words: {
    payrollRole: 'WS Payroll bureau',
    payrollRoleAbout: 'WS Payroll: sends approved hours to TeamPay and locks the period.',
    closeRunBy: 'The month-end close runs',
  },
  // Edify's own palette, from edifysystems.io: navy, Edify pink, cream.
  colours: {
    primary: '#0b1f36',
    primaryDeep: '#001c35',
    onPrimaryQuiet: '#f7e6d5',
    accent: '#f6005c',
    wash: '#faf2e6',
    theme: '#0b1f36',
  },
  fonts: {
    href: 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Geist+Mono:wght@400;500;600&display=swap',
    sans: "'Poppins', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
    mono: "'Geist Mono', ui-monospace, 'SF Mono', Menlo, monospace",
  },
  // The Edify mark (the pink leaf from the Edify logo) on navy.
  markSvg:
    '<rect width="32" height="32" rx="8" fill="#0b1f36"/><svg x="7" y="5" width="18" height="22" viewBox="0 0 691.28 777.69"><path fill="#ff0058" d="M240.63,627.37c-79.71-67.18-121.63-162.51-114.22-262.31l-.06-278.11,409.87.02.03,325.54-179.09.08c-.25,29.22,5.2,56.98,18.4,82.91,15.48,30.56,40.34,53.66,74.6,67.44,28.08,11.64,56.06,17.34,86.05,21.78l.04,144.23c-107.56,1.27-216.82-34.12-295.64-101.59Z"/></svg>',
};

export const BRANDS: Record<BrandId, Brand> = { preshift: PRESHIFT, edify: EDIFY };

/** Reads the brand id from the environment of whichever side is running. */
export function brandIdFrom(value: string | undefined | null): BrandId {
  return value?.trim().toLowerCase() === 'edify' ? 'edify' : 'preshift';
}

function currentBrandId(): BrandId {
  // The browser builds: Vite writes VITE_BRAND in at build time.
  const fromVite = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_BRAND : undefined;
  // The API, scripts and tests: the process environment.
  const fromNode = typeof process !== 'undefined' ? process.env?.BRAND : undefined;
  return brandIdFrom(fromNode || fromVite);
}

/**
 * Written in at build time for everything that ships (vite.config.ts and the API bundle in
 * scripts/build-vercel.mjs define it), so each release carries its own brand and nothing of the
 * other. Unset in development, tests and scripts, which read the environment instead.
 */
declare const __BRAND__: string | undefined;

/** Which brand this build ships under. */
export const IS_EDIFY: boolean = typeof __BRAND__ !== 'undefined' ? __BRAND__ === 'edify' : currentBrandId() === 'edify';
export const BRAND_ID: BrandId = (typeof __BRAND__ !== 'undefined' ? __BRAND__ === 'edify' : currentBrandId() === 'edify') ? 'edify' : 'preshift';

/** The brand this build ships under. The test is written out again so a build folds it to one brand. */
export const BRAND: Brand = (typeof __BRAND__ !== 'undefined' ? __BRAND__ === 'edify' : currentBrandId() === 'edify') ? EDIFY : PRESHIFT;

/** The mark as a complete SVG document, for favicons and images. */
export const markSvgDocument = (b: Brand = BRAND) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${b.markSvg}</svg>`;

/** The mark as a data: URL, for <link rel="icon">. */
export const markDataUrl = (b: Brand = BRAND) => `data:image/svg+xml,${encodeURIComponent(markSvgDocument(b))}`;

/** The marketing site, sign-in and demo pages for this brand: site/ for Preshift, site/<id>/ otherwise. */
export const siteDir = (b: Brand = BRAND) => (b.id === 'preshift' ? 'site' : `site/${b.id}`);
