// test/cart-api.test.js
// ทดสอบตะกร้าที่เก็บในเซิร์ฟเวอร์ (GET/PUT /api/cart) และการล้างตะกร้าเมื่อสั่งซื้อสำเร็จ
// ไม่ต่อฐานข้อมูลจริง: ใช้โมเดลปลอมจาก helpers/session-kit.js

const assert = require('assert');
const {
  carts, books, orders, faults, startServer, call, register, login, logoutAll,
} = require('./helpers/session-kit');
const { createRunner } = require('./helpers/runner');

const { test, finish } = createRunner();

const getCart = (cookie) => call('GET', '/api/cart', { cookie });
const putCart = (cookie, items) => call('PUT', '/api/cart', { cookie, body: { items } });
const placeOrder = (cookie, items) => call('POST', '/api/orders', { cookie, body: { items } });

async function main() {
  const server = await startServer(['auth', 'cart', 'orders']);
  books.push({ id: 1, title: 'หนังสือ A', price: 300 }, { id: 2, title: 'หนังสือ B', price: 350 });

  await test('ต้องเข้าสู่ระบบก่อน: GET และ PUT ตะกร้าโดยไม่มีคุกกี้ → 401', async () => {
    assert.strictEqual((await getCart(null)).status, 401);
    assert.strictEqual((await putCart(null, [])).status, 401);
  });

  await test('ผู้ใช้ใหม่: GET ได้ตะกร้าว่าง', async () => {
    const { cookie } = await register('c1@test.com');
    const r = await getCart(cookie);
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(r.body, { items: [] });
  });

  await test('PUT แล้ว GET กลับมาได้ตรงกัน', async () => {
    const { cookie } = await register('c2@test.com');
    const items = [{ bookId: 1, qty: 2 }, { bookId: 2, qty: 1 }];
    const put = await putCart(cookie, items);
    assert.strictEqual(put.status, 200);
    assert.deepStrictEqual(put.body, { items });
    assert.deepStrictEqual((await getCart(cookie)).body, { items });
  });

  await test('PUT ใหม่แทนที่ทั้งใบ ไม่ใช่เติมต่อ', async () => {
    const { cookie } = await register('c3@test.com');
    await putCart(cookie, [{ bookId: 1, qty: 2 }]);
    await putCart(cookie, [{ bookId: 2, qty: 5 }]);
    assert.deepStrictEqual((await getCart(cookie)).body, { items: [{ bookId: 2, qty: 5 }] });
  });

  await test('PUT ตะกร้าว่าง = ล้างตะกร้า (ต่างจากการสั่งซื้อที่ห้ามว่าง)', async () => {
    const { cookie } = await register('c4@test.com');
    await putCart(cookie, [{ bookId: 1, qty: 2 }]);
    const r = await putCart(cookie, []);
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual((await getCart(cookie)).body, { items: [] });
  });

  await test('PUT รวมรายการเล่มเดียวกันให้เป็นบรรทัดเดียว', async () => {
    const { cookie } = await register('c5@test.com');
    const r = await putCart(cookie, [{ bookId: 1, qty: 2 }, { bookId: 2, qty: 1 }, { bookId: 1, qty: 3 }]);
    assert.deepStrictEqual(r.body, { items: [{ bookId: 1, qty: 5 }, { bookId: 2, qty: 1 }] });
  });

  await test('PUT ทิ้งฟิลด์อื่น เช่น price และ title เก็บเฉพาะ bookId กับ qty', async () => {
    const { id, cookie } = await register('c6@test.com');
    await putCart(cookie, [{ bookId: 1, qty: 2, price: 1, title: 'แก้ราคา' }]);
    assert.deepStrictEqual(carts.get(id).items, [{ bookId: 1, qty: 2 }]);
  });

  await test('PUT ที่รูปแบบผิดทุกแบบ → 400 และตะกร้าเดิมไม่ถูกแตะ', async () => {
    const { cookie } = await register('c7@test.com');
    const good = [{ bookId: 7, qty: 2 }];
    await putCart(cookie, good);
    const bad = [
      ['ไม่ใช่อาร์เรย์', 'x'],
      ['qty = 0', [{ bookId: 1, qty: 0 }]],
      ['qty ติดลบ', [{ bookId: 1, qty: -2 }]],
      ['qty ทศนิยม', [{ bookId: 1, qty: 1.5 }]],
      ['bookId เป็นข้อความ', [{ bookId: '1', qty: 1 }]],
      ['รายการเป็น null', [null]],
      ['qty เกิน 100', [{ bookId: 1, qty: 101 }]],
      ['รวมซ้ำแล้วเกิน 100', [{ bookId: 1, qty: 60 }, { bookId: 1, qty: 60 }]],
      ['เกิน 50 บรรทัด', Array.from({ length: 51 }, (_, i) => ({ bookId: i + 1, qty: 1 }))],
    ];
    for (const [label, items] of bad) {
      const r = await putCart(cookie, items);
      assert.strictEqual(r.status, 400, `${label} ควรได้ 400 แต่ได้ ${r.status}`);
    }
    const noBody = await call('PUT', '/api/cart', { cookie });
    assert.strictEqual(noBody.status, 400, 'ไม่ส่ง body ควรได้ 400');
    assert.deepStrictEqual((await getCart(cookie)).body, { items: good });
  });

  await test('ตะกร้าแยกตามผู้ใช้: ของ X ไม่โผล่ที่ Y', async () => {
    const x = await register('x@cart.com');
    const y = await register('y@cart.com');
    await putCart(x.cookie, [{ bookId: 1, qty: 9 }]);
    assert.deepStrictEqual((await getCart(y.cookie)).body, { items: [] });
  });

  await test('หลัง logout-all บัตรเก่าเรียกตะกร้าไม่ได้ (401) และบัตรใหม่เห็นตะกร้าเดิม', async () => {
    const { cookie } = await register('c8@test.com');
    await putCart(cookie, [{ bookId: 2, qty: 3 }]);
    await logoutAll(cookie);
    assert.strictEqual((await getCart(cookie)).status, 401);
    assert.strictEqual((await putCart(cookie, [])).status, 401);
    const fresh = await login('c8@test.com');
    assert.deepStrictEqual((await getCart(fresh)).body, { items: [{ bookId: 2, qty: 3 }] });
  });

  await test('ชน unique index ครั้งเดียว (E11000) → ลองซ้ำแล้วบันทึกสำเร็จ', async () => {
    const { cookie } = await register('c9@test.com');
    faults.cartDuplicateOnce = true;
    const r = await putCart(cookie, [{ bookId: 1, qty: 1 }]);
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual((await getCart(cookie)).body, { items: [{ bookId: 1, qty: 1 }] });
  });

  await test('ชน unique index ซ้ำสองรอบ → 500 ไม่ใช่ 200 ปลอม', async () => {
    const { cookie } = await register('c10@test.com');
    const originalError = console.error;
    console.error = () => {};
    faults.cartDuplicateAlways = true;
    try {
      assert.strictEqual((await putCart(cookie, [{ bookId: 1, qty: 1 }])).status, 500);
    } finally {
      faults.cartDuplicateAlways = false;
      console.error = originalError;
    }
  });

  await test('อ่านตะกร้าไม่ได้ (ฐานข้อมูลล่ม) → 500', async () => {
    const { cookie } = await register('c11@test.com');
    const originalError = console.error;
    console.error = () => {};
    faults.cartReadBroken = true;
    try {
      assert.strictEqual((await getCart(cookie)).status, 500);
    } finally {
      faults.cartReadBroken = false;
      console.error = originalError;
    }
  });

  // ----- ตะกร้ากับการสั่งซื้อ -----
  await test('สั่งซื้อสำเร็จ → 201 คิดยอดจากราคาในฐานข้อมูล และตะกร้าฝั่งเซิร์ฟเวอร์ถูกล้าง', async () => {
    const { id, cookie } = await register('o1@test.com');
    const items = [{ bookId: 1, qty: 2 }, { bookId: 2, qty: 1 }];
    await putCart(cookie, items);
    const r = await placeOrder(cookie, items);
    assert.strictEqual(r.status, 201);
    assert.strictEqual(r.body.subtotal, 950);
    assert.strictEqual(r.body.net, 855);
    assert.strictEqual(carts.has(id), false, 'ตะกร้าฝั่งเซิร์ฟเวอร์ต้องถูกล้าง');
    assert.deepStrictEqual((await getCart(cookie)).body, { items: [] });
    assert.ok(orders.some((o) => String(o.userId) === id));
  });

  await test('สั่งซื้อไม่สำเร็จ (หนังสือไม่มีในร้าน) → 400 และตะกร้ายังอยู่', async () => {
    const { cookie } = await register('o2@test.com');
    const items = [{ bookId: 999, qty: 1 }];
    await putCart(cookie, items);
    assert.strictEqual((await placeOrder(cookie, items)).status, 400);
    assert.deepStrictEqual((await getCart(cookie)).body, { items });
  });

  await test('สั่งซื้อสำเร็จแม้ล้างตะกร้าไม่ได้ (ออเดอร์สำคัญกว่าตะกร้า)', async () => {
    const { id, cookie } = await register('o3@test.com');
    const items = [{ bookId: 1, qty: 1 }];
    await putCart(cookie, items);
    const originalError = console.error;
    console.error = () => {};
    faults.cartDeleteFails = true;
    try {
      const r = await placeOrder(cookie, items);
      assert.strictEqual(r.status, 201);
      assert.ok(orders.some((o) => String(o.userId) === id));
    } finally {
      faults.cartDeleteFails = false;
      console.error = originalError;
    }
  });

  await server.close();
  finish();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
