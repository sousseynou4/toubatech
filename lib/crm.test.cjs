// Contrôle des calculs du suivi : node lib/crm.test.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const jiti = require('jiti')(__filename, { alias: { '@': path.join(__dirname, '..') } });
const crm = jiti('./crm.ts');
const { nextVisit, travelCents, travelFacts, travelLabel, DEFAULT_ZONES } = jiti('./deplacement.ts');
const { DEFAULT_PRICES: prices, modelKey, priceCatalogs, sitePrice } = jiti('../app/(public)/reparation/data.ts');
const { diagnosticSchema, requestRow } = jiti('./validation.ts');
const { zonesSchema } = jiti('./tarifs.ts');
const { ratingText, reviewsSchema } = jiti('./avis.ts');

const NOW = Date.parse('2026-12-24T12:00:00Z');
const TODAY = '2026-12-24';
const plain = (text) => text.replace(/\u00a0/g, ' ');
const daysAgo = (n) => new Date(NOW - n * 86_400_000).toISOString();
let n = 0;
const request = (o) => ({
  id: `id${++n}`, reference: `TT-${n}`, status: 'received', device: 'smartphone', brand: 'Apple', model: 'iPhone 13', problems: ['ecran'],
  full_name: 'Client', phone: `06000000${10 + n}`, email: `c${n}@exemple.test`, city: null, source: 'direct',
  created_at: daysAgo(1), updated_at: daysAgo(1), price_cents: null, travel_cents: null, part_cost_cents: null, ...o,
});
const invoice = (o) => ({
  id: `f${++n}`, number: `F-${n}`, kind: 'invoice', credit_note_for: null, due_date: '2026-12-31', customer_name: 'X', customer_company: null,
  customer_phone: null, customer_email: null, diagnostic_reference: null, total_cents: 10000, paid_at: null, payment_method: null, invoice_payments: [], ...o,
});
const part = (problem, price_cents, o) => ({ id: `p${++n}`, supplier: 'S', brand: 'Apple', model: 'iPhone 13', problem, quality: '', price_cents, checked_on: TODAY, ...o });

// Déplacement : montants décidés, et ce que les pages en disent
assert.deepEqual(['Lorient', 'Quéven', 'Guidel', 'Quimperlé', 'Vannes', ''].map((t) => travelCents(DEFAULT_ZONES, t)), [1000, 2000, 3000, 4000, null, null]);
const facts = (zones) => Object.values(travelFacts(zones)).map(plain);
assert.deepEqual(facts(DEFAULT_ZONES), ['10 €', '10 à 40 €', 'à Lorient et dans 20 communes autour']);
assert.deepEqual(facts([{ euros: 15, towns: ['Lorient', 'Lanester'] }]), ['15 €', '15 €', 'à Lorient et à Lanester']);
assert.equal(travelLabel('Ploemeur', 2000), 'Ploemeur · déplacement 20 €');
assert.equal(travelLabel('Auray', null), 'Auray · déplacement sur devis');

// Frais tapés dans Tarifs : rangés du moins cher au plus cher, même prix réuni ; une faute de frappe s'arrête avant le site
const typed = (lines) => zonesSchema.safeParse(lines.map(([euros, towns]) => ({ euros, towns })));
assert.deepEqual(typed(DEFAULT_ZONES.map((z) => [String(z.euros), z.towns.join(', ')])).data, DEFAULT_ZONES);
assert.deepEqual(typed([['20 €', ' PLOEMEUR,  larmor-plage ,'], ['', ' '], [' 0', 'lorient'], ['20,00', "le  faouët\nL'Île-d'Yeu"]]).data, [
  { euros: 0, towns: ['Lorient'] },
  { euros: 20, towns: ['Ploemeur', 'Larmor-Plage', 'Le Faouët', "L'Île-d'Yeu"] },
]);
for (const [lines, said] of [
  ...['', '€', '12,50', '-5', '301', 'dix'].map((euros) => [[[euros, 'Guidel']], 'Guidel : tapez un prix sans centimes, 300 € au plus.']),
  [[['10', 'Lorient'], ['25 €', '']], 'Écrivez les communes à 25 €, ou effacez ce prix.'],
  [[['10', 'Port-Louis'], ['20', 'port louis']], 'Port Louis est écrite deux fois : gardez-la à un seul prix.'],
  ...['Lorient. Lanester', 'Lorient/Lanester', '</script>', 'G', '56100'].map((town) => [[['10', town]], `« ${town} » n'est pas un nom de commune. Séparez les communes par une virgule.`]),
  ...['', 'Lanester'].map((town) => [[[town && '10', town]], "Gardez Lorient dans la liste : tout le site l'annonce."]),
]) assert.equal(typed(lines).error?.issues[0].message, said);
assert.equal(zonesSchema.safeParse(null).success, false);

