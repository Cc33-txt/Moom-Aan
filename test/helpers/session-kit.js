// เครื่องมือกลางของชุดทดสอบฝั่งเซิร์ฟเวอร์ที่ต้องมีผู้ใช้ล็อกอิน
// - โมเดล User / Cart / Book / Order ปลอมในหน่วยความจำ (ไม่ต่อฐานข้อมูลจริง)
// - เซิร์ฟเวอร์ทดสอบที่เมานต์เราเตอร์ตัวจริงของโปรเจกต์
// - ตัวช่วยยิงคำขอ HTTP จัดการคุกกี้ สมัคร และล็อกอิน
// ต้อง require ไฟล์นี้ "ก่อน" เราเตอร์ เพราะมันสลับโมเดลจริงด้วยตัวปลอมตอนโหลด

const assert = require('assert');
const path = require('path');
const http = require('http');
const express = require('express');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

// ไฟล์ทดสอบใช้ fetch ที่มากับ Node (ต้องเป็น Node 20 ขึ้นไป) ถ้าเก่ากว่านั้นให้บอกตรง ๆ แทนที่จะพังแบบอ่านยาก
if (typeof Headers === 'undefined' || typeof Headers.prototype.getSetCookie !== 'function') {
  console.error('ชุดทดสอบนี้ต้องใช้ Node 20 ขึ้นไป (ตรวจเวอร์ชันด้วย node --version)');
  process.exit(1);
}

const SECRET = 'secret-for-tests';
process.env.JWT_SECRET = SECRET;
const COOKIE_NAME = 'moomaan_session';
const PASSWORD = 'password-1234';

// ---------- ข้อมูลปลอม (เก็บเอกสารดิบ เหมือนที่อยู่ใน MongoDB) ----------
const users = new Map();  // _id (ข้อความ) -> เอกสารผู้ใช้
const carts = new Map();  // userId (ข้อความ) -> { userId, items }
const books = [];         // หนังสือสำหรับทดสอบออเดอร์ { id, title, price }
const orders = [];        // ออเดอร์ที่ถูกสร้าง
// สวิตช์จำลองเหตุร้าย: ตั้งเป็น true ในข้อสอบที่ต้องการ แล้วอย่าลืมปิดคืน
const faults = {
  userDbBroken: false,       // ฐานข้อมูลผู้ใช้ล่ม (กระทบ requireAuth)
  cartReadBroken: false,    // อ่านตะกร้าไม่ได้
  cartDuplicateOnce: false, // บันทึกตะกร้าชน unique index (E11000) ครั้งเดียว
  cartDuplicateAlways: false, // ชนทุกครั้ง
  cartDeleteFails: false,   // ล้างตะกร้าไม่ได้
};

function pick(doc, keys) {
  const out = {};
  for (const key of keys) {
    if (key in doc) out[key] = doc[key];
  }
  return out;
}

// query ของ Mongoose ต่อโซ่ได้ (select, lean) และ await ได้ จึงปลอมให้เหมือนกัน
// select ทำงานจริง: ฟิลด์ที่ไม่ได้ขอจะไม่ถูกส่งกลับ ถ้าโค้ดลืมขอฟิลด์ที่ต้องใช้ ข้อสอบจะจับได้
function query(faultKey, getResult) {
  let fields = null;
  const q = {
    select(spec) { fields = spec.split(/\s+/); return q; },
    lean() { return q; },
    then(resolve, reject) {
      return Promise.resolve()
        .then(() => {
          if (faults[faultKey]) throw new Error('จำลอง: ฐานข้อมูลล่ม');
          return getResult();
        })
        .then((doc) => (doc && fields ? pick(doc, ['_id', ...fields]) : doc))
        .then(resolve, reject);
    },
  };
  return q;
}

const FakeUser = {
  // findOne ที่ไม่ lean() ได้เอกสารที่ถูกเติมค่า default แล้ว (เหมือน Mongoose)
  findOne: (filter) => query('userDbBroken', () => {
    const doc = [...users.values()].find((u) => u.email === filter.email);
    return doc ? { ...doc, tokenVersion: doc.tokenVersion ?? 0 } : null;
  }),
  // findById ใช้คู่กับ lean() ในโค้ดจริง จึงคืนเอกสารดิบ (ผู้ใช้เก่าจะไม่มี tokenVersion)
  findById: (id) => query('userDbBroken', () => {
    const doc = users.get(String(id));
    return doc ? { ...doc } : null;
  }),
  create: async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), tokenVersion: 0, ...data };
    users.set(String(doc._id), doc);
    return { ...doc };
  },
  // $inc กับฟิลด์ที่ยังไม่มี: MongoDB สร้างฟิลด์ให้และตั้งเท่ากับค่าที่บวก
  updateOne: async (filter, update) => {
    const doc = users.get(String(filter._id));
    if (!doc) return { matchedCount: 0 };
    for (const [field, n] of Object.entries(update.$inc || {})) {
      doc[field] = (doc[field] || 0) + n;
    }
    return { matchedCount: 1 };
  },
};

