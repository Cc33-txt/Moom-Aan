const listEl = document.querySelector('#order-list');
const msgEl = document.querySelector('#orders-message');

function orderCard(order) {
    const date = new Date(order.createdAt).toLocaleString('th-TH');
    const card = el('article', 'order-card');
    card.append(
        el('h3', null, `สั่งซื้อเมื่อ ${date}`),
        el('p', null, order.lines.map((line) => `${line.title} × ${line.qty}`).join(', ')),
        el('p', 'book-price', `ยอดสุทธิ ${formatBaht(order.net)}`)
    );
    return card;
}

fetch('/api/orders/mine')
    .then(async (res) => {
        if (res.status === 401) {
            msgEl.textContent = 'กรุณาเข้าสู่ระบบเพื่อดูประวัติการสั่งซื้อ';
            return;
        }
        const orders = await res.json();
        if (orders.length === 0) {
            msgEl.textContent = 'ยังไม่มีคำสั่งซื้อ';
            return;
        }
        listEl.replaceChildren(...orders.map(orderCard));
    })
    .catch(() => {
        msgEl.textContent = 'โหลดประวัติการสั่งซื้อไม่สำเร็จ';
    });