const express = require('express');
const Book = require('../models/Book');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const { requireAuth } = require('../auth');
const { normalizeItems, priceOrder } = require('../order-rules');

const router = express.Router();

router.post('/', requireAuth, async (req, res) => {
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
      userId: req.userId,
      lines: priced.lines,
      subtotal: priced.subtotal,
      discount: priced.discount,
      net: priced.net,
    });

    // สั่งซื้อสำเร็จแล้ว ล้างตะกร้าที่เก็บไว้ในเซิร์ฟเวอร์ด้วย ไม่งั้นของเดิมจะกลับมาเมื่อเปิดเครื่องอื่น
    // (ล้างไม่สำเร็จก็ไม่เป็นไร เพราะออเดอร์บันทึกสำเร็จไปแล้ว)
    try {
      await Cart.deleteOne({ userId: req.userId });
    } catch (err) {
      console.error('ล้างตะกร้าฝั่งเซิร์ฟเวอร์ไม่สำเร็จ', err);
    }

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

router.get('/mine', requireAuth, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.userId })
      .sort({ createdAt: -1 })
      .select('lines subtotal discount net createdAt')
      .lean();
    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'ดึงประวัติการสั่งซื้อไม่สำเร็จ' });
  }
});

module.exports = router;