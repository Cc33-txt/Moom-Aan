const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true },
  // เลขรุ่นของเซสชัน: เพิ่มทีละ 1 เมื่อต้องการให้บัตรเข้าระบบทุกใบที่ออกไปแล้วใช้ไม่ได้
  tokenVersion: { type: Number, default: 0 },
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);