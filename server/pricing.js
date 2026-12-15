const DISCOUNT_THRESHOLD = 800; //หน่วยเป็นบาท
const DISCOUNT_PERCENT = 10; //หน่วยเป็นเปอร์เซ็นต์
const SHIPPING_FEE = 50; //ค่าส่ง

function calcLineTotal(unitPrice, qty) { //คำนวณราคา (ราคาต่อชิ้น * จำนวน)
  if (!Number.isInteger(qty) || qty < 1) {
    return 0;
  }
  return unitPrice * qty; //หาราคารวม (subtotal)
}

function calcDiscount(subtotal) { //คำนวณส่วนลด
  if (!Number.isInteger(subtotal) || subtotal < DISCOUNT_THRESHOLD) { //เป็นชนิดตัวเลขไหม || ราคารวมน้อยกว่าเงื่อนไขส่วนลดไหม
    return 0;
  } else {
    return Math.floor(subtotal * DISCOUNT_PERCENT / 100); //คำนวณส่วนลดถ้าผ่านเงื่อนไข
  }
}

function calcNetTotal(subtotal) {
  return subtotal - calcDiscount(subtotal);  //ราคาที่ต้องจ่ายหลังลบกับส่วนลด
}

function formatBaht(amount) {
  return `${amount.toLocaleString('th-TH')} บาท`;
}

function calcSubtotal(lineTotals) {
  if (!Array.isArray(lineTotals)) {
    return 0;
  }
  return lineTotals.reduce((sum, n) => {
    if (typeof n !== 'number' || !Number.isFinite(n)) {
      throw new TypeError(`lineTotal ต้องเป็นตัวเลข แต่ได้ ${JSON.stringify(n)}`);
    }
    return sum + n;
  }, 0);
}

function addShipping(subtotal) { //รวมค่าส่ง
  const withFee = subtotal + SHIPPING_FEE;
  return withFee;
}

function formatPages(pages) { // ... หน้า เช่น 322 หน้า
  return `${pages.toLocaleString('th-TH')} หน้า`;
}

module.exports = { calcLineTotal, calcDiscount, calcNetTotal, calcSubtotal };