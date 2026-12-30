const cartBody = document.querySelector('#cart-body');
const subtotalCell = document.querySelector('#subtotal');
const discountCell = document.querySelector('#discount');
const netCell = document.querySelector('#net');
const emptyBox = document.querySelector('#cart-empty');
const tableWrap = document.querySelector('#table-wrap');
const cartActions = document.querySelector('#cart-actions');
const checkoutBtn = document.querySelector('#checkout-btn');
const checkoutMessage = document.querySelector('#checkout-message');

let books = [];

function createCartRow(item) {
  const book = findBookById(books, item.bookId);

  if (!book) {
    return null;
  }

  const row = el('tr');
  row.dataset.bookId = book.id;
  const detailUrl = `book.html?id=${book.id}`;

  //1.ปก - ชื่อ
  const productCell = el('td');
  const productBox = el('div', 'cart-item');
  const cover = el('img', 'book-cover');
  cover.src = `https://placehold.co/200x280?text=Book+${book.id}`;
  cover.alt = `ปกหนังสือ ${book.title}`;
  const title = el('a', null, book.title);
  title.href = detailUrl;
  productBox.append(cover, title);
  productCell.append(productBox);

  //2.ราคาต่อเล่ม
  const unitCell = el('td', 'num', formatBaht(book.price));

  //3.จำนวนเล่ม
  const qtyCell = el('td');
  const qtyInput = el('input', 'form-input');
  qtyInput.type = 'number';
  qtyInput.min = '1';
  qtyInput.value = item.qty;
  qtyInput.setAttribute('aria-label', `จำนวน ${book.title}`);
  qtyCell.appendChild(qtyInput);

  //4.ราคารวม (ราคา * จำนวน)
  const lineCell = el('td', 'num', formatBaht(calcLineTotal(book.price, item.qty)));

  //5.ลบออกจากตะกร้า
  const removeCell = el('td');
  const removeButton = el('button', null, 'ลบ');
  removeButton.type = 'button';
  removeButton.setAttribute('aria-label', `ลบ ${book.title} ออกจากตะกร้า`);
  removeCell.appendChild(removeButton);

  row.append(productCell, unitCell, qtyCell, lineCell, removeCell);
  return row;
}

function renderTotals(totals) {
  subtotalCell.textContent = formatBaht(totals.subtotal);
  if (totals.discount !== 0) {
    discountCell.textContent = `-${formatBaht(totals.discount)}`;
  } else {
    discountCell.textContent = '0 บาท';
  }
  netCell.textContent = formatBaht(totals.net);
}

cartBody.addEventListener('click', (event) => { // ปุ่มลบ
  const button = event.target.closest('button');
  if (!button) {
    return;
  }
  const row = button.closest('tr');
  const bookId = Number(row.dataset.bookId);
  setCart(removeFromCart(cart, bookId));
  renderCart();
});

cartBody.addEventListener('change', (event) => { // เปลี่ยนจำนวน
  const input = event.target.closest('input');
  if (!input) {
    return;
  }
  const row = input.closest('tr');
  const bookId = Number(row.dataset.bookId);
  setCart(setQty(cart, bookId, Number(input.value)));
  renderCart();
});

function renderCart() {
  const isEmpty = cart.length === 0;

  tableWrap.hidden = isEmpty;
  cartActions.hidden = isEmpty;
  emptyBox.hidden = !isEmpty;

  if (isEmpty) {
    cartBody.replaceChildren();
    return;
  }

  const totals = calcCartTotals(cart, books);
  const rows = cart.map(createCartRow).filter((row) => row !== null);
  cartBody.replaceChildren(...rows);
  renderTotals(totals);
}

checkoutBtn.addEventListener('click', async () => {
  checkoutBtn.disabled = true;
  checkoutMessage.textContent = 'กำลังสั่งซื้อ...';
  try {
    const payload = { items: cart.map((item) => ({ bookId: item.bookId, qty: item.qty })) };
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (res.status === 401) {
      checkoutMessage.textContent = 'กรุณาเข้าสู่ระบบก่อนสั่งซื้อ ';
      const loginLink = el('a', null, 'เข้าสู่ระบบ');
      loginLink.href = 'login.html?next=cart.html';
      checkoutMessage.appendChild(loginLink);
      return;
    }

    if (!res.ok) {
      checkoutMessage.textContent = data.error;
      return;
    }
    
    setCart([]);
    renderCart();
    checkoutMessage.textContent = `สั่งซื้อสำเร็จ ยอดสุทธิ ${formatBaht(data.net)} เลขที่ ${data.orderId}`;
  } catch (err) {
    checkoutMessage.textContent = 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง';
  } finally {
    checkoutBtn.disabled = false;
  }
});

// รอทั้งหนังสือและการซิงก์ตะกร้ากับเซิร์ฟเวอร์ (cart-sync.js) ให้เสร็จก่อนวาดตะกร้าครั้งแรก
Promise.all([loadBooks(), cartReady]).then(([data]) => {
  books = data;
  const validCart = cart.filter((item) => findBookById(books, item.bookId) !== undefined);
  if (validCart.length !== cart.length) {
    // เปลี่ยนเฉพาะเมื่อมีรายการที่ไม่มีในร้าน จะได้ไม่ส่งตะกร้าขึ้นเซิร์ฟเวอร์ทุกครั้งที่เปิดหน้า
    setCart(validCart);
  }
  renderCart();
}).catch((err) => {
  tableWrap.hidden = true;
  checkoutMessage.textContent = err.message;
});