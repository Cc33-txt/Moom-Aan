checkEqual(
  'calcCartTotals: คำนวณตะกร้าตัวอย่างได้ถูกต้อง',
  calcCartTotals(cart, allBooks),
  { subtotal: 950, discount: 95, net: 855 }
);

checkEqual(
  'calcCartTotals: ตะกร้าว่างคืนศูนย์ทั้งสามค่า',
  calcCartTotals([], allBooks),
  { subtotal: 0, discount: 0, net: 0 }
);

checkEqual(
  'calcCartTotals: cart เป็น null คืนศูนย์ทั้งสามค่า',
  calcCartTotals(null, allBooks),
  { subtotal: 0, discount: 0, net: 0 }
);

checkEqual(
  'calcCartTotals: cart เป็น object คืนศูนย์ทั้งสามค่า',
  calcCartTotals({ bookId: 1, qty: 1 }, allBooks),
  { subtotal: 0, discount: 0, net: 0 }
);

checkEqual(
  'calcCartTotals: ยอดรวมต่ำกว่า 800 ไม่ได้ส่วนลด',
  calcCartTotals([{ bookId: 1, qty: 1 }], allBooks),
  { subtotal: 300, discount: 0, net: 300 }
);

checkEqual('ยอด 800 พอดี ได้ส่วนลด',
  calcCartTotals([{ bookId: 3, qty: 2 }, { bookId: 2, qty: 1 }], allBooks),
  { subtotal: 800, discount: 80, net: 720 }
);

checkEqual(
  'calcCartTotals: ยอดเกิน 800 ได้รับส่วนลด 10%',
  calcCartTotals([{ bookId: 3, qty: 3 }], allBooks),
  { subtotal: 900, discount: 90, net: 810 }
);

checkEqual(
  'calcCartTotals: มีเฉพาะ id ที่ไม่มีในร้านนับเป็น 0',
  calcCartTotals([{ bookId: 999, qty: 2 }], allBooks),
  { subtotal: 0, discount: 0, net: 0 }
);

checkEqual(
  'calcCartTotals: ผสม id ที่มีจริงกับ id ที่ไม่มีในร้าน',
  calcCartTotals([
    { bookId: 2, qty: 1 },
    { bookId: 999, qty: 5 },
  ], allBooks),
  { subtotal: 200, discount: 0, net: 200 }
);

checkEqual(
  'calcCartTotals: จำนวนสินค้าติดลบนับเป็น 0',
  calcCartTotals([{ bookId: 1, qty: -2 }], allBooks),
  { subtotal: 0, discount: 0, net: 0 }
);

checkEqual(
  'calcCartTotals: ผสมรายการปกติกับรายการที่จำนวนติดลบ',
  calcCartTotals([
    { bookId: 4, qty: 2 },
    { bookId: 1, qty: -1 },
  ], allBooks),
  { subtotal: 500, discount: 0, net: 500 }
);

checkEqual(
  'calcCartTotals: จำนวนสินค้าเป็น 0 นับเป็น 0',
  calcCartTotals([{ bookId: 1, qty: 0 }], allBooks),
  { subtotal: 0, discount: 0, net: 0 }
);

checkEqual(
  'calcCartTotals: จำนวนสินค้าเป็นทศนิยมนับเป็น 0',
  calcCartTotals([{ bookId: 1, qty: 1.5 }], allBooks),
  { subtotal: 0, discount: 0, net: 0 }
);

checkEqual(
  'calcCartTotals: ปัดเศษส่วนลดลงเป็นจำนวนเต็มเมื่อมีทศนิยม',
  calcCartTotals(
    [{ bookId: 10, qty: 3 }],
    [{ id: 10, title: 'Odd Price Book', author: 'Tester', category: 'Test', price: 333, listPrice: 350 }]
  ),
  { subtotal: 999, discount: 99, net: 900 }
);