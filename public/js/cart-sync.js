//ซิงก์ตะกร้ากับเซิร์ฟเวอร์ให้สมาชิกที่เข้าสู่ระบบ (ต้องโหลดต่อจาก cart.js)

const CART_OWNER_KEY = 'moom-aan-cart-owner';
const CART_DIRTY_KEY = 'moom-aan-cart-dirty';

//pending = กำลังตรวจ
//member = สมาชิกซิงก์ปกติ
//guest = ผู้เยี่ยมชม
//offline = ติดต่อเซิร์ฟเวอร์ไม่ได้ ใช้ตะกร้าในเครื่องไปก่อน แล้วจดไว้ว่ามีการเปลี่ยน

let syncState = 'pending';
let pushing = false;
let pushAgain = false;

function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch (error) {
    //ถ้าใช้ localStorageไม่ได้ ก็ทำงานต่อโดยไม่ซิงก์
  }
}

const isCartDirty = () => readStorage(CART_DIRTY_KEY) === '1';
const markCartDirty = () => writeStorage(CART_DIRTY_KEY, '1');
const clearCartDirty = () => writeStorage(CART_DIRTY_KEY, null);

//ใส่ตะกร้าลงตัวแปรและ localStorage โดยไม่ผ่าน setCart (ไม่ต้องส่งกลับขึ้นเซิร์ฟเวอร์อีกรอบ)
function applyCartLocally(items) {
  cart = items;
  saveCart(cart);
}

async function fetchServerCart() {
  const res = await fetch('/api/cart');
  if (!res.ok) {
    throw new Error(`โหลดตะกร้าไม่สำเร็จ (${res.status})`);
  }
  const data = await res.json();
  return sanitizeCart(data.items);
}

async function putServerCart(items) {
  const res = await fetch('/api/cart', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
    keepalive: true,
    //keepalive = ให้คำขอส่งต่อจนจบแม้ผู้ใช้กดเปลี่ยนหน้าแล้ว
  });
  return res.ok;
}

//ส่งตะกร้าล่าสุดขึ้นเซิร์ฟเวอร์ ทีละคำขอ (ไม่ให้คำขอเก่าแซงคำขอใหม่แล้วไปเขียนทับ)
async function pushCart() {
  if (pushing) {
    pushAgain = true;
    return;
  }
  pushing = true;
  try {
    do {
      pushAgain = false;
      const snapshot = cart;
      let ok = false;
      try {
        ok = await putServerCart(snapshot);
      } catch (error) {
        ok = false;
      }
      if (ok && snapshot === cart) {
        clearCartDirty();
      }
    } while (pushAgain);
  } finally {
    pushing = false;
  }
}

//cart.js เรียกฟังก์ชันนี้ทุกครั้งที่ setCart เปลี่ยนตะกร้า
function onCartChanged() {
  if (syncState === 'guest') {
    return;
  }
  markCartDirty();
  if (syncState === 'member') {
    pushCart();
  }
}

function becomeGuest() {
  // ตะกร้านี้เคยเป็นของสมาชิก แต่ตอนนี้ไม่ได้ล็อกอินแล้ว (ออกจากระบบหรือเซสชันหมดอายุ) เคลียร์ทิ้ง
  if (readStorage(CART_OWNER_KEY) !== null) {
    applyCartLocally([]);
    writeStorage(CART_OWNER_KEY, null);
  }
  clearCartDirty();
  syncState = 'guest';
}

async function initCartSync() {
  let user;
  try {
    const res = await fetch('/api/auth/me');
    if (res.status === 401) {
      becomeGuest();
      return;
    }
    if (!res.ok) {
      throw new Error(`ตรวจสอบสมาชิกไม่สำเร็จ (${res.status})`);
    }
    user = await res.json();
  } catch (error) {
    syncState = 'offline';
    return;
  }

  let serverItems;
  try {
    serverItems = await fetchServerCart();
  } catch (error) {
    syncState = 'offline';
    return;
  }

  const userId = String(user.id);
  const owner = readStorage(CART_OWNER_KEY);

  if (owner === userId) {
    // ตะกร้าในเครื่องเป็นของคนนี้อยู่แล้ว: มีการเปลี่ยนที่ยังไม่ได้ส่ง เครื่องชนะ ไม่งั้นเซิร์ฟเวอร์ชนะ
    if (!isCartDirty()) {
      applyCartLocally(serverItems);
    }
  } else if (owner === null) {
    // ตะกร้าที่หยิบไว้ตอนยังไม่ล็อกอิน: รวมเข้ากับของเซิร์ฟเวอร์ แล้วส่งผลรวมกลับขึ้นไปถ้าต่างจากเดิม
    const merged = mergeCarts(serverItems, cart);
    applyCartLocally(merged);
    if (JSON.stringify(merged) !== JSON.stringify(serverItems)) {
      markCartDirty();
    }
  } else {
    // ตะกร้าที่ค้างในเครื่องเป็นของคนอื่น (ใช้เครื่องร่วมกัน): ไม่ให้เห็น ใช้ของเซิร์ฟเวอร์ล้วน ๆ
    applyCartLocally(serverItems);
    clearCartDirty();
  }

  writeStorage(CART_OWNER_KEY, userId);
  syncState = 'member';
  if (isCartDirty()) {
    pushCart(); // ไม่ต้องรอ ผู้ใช้เห็นตะกร้าได้เลย
  }
}

// หน้าที่ต้องวาดตะกร้า (cart-page.js) รอตัวนี้ก่อน ตัวนี้ไม่มีวัน reject
const cartReady = initCartSync().catch((error) => {
  console.error('ซิงก์ตะกร้าไม่สำเร็จ ใช้ตะกร้าในเครื่องต่อไป', error);
  syncState = 'offline';
});
