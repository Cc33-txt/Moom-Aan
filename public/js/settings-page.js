const messageEl = document.querySelector('#settings-message');
const contentEl = document.querySelector('#settings-content');
const nameEl = document.querySelector('#profile-name');
const emailEl = document.querySelector('#profile-email');
const logoutAllBtn = document.querySelector('#logout-all-btn');

function showLoginPrompt() {
  messageEl.textContent = 'กรุณาเข้าสู่ระบบเพื่อดูบัญชีของคุณ ';
  const loginLink = el('a', null, 'เข้าสู่ระบบ');
  loginLink.href = 'login.html?next=settings.html';
  messageEl.appendChild(loginLink);
}

async function loadProfile() {
  try {
    const res = await fetch('/api/auth/me');
    if (res.status === 401) {
      showLoginPrompt();
      return;
    }
    if (!res.ok) {
      throw new Error('โหลดข้อมูลบัญชีไม่สำเร็จ');
    }
    const user = await res.json();
    nameEl.textContent = user.name;
    emailEl.textContent = user.email;
    contentEl.hidden = false;
  } catch (err) {
    messageEl.textContent = 'โหลดข้อมูลบัญชีไม่สำเร็จ';
  }
}

logoutAllBtn.addEventListener('click', async () => {
  if (!window.confirm('ออกจากระบบทุกอุปกรณ์ (รวมเครื่องนี้)?')) {
    return;
  }
  logoutAllBtn.disabled = true;
  messageEl.textContent = 'กำลังออกจากระบบทุกอุปกรณ์...';
  try {
    const res = await fetch('/api/auth/logout-all', { method: 'POST' });
    if (res.ok) {
      window.location.href = 'login.html';
      return;
    }
    const data = await res.json().catch(() => ({}));
    messageEl.textContent = data.error || 'ออกจากระบบทุกอุปกรณ์ไม่สำเร็จ';
  } catch (err) {
    messageEl.textContent = 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ ลองใหม่อีกครั้ง';
  }
  logoutAllBtn.disabled = false;
});

loadProfile();
