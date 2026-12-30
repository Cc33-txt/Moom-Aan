const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema({
  // หนึ่งผู้ใช้มีได้ใบเดียว (unique) เก็บเฉพาะรหัสหนังสือกับจำนวน ไม่เก็บราคา เพราะราคามาจากฐานข้อมูลหนังสือเสมอ
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items: [{
    _id: false,
    bookId: { type: Number, required: true },
    qty: { type: Number, required: true },
  }],
}, { timestamps: true });

module.exports = mongoose.model('Cart', cartSchema);