// Note Google recopiée dans l'admin : seulement ce que Google peut afficher
const seen = (rating, count) => reviewsSchema.safeParse({ rating, count });
for (const [rating, count, shown] of [['4,9', '7', '4,9'], [' 4.8 ', '6', '4,8'], ['5', '12', '5,0'], ['5,0', '1', '5,0'], ['1', '99999', '1,0']]) {
  assert.deepEqual([ratingText(seen(rating, count).data.rating), seen(rating, count).data.count], [shown, Number(count)]);
}
for (const rating of ['', '0', '0,9', '5,1', '6', '49', '4,95', '4,', 'quatre', '-4']) assert.match(seen(rating, '7').error.issues[0].message, /^Tapez la note/);
for (const count of ['', '0', '-1', '7,5', '100000', 'sept']) assert.match(seen('4,9', count).error.issues[0].message, /^Tapez le nombre/);
for (const [when, said] of [
  ['2026-12-23T09:00', "aujourd'hui ou demain"], // mercredi
  ['2026-12-23T17:00', 'demain'],
  ['2026-12-24T10:00', "aujourd'hui ou samedi"], // demain : Noël
  ['2026-12-24T22:00', 'samedi'],
  ['2026-12-25T10:00', 'demain'], // Noël, un vendredi : samedi
  ['2026-12-26T10:00', "aujourd'hui ou lundi"], // samedi
  ['2026-12-26T18:00', 'lundi'],
  ['2026-12-27T10:00', 'demain'], // dimanche : lundi
  ['2027-03-27T10:00', "aujourd'hui ou mardi"], // samedi, avant le dimanche et le lundi de Pâques
  ['2027-05-05T18:00', 'vendredi'], // demain : Ascension
  ['2027-05-17T10:00', 'demain'], // lundi de Pentecôte
]) assert.equal(nextVisit(new Date(when)), said, when);

// Formulaire : vitre arrière et couleur acceptées ; une page ouverte avant la mise à jour passe encore
const old = { device: 'smartphone', brand: 'Apple', model: 'iPhone 13', problems: ['ecran'], incident: 'aucun', fullName: 'Ab', email: 'a@b.fr', phone: '0600000000', pickup: 'domicile', consent: true };
assert.equal(diagnosticSchema.parse(old).color, '');
assert.equal(diagnosticSchema.parse({ ...old, problems: ['vitre-arriere'], color: ' Bleu ', city: 'Guidel' }).color, 'Bleu');
assert.equal(diagnosticSchema.safeParse({ ...old, color: 'x'.repeat(41) }).success, false);
// Frais notés sur la demande : ceux de la grille du moment, et seulement à domicile
const fee = (o) => requestRow(diagnosticSchema.parse({ ...old, ...o }), [{ euros: 25, towns: ['Guidel'] }]).travel_cents;
assert.deepEqual([fee({ city: 'Guidel' }), fee({ city: 'Lorient' }), fee({ city: 'Guidel', pickup: 'siege' })], [2500, null, null]);

