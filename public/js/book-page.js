loadBooks().then((books) => {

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
        document.querySelector('#book-pages').textContent = formatPages(book.pages);
        document.querySelector('#book-description').textContent = book.description;
        document.querySelector('#book-price').textContent = formatBaht(book.price);

        const coverEl = document.querySelector('#book-cover');
        if (coverEl) {
            coverEl.src = `https://placehold.co/200x280?text=Book+${book.id}`;
            coverEl.alt = `ปกหนังสือ ${book.title}`;
        }

        const listPriceEl = document.querySelector('#book-list-price');
        if (listPriceEl) {
            if (book.listPrice > book.price) {
                document.querySelector('#book-list-price').textContent = `ราคาปกติ: ${formatBaht(book.listPrice)}`;
            } else {
                document.querySelector('#list-price-line').hidden = true;
            }
        }

        const addButton = document.querySelector('#add-to-cart-btn');
        const qtyInput = document.querySelector('#qty-input');

        addButton.addEventListener('click', () => {
            const qty = Number(qtyInput.value);
            setCart(addToCart(cart, book.id, qty));
        });
    }
});