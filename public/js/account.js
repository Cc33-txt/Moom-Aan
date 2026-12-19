const accountLink = document.querySelector('#account-link');

async function setupAccountLink() {
  const res = await fetch('/api/auth/me');
  if (!res.ok) {
    return; // ยังไม่ได้เข้าสู่ระบบลิงก์เป็น "เข้าสู่ระบบ"
  }
  const user = await res.json();
  accountLink.textContent = `ออกจากระบบ (${user.name})`;
  accountLink.href = '#';
  accountLink.addEventListener('click', async (event) => {
    event.preventDefault();
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.reload();
  });
}

if (accountLink) {
  setupAccountLink();
}