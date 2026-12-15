// test/pricing-sync.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const server = require(path.join(__dirname, '..', 'server', 'pricing.js'));

// โหลดไฟล์ฝั่งเบราว์เซอร์ (ไม่มี export) ในบริบทที่แยกออกมา แล้วดึงฟังก์ชันออกมา
const browserSrc = fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'pricing.js'), 'utf8');
const ctx = {};
vm.createContext(ctx);
vm.runInContext(browserSrc + '\n;globalThis.__api = { calcLineTotal, calcDiscount, calcNetTotal, calcSubtotal };', ctx);
const browser = ctx.__api;

function compare(name, inputs) {
  for (const args of inputs) {
    assert.strictEqual(server[name](...args), browser[name](...args), `${name}(${args.join(', ')}) ไม่ตรงกัน`);
  }
}

const subtotals = [];
for (let s = 0; s <= 20000; s++) subtotals.push([s]);
compare('calcDiscount', subtotals);
compare('calcNetTotal', subtotals);

const lines = [];
for (const price of [0, 200, 250, 300, 350]) {
  for (let q = -3; q <= 12; q++) lines.push([price, q]);
  lines.push([price, 1.5], [price, NaN], [price, '2']);
}
compare('calcLineTotal', lines);
compare('calcSubtotal', [[[300, 400, 250]], [[]], [[500]]]);

console.log('ตรงกันทุกค่าที่ทดสอบ');