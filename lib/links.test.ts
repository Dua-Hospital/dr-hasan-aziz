import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookingHref, directionsHref, siteHost } from './links.ts';

const text = (href: string) => new URL(href).searchParams.get('text');

test('en without clinic', () => {
  const href = bookingHref('en');
  // Booking WhatsApp: 0314-7122944 (changed 6 Dec 2026 from 0333-6489392).
  assert.ok(href.startsWith('https://wa.me/923147122944?text='));
  assert.equal(
    text(href),
    'Assalam o Alaikum. I would like to book an appointment with Dr. Hasan Aziz.\nName:\nProblem:',
  );
});

test('en with clinic', () => {
  assert.equal(
    text(bookingHref('en', 'Hayat Medical Center')),
    'Assalam o Alaikum. I would like to book an appointment with Dr. Hasan Aziz at Hayat Medical Center.\nName:\nProblem:',
  );
});

test('special characters survive', () => {
  const href = bookingHref('en', 'A & B #1');
  assert.ok(text(href)?.includes(' at A & B #1.'));
  assert.ok(!href.includes(' '));
  assert.ok(!href.includes('&B'));
  assert.ok(!href.includes('#'));
});

test('ur round-trip', () => {
  assert.equal(
    text(bookingHref('ur', 'حیات میڈیکل سنٹر')),
    'السلام علیکم۔ مجھے ڈاکٹر حسن عزیز سے حیات میڈیکل سنٹر میں اپوائنٹمنٹ چاہیے۔\nنام:\nمسئلہ:',
  );
});

test('ur without clinic', () => {
  assert.equal(
    text(bookingHref('ur')),
    'السلام علیکم۔ مجھے ڈاکٹر حسن عزیز سے اپوائنٹمنٹ چاہیے۔\nنام:\nمسئلہ:',
  );
});

test('directions', () => {
  assert.equal(
    directionsHref('Dua Hospital Multan'),
    'https://www.google.com/maps/search/?api=1&query=Dua%20Hospital%20Multan',
  );
});

test('siteHost shows the bare domain', () => {
  assert.equal(siteHost('https://duahospital.pk'), 'duahospital.pk');
  assert.equal(siteHost('https://www.duahospital.pk/about/'), 'duahospital.pk');
});

test('every booking link uses the current WhatsApp number', () => {
  for (const href of [bookingHref('en'), bookingHref('ur'), bookingHref('en', 'Dua Hospital'), bookingHref('ur', 'دعا ہسپتال')]) {
    assert.ok(href.startsWith('https://wa.me/923147122944?'), href);
    assert.ok(!href.includes('3336489392'), 'old number');
  }
});

test('bookingHref can ask for an online appointment', () => {
  assert.match(decodeURIComponent(bookingHref('en', undefined, true)), /book an online appointment with Dr\. Hasan Aziz\./);
  assert.match(decodeURIComponent(bookingHref('ur', undefined, true)), /سے آن لائن اپوائنٹمنٹ چاہیے/);
  assert.doesNotMatch(decodeURIComponent(bookingHref('en')), /online/);
});
