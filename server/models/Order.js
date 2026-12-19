const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  lines: [{
    bookId: Number,
    title: String,
    unitPrice: Number, // ราคา ณ เวลาสั่งซื้อ
    qty: Number,
    lineTotal: Number,
  }],
  subtotal: Number,
  discount: Number,
  net: Number,
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);