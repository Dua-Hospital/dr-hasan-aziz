import { CLINICS, DOCTOR, DOCTOR_SOCIAL, TREATMENTS, getContent } from './content.ts';
import { bookingHref, directionsHref } from './links.ts';
import { SHARE_IMAGE, SITE_URL } from './site.ts';
import type { Locale } from './site.ts';

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/** Minutes since midnight -> 24-hour "HH:MM". */
function hhmm(min: number): string {
  const h = String(Math.floor(min / 60)).padStart(2, '0');
  const m = String(min % 60).padStart(2, '0');
  return `${h}:${m}`;
}

/** Entity ids are the same on both language pages, so search engines see one doctor, not two. */
const DOCTOR_ID = `${SITE_URL}/#doctor`;
const WEBSITE_ID = `${SITE_URL}/#website`;

/**
 * Structured data (JSON-LD) for the page: the doctor (Person), each clinic
 * (MedicalClinic) and his sessions there (Physician, a physician's office).
 * The hours sit on the sessions: they are his, not the whole clinic's.
 * No telephone: booking is WhatsApp only.
 */
export function buildPageSchema(locale: Locale) {
  const isUrdu = locale === 'ur';
  const content = getContent(locale);
  const pageUrl = `${SITE_URL}${isUrdu ? '/ur/' : '/'}`;
  const doctorName = isUrdu ? DOCTOR.nameUr : DOCTOR.name;

  const clinics = CLINICS.map((c) => {
    const name = isUrdu ? c.nameUr : c.name;
    const address = c.address && {
      '@type': 'PostalAddress',
      // The city has its own field, so drop it from the end of the street.
      streetAddress: c.address[locale].replace(/[,،] (Multan|ملتان)$/, ''),
      addressLocality: isUrdu ? 'ملتان' : 'Multan',
      addressRegion: isUrdu ? 'پنجاب' : 'Punjab',
      addressCountry: 'PK',
    };
    const sameAs = [...(c.website ? [c.website] : []), ...(c.social ?? []).map((s) => s.url)];
    const clinic = {
      '@type': 'MedicalClinic',
      '@id': `${SITE_URL}/#${c.id}`,
      name,
      alternateName: isUrdu ? c.name : c.nameUr,
      ...(c.website && { url: c.website }),
      ...(sameAs.length && { sameAs }),
      ...(address && { address }),
    };
    const session = {
      '@type': 'Physician',
      '@id': `${SITE_URL}/#${c.id}-session`,
      name: `${doctorName}${isUrdu ? '، ' : ', '}${name}`,
      url: pageUrl,
      image: SHARE_IMAGE.url,
      parentOrganization: { '@id': clinic['@id'] },
      employee: { '@id': DOCTOR_ID },
      ...(address && { address }),
      hasMap: directionsHref(c.mapsQuery),
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: DAY_NAMES.filter((_, i) => c.days[i]),
          opens: hhmm(c.openMin),
          closes: hhmm(c.closeMin),
        },
      ],
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'appointments',
        url: bookingHref(locale, name),
        availableLanguage: ['en', 'ur'],
      },
    };
    return { clinic, session };
  });

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        name: DOCTOR.name,
        alternateName: DOCTOR.nameUr,
        url: `${SITE_URL}/`,
        inLanguage: ['en-PK', 'ur-PK'],
      },
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: content.meta.title,
        description: content.meta.description,
        inLanguage: isUrdu ? 'ur-PK' : 'en-PK',
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@id': DOCTOR_ID },
      },
      {
        '@type': 'Person',
        '@id': DOCTOR_ID,
        name: DOCTOR.name,
        alternateName: DOCTOR.nameUr,
        jobTitle: content.about.quals.filter((q) => q.current).map((q) => q.title),
        description: content.about.lead,
        url: `${SITE_URL}/`,
        image: SHARE_IMAGE.url,
        hasCredential: content.about.quals
          .filter((q) => !q.current)
          .map((q) => ({
            '@type': 'EducationalOccupationalCredential',
            name: q.title,
            recognizedBy: { '@type': 'Organization', name: q.where },
          })),
        knowsLanguage: ['en', 'ur'],
        knowsAbout: TREATMENTS.map((t) => ({ '@type': 'MedicalCondition', name: isUrdu ? t.nameUr : t.name })),
        sameAs: DOCTOR_SOCIAL.map((s) => s.url),
        worksFor: clinics.map((c) => ({ '@id': c.clinic['@id'] })),
      },
      ...clinics.flatMap((c) => [c.clinic, c.session]),
    ],
  };
}
