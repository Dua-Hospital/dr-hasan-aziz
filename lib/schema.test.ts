import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPageSchema } from './schema.ts';

type Node = Record<string, any>;
const graph = (l: 'en' | 'ur') => (buildPageSchema(l) as any)['@graph'] as Node[];
const MON_SAT = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SAT_THU = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Saturday'];

function parts(l: 'en' | 'ur' = 'en') {
  const g = graph(l);
  const doctors = g.filter((n) => n['@type'] === 'Person');
  const sessions = g.filter((n) => n['@type'] === 'Physician');
  const clinics = g.filter((n) => n['@type'] === 'MedicalClinic');
  const hayat = clinics.find((c) => String(c['@id']).endsWith('#hayat'))!;
  const dua = clinics.find((c) => String(c['@id']).endsWith('#dua'))!;
  return { doctors, sessions, clinics, hayat, dua };
}

test('graph has one doctor, two clinics and a session at each', () => {
  const { doctors, sessions, clinics, hayat, dua } = parts();
  assert.equal(doctors.length, 1);
  assert.equal(clinics.length, 2);
  assert.ok(hayat && dua);
  assert.deepEqual(sessions.map((s) => s.parentOrganization['@id']), [hayat['@id'], dua['@id']]);
});

test('doctor worksFor, roles and credentials', () => {
  const { doctors, hayat, dua } = parts();
  const p = doctors[0];
  assert.deepEqual(p.worksFor, [{ '@id': hayat['@id'] }, { '@id': dua['@id'] }]);
  assert.deepEqual(p.hasCredential.map((c: Node) => c.name), ['MBBS', 'FCPS (Medicine)']);
  assert.deepEqual(p.jobTitle, ['Medical Director', 'Consultant Physician & Medical Specialist']);
});

test('his hours are on his sessions, never on the clinics', () => {
  const { sessions, clinics } = parts();
  const [hayat, dua] = sessions.map((s) => s.openingHoursSpecification[0]);
  assert.deepEqual(hayat.dayOfWeek, SAT_THU);
  assert.deepEqual(dua.dayOfWeek, MON_SAT);
  assert.deepEqual([hayat.opens, hayat.closes], ['12:00', '17:00']);
  assert.deepEqual([dua.opens, dua.closes], ['20:00', '21:30']);
  assert.ok(clinics.every((c) => !('openingHoursSpecification' in c)));
});

test('both language pages describe the same entities', () => {
  const ids = (l: 'en' | 'ur') => graph(l).filter((n) => n['@type'] !== 'WebPage').map((n) => n['@id']);
  assert.deepEqual(ids('en'), ids('ur'));
  // Every @id reference points at a node in the graph.
  const all = graph('ur').map((n) => n['@id']);
  for (const [, id] of JSON.stringify(graph('ur')).matchAll(/\{"@id":"([^"]+)"\}/g)) assert.ok(all.includes(id), id);
});

test('no telephone or Prime anywhere', () => {
  const s = JSON.stringify(buildPageSchema('en'));
  assert.ok(!s.includes('telephone'));
  assert.ok(!s.includes('Prime'));
});

test('addresses', () => {
  const { hayat, dua } = parts();
  assert.ok(hayat.address.streetAddress.includes('Dost Plaza'));
  assert.ok(dua.address.streetAddress.includes('Sher Shah Road'));
  for (const l of ['en', 'ur'] as const) {
    for (const c of parts(l).clinics) assert.ok(!c.address.streetAddress.includes(c.address.addressLocality));
  }
});

test('Urdu locale', () => {
  const { clinics } = parts('ur');
  const names = clinics.map((c) => c.name);
  assert.ok(names.every((n) => /[\u0600-\u06FF]/.test(n)));
  assert.ok(graph('ur').some((n) => n.inLanguage === 'ur-PK'));
});

test('sameAs links to the website and social accounts', () => {
  const { doctors, hayat, dua } = parts();
  assert.equal(doctors[0].sameAs.length, 5);
  assert.ok(doctors[0].sameAs.includes('https://www.linkedin.com/in/drhasanaziz/'));
  assert.equal(dua.sameAs.length, 5);
  assert.equal(dua.sameAs[0], 'https://duahospital.pk');
  assert.ok(dua.sameAs.includes('https://www.facebook.com/duahospitalmultan'));
  assert.equal(hayat.sameAs, undefined);
});
