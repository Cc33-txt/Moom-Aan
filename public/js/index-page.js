// ===== หน้า Catalog: วาดการ์ดหนังสือจากข้อมูล =====
const bookListEl = document.querySelector('.book-list');
bookListEl.addEventListener('click', (event) => {
  const button = event.target.closest('.shop-item-button');
  if (!button) {
    return;
  }
  const bookId = Number(button.dataset.bookId);
  setCart(addToCart(cart, bookId, 1));
});

// สร้าง element พร้อมชื่อ class และข้อความ (ใช้ textContent เสมอ)

function createBookCard(book) {
  const card = el('article', 'book-card');
  const detailUrl = `book.html?id=${book.id}`;

  // ปก (กดได้)
  const coverLink = el('a');
  coverLink.href = detailUrl;
  const cover = el('img', 'book-cover');
  cover.src = `https://placehold.co/200x280?text=Book+${book.id}`;
  cover.alt = `ปกหนังสือ ${book.title}`;
  coverLink.appendChild(cover);

  // ชื่อเรื่อง (กดได้)
  const heading = el('h3');
  const titleLink = el('a', 'item-title', book.title);
  titleLink.href = detailUrl;
  heading.appendChild(titleLink);

  card.append(
    coverLink,
    heading,
    el('p', null, `ผู้แต่ง: ${book.author}`),
    el('p', null, `หมวดหมู่: ${book.category}`)
  );

  // ราคาปกติแสดงเฉพาะเมื่อลดราคาอยู่
  if (book.listPrice > book.price) {
    const strikeLine = el('p');
    strikeLine.appendChild(el('s', null, `ราคาปกติ: ${formatBaht(book.listPrice)}`));
    card.appendChild(strikeLine);
  }

  card.appendChild(el('p', 'book-price', `ราคา: ${formatBaht(book.price)}`));
  const button = el('button', 'shop-item-button', 'ใส่ตะกร้า');
  button.type = 'button';
  button.dataset.bookId = book.id;
  card.appendChild(button);

  return card;
}

const searchInput = document.querySelector('#site-search');
const categoryBar = document.querySelector('#categories');
const noResults = document.querySelector('#no-results');

let allBooksData = [];
let activeCategory = ALL_CATEGORIES;
let keyword = '';

function visibleBooks() {
  return searchBooks(filterByCategory(allBooksData, activeCategory), keyword);
}

function renderCatalog() {
  const books = visibleBooks();
  bookListEl.replaceChildren(...books.map(createBookCard));
  noResults.hidden = books.length > 0;
}

function renderCategoryBar() {
  const names = [ALL_CATEGORIES, ...getCategories(allBooksData)];
  categoryBar.replaceChildren(...names.map((name) => {
    const button = el('button', 'category-button', name);
    button.type = 'button';
    button.dataset.category = name;
    button.setAttribute('aria-pressed', String(name === activeCategory));
    return button;
  }));
}

categoryBar.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) {
    return;
  }
  activeCategory = button.dataset.category;
  renderCategoryBar();
  renderCatalog();
});

searchInput.addEventListener('input', () => {
  keyword = searchInput.value;
  renderCatalog();
});

loadBooks().then((books) => {
  allBooksData = books;
  renderCategoryBar();
  renderCatalog();
}).catch((err) => { bookListEl.textContent = err.message; });