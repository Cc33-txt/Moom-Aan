const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'moomaan_session';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getSecret() {
  if (!process.env.JWT_SECRET) {
    throw new Error('ยังไม่ได้ตั้งค่า JWT_SECRET');
  }
  return process.env.JWT_SECRET;
}

function setSessionCookie(req, res, userId) {
  const token = jwt.sign({ sub: String(userId) }, getSecret(), { expiresIn: '7d' });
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

function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ error: 'กรุณาเข้าสู่ระบบ' });
  }
  try {
    const payload = jwt.verify(token, getSecret());
    req.userId = payload.sub;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
  }
}

module.exports = { setSessionCookie, clearSessionCookie, requireAuth };