// Prix publics
for (const [text, key] of [['iPhone 13', '13'], ['Apple iphone13 128 Go', '13'], ['iPhone 13 Pro', '13pro'], ['Galaxy A54 5G', 'a54'], ['S22+', 's22+']]) assert.equal(modelKey(text), key);
assert.equal(sitePrice(prices, 'Apple', 'iphone 13', 'ecran'), 129);
assert.equal(sitePrice(prices, 'Apple', 'iPhone 13 Pro', 'ecran'), null); // modèle non affiché : pas de prix inventé
assert.equal(sitePrice(prices, 'Samsung', 'Galaxy S22', 'vitre-arriere'), 69); // prix des autres modèles
assert.equal(sitePrice(prices, 'Xiaomi', '13', 'ecran'), null);
assert.equal(crm.siteTotalCents(prices, 'Apple', 'iPhone 13', ['ecran']), 12900);
assert.equal(crm.siteTotalCents(prices, 'Apple', 'iPhone 13', ['ecran', 'batterie']), 12900 + 7900 - 1580); // −20 % sur la moins chère
assert.equal(crm.siteTotalCents(prices, 'Apple', 'iPhone 13', ['ecran', 'autre']), null);

// Grille affichée : modèles de même prix ensemble, du moins cher au plus cher ; ni modèle ni marque sans prix
const grid = priceCatalogs([
  ...prices,
  { brand: 'Samsung', model: 'Galaxy S24 Ultra', prices: { batterie: 99 } },
  { brand: 'Apple', model: 'iPhone 13 Pro', prices: {} },
  { brand: 'Google', model: 'Google Pixel 8', prices: { ecran: 199 } },
  { brand: 'Sony', model: 'Xperia 5', prices: {} },
]);
const line = (title, problem) => grid.find((c) => c.title === title).items.find((i) => i.problem === problem);
assert.deepEqual(grid.map((c) => [c.title, c.items.length]), [['Apple iPhone', 5], ['Samsung Galaxy', 6], ['Google', 1]]);
assert.deepEqual([line('Apple iPhone', 'ecran').price, plain(line('Apple iPhone', 'ecran').note)], [79, '11, XR : 79 € · 12 : 119 € · 13, 14 : 129 €']);
assert.deepEqual([line('Samsung Galaxy', 'batterie').price, line('Samsung Galaxy', 'batterie').note], [79, 'autres\u00a0modèles\u00a0:\u00a079\u00a0€\u00a0· S24\u00a0Ultra\u00a0:\u00a099\u00a0€']); // jamais coupé dans un nom
assert.equal(line('Samsung Galaxy', 'vitre-arriere').note, undefined);
assert.equal(plain(line('Google', 'ecran').note), 'Pixel 8 : 199 €');
assert.equal(modelKey('Xiaomi 13 Pro 5G'), modelKey('13 pro'));

// Pièces : la moins chère, et jamais un total incomplet
const parts = [part('ecran', 15000), part('ecran', 5000), part('batterie', 1000), part('ecran', 100, { model: 'iPhone 12 mini' })];
assert.equal(crm.partCostCents(parts, 'Apple', 'iphone 13', ['ecran', 'batterie']), 6000);
assert.equal(crm.partCostCents(parts, 'Apple', 'iPhone 13', ['ecran', 'charge']), null);
assert.equal(crm.partCostCents(parts, 'Apple', 'iPhone 13', ['logiciel']), 0);
assert.equal(crm.leftCents(12900, 5000), 5065); // 129 € − 21,98 % − 50 €
assert.deepEqual(crm.typicalRepair(parts, prices), { price: 10400, part: 3000, count: 2 }); // écran 129/50 et batterie 79/10

