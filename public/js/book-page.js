const params = new URLSearchParams(window.location.search);
const bookId = Number(params.get('id'));
const book = findBookById(allBooks, bookId);

const detailContainer = document.querySelector('#book-detail');
if (!book) {
    if (detailContainer) {
        detailContainer.textContent = 'ไม่พบหนังสือ';
    }
} else {
    document.title = `${book.title} | Moom-Aan`;
    document.querySelector('#book-title').textContent = book.title;
    document.querySelector('#book-author').textContent = book.author;
    document.querySelector('#book-category').textContent = book.category;
    document.querySelector('#book-price').textContent = formatBaht(book.price);

    const coverEl = document.querySelector('#book-cover');
    if (coverEl) {
        coverEl.src = `https://placehold.co/200x280?text=Book+${book.id}`;
        coverEl.alt = `ปกหนังสือ ${book.title}`;
    }

    const listPriceEl = document.querySelector('#book-list-price');
    if (listPriceEl) {
        if (book.listPrice > book.price) {
            listPriceEl.textContent = formatBaht(book.listPrice);
        } else {
            listPriceEl.textContent = '-';
        }
    }

    const addButton = document.querySelector('#add-to-cart-btn');
    const qtyInput = document.querySelector('#qty-input');

    addButton.addEventListener('click', () => {
        cart = addToCart(cart, book.id, Number(qtyInput.value));
        console.log('ตะกร้าปัจจุบัน', cart);
    });
}
