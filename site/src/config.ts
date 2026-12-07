/* Site-wide settings. Everything a non-developer may need to change lives here. */

/** Public URL of the product (the care platform). Used for "open the demo clinic" links. */
export const APP_URL = 'https://app.shifora.uz'

/** Contact email shown in the footer and used by the demo-request form when no endpoint is set. */
export const CONTACT_EMAIL = 'salom@shifora.uz'

/** Optional Telegram handle (without @). Leave empty to hide. */
export const TELEGRAM = ''

/**
 * Optional form endpoint (e.g. Formspree, Basin, your own API). When set, the demo-request
 * form POSTs JSON here. When empty, the form falls back to composing an email.
 */
export const FORM_ENDPOINT = ''

/** Organisation name used in structured data. */
export const ORG_NAME = 'Shifora'

/**
 * Product walkthrough video. Leave empty until the video exists: the "watch the demo" button and the
 * video in the platform page's opening section stay hidden. Accepts a YouTube/Vimeo embed URL or an .mp4 URL.
 */
export const DEMO_VIDEO_URL = ''