// Prévision du mois
const move = (o) => ({ key: 'k', kind: 'income', date: '2026-12-10', label: '', category: 'Facture', method: '', cents: 0, ...o });
const billed = request({ status: 'completed', price_cents: 12900 });
const data = {
  parts,
  prices,
  requests: [
    request({ status: 'approved', price_cents: 10000, travel_cents: 2000, part_cost_cents: 3000 }), // accepté : compte en entier
    request({ status: 'ready', price_cents: 10000, part_cost_cents: 3000 }), // pièce déjà payée
    request({ status: 'quoted', price_cents: 20000, part_cost_cents: 4000 }), // une chance sur deux
    request({}), // prix du site 129 €, pièce 50 €
    request({ model: 'iPhone 13 Pro' }), // aucun prix connu
    request({ status: 'quoted', price_cents: 99900, updated_at: daysAgo(31) }), // perdu
    billed, // déjà facturé
  ],
  invoices: [
    invoice({ diagnostic_reference: billed.reference, total_cents: 12900, invoice_payments: [{ paid_at: '2026-12-10', amount_cents: 5000, method: '' }] }),
    invoice({ id: 'annulee' }),
    invoice({ kind: 'credit_note', credit_note_for: 'annulee' }),
  ],
  movements: [move({ cents: 5000 }), move({ kind: 'expense', category: 'Pièces détachées', cents: 1000 }), move({ kind: 'expense', category: 'URSSAF et impôts', cents: 700 }), move({ date: '2026-11-30', cents: 9999 })],
};
const f = crm.monthForecast(data, TODAY, NOW);
assert.deepEqual([f.collected, f.charges, f.spent, f.left], [5000, 1099, 1000, 2901]);
assert.equal(f.owed, 7900);
assert.deepEqual(f.accepted, { count: 2, income: 22000, left: 9362 - 3000 + 7802 });
assert.deepEqual(f.waiting, { count: 2, income: 10000 + 6450, left: Math.round((15604 - 4000) / 2) + Math.round(5065 / 2) });
assert.deepEqual([f.unpriced, f.uncosted, f.rate, f.measured], [1, [], 0.5, false]);
assert.equal(f.income, 5000 + 7900 + 22000 + 16450);
assert.equal(f.expectedLeft, 2901 + 6164 + 14164 + 5802 + 2533);

// Coût de pièce inconnu : signalé, sauf pièce déjà achetée, coût noté (même 0), panne sans pièce ou demande sans prix
const pro = (o) => request({ model: 'iPhone 13 Pro', price_cents: 15900, ...o });
const gaps = [pro({}), pro({ status: 'approved' }), pro({ problems: ['autre'] }), pro({ status: 'ready' }), pro({ part_cost_cents: 0 }), pro({ problems: ['logiciel'] }), pro({ price_cents: null }), request({})];
assert.deepEqual(crm.monthForecast({ ...data, requests: gaps }, TODAY, NOW).uncosted, gaps.slice(0, 3));

// Taux de réussite mesuré à partir de 10 demandes tranchées
const many = [...Array(8)].map(() => request({ status: 'completed' })).concat([request({ status: 'cancelled' }), request({ updated_at: daysAgo(40) })]);
assert.deepEqual(crm.winRate(many, NOW), { rate: 0.8, measured: true });
const priced = [...Array(5)].map((_, i) => request({ status: 'completed', price_cents: 10000 + i * 100, part_cost_cents: 2000 }));
assert.deepEqual(crm.averageRepair(priced, parts, prices, NOW), { price: 10200, part: 2000, count: 5, measured: true });
assert.equal(crm.averageRepair(priced.slice(1), parts, prices, NOW).measured, false);

