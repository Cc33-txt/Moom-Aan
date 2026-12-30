function calcCartTotals(cart, books) {
  if (!Array.isArray(cart)) {
    return { subtotal: 0, discount: 0, net: 0 };
  }

  const lineTotals = cart.map((item) => {
    const book = findBookById(books, item.bookId);
    if (!book) {
      return 0;
    }
    return calcLineTotal(book.price, item.qty);
  });
  
  const subtotal = calcSubtotal(lineTotals);
  const discount = calcDiscount(subtotal);
  const net = calcNetTotal(subtotal);

  return {subtotal, discount, net};
}

function addToCart(cart, bookId, qty) {
  if (!Number.isInteger(qty) || qty < 1) {
    return cart;
  }
  const exists = cart.some((item) => item.bookId === bookId);
  if (!exists) {
    return [...cart, { bookId, qty }];
  }
  return cart.map((item) =>
    item.bookId === bookId ? { ...item, qty: item.qty + qty } : item
  );
}

function removeFromCart(cart, bookId) {
  return cart.filter((item) => item.bookId !== bookId);
}

function setQty(cart, bookId, newQty) {
  if(!Number.isInteger(newQty) || newQty < 1){
    return cart;
  }
  return cart.map((item) => item.bookId === bookId ? {...item, qty: newQty} : item);
}

// ต้องตรงกับ MAX_QTY ฝั่งเซิร์ฟเวอร์ (server/order-rules.js) ไม่งั้นเซิร์ฟเวอร์จะปฏิเสธตะกร้าที่รวมแล้ว
const MAX_QTY_PER_BOOK = 100;

// รวมตะกร้าสองใบ เช่น ตะกร้าที่หยิบไว้ตอนยังไม่ล็อกอิน + ตะกร้าที่เก็บไว้ในเซิร์ฟเวอร์
// เล่มเดียวกันบวกจำนวนกัน (แต่ไม่เกิน MAX_QTY_PER_BOOK) ลำดับ: เล่มของใบแรกก่อน ตามด้วยเล่มใหม่ของใบที่สอง
// ไม่แก้ตะกร้าต้นฉบับ (pure function) และทิ้งรายการที่ข้อมูลเสีย
function mergeCarts(first, second) {
  const totals = new Map();
  for (const item of [...sanitizeCart(first), ...sanitizeCart(second)]) {
    totals.set(item.bookId, (totals.get(item.bookId) || 0) + item.qty);
  }
  return [...totals].map(([bookId, qty]) => ({ bookId, qty: Math.min(qty, MAX_QTY_PER_BOOK) }));
}

const CART_KEY = 'moom-aan-cart';

// ข้อมูลจาก localStorage เป็นของที่ผู้ใช้แก้ได้ จึงต้องตรวจก่อนใช้
function sanitizeCart(items) {
  if (!Array.isArray(items)) {
    return [];
  }
  return items.filter((item) =>
    item !== null &&
    Number.isInteger(item.bookId) &&
    Number.isInteger(item.qty) &&
    item.qty >= 1
  );
}

function loadCart() {
  try {
    const saved = localStorage.getItem(CART_KEY);
    if (saved === null) {
      return [];
    }
    return sanitizeCart(JSON.parse(saved));
  } catch (error) {
    return [];
  }
}

function saveCart(items) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  } catch (error) {
    // เก็บไม่ได้ก็ยังใช้งานต่อได้ เพียงแต่ตะกร้าจะไม่อยู่รอดหลังปิดหน้า
  }
}

let cart = loadCart();

// จุดเดียวที่เปลี่ยนตะกร้า: ตั้งค่าแล้วบันทึกทันที
function setCart(nextCart) {
  cart = nextCart;
  saveCart(cart);
  // หน้าที่โหลด cart-sync.js ไว้ จะส่งตะกร้าที่เปลี่ยนขึ้นเซิร์ฟเวอร์ให้สมาชิก (หน้าอื่นข้ามไป)
  if (typeof onCartChanged === 'function') {
    onCartChanged();
  }
}