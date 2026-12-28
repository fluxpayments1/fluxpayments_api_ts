/**
 * A number 0 in a record reaches the server (change ticket fluxpayments1/flux_container#365).
 *
 * The request classes dropped it, so a product's shipping fee, default tax rate, free trial or stock set to
 * 0 was left out of the update: the server kept the old value and the portal said "Product updated."
 *
 * Runs the real request classes and the real Product and PaymentLink, compiled here with the project's own
 * TypeScript.
 *
 * Run: npm ci, then node tests/zero-values.test.js
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ts = require('typescript');

const SRC = path.resolve(__dirname, '../src');

/** One real source file, compiled. What it imports is given, or an empty class that takes values. */
function load(file, given = {}) {
  const compiled = ts.transpileModule(fs.readFileSync(path.join(SRC, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017, esModuleInterop: true },
    fileName: path.basename(file),
  }).outputText;
  const mod = { exports: {} };
  const stand = new Proxy({}, { get: (_t, name) => given[name] || class {} });
  vm.runInNewContext(compiled, { module: mod, exports: mod.exports, require: () => stand });
  return mod.exports;
}

const { RequestBodyBase } = load('ajax/Requests/RequestBodyBase.ts');
const { GenericUpdaterRequest } = load('ajax/Requests/GenericUpdaterRequest.ts', { RequestBodyBase });
const { GenericCreatorRequest } = load('ajax/Requests/GenericCreatorRequest.ts', { RequestBodyBase });
const { Product } = load('flux_types/Product.ts');
const { PaymentLink } = load('flux_types/PaymentLink.ts');

let failed = 0;
function check(name, fn) {
  try { fn(); console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + e.message); }
}

/** What the server receives for one record. */
function sent(Request, list, Type, values) {
  const request = new Request();
  request.loadClientData(Object.assign(new Type(), values));
  return JSON.parse(request.getRequestAsString())[list][0];
}
const updated = (Type, values) => sent(GenericUpdaterRequest, 'updatedObjects', Type, values);
const created = (Type, values) => sent(GenericCreatorRequest, 'createdObjects', Type, values);

check('a product update sends shipping, tax rate, trial and stock set to 0', () => {
  const body = updated(Product, { id: 7, price: 5, shippingFee: 0, taxRatesId: 0, trialDays: 0, inventoryCount: 0 });
  for (const key of ['shippingFee', 'taxRatesId', 'trialDays', 'inventoryCount']) {
    assert.strictEqual(body[key], 0, key + ' is left out of the update');
  }
  assert.strictEqual(body.price, 5);
});
check('a value that was not set is still left out', () => {
  const body = updated(Product, { id: 7, shippingFee: undefined, taxRatesId: null, trialDays: NaN });
  for (const key of ['shippingFee', 'taxRatesId', 'trialDays', 'inventoryCount']) {
    assert.ok(!(key in body), key + ' must not be sent');
  }
});
check('empty text and false are still sent', () => {
  const body = updated(Product, { id: 7, description: '', enableInventoryManagement: false });
  assert.strictEqual(body.description, '');
  assert.strictEqual(body.enableInventoryManagement, false);
});
check('an invoice created with no tax says so (or the business default rate is charged)', () => {
  assert.strictEqual(created(PaymentLink, { taxRate: 0 }).taxRate, 0);
  assert.strictEqual(created(PaymentLink, { fixedTaxAmount: 0 }).fixedTaxAmount, 0);
});
check('an expiry of 0 minutes is not sent: the server would close the link a minute after it was made', () => {
  assert.ok(!('minutesToExpire' in created(PaymentLink, { minutesToExpire: 0 })));
  assert.strictEqual(created(PaymentLink, { minutesToExpire: 30 }).minutesToExpire, 30);
});

console.log(failed ? failed + ' FAILED' : 'all passed');
process.exit(failed ? 1 : 0);
