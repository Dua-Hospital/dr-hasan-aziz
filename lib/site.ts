// Central site config. Production is https://drhasanaziz.com (also set as NEXT_PUBLIC_SITE_URL on Vercel).
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://drhasanaziz.com';

// Booking is WhatsApp only. 0314-7122944 in international format, no + or spaces (wa.me needs it this way).
export const WHATSAPP_NUMBER = '923147122944';

/** Link-preview picture (WhatsApp, Facebook, X), 1.91:1 and under 300 KB. */
export const SHARE_IMAGE = {
  url: `${SITE_URL}/images/dr-hasan-aziz-share.jpg`,
  width: 1024,
  height: 536,
};

export type Locale = 'en' | 'ur';
