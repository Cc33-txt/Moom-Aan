const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('./models/User');

const COOKIE_NAME = 'moomaan_session';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('ยังไม่ได้ตั้งค่า JWT_SECRET');
  }
  return process.env.JWT_SECRET;
}

// บัตรเข้าระบบ (JWT) เก็บ 2 อย่าง: sub = รหัสผู้ใช้ และ tv = เลขรุ่น (tokenVersion) ตอนออกบัตร
function setSessionCookie(req, res, user) {
  const token = jwt.sign(
    { sub: String(user._id), tv: user.tokenVersion || 0 },
    getSecret(),
    { expiresIn: '7d' }
  );
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,   // true เมื่อเป็น HTTPS | false บน localhost
    maxAge: SEVEN_DAYS_MS,
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: 'lax' });
}

async function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบ' });
  }

  // ด่านที่ 1: ตรวจลายเซ็นและวันหมดอายุ (ไม่แตะฐานข้อมูล ของปลอมจึงตกที่ด่านนี้)
  let payload;
  try {
    payload = jwt.verify(token, getSecret());
  } catch (err) {
    return res.status(401).json({ error: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
  }

  // ด่านที่ 2: เทียบเลขรุ่นในบัตรกับเลขรุ่นปัจจุบันในฐานข้อมูล
  let user = null;
  try {
    if (mongoose.isValidObjectId(payload.sub)) {
      user = await User.findById(payload.sub).select('name email tokenVersion').lean();
    }
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'ตรวจสอบการเข้าสู่ระบบไม่สำเร็จ' });
  }

  // บัตรที่ออกก่อนมีฟีเจอร์นี้ไม่มี tv และผู้ใช้เก่าไม่มี tokenVersion ทั้งคู่นับเป็น 0
  const currentVersion = user ? (user.tokenVersion || 0) : null;
  if (!user || currentVersion !== (payload.tv || 0)) {
    clearSessionCookie(res);
    return res.status(401).json({ error: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
  }

  req.userId = payload.sub;
  req.user = user;
  next();
}

module.exports = { setSessionCookie, clearSessionCookie, requireAuth };
