const express = require('express');
const Book = require('../models/Book');
const Order = require('../models/Order');
const { normalizeItems, priceOrder } = require('../order-rules');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const normalized = normalizeItems(req.body && req.body.items);
    if (normalized.error) {
      return res.status(400).json({ error: normalized.error });
    }

    const ids = normalized.items.map((item) => item.bookId);
    const books = await Book.find({ id: { $in: ids } }).lean();
    const booksById = new Map(books.map((book) => [book.id, book]));

    const priced = priceOrder(normalized.items, booksById);
    if (priced.error) {
      return res.status(400).json({ error: priced.error });
    }

    const order = await Order.create({
      lines: priced.lines,
      subtotal: priced.subtotal,
      discount: priced.discount,
      net: priced.net,
    });

    res.status(201).json({
      orderId: order._id,
      lines: priced.lines,
      subtotal: priced.subtotal,
      discount: priced.discount,
      net: priced.net,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'บันทึกคำสั่งซื้อไม่สำเร็จ' });
  }
});

module.exports = router;