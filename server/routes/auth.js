const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { setSessionCookie, clearSessionCookie, requireAuth } = require('../auth');

const router = express.Router();

// เทียบรหัสผ่านเสมอ ว่าอีเมลนี้เป็นสมาชิกหรือไม่
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'พยายามเข้าสู่ระบบมากเกินไป ลองใหม่ภายหลัง' },
});

function validateRegister(body) {
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'อีเมลไม่ถูกต้อง' };
  }
  if (!name || name.length > 60) {
    return { error: 'กรุณากรอกชื่อ (ไม่เกิน 60 ตัวอักษร)' };
  }
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return { error: 'รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร และไม่เกิน 72 ไบต์' };
  }
  return { email, name, password };
}

router.post('/register', async (req, res) => {
  const input = validateRegister(req.body || {});
  if (input.error) {
    return res.status(400).json({ error: input.error });
  }
  try {
    const exists = await User.findOne({ email: input.email }).lean();
    if (exists) {
      return res.status(409).json({ error: 'อีเมลนี้ถูกใช้แล้ว' });
    }
    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await User.create({ email: input.email, name: input.name, passwordHash });
    setSessionCookie(req, res, user);
    res.status(201).json({ id: user._id, name: user.name, email: user.email });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ error: 'อีเมลนี้ถูกใช้แล้ว' });
    }
    console.error(err);
    res.status(500).json({ error: 'สมัครสมาชิกไม่สำเร็จ' });
  }
});

router.post('/login', loginLimiter, async (req, res) => {
  const body = req.body || {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  try {
    const user = await User.findOne({ email });
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) {
      return res.status(401).json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' });
    }
    setSessionCookie(req, res, user);
    res.json({ id: user._id, name: user.name, email: user.email });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'เข้าสู่ระบบไม่สำเร็จ' });
  }
});

router.post('/logout', (req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

// ออกจากระบบทุกอุปกรณ์: เพิ่มเลขรุ่น บัตรทุกใบที่ออกไปแล้ว (รวมเครื่องนี้) จะใช้ไม่ได้ทันที
router.post('/logout-all', requireAuth, async (req, res) => {
  try {
    await User.updateOne({ _id: req.userId }, { $inc: { tokenVersion: 1 } });
    clearSessionCookie(res);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'ออกจากระบบทุกอุปกรณ์ไม่สำเร็จ' });
  }
});

// requireAuth โหลดผู้ใช้มาให้แล้ว (req.user) จึงไม่ต้องค้นฐานข้อมูลซ้ำ
router.get('/me', requireAuth, (req, res) => {
  const { _id, name, email } = req.user;
  res.json({ id: _id, name, email });
});

module.exports = router;