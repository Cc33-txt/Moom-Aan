const express = require('express');
const Cart = require('../models/Cart');
const { requireAuth } = require('../auth');
const { normalizeItems } = require('../order-rules');

const router = express.Router();

// ดึงตะกร้าของผู้ใช้ที่เข้าสู่ระบบ (ยังไม่เคยมี = ตะกร้าว่าง)
router.get('/', requireAuth, async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.userId }).select('items').lean();
    const items = cart ? cart.items.map(({ bookId, qty }) => ({ bookId, qty })) : [];
    res.json({ items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'ดึงตะกร้าไม่สำเร็จ' });
  }
});

// บันทึกตะกร้าทั้งใบทับของเดิม (ว่างได้ = ล้างตะกร้า) ตรวจรูปแบบด้วยกติกาเดียวกับการสั่งซื้อ
router.put('/', requireAuth, async (req, res) => {
  const normalized = normalizeItems(req.body && req.body.items, { allowEmpty: true });
  if (normalized.error) {
    return res.status(400).json({ error: normalized.error });
  }
  try {
    await saveCart(req.userId, normalized.items);
    res.json({ items: normalized.items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'บันทึกตะกร้าไม่สำเร็จ' });
  }
});

async function saveCart(userId, items) {
  const save = () => Cart.updateOne({ userId }, { $set: { items } }, { upsert: true });
  try {
    await save();
  } catch (err) {
    // สองคำขอแรกของผู้ใช้เดียวกันมาพร้อมกันอาจชน unique index ของ userId ลองซ้ำอีกครั้งเดียวก็พอ
    if (err && err.code === 11000) {
      await save();
      return;
    }
    throw err;
  }
}

module.exports = router;
