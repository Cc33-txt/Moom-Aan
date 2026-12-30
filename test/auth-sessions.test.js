// test/auth-sessions.test.js
// ทดสอบระบบเซสชัน: บัตรเข้าระบบ (JWT) + เลขรุ่น tokenVersion + ออกจากระบบทุกอุปกรณ์
// ไม่ต่อฐานข้อมูลจริง: ใช้โมเดลปลอมจาก helpers/session-kit.js แล้วยิงคำขอ HTTP เข้าเราเตอร์ตัวจริง

const assert = require('assert');
const jwt = require('jsonwebtoken');
const {
  SECRET, COOKIE_NAME, PASSWORD, users, faults, startServer, call, sessionCookie, tokenOf, asCookie,
  register, login, me, logoutAll, insertLegacyUser,
} = require('./helpers/session-kit');
const { createRunner } = require('./helpers/runner');

const { test, finish } = createRunner();

async function main() {
  const server = await startServer(['auth']);

  // ----- พฤติกรรมเดิมที่ต้องไม่พัง -----
  await test('สมัครสมาชิก: คุกกี้เซสชันมี HttpOnly, Secure, SameSite=Lax และอายุ 7 วัน', async () => {
    const r = await register('cookie@test.com');
    const raw = r.setCookies.find((c) => c.startsWith(`${COOKIE_NAME}=`));
    assert.ok(/HttpOnly/i.test(raw), 'ไม่มี HttpOnly');
    assert.ok(/Secure/i.test(raw), 'ไม่มี Secure');
    assert.ok(/SameSite=Lax/i.test(raw), 'ไม่มี SameSite=Lax');
    assert.ok(/Max-Age=604800/.test(raw), 'อายุไม่ใช่ 7 วัน');
  });

  await test('/me: ส่งบัตรถูกต้อง ได้ชื่อกับอีเมล และไม่หลุดฟิลด์ลับ', async () => {
    const { cookie } = await register('me@test.com', 'มีมี');
    const r = await me(cookie);
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(Object.keys(r.body).sort(), ['email', 'id', 'name']);
    assert.strictEqual(r.body.email, 'me@test.com');
    assert.strictEqual(r.body.name, 'มีมี');
  });

  await test('/me: ไม่มีคุกกี้ → 401', async () => {
    assert.strictEqual((await me(null)).status, 401);
  });

  await test('/me: บัตรที่เซ็นด้วยกุญแจอื่น (ปลอม) → 401', async () => {
    const { id } = await register('forged@test.com');
    const fake = jwt.sign({ sub: id, tv: 0 }, 'กุญแจของคนร้าย', { expiresIn: '7d' });
    assert.strictEqual((await me(asCookie(fake))).status, 401);
  });

  await test('/me: บัตรหมดอายุ → 401', async () => {
    const { id } = await register('expired@test.com');
    const old = jwt.sign({ sub: id, tv: 0, exp: Math.floor(Date.now() / 1000) - 10 }, SECRET);
    assert.strictEqual((await me(asCookie(old))).status, 401);
  });

  await test('ล็อกอิน: รหัสผ่านผิด กับอีเมลที่ไม่มีในระบบ ได้ 401 และข้อความเดียวกัน', async () => {
    await register('login-fail@test.com');
    const wrong = await call('POST', '/api/auth/login', { body: { email: 'login-fail@test.com', password: 'wrong-password' } });
    const unknown = await call('POST', '/api/auth/login', { body: { email: 'nobody@test.com', password: PASSWORD } });
    assert.strictEqual(wrong.status, 401);
    assert.strictEqual(unknown.status, 401);
    assert.strictEqual(wrong.body.error, unknown.body.error);
  });

  // ----- ฟีเจอร์ใหม่: เลขรุ่น + ออกจากระบบทุกอุปกรณ์ -----
  await test('บัตรที่ออกให้ผู้ใช้ใหม่มี sub ตรงกับผู้ใช้ และ tv = 0', async () => {
    const r = await register('claims@test.com');
    const payload = jwt.verify(tokenOf(r.cookie), SECRET);
    assert.strictEqual(payload.sub, r.id);
    assert.strictEqual(payload.tv, 0);
  });

  await test('สองเครื่องของบัญชีเดียวกันเข้าระบบพร้อมกันได้', async () => {
    await register('two@test.com');
    const a = await login('two@test.com');
    const b = await login('two@test.com');
    assert.strictEqual((await me(a)).status, 200);
    assert.strictEqual((await me(b)).status, 200);
  });

  await test('logout-all จากเครื่อง A: ตอบ 200 และสั่งลบคุกกี้ของ A', async () => {
    await register('lo1@test.com');
    const a = await login('lo1@test.com');
    const r = await logoutAll(a);
    assert.strictEqual(r.status, 200);
    assert.deepStrictEqual(r.body, { ok: true });
    assert.ok(r.setCookies.some((c) => c.startsWith(`${COOKIE_NAME}=`)), 'ไม่มี Set-Cookie สำหรับลบ');
    assert.strictEqual(sessionCookie(r.setCookies), null); // ค่าว่าง = ถูกสั่งลบ
  });

  await test('หลัง logout-all: บัตรเดิมของเครื่อง B ถูกปฏิเสธ (401) ทั้งที่ยังไม่หมดอายุ', async () => {
    await register('lo2@test.com');
    const a = await login('lo2@test.com');
    const b = await login('lo2@test.com');
    assert.strictEqual((await logoutAll(a)).status, 200);
    assert.strictEqual((await me(b)).status, 401);
    // บัตรของ B ลายเซ็นถูกและยังไม่หมดอายุ ที่ถูกปฏิเสธเพราะ "เลขรุ่นไม่ตรง" เท่านั้น
    assert.doesNotThrow(() => jwt.verify(tokenOf(b), SECRET));
  });

  await test('หลัง logout-all: บัตรเดิมของเครื่อง A เองก็ใช้ไม่ได้ แม้ส่งซ้ำด้วยมือ', async () => {
    await register('lo3@test.com');
    const a = await login('lo3@test.com');
    await logoutAll(a);
    assert.strictEqual((await me(a)).status, 401); // ส่งบัตรเดิมซ้ำเอง ไม่พึ่งการลบคุกกี้
  });

  await test('หลัง logout-all: ล็อกอินใหม่ได้ บัตรใหม่มี tv = 1 และใช้งานได้', async () => {
    await register('lo4@test.com');
    const a = await login('lo4@test.com');
    await logoutAll(a);
    const fresh = await login('lo4@test.com');
    assert.strictEqual(jwt.verify(tokenOf(fresh), SECRET).tv, 1);
    assert.strictEqual((await me(fresh)).status, 200);
  });

  await test('logout-all สองรอบ: เลขรุ่นเพิ่มเป็น 2 บัตรรุ่นเก่าทุกใบไม่กลับมาใช้ได้', async () => {
    await register('lo5@test.com');
    const v0 = await login('lo5@test.com');
    await logoutAll(v0);
    const v1 = await login('lo5@test.com');
    await logoutAll(v1);
    const v2 = await login('lo5@test.com');
    assert.strictEqual((await me(v0)).status, 401);
    assert.strictEqual((await me(v1)).status, 401);
    assert.strictEqual((await me(v2)).status, 200);
    assert.strictEqual(jwt.verify(tokenOf(v2), SECRET).tv, 2);
  });

  await test('logout-all: ไม่มีคุกกี้ → 401 และไม่เปลี่ยนเลขรุ่นของใคร', async () => {
    const { id, cookie } = await register('lo6@test.com');
    assert.strictEqual((await logoutAll(null)).status, 401);
    assert.strictEqual(users.get(id).tokenVersion, 0);
    assert.strictEqual((await me(cookie)).status, 200);
  });

  await test('logout-all ของคนหนึ่งไม่กระทบเซสชันของอีกคน', async () => {
    const x = await register('x@test.com');
    const y = await register('y@test.com');
    await logoutAll(x.cookie);
    assert.strictEqual((await me(x.cookie)).status, 401);
    assert.strictEqual((await me(y.cookie)).status, 200);
  });

  // ----- ข้อมูลที่มีอยู่แล้วใน Atlas ตอน deploy -----
  await test('ผู้ใช้เก่า (ไม่มี tokenVersion) กับบัตรเก่า (ไม่มี tv) ยังใช้งานได้หลัง deploy', async () => {
    const legacy = insertLegacyUser('legacy1@test.com');
    const oldToken = jwt.sign({ sub: String(legacy._id) }, SECRET, { expiresIn: '7d' }); // บัตรรูปแบบเก่า
    assert.strictEqual((await me(asCookie(oldToken))).status, 200);
  });

  await test('ผู้ใช้เก่า: logout-all ใช้ได้ ($inc จากฟิลด์ที่ไม่มี → 1) บัตรเก่าถูกปฏิเสธ ล็อกอินใหม่ได้', async () => {
    const legacy = insertLegacyUser('legacy2@test.com');
    const oldToken = jwt.sign({ sub: String(legacy._id) }, SECRET, { expiresIn: '7d' });
    const r = await logoutAll(asCookie(oldToken));
    assert.strictEqual(r.status, 200);
    assert.strictEqual(users.get(String(legacy._id)).tokenVersion, 1);
    assert.strictEqual((await me(asCookie(oldToken))).status, 401);
    const fresh = await login('legacy2@test.com');
    assert.strictEqual((await me(fresh)).status, 200);
  });

  // ----- ด่านตรวจเลขรุ่นและกรณีขอบ -----
  await test('เลขรุ่นในบัตรไม่ตรงกับฐานข้อมูล (แม้สูงกว่า) → 401', async () => {
    const { id } = await register('tv@test.com');
    const higher = jwt.sign({ sub: id, tv: 5 }, SECRET, { expiresIn: '7d' });
    assert.strictEqual((await me(asCookie(higher))).status, 401);
  });

  await test('ผู้ใช้ถูกลบไปแล้ว แต่บัตรยังไม่หมดอายุ → 401', async () => {
    const { id, cookie } = await register('gone@test.com');
    users.delete(id);
    assert.strictEqual((await me(cookie)).status, 401);
  });

  await test('บัตรที่ sub ไม่ใช่รหัสผู้ใช้ที่ถูกต้อง → 401 (ไม่ใช่ 500)', async () => {
    const weird = jwt.sign({ sub: 'ไม่ใช่รหัส', tv: 0 }, SECRET, { expiresIn: '7d' });
    assert.strictEqual((await me(asCookie(weird))).status, 401);
  });

  await test('ฐานข้อมูลล่มตอนตรวจบัตร → 500 ไม่ปล่อยผ่าน ไม่ลบคุกกี้ และกลับมาใช้ได้เมื่อฐานข้อมูลฟื้น', async () => {
    const { cookie } = await register('down@test.com');
    const originalError = console.error;
    console.error = () => {}; // ไม่ให้ log จำลองรกหน้าจอ
    faults.userDbBroken = true;
    try {
      const r = await me(cookie);
      assert.strictEqual(r.status, 500);
      assert.deepStrictEqual(r.setCookies, []); // ฐานข้อมูลล่มไม่ใช่ความผิดของบัตร ห้ามลบคุกกี้
    } finally {
      faults.userDbBroken = false;
      console.error = originalError;
    }
    assert.strictEqual((await me(cookie)).status, 200);
  });

  await server.close();
  finish();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
