let cart = [];

function calcCartTotals(cart, books) {
  if (!Array.isArray(cart)) {
    return { subtotal: 0, discount: 0, net: 0 };
  }

  const lineTotals = cart.map((item) => {
    const book = findBookById(books, item.bookId);
    if (!book) {
      return 0;
    }
    return calcLineTotal(book.price, item.qty);
  });
  
  const subtotal = calcSubtotal(lineTotals);
  const discount = calcDiscount(subtotal);
  const net = calcNetTotal(subtotal);

  return {subtotal, discount, net};
}

function addToCart(cart, bookId, qty) {
  if (!Number.isInteger(qty) || qty < 1) {
    return cart;
  }
  const exists = cart.some((item) => item.bookId === bookId);
  if (!exists) {
    return [...cart, { bookId, qty }];
  }
  return cart.map((item) =>
    item.bookId === bookId ? { ...item, qty: item.qty + qty } : item
  );
}

function removeFromCart(cart, bookId) {
  return cart.filter((item) => item.bookId !== bookId);
}

function setQty(cart, bookId, newQty) {
  if(!Number.isInteger(newQty) || newQty < 1){
    return cart;
  }
  return cart.map((item) => item.bookId === bookId ? {...item, qty: newQty} : item);
}