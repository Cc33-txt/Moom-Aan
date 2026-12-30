// test/order-rules.test.js
// ทดสอบกติกาการสั่งซื้อฝั่งเซิร์ฟเวอร์ (ไม่แตะฐานข้อมูล ไม่เปิดเซิร์ฟเวอร์)

const assert = require('assert');
const { normalizeItems, priceOrder } = require('../server/order-rules');
const { createRunner } = require('./helpers/runner');

const { test, finish } = createRunner();

const booksById = new Map([
  [1, { id: 1, title: 'หนังสือ A', price: 300 }],
  [2, { id: 2, title: 'หนังสือ B', price: 350 }],
  [3, { id: 3, title: 'หนังสือ C', price: 400 }],
  [4, { id: 4, title: 'หนังสือ D', price: 799 }],
  [5, { id: 5, title: 'หนังสือ E', price: 805 }],
]);

async function main() {
  await test('normalizeItems: รายการถูกต้องผ่าน และคืนเฉพาะ bookId กับ qty', () => {
    assert.deepStrictEqual(normalizeItems([{ bookId: 1, qty: 2 }]), { items: [{ bookId: 1, qty: 2 }] });
  });

  await test('normalizeItems: รวมรายการเล่มเดียวกัน และทิ้งฟิลด์ที่ลูกค้าส่งมาเกิน (price, title)', () => {
    const r = normalizeItems([{ bookId: 1, qty: 2, price: 1 }, { bookId: 1, qty: 3, title: 'x' }]);
    assert.deepStrictEqual(r, { items: [{ bookId: 1, qty: 5 }] });
  });

  await test('normalizeItems: อินพุตผิดรูปแบบ 14 แบบ ต้องได้ error ทุกแบบ', () => {
    const bad = [
      undefined, null, 'abc', 123, {}, [], [null], ['x'], [{}],
      [{ bookId: '1', qty: 1 }], [{ bookId: 1, qty: 0 }], [{ bookId: 1, qty: -1 }],
      [{ bookId: 1, qty: 1.5 }], [{ bookId: 1.5, qty: 1 }],
    ];
    assert.strictEqual(bad.length, 14);
    for (const input of bad) {
      assert.ok(normalizeItems(input).error, `ควรปฏิเสธ ${JSON.stringify(input)}`);
    }
  });

  await test('normalizeItems: เกิน 50 บรรทัด และจำนวนต่อเล่มเกิน 100 (หลังรวมซ้ำ) ถูกปฏิเสธ', () => {
    const many = Array.from({ length: 51 }, (_, i) => ({ bookId: i + 1, qty: 1 }));
    assert.ok(normalizeItems(many).error);
    assert.ok(normalizeItems([{ bookId: 1, qty: 101 }]).error);
    assert.ok(normalizeItems([{ bookId: 1, qty: 60 }, { bookId: 1, qty: 60 }]).error);
    assert.deepStrictEqual(normalizeItems([{ bookId: 1, qty: 100 }]), { items: [{ bookId: 1, qty: 100 }] });
  });

  await test('normalizeItems: ค่าเริ่มต้นห้ามตะกร้าว่าง แต่ allowEmpty: true ให้ว่างได้', () => {
    assert.deepStrictEqual(normalizeItems([]), { error: 'ตะกร้าว่าง' });
    assert.deepStrictEqual(normalizeItems([], { allowEmpty: true }), { items: [] });
  });

  await test('normalizeItems: allowEmpty ไม่ได้ผ่อนกฎอื่น (ไม่ใช่อาร์เรย์และรายการผิดยังถูกปฏิเสธ)', () => {
    assert.ok(normalizeItems(null, { allowEmpty: true }).error);
    assert.ok(normalizeItems([{ bookId: 1, qty: 0 }], { allowEmpty: true }).error);
  });

  await test('priceOrder: ตะกร้าจริง 950 บาท ลด 95 เหลือ 855', () => {
    const r = priceOrder([{ bookId: 1, qty: 2 }, { bookId: 2, qty: 1 }], booksById);
    assert.strictEqual(r.subtotal, 950);
    assert.strictEqual(r.discount, 95);
    assert.strictEqual(r.net, 855);
    assert.deepStrictEqual(r.lines[0], { bookId: 1, title: 'หนังสือ A', unitPrice: 300, qty: 2, lineTotal: 600 });
  });

  await test('priceOrder: ค่าขอบ 799 ไม่ลด, 800 ลด 80, 805 ลด 80 (ปัดลงเป็นบาทเต็ม)', () => {
    assert.strictEqual(priceOrder([{ bookId: 4, qty: 1 }], booksById).discount, 0);
    assert.strictEqual(priceOrder([{ bookId: 3, qty: 2 }], booksById).discount, 80);
    assert.strictEqual(priceOrder([{ bookId: 5, qty: 1 }], booksById).discount, 80);
  });

  await test('priceOrder: ราคาที่ลูกค้าส่งมาไม่มีผล ใช้ราคาในฐานข้อมูลเสมอ', () => {
    const { items } = normalizeItems([{ bookId: 1, qty: 1, price: 1 }]);
    assert.strictEqual(priceOrder(items, booksById).subtotal, 300);
  });

  await test('priceOrder: หนังสือที่ไม่มีในร้าน → error พร้อมรหัสที่ไม่พบ', () => {
    assert.strictEqual(priceOrder([{ bookId: 99, qty: 1 }], booksById).error, 'ไม่พบหนังสือรหัส 99');
  });

  finish();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
