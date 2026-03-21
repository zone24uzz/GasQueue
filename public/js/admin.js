// Admin panel — polling-based (no Socket.IO)

const token = sessionStorage.getItem('admin_token');
if (!token) location.href = '/admin-login.html';

const adminHeaders = { 'Content-Type': 'application/json', 'x-admin-token': token };

let servedCount = 0;

async function loadQueue() {
  try {
    const queue = await fetch('/api/queue').then(r => r.json());
    document.getElementById('admin-count').textContent = queue.length;

    const list = document.getElementById('admin-queue-list');
    if (queue.length === 0) {
      list.innerHTML = '<p style="text-align:center;color:var(--text3);font-size:14px;padding:16px 0;">Navbat bo\'sh</p>';
      document.getElementById('serving-banner').style.display = 'none';
    } else {
      document.getElementById('serving-banner').style.display = 'block';
      document.getElementById('serving-name').textContent = queue[0].name;
      list.innerHTML = queue.map((u, i) => `
        <div class="queue-item ${i === 0 ? 'first' : ''}">
          <span style="width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;background:${i === 0 ? 'var(--accent2)' : 'var(--surface)'};color:${i === 0 ? '#fff' : 'var(--text2)'};border:1.5px solid ${i === 0 ? 'transparent' : 'var(--border)'};">${i + 1}</span>
          <div style="flex:1;min-width:0;">
            <p style="margin:0;font-weight:600;font-size:14px;color:var(--text);">${u.name}</p>
            <p style="margin:0;font-size:12px;color:var(--text3);margin-top:2px;">
              ${u.phone ? `📞 ${u.phone}` : ''}
              ${u.phone && u.carNumber ? ' · ' : ''}
              ${u.carNumber ? `🚗 ${u.carNumber}` : ''}
              ${!u.phone && !u.carNumber ? 'Mehmon' : ''}
            </p>
          </div>
          <span style="font-size:11px;color:var(--text3);flex-shrink:0;">${new Date(u.joinedAt).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}</span>
        </div>`).join('');
    }
  } catch (e) {
    console.warn('Queue poll error:', e);
  }
}

async function loadUsers() {
  try {
    const users = await fetch('/api/users', { headers: adminHeaders }).then(r => r.json());
    document.getElementById('users-count').textContent = users.length;
    const list = document.getElementById('users-list');
    if (!users.length) {
      list.innerHTML = '<p style="text-align:center;color:var(--text3);font-size:14px;padding:16px 0;">Foydalanuvchilar yo\'q</p>';
      return;
    }
    list.innerHTML = users.map(u => `
      <div class="queue-item">
        <div style="width:36px;height:36px;border-radius:50%;background:var(--grad);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px;flex-shrink:0;">
          ${u.name.charAt(0).toUpperCase()}
        </div>
        <div style="flex:1;min-width:0;">
          <p style="margin:0;font-weight:600;font-size:14px;color:var(--text);">${u.name}</p>
          <p style="margin:0;font-size:12px;color:var(--text3);">${u.phone} · ${u.carNumber}</p>
        </div>
        <span style="font-size:11px;color:var(--text3);">${new Date(u.createdAt).toLocaleDateString('uz-UZ')}</span>
      </div>`).join('');
  } catch (e) {
    console.warn('Users load error:', e);
  }
}

document.getElementById('btn-next').addEventListener('click', async () => {
  const btn = document.getElementById('btn-next');
  btn.disabled = true;
  try {
    const res = await fetch('/api/admin/next', { method: 'POST', headers: adminHeaders });
    if (res.ok) {
      servedCount++;
      document.getElementById('admin-served').textContent = servedCount;
      await loadQueue();
    }
  } finally {
    btn.disabled = false;
  }
});

document.getElementById('btn-clear').addEventListener('click', async () => {
  if (!confirm('Navbatni tozalashni tasdiqlaysizmi?')) return;
  await fetch('/api/admin/clear', { method: 'POST', headers: adminHeaders });
  await loadQueue();
});

document.getElementById('btn-logout').addEventListener('click', () => {
  sessionStorage.removeItem('admin_token');
  location.href = '/admin-login.html';
});

// Init + polling
loadQueue();
loadUsers();
setInterval(loadQueue, 3000);
