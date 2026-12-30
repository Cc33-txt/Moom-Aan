const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const { connectDB } = require('./server/db');
const Book = require('./server/models/Book');
const authRouter = require('./server/routes/auth');
const ordersRouter = require('./server/routes/orders');
const cartRouter = require('./server/routes/cart');

const app = express();
const PORT = process.env.PORT || 3000;

// Render อยู่หลัง proxy จึงต้องเชื่อ x-forwarded-proto เพื่อรู้ว่าเป็น HTTPS
app.set('trust proxy', 1);

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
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

app.use('/api/auth', authRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/cart', cartRouter);

async function start() {
  if (!process.env.JWT_SECRET) {
    throw new Error('ยังไม่ได้ตั้งค่า JWT_SECRET ใน Environment');
  }
  await connectDB();
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

start().catch((err) => {
  console.error('เริ่มเซิร์ฟเวอร์ไม่สำเร็จ', err);
  process.exit(1);
});