const FakeCart = {
  findOne: (filter) => query('cartReadBroken', () => {
    const doc = carts.get(String(filter.userId));
    return doc ? { ...doc, items: doc.items.map((item) => ({ ...item })) } : null;
  }),
  updateOne: async (filter, update, options = {}) => {
    if (faults.cartDuplicateAlways || faults.cartDuplicateOnce) {
      faults.cartDuplicateOnce = false;
      throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
    }
    const key = String(filter.userId);
    let doc = carts.get(key);
    if (!doc) {
      if (!options.upsert) return { matchedCount: 0 };
      doc = { userId: filter.userId };
      carts.set(key, doc);
    }
    doc.items = update.$set.items.map((item) => ({ ...item }));
    return { matchedCount: 1 };
  },
  deleteOne: async (filter) => {
    if (faults.cartDeleteFails) throw new Error('จำลอง: ล้างตะกร้าไม่ได้');
    carts.delete(String(filter.userId));
    return { deletedCount: 1 };
  },
};

const FakeBook = {
  find: (filter) => query('none', () => books
    .filter((book) => filter.id.$in.includes(book.id))
    .map((book) => ({ ...book }))),
};

const FakeOrder = {
  create: async (data) => {
    const doc = { _id: new mongoose.Types.ObjectId(), ...data };
    orders.push(doc);
    return doc;
  },
};

// สลับโมเดลจริงด้วยตัวปลอม "ก่อน" โหลดเราเตอร์
function installFake(modelFile, fake) {
  const modelPath = require.resolve(path.join(__dirname, '..', '..', 'server', 'models', modelFile));
  require.cache[modelPath] = { id: modelPath, filename: modelPath, loaded: true, exports: fake };
}
installFake('User.js', FakeUser);
installFake('Cart.js', FakeCart);
installFake('Book.js', FakeBook);
installFake('Order.js', FakeOrder);

// ---------- เซิร์ฟเวอร์ทดสอบและตัวช่วยยิงคำขอ ----------
let baseUrl = '';
let requestCount = 0;

// routeNames เช่น ['auth', 'cart'] จะเมานต์ server/routes/auth.js ที่ /api/auth ฯลฯ
async function startServer(routeNames) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());
  for (const name of routeNames) {
    app.use(`/api/${name}`, require(`../../server/routes/${name}`));
  }
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  return {
    async close() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    },
  };
}

async function call(method, urlPath, { cookie, body } = {}) {
  requestCount += 1;
  const res = await fetch(baseUrl + urlPath, {
    method,
    headers: {
      'Content-Type': 'application/json',
      // ให้ทุกคำขอมาจาก "IP ต่างกัน" จะได้ไม่ชนตัวจำกัดการล็อกอิน (10 ครั้ง / 15 นาที / IP)
      'X-Forwarded-For': `10.0.${requestCount >> 8}.${requestCount & 255}`,
      // ทำเหมือนอยู่หลัง proxy ของ Render เพื่อให้ req.secure เป็น true
      'X-Forwarded-Proto': 'https',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return {
    status: res.status,
    body: text ? JSON.parse(text) : null,
    setCookies: res.headers.getSetCookie(),
  };
}

// คืน "ชื่อ=ค่า" ของคุกกี้เซสชัน เหมือนที่เบราว์เซอร์ส่งกลับ (คุกกี้ที่ถูกสั่งลบมีค่าว่าง → คืน null)
function sessionCookie(setCookies) {
  const raw = setCookies.find((c) => c.startsWith(`${COOKIE_NAME}=`));
  if (!raw) return null;
  const pair = raw.split(';')[0];
  return pair === `${COOKIE_NAME}=` ? null : pair;
}
const tokenOf = (cookie) => cookie.slice(COOKIE_NAME.length + 1);
const asCookie = (token) => `${COOKIE_NAME}=${token}`;

async function register(email, name = 'ทดสอบ') {
  const r = await call('POST', '/api/auth/register', { body: { email, name, password: PASSWORD } });
  assert.strictEqual(r.status, 201);
  return { id: r.body.id, cookie: sessionCookie(r.setCookies), setCookies: r.setCookies };
}

async function login(email) {
  const r = await call('POST', '/api/auth/login', { body: { email, password: PASSWORD } });
  assert.strictEqual(r.status, 200);
  return sessionCookie(r.setCookies);
}

const me = (cookie) => call('GET', '/api/auth/me', { cookie });
const logoutAll = (cookie) => call('POST', '/api/auth/logout-all', { cookie });

// ผู้ใช้เก่าที่สมัครก่อนมีฟีเจอร์เลขรุ่น: เอกสารใน MongoDB ไม่มีฟิลด์ tokenVersion เลย
function insertLegacyUser(email) {
  const doc = {
    _id: new mongoose.Types.ObjectId(),
    email,
    name: 'ผู้ใช้เก่า',
    passwordHash: bcrypt.hashSync(PASSWORD, 4),
  };
  users.set(String(doc._id), doc);
  return doc;
}

module.exports = {
  SECRET, COOKIE_NAME, PASSWORD,
  users, carts, books, orders, faults,
  startServer, call, sessionCookie, tokenOf, asCookie,
  register, login, me, logoutAll, insertLegacyUser,
};
