// Queue logic — polling-based (no Socket.IO, works on Vercel)

const nameInput  = document.getElementById('name-input');
const joinBtn    = document.getElementById('join-btn');
const leaveBtn   = document.getElementById('leave-btn');
const joinError  = document.getElementById('join-error');
const queueList  = document.getElementById('queue-list');
const queueCount = document.getElementById('queue-count');
const myBanner   = document.getElementById('my-position-banner');
const myPosText  = document.getElementById('my-position-text');

let myUser = JSON.parse(sessionStorage.getItem('gazqueue_user') || 'null');
let pollInterval = null;

// ── Push Notifications ────────────────────────────────────

async function registerPush(userId) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
  try {
    const reg = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return;
    const { key } = await fetch('/api/vapid-public-key').then(r => r.json());
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key)
    });
    await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, subscription: sub })
    });
  } catch (e) {
    console.warn('Push registration failed:', e);
  }
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(base64);
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
}

// ── UI Helpers ────────────────────────────────────────────

function showError(msg) {
  joinError.textContent = msg;
  joinError.style.display = 'block';
  setTimeout(() => joinError.style.display = 'none', 3000);
}

function renderQueue(queue) {
  queueCount.textContent = `${queue.length} kishi`;

  if (queue.length === 0) {
    queueList.innerHTML = '<p style="text-align:center;color:var(--text3);font-size:14px;padding:20px 0;">Navbat bo\'sh</p>';
    myBanner.style.display = 'none';
    return;
  }

  queueList.innerHTML = queue.map((u, i) => {
    const isMe = myUser && u.id === myUser.id;
    const isFirst = i === 0;
    const cls = isMe ? 'mine' : isFirst ? 'first' : '';
    return `
      <div class="queue-item ${cls}">
        <span style="width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;background:${isFirst ? 'var(--accent2)' : 'var(--surface)'};color:${isFirst ? '#fff' : 'var(--text2)'};border:1.5px solid ${isFirst ? 'transparent' : 'var(--border)'};">${i + 1}</span>
        <span style="flex:1;font-weight:600;font-size:14px;color:var(--text);">${u.name}</span>
        ${isFirst ? '<span style="font-size:11px;font-weight:700;color:var(--accent2);background:rgba(34,197,94,0.12);padding:3px 9px;border-radius:20px;">Navbatda</span>' : ''}
        ${isMe && !isFirst ? '<span style="font-size:11px;font-weight:700;color:var(--accent);background:var(--accent-bg);padding:3px 9px;border-radius:20px;">Siz</span>' : ''}
      </div>`;
  }).join('');

  if (myUser) {
    const pos = queue.findIndex(u => u.id === myUser.id);
    if (pos !== -1) {
      myBanner.style.display = 'block';
      myPosText.textContent = pos === 0
        ? '🎉 Siz navbatdasiz! Iltimos yaqinlashing.'
        : `Siz navbatda #${pos + 1} o'rindasiz — ${pos} kishi oldingizda`;
    } else {
      myBanner.style.display = 'none';
      clearMyUser();
    }
  }
}

function setJoined(user) {
  myUser = user;
  sessionStorage.setItem('gazqueue_user', JSON.stringify(user));
  joinBtn.style.display = 'none';
  nameInput.style.display = 'none';
  leaveBtn.style.display = 'flex';
}

function clearMyUser() {
  myUser = null;
  sessionStorage.removeItem('gazqueue_user');
  joinBtn.style.display = 'flex';
  nameInput.style.display = 'block';
  leaveBtn.style.display = 'none';
  myBanner.style.display = 'none';
}

// ── Polling ───────────────────────────────────────────────

async function pollQueue() {
  try {
    const queue = await fetch('/api/queue').then(r => r.json());
    renderQueue(queue);
  } catch (e) {
    console.warn('Poll error:', e);
  }
}

function startPolling() {
  pollQueue();
  if (!pollInterval) pollInterval = setInterval(pollQueue, 3000);
}

// ── Join ──────────────────────────────────────────────────

joinBtn.addEventListener('click', async () => {
  const name = nameInput.value.trim();
  if (!name) { showError('Ismingizni kiriting'); return; }

  joinBtn.disabled = true;
  joinBtn.textContent = 'Yuklanmoqda...';

  // Include phone & carNumber if user is logged in
  const savedUser = JSON.parse(sessionStorage.getItem('gazqueue_user') || 'null');
  const phone     = savedUser?.phone     || null;
  const carNumber = savedUser?.carNumber || null;

  try {
    const res = await fetch('/api/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, carNumber })
    });
    const data = await res.json();
    if (!res.ok) { showError(data.error); return; }

    setJoined(data.user);
    loadBadge(data.user.id);
    await registerPush(data.user.id);
    pollQueue();
  } catch {
    showError('Xatolik yuz berdi');
  } finally {
    joinBtn.disabled = false;
    joinBtn.textContent = 'Navbatga yozilish';
  }
});

// ── Leave ─────────────────────────────────────────────────

leaveBtn.addEventListener('click', async () => {
  if (!myUser) return;
  await fetch('/api/leave', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: myUser.id })
  });
  clearMyUser();
  pollQueue();
});

nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') joinBtn.click(); });

// ── Notification badge ────────────────────────────────────

function updateBadge(notifs) {
  const badge = document.getElementById('notif-badge');
  if (!badge) return;
  const unread = notifs.filter(n => !n.read).length;
  if (unread > 0) {
    badge.textContent = unread > 9 ? '9+' : unread;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}

function loadBadge(userId) {
  fetch(`/api/notifications/${userId}`)
    .then(r => r.json())
    .then(updateBadge);
}

// ── Init ──────────────────────────────────────────────────

if (myUser) {
  fetch('/api/queue')
    .then(r => r.json())
    .then(queue => {
      if (queue.find(u => u.id === myUser.id)) {
        setJoined(myUser);
        renderQueue(queue);
        loadBadge(myUser.id);
        registerPush(myUser.id);
      } else {
        clearMyUser();
      }
    });
}

startPolling();
