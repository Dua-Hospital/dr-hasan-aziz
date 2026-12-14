import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CLINICS, DOCTOR_SOCIAL, REVIEWS, TREATMENTS, TREATMENT_GROUPS, getContent } from './content.ts';

// Every string in a value; functions are called with a sample argument so their text is checked too.
function leaves(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (typeof value === 'function') return [String(value('X'))];
  if (Array.isArray(value)) return value.flatMap(leaves);
  if (value && typeof value === 'object') return Object.values(value).flatMap(leaves);
  return [];
}

function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  }
  return typeof value;
}

const en = getContent('en');
const ur = getContent('ur');
const all = [en, ur, CLINICS, TREATMENTS];
const allText = [JSON.stringify(all), ...leaves(all)].join('\n');

test('21 treatments', () => {
  assert.equal(TREATMENTS.length, 21);
  assert.deepEqual(TREATMENT_GROUPS, ['day', 'long', 'heart', 'stomach', 'chest']);
  const counts: Record<string, number> = {};
  for (const t of TREATMENTS) counts[t.group] = (counts[t.group] ?? 0) + 1;
  assert.deepEqual(counts, { day: 5, long: 6, heart: 3, stomach: 4, chest: 3 });
  assert.deepEqual(
    TREATMENTS.map((t) => t.name),
    [
      'Fever', 'Dengue', 'Allergy', 'Headache', 'Back & joint pain',
      'Sugar (diabetes)', 'Blood pressure', 'Low blood (anaemia)', 'Obesity', 'Kidney stones', 'Kidney & bladder',
      'Heart disease', 'Stroke & paralysis', 'Fits (epilepsy)',
      'Acidity', 'Ulcer', 'Jaundice', 'Hepatitis',
      'Cough', 'Asthma', 'TB',
    ],
  );
  for (const t of TREATMENTS) {
    assert.ok(t.nameUr && t.blurb && t.blurbUr, `${t.name} has all text`);
  }
});

test('clinics', () => {
  assert.deepEqual(CLINICS.map((c) => c.id), ['hayat', 'dua']);
  const [hayat, dua] = CLINICS;
  assert.deepEqual([...hayat.days], [true, true, true, true, true, false, true]); // off Friday
  assert.deepEqual([...dua.days], [false, true, true, true, true, true, true]); // off Sunday
  assert.deepEqual([hayat.openMin, hayat.closeMin], [720, 1020]);
  assert.deepEqual([dua.openMin, dua.closeMin], [1200, 1290]);
  assert.equal(hayat.hoursText, '12:00 PM – 5:00 PM');
  assert.equal(dua.hoursText, '8:00 PM – 9:30 PM');
  for (let d = 0; d < 7; d++) assert.ok(CLINICS.some((c) => c.days[d]), `a clinic works on day ${d}`);
  assert.ok(hayat.address?.en.includes('Dost Plaza'));
  assert.ok(dua.address?.en.includes('Sher Shah Road'));
  assert.ok(hayat.mapsQuery.includes('Dost Plaza'));
  assert.equal(dua.mapsQuery, 'Dua Hospital Pearl Plaza Sher Shah Road Garden Town Multan');
  assert.ok(dua.address?.en.startsWith('Pearl Plaza'));
  assert.ok(dua.landmark?.en.includes('opposite Taunsa Street'));
});

test('reviews ship empty', () => {
  assert.equal(REVIEWS.length, 0);
});

test('no stale data', () => {
  for (const stale of ['Prime', 'Shir', 'tel:', '3336489392', 'مزیدار', 'چیف فزیشن', 'The doctor']) {
    assert.ok(!allText.includes(stale), `found stale text: ${stale}`);
  }
  // The only call to action that mentions calling is the 1122 emergency line.
  const calls = [
    ...leaves(en).filter((s) => /\bcall\b/i.test(s)),
    ...leaves(ur).filter((s) => s.includes('کال کر')),
  ];
  assert.ok(calls.length > 0);
  for (const s of calls) assert.ok(s.includes('1122'), `call without 1122: ${s}`);
});

test('urdu uses Urdu letters, not Arabic ones', () => {
  assert.ok(!allText.includes('ه'), 'Arabic heh U+0647');
  assert.ok(!allText.includes('ي'), 'Arabic yeh U+064A');
  assert.ok(!allText.includes('ك'), 'Arabic kaf U+0643');
  assert.ok(!/[٠-٩۰-۹]/.test(allText), 'Western digits only');
});

