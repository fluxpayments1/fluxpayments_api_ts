/**
 * Every business setting the portal saves must be in Merchant.serialize() (change ticket
 * fluxpayments1/flux_container#335). One that is missing is dropped from the update without an error: the
 * server answers 200, the portal says "Changes saved" and nothing was stored.
 *
 * Runs the real src/flux_types/Merchant.ts, compiled here with the project's own TypeScript. With the
 * superproject's portal beside it (../merchant_website, or the path in PORTAL) the list of settings is read
 * from the portal's settings page as well, so a new setting there is checked by itself.
 *
 * Run: npm ci, then node tests/merchant-serialize.test.js
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ts = require('typescript');

const ROOT = path.resolve(__dirname, '..');
const PORTAL = process.env.PORTAL || path.resolve(ROOT, '../merchant_website');
const PAGE = path.join(PORTAL, 'src/app/merchant-settings/merchant-settings.component.ts');

const SAVED = ['displayEmail', 'merchantLogo', 'streetAddress', 'city', 'addressState', 'zipcode', 'country',
  'firstName', 'middleName', 'lastName', 'phoneNumber', 'passthroughCardFeeEnabled', 'passthroughAchFeeEnabled',
  'defaultTaxRateId', 'paymentLinkColor', 'defaultSuppressEmail', 'defaultSuppressReceiptAndInvoice',
  'defaultSuppressMerchantReceipt', 'invoiceThankYouMessage', 'cardIntakeTermsText', 'checkoutTermsUrl',
  'checkoutRefundPolicyUrl', 'checkoutPrivacyUrl', 'checkoutRefundPolicyText', 'checkoutAuthText',
  'statementDescriptor', 'cardFieldSites', 'cryptoWallets', 'cryptoCurrencies'];
// The policy pages on the same settings page: links to other pages, not fields of the business.
const NOT_FIELDS = ['terms', 'refundPolicy', 'privacyPolicy'];

const compiled = ts.transpileModule(fs.readFileSync(path.join(ROOT, 'src/flux_types/Merchant.ts'), 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017, esModuleInterop: true },
  fileName: 'Merchant.ts',
}).outputText;
const mod = { exports: {} };
vm.runInNewContext(compiled, { module: mod, exports: mod.exports, require: () => ({ FluxType: class {} }) });
const { Merchant } = mod.exports;

let failed = 0;
function check(name, fn) {
  try { fn(); console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + e.message); }
}
const sent = values => JSON.parse(JSON.stringify(new Merchant(values).serialize()));

check('every setting the portal saves is sent', () => {
  for (const key of SAVED) assert.strictEqual(sent({ [key]: 'x' })[key], 'x', key + ' is left out of the update');
});
check('emptying the card field websites is sent as ""', () => {
  assert.strictEqual(sent({ cardFieldSites: '' }).cardFieldSites, '');
});
check('a setting that was not changed is not sent at all', () => {
  assert.ok(!('cardFieldSites' in sent({ id: 5 })), 'an older server refuses a key it does not know');
});
if (fs.existsSync(PAGE)) {
  check('the list above names every setting of the portal\'s settings page', () => {
    const keys = [...fs.readFileSync(PAGE, 'utf8').matchAll(/\{ key: '([a-zA-Z]+)'/g)].map(m => m[1]);
    assert.ok(keys.length > 20, 'the settings page is no longer written the way this test reads it');
    const missing = [...new Set(keys)].filter(k => !NOT_FIELDS.includes(k) && !SAVED.includes(k));
    assert.deepStrictEqual(missing, [], 'add to SAVED and to Merchant.serialize(): ' + missing.join(', '));
  });
} else {
  console.log('skip the portal is not beside this folder: ' + PAGE);
}
console.log(failed ? failed + ' FAILED' : 'all passed');
process.exit(failed ? 1 : 0);
