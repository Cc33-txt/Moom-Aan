const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('ยังไม่ได้ตั้งค่า MONGODB_URI');
  }
  await mongoose.connect(uri);
  console.log('เชื่อมต่อฐานข้อมูลแล้ว');
}

module.exports = { connectDB };