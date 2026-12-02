/**
 * The page's settings that the owner sets, not the player. Each outside service is off until a value is given here:
 * with none, nothing is loaded from it and nothing is sent to it.
 *
 *  - SITE_URL: the game's public address. Shared results, the cards and the phone page's "send yourself the link"
 *    carry it.
 *  - GOATCOUNTER_CODE: the code of a GoatCounter site (https://www.goatcounter.com, free, no cookies), e.g. 'gullbritannia'
 *    for gullbritannia.goatcounter.com. Empty: no counting at all. See analytics.ts and the privacy note in Credits.
 *  - FEEDBACK_URL: where "Send feedback" leads (a free form, an issue tracker, an email address as mailto:). Empty: the
 *    link is not shown anywhere.
 *
 * A build may set any of them without editing this file, through Vite's environment variables:
 * VITE_GOATCOUNTER_CODE, VITE_FEEDBACK_URL, VITE_SITE_URL (for example in the CI workflow's build step).
 */
const env = import.meta.env as Record<string, string | undefined>;

export const SITE_URL: string = env.VITE_SITE_URL || 'https://drdk3.github.io/gull-britannia/';

export const GOATCOUNTER_CODE: string = env.VITE_GOATCOUNTER_CODE || '';

export const FEEDBACK_URL: string = env.VITE_FEEDBACK_URL || '';
