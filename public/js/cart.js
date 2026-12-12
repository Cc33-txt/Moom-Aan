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

const CART_KEY = 'moom-aan-cart';

// ข้อมูลจาก localStorage เป็นของที่ผู้ใช้แก้ได้ จึงต้องตรวจก่อนใช้
function sanitizeCart(items) {
  if (!Array.isArray(items)) {
    return [];
  }
  return items.filter((item) =>
    item !== null &&
    findBookById(allBooks, item.bookId) !== undefined &&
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
}