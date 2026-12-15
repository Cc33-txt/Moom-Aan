const express = require('express');
const path = require('path');
const { connectDB } = require('./server/db');
const Book = require('./server/models/Book');
const ordersRouter = require('./server/routes/orders');

const app = express();
const PORT = process.env.PORT || 3000;

// ตั้งค่า middleware ครั้งเดียว ก่อนลงทะเบียนเส้นทาง
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.get('/api/books', async (req, res) => {
  try {
    const books = await Book.find({}, { _id: 0, __v: 0 }).sort({ id: 1 }).lean();
    res.json(books);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'ดึงข้อมูลหนังสือไม่สำเร็จ' });
  }
});

app.use('/api/orders', ordersRouter);

async function start() {
  await connectDB();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

start().catch((err) => {
  console.error('เริ่มเซิร์ฟเวอร์ไม่สำเร็จ', err);
  process.exit(1);
});