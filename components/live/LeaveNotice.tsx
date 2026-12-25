'use client';

import { getContent } from '@/lib/content';
import { bookingHref } from '@/lib/links';
import { WHATSAPP_NUMBER, type Locale } from '@/lib/site';
import { Icon } from '../icons';
import { useKarachiNow } from './useKarachiNow';

/** The leave alert above the hero. Client-only, so it goes away by itself when the leave ends. */
export function LeaveNotice({ locale }: { locale: Locale }) {
  const { leave } = getContent(locale);
  if (!useKarachiNow()?.onLeave) return null;
  return (
    <div className="leave" role="status">
      <Icon name="cal" />
      <div>
        <b>{leave.title}</b>
        {leave.body}
      </div>
      <a className="btn btn-pri wa-link" href={bookingHref(locale, undefined, true)} target="_blank" rel="noopener">
        <Icon name="wa" />
        {leave.cta} <span dir="ltr">{WHATSAPP_NUMBER.replace(/^92(\d{3})/, '0$1-')}</span>
      </a>
    </div>
  );
}
