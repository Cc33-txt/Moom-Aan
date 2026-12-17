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

function renderCatalog(books) {
  bookListEl.replaceChildren(...books.map(createBookCard));
}

loadBooks()
  .then((books) => renderCatalog(books))
  .catch((err) => {
    bookListEl.textContent = err.message;
  });