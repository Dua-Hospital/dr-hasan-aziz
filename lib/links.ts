import { WHATSAPP_NUMBER } from './site.ts';
import type { Locale } from './site.ts';

// The single booking seam: a future booking system replaces this function only.
export function bookingHref(locale: Locale, clinicName?: string, online = false): string {
  const message =
    locale === 'ur'
      ? `السلام علیکم۔ مجھے ڈاکٹر حسن عزیز سے ${
          clinicName ? `${clinicName} میں ` : ''
        }${online ? 'آن لائن ' : ''}اپوائنٹمنٹ چاہیے۔\nنام:\nمسئلہ:`
      : `Assalam o Alaikum. I would like to book an ${online ? 'online ' : ''}appointment with Dr. Hasan Aziz${
          clinicName ? ` at ${clinicName}` : ''
        }.\nName:\nProblem:`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function directionsHref(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** The bare domain shown as a website link's text: 'https://www.duahospital.pk/' → 'duahospital.pk'. */
export function siteHost(url: string): string {
  return new URL(url).hostname.replace(/^www\./, '');
}