test('en and ur have the same shape', () => {
  assert.deepEqual(shape(en), shape(ur));
  assert.equal(en.dir, 'ltr');
  assert.equal(ur.dir, 'rtl');
});

test('About Me label', () => {
  assert.equal(en.nav.about, 'About Me');
  assert.equal(en.about.overline, 'About Me');
});

test('Medical Director of Dua Hospital', () => {
  assert.ok(en.about.lead.includes('Medical Director of Dua Hospital'));
  assert.ok(en.meta.description.includes('Medical Director of Dua Hospital'));
  assert.deepEqual(en.about.quals.map((q) => q.title), ['MBBS', 'FCPS (Medicine)', 'Medical Director', 'Consultant Physician & Medical Specialist']);
  assert.ok(ur.about.lead.includes('میڈیکل ڈائریکٹر'));
  assert.equal(ur.about.quals.length, en.about.quals.length);
});

test('social accounts', () => {
  assert.deepEqual(DOCTOR_SOCIAL.map((s) => s.network), ['youtube', 'tiktok', 'instagram', 'facebook', 'linkedin']);
  const dua = CLINICS.find((x) => x.id === 'dua')!;
  assert.deepEqual(dua.social?.map((s) => s.network), ['youtube', 'tiktok', 'instagram', 'facebook']);
  assert.equal(CLINICS.find((x) => x.id === 'hayat')!.social, undefined);
  assert.equal(dua.website, 'https://duahospital.pk');
  assert.equal(CLINICS.find((x) => x.id === 'hayat')!.website, undefined);
  for (const s of [...DOCTOR_SOCIAL, ...(dua.social ?? [])]) {
    assert.ok(s.url.startsWith('https://www.'), s.url);
    assert.ok(/drhasanaziz|duahospitalmultan/.test(s.url), s.url);
  }
});

test('Dua Hospital logo files exist', () => {
  const dua = CLINICS.find((x) => x.id === 'dua')!;
  assert.ok(dua.logo, 'Dua Hospital has a logo');
  for (const file of [dua.logo.color, dua.logo.white]) {
    assert.ok(existsSync(new URL(`../public${file}`, import.meta.url)), file);
  }
  assert.equal(CLINICS.find((x) => x.id === 'hayat')!.logo, undefined);
});

test('specialty: Consultant Physician & Medical Specialist, in both languages', () => {
  const role = 'Consultant Physician & Medical Specialist';
  const roleUr = 'کنسلٹنٹ فزیشن اور میڈیکل سپیشلسٹ';
  for (const s of [en.meta.title, en.nav.subtitle, en.hero.overline, en.portrait.plateSub, en.portrait.sideTitle, en.footer.tagline1]) {
    assert.ok(s.includes(role), s);
  }
  for (const s of [ur.meta.title, ur.nav.subtitle, ur.hero.overline, ur.hero.urLine, ur.portrait.plateSub, ur.portrait.sideTitle, ur.footer.tagline1]) {
    assert.ok(s.includes(roleUr), s);
  }
  // No bare "Consultant Physician" left as a role title.
  assert.ok(!/Consultant Physician(?! & Medical Specialist)/.test(JSON.stringify(en)));
});

test('neutral status', () => {
  assert.equal(en.status.neutral, 'Open 7 days · see timings');
});

test('day-name status strings', () => {
  assert.equal(en.status.bookOn('Monday'), 'Book now for Monday');
  assert.ok(en.status.noClinicNote('Monday').includes('Monday'));
  assert.ok(ur.status.bookOn('پیر').includes('پیر'));
  assert.ok(ur.status.noClinicNote('پیر').includes('پیر'));
});

test('status strings take their variables', () => {
  assert.equal(en.status.until('7 PM'), 'until 7 PM');
  assert.equal(en.status.opensIn('2h 14m'), 'opens in 2h 14m');
  assert.equal(en.status.later('2h 14m'), 'Opens in 2h 14m');
  assert.ok(ur.status.until('7 PM').includes('7 PM'));
  assert.ok(ur.status.opensIn('2 گھنٹے').includes('2 گھنٹے'));
});
