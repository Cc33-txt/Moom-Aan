const { calcLineTotal, calcDiscount, calcNetTotal, calcSubtotal } = require('./pricing');

const MAX_LINES = 50;
const MAX_QTY = 100;

// ตรวจรูปแบบของรายการที่ลูกค้าส่งมา อ่านเฉพาะ bookId กับ qty ฟิลด์อื่นถูกทิ้ง
// allowEmpty: true ใช้กับการบันทึกตะกร้า (ล้างตะกร้าได้) ส่วนการสั่งซื้อห้ามว่าง
function normalizeItems(input, { allowEmpty = false } = {}) {
  if (!Array.isArray(input)) {
    return { error: allowEmpty ? 'รูปแบบรายการไม่ถูกต้อง' : 'ตะกร้าว่าง' };
  }
  if (input.length === 0 && !allowEmpty) {
    return { error: 'ตะกร้าว่าง' };
  }
  if (input.length > MAX_LINES) {
    return { error: 'รายการมากเกินไป' };
  }

  const merged = new Map();
  for (const raw of input) {
    if (raw === null || typeof raw !== 'object') {
      return { error: 'รูปแบบรายการไม่ถูกต้อง' };
    }
    const { bookId, qty } = raw;
    if (!Number.isInteger(bookId) || !Number.isInteger(qty) || qty < 1) {
      return { error: 'รหัสหนังสือหรือจำนวนไม่ถูกต้อง' };
    }
    merged.set(bookId, (merged.get(bookId) || 0) + qty);
  }

  const items = [...merged].map(([bookId, qty]) => ({ bookId, qty }));
  if (items.some((item) => item.qty > MAX_QTY)) {
    return { error: `จำนวนต่อเล่มต้องไม่เกิน ${MAX_QTY}` };
  }
  return { items };
}

// คำนวณยอดจากราคาในฐานข้อมูลเท่านั้น
function priceOrder(items, booksById) {
  const lines = [];
  for (const item of items) {
    const book = booksById.get(item.bookId);
    if (!book) {
      return { error: `ไม่พบหนังสือรหัส ${item.bookId}` };
    }
    lines.push({
      bookId: book.id,
      title: book.title,
      unitPrice: book.price,
      qty: item.qty,
      lineTotal: calcLineTotal(book.price, item.qty),
    });
  }
  const subtotal = calcSubtotal(lines.map((line) => line.lineTotal));
  return {
    lines,
    subtotal,
    discount: calcDiscount(subtotal),
    net: calcNetTotal(subtotal),
  };
}

module.exports = { normalizeItems, priceOrder };