const loginForm = document.querySelector('#login-form');
const registerForm = document.querySelector('#register-form');
const message = document.querySelector('#auth-message');

// รับเฉพาะชื่อไฟล์ .html ธรรมดา ป้องกันการส่งผู้ใช้ไปเว็บอื่นผ่านพารามิเตอร์ next
const nextParam = new URLSearchParams(window.location.search).get('next') || '';
const nextPage = /^[a-z-]+\.html$/.test(nextParam) ? nextParam : 'index.html';

async function postJson(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'เกิดข้อผิดพลาด');
  }
  return data;
}

async function submitForm(form, url, pendingText) {
  message.textContent = pendingText;
  try {
    await postJson(url, Object.fromEntries(new FormData(form)));
    window.location.href = nextPage;
  } catch (err) {
    message.textContent = err.message;
  }
}

loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitForm(loginForm, '/api/auth/login', 'กำลังเข้าสู่ระบบ...');
});

registerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitForm(registerForm, '/api/auth/register', 'กำลังสมัครสมาชิก...');
});