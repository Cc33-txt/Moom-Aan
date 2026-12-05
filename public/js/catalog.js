const ALL_CATEGORIES = 'ทั้งหมด';

const allBooks = [
  { id: 1, title: 'สอนเขียนโปรแกรมเบื้องต้น', author: 'สมชาย ใจดี', category: 'คอมพิวเตอร์', price: 300, listPrice: 350 },
  { id: 2, title: 'เสียงเงียบในสวนหลังบ้าน', author: 'สมจิต มีใจ', category: 'นิยาย', price: 200, listPrice: 200 },
  { id: 3, title: 'เศรษฐศาสตร์สำหรับคนเริ่มต้น', author: 'กิตติ รุ่งเรือง', category: 'ธุรกิจ', price: 300, listPrice: 300 },
  { id: 4, title: 'แผนที่แห่งความเป็นไปได้', author: 'ธีรพงษ์ ใจดี', category: 'พัฒนาตนเอง', price: 250, listPrice: 250 },
];

function findBookById(books, id) {
  return books.find((book) => book.id === id);
}

function filterByCategory(books, category) {
  if(!category || category === ALL_CATEGORIES){
    return books;
  }
  return books.filter((book) => book.category === category);
}

function searchBooks(books, keyword) {
  const trimmedKeyword = typeof keyword === 'string' ? keyword.trim().toLowerCase() : '';
  if(!trimmedKeyword){
    return books;
  }
  return books.filter((book) => {
    const titleMatch = book.title.toLowerCase().includes(trimmedKeyword);
    const authorMatch = book.author.toLowerCase().includes(trimmedKeyword);
    return titleMatch || authorMatch;
  })
}

function getCategories(books) {
  return [...new Set(books.map((book) => book.category))];
}
