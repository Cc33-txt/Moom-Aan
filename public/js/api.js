async function loadBooks() {
  const res = await fetch('/api/books');
  if (!res.ok) {
    throw new Error('โหลดรายการหนังสือไม่สำเร็จ');
  }
  return res.json();
}