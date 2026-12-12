
const sampleCart = [
  { bookId: 1, qty: 2 },
  { bookId: 2, qty: 1 },
];


checkEqual(
  'removeFromCart: ลบเล่มที่มีอยู่ในตะกร้าออกได้ถูกต้อง',
  removeFromCart(sampleCart, 1),
  [{ bookId: 2, qty: 1 }]
);

checkEqual(
  'removeFromCart: ลบเล่มสุดท้ายจนหมด ได้ตะกร้าว่าง',
  removeFromCart([{ bookId: 1, qty: 2 }], 1),
  []
);

checkEqual(
  'removeFromCart: ลบรหัสที่ไม่มีในตะกร้า ข้อมูลยังอยู่ครบ',
  removeFromCart(sampleCart, 99),
  [
    { bookId: 1, qty: 2 },
    { bookId: 2, qty: 1 },
  ]
);

checkEqual(
  'removeFromCart: ลบจากตะกร้าว่าง ได้ตะกร้าว่าง',
  removeFromCart([], 1),
  []
);


checkEqual(
  'setQty: เปลี่ยนจำนวนเป็นเลขจำนวนเต็มบวกได้ถูกต้อง',
  setQty(sampleCart, 1, 5),
  [
    { bookId: 1, qty: 5 },
    { bookId: 2, qty: 1 },
  ]
);

checkEqual(
  'setQty: เปลี่ยนจำนวนรหัสที่ไม่มีในตะกร้า คืนค่าเดิม',
  setQty(sampleCart, 99, 5),
  sampleCart
);


checkEqual('setQty: ใส่จำนวน 0 ต้องคืนค่าเดิม', setQty(sampleCart, 1, 0), sampleCart);
checkEqual('setQty: ใส่จำนวน -1 ต้องคืนค่าเดิม', setQty(sampleCart, 1, -1), sampleCart);
checkEqual("setQty: ใส่จำนวน 'abc' ต้องคืนค่าเดิม", setQty(sampleCart, 1, 'abc'), sampleCart);
checkEqual('setQty: ใส่จำนวนทศนิยม 1.5 ต้องคืนค่าเดิม', setQty(sampleCart, 1, 1.5), sampleCart);
checkEqual('setQty: ใส่จำนวน NaN ต้องคืนค่าเดิม', setQty(sampleCart, 1, NaN), sampleCart);


checkEqual(
  'Pure Function: sampleCart ต้นฉบับต้องไม่เปลี่ยนแปลงหลังเรียกฟังก์ชัน',
  sampleCart,
  [
    { bookId: 1, qty: 2 },
    { bookId: 2, qty: 1 },
  ]
);