// Budget pub : le résultat passe la barre, et une réparation de moins ne la passe pas
for (const clientCost of [0, 1000, 1500, 2500, 4000]) for (const repairs of [0, 10, 15, 20, 31]) {
  const goal = { target: crm.SMIC_CENTS, fixed: 5000, margin: 4800, repairs, clientCost };
  const p = crm.adPlan(goal);
  const net = (needed) => needed * 4800 - 5000 - (needed - repairs) * clientCost;
  assert.ok(net(p.needed) >= crm.SMIC_CENTS && net(p.needed - 1) < crm.SMIC_CENTS, JSON.stringify([goal, p]));
  assert.equal(p.budget, p.missing * clientCost);
}
assert.deepEqual(crm.adPlan({ target: 100000, fixed: 0, margin: 5000, repairs: 25, clientCost: 9000 }), { needed: 20, missing: 0, budget: 0 });
assert.equal(crm.adPlan({ target: 100000, fixed: 0, margin: 5000, repairs: 5, clientCost: 5000 }), null);
const goal = { target: crm.SMIC_CENTS, fixed: 0, margin: 4500, repairs: 15, clientCost: 1500 };
assert.deepEqual(crm.adPlan(goal), { needed: 43, missing: 28, budget: 42000 });
assert.equal(crm.vatPlan(goal, 37, 9200), undefined); // 40 848 € par an : sous la limite
const vat = crm.vatPlan(goal, 43, 9200); // 47 472 € par an : TVA due
assert.deepEqual([vat.needed, vat.missing, vat.budget], [53, 38, 57000]);
const net = (n) => (n * 4500) / 1.2 - ((n - 15) * 1500) / 1.2;
assert.ok(net(53) >= crm.SMIC_CENTS && net(52) < crm.SMIC_CENTS);
const today = crm.scenario(15, 0, { price: 9200, part: 2700 }, 1000);
assert.deepEqual([today.income, today.parts, today.left], [138000, 40500, crm.leftCents(138000, 40500) - 1000]);
const ads = crm.adResults(
  [request({ source: 'meta / paid_social / ca-repart', status: 'completed' }), request({ source: 'Publicité Facebook ou Instagram' }), request({ source: 'google' }), request({ source: 'meta / paid_social', status: 'completed', created_at: daysAgo(31) })],
  [move({ kind: 'expense', category: 'Publicité', cents: 3000 }), move({ kind: 'expense', category: 'Publicité', cents: 5000, date: '2026-11-01' })],
  NOW
);
assert.deepEqual(ads, { spent: 3000, asked: 2, clients: 1, clientCost: 3000 });

// À faire
const todos = crm.todoList({
  requests: [request({ status: 'quoted', updated_at: daysAgo(3) }), request({ status: 'quoted', updated_at: daysAgo(1) }), request({}), request({ status: 'completed' }), billed, request({ status: 'cancelled' })],
  invoices: [...data.invoices, invoice({ due_date: '2026-12-01' })],
}, TODAY, NOW);
assert.deepEqual(todos.map((t) => t.action), ['Envoyer un prix', 'Faire la facture', 'Réclamer le paiement', 'Relancer']);

// Clients : même téléphone écrit autrement, ou même email = une seule fiche
for (const p of ['07 82 93 56 66', '+33 7 82 93 56 66', '+33 (0)7 82 93 56 66', '0033782935666']) assert.equal(crm.phoneKey(p), '0782935666');
assert.equal(crm.phoneKey('sans'), '');
const a = request({ full_name: 'Awa', phone: '06 11 22 33 44', email: 'awa@exemple.test' });
const clients = crm.groupClients(
  [a, request({ full_name: 'A. Diop', phone: '+33611223344', email: '', city: 'Guidel' }), request({ full_name: 'Sans mail', phone: '0699999999', email: '' }), request({ full_name: 'Autre', phone: '0688888888', email: '' })],
  [invoice({ customer_name: 'Awa D.', customer_email: 'AWA@exemple.test' }), invoice({ customer_name: 'Comptoir', diagnostic_reference: a.reference, total_cents: 5000, invoice_payments: [{ paid_at: TODAY, amount_cents: 5000, method: '' }] }), invoice({ customer_name: 'Nouveau' })],
  TODAY
);
assert.equal(clients.length, 4);
assert.deepEqual([clients[0].name, clients[0].city, clients[0].references.length, clients[0].billed, clients[0].owed], ['Awa', 'Guidel', 2, 15000, 10000]);
console.log('suivi : ok');
