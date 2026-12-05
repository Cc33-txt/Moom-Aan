const mockBooks = [
  { id: 101, title: 'Python 101', author: 'Alice Smith', category: 'Tech', price: 450, listPrice: 500 },
  { id: 102, title: 'JavaScript Guide', author: 'Bob Brown', category: 'Tech', price: 350, listPrice: 350 },
];

checkEqual(
  'findBookById: เจอหนังสือ id 1',
  findBookById(allBooks, 1),
  allBooks[0]
);

checkEqual(
  'findBookById: ไม่เจอหนังสือ id 999 คืนค่า undefined',
  findBookById(allBooks, 999),
  undefined
);

checkEqual(
  'filterByCategory: กรองหมวดคอมพิวเตอร์',
  ids(filterByCategory(allBooks, 'คอมพิวเตอร์')),
  [1]
);

checkEqual(
  'filterByCategory: กรองหมวดนิยาย',
  ids(filterByCategory(allBooks, 'นิยาย')),
  [2]
);

checkEqual(
  'filterByCategory: กรองหมวดที่ไม่มีในร้านคืนอาเรย์ว่าง',
  ids(filterByCategory(allBooks, 'การ์ตูน')),
  []
);

checkEqual(
  'filterByCategory: เลือก ALL_CATALOG คืนหนังสือทั้งหมด',
  ids(filterByCategory(allBooks, ALL_CATEGORIES)),
  [1, 2, 3, 4]
);

checkEqual(
  'searchBooks: ค้นคำว่า ใจดี เจอหนังสือของผู้แต่ง 2 คน',
  ids(searchBooks(allBooks, 'ใจดี')),
  [1, 4]
);

checkEqual(
  'searchBooks: ค้นคำในชื่อเรื่อง (โปรแกรม)',
  ids(searchBooks(allBooks, 'โปรแกรม')),
  [1]
);

checkEqual(
  'searchBooks: คำค้นหาเป็นค่าว่างคืนหนังสือทั้งหมด',
  ids(searchBooks(allBooks, '')),
  [1, 2, 3, 4]
);

checkEqual(
  'searchBooks: คำค้นหาเป็นช่องว่างล้วนคืนหนังสือทั้งหมด',
  ids(searchBooks(allBooks, '   ')),
  [1, 2, 3, 4]
);

checkEqual(
  'searchBooks: ตัดช่องว่างหัวท้ายออกแล้วค้นเจอ',
  ids(searchBooks(allBooks, '  สวนหลังบ้าน  ')),
  [2]
);

checkEqual(
  'searchBooks: ค้นคำที่ไม่ตรงกับเล่มใดเลยคืนอาเรย์ว่าง',
  ids(searchBooks(allBooks, 'แฮร์รี่พอตเตอร์')),
  []
);

checkEqual(
  'searchBooks: ค้นชื่อเรื่องภาษาอังกฤษด้วยตัวพิมพ์เล็กทั้งหมด',
  ids(searchBooks(mockBooks, 'python')),
  [101]
);

checkEqual(
  'searchBooks: ค้นชื่อผู้แต่งภาษาอังกฤษด้วยตัวพิมพ์ใหญ่ทั้งหมด',
  ids(searchBooks(mockBooks, 'ALICE')),
  [101]
);