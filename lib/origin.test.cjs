// node lib/origin.test.cjs
const assert = require('node:assert/strict');
const { readOrigin, originLabel } = require('jiti')(__filename)('./origin.ts');

const site = 'toubatech.eu';
const cases = [
  ['?utm_source=facebook&utm_medium=pub&utm_campaign=ca-repart&utm_content=voix-a', 'https://l.facebook.com/', 'facebook / pub / ca-repart / voix-a'],
  ['?utm_source=facebook', '', 'facebook'],
  ['?utm_source=%20&x=1', '', 'direct'],
  ['', 'https://www.google.fr/', 'google'],
  ['', 'https://gemini.google.com/app', 'gemini'],
  ['', 'https://lm.facebook.com/l.php', 'facebook'],
  ['', 'https://www.ouest-france.fr/article', 'ouest-france.fr'],
  ['', 'https://www.toubatech.eu/reparation', 'direct'],
  ['', 'android-app://com.google.android.googlequicksearchbox/', 'google'],
  ['', '', 'direct'],
];
for (const [search, referrer, expected] of cases) {
  assert.equal(readOrigin(search, referrer, site), expected, `${search} ${referrer}`);
}
assert.equal(readOrigin(`?utm_source=${'x'.repeat(500)}`, '', site).length, 200);
assert.equal(originLabel('web'), 'Inconnue');
assert.equal(originLabel(null), 'Inconnue');
assert.equal(originLabel('google'), 'Google');
assert.equal(originLabel('direct'), 'Accès direct');
assert.equal(originLabel('meta / paid_social / ca-repart / voix-a'), 'Publicité Facebook ou Instagram / ca-repart / voix-a');
console.log('origin ok');
