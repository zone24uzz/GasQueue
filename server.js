import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync, writeFileSync, existsSync } from 'fs';
import webpush from 'web-push';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

// ── VAPID ─────────────────────────────────────────────────
const VAPID_PUBLIC  = 'BFv2gHyM-ILVNIDQBMbEThm4OO5eXWjvebp9UA0M_Jl7YOzIYdJPdeHAPGVk1f9jld5UQxBAyG0g1Kv4a-vmIp8';
const VAPID_PRIVATE = 'hBY4j5qJAsxKgiw6DkCxLOnbnJe-0thNuUEhG68BbTU';
webpush.setVapidDetails('mailto:admin@gazqueue.uz', VAPID_PUBLIC, VAPID_PRIVATE);

// ── Admin credentials ─────────────────────────────────────
const ADMIN_PHONE    = '+998909995526';
const ADMIN_PASSWORD = 'komron2013';

// ── Users file storage ────────────────────────────────────
const USERS_FILE = join(__dirname, 'data', 'users.json');

function loadUsers() {
  if (!existsSync(USERS_FILE)) return [];
  try { return JSON.parse(readFileSync(USERS_FILE, 'utf8')); }
  catch { return []; }
}

function saveUsers() {
  writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

// users: [{ id, name, phone, carNumber, password, createdAt }]
let users = loadUsers();

// ── In-memory runtime storage ─────────────────────────────
let queue = [];
const subscriptions = new Map();
const notifications = new Map();

// ── Helpers ───────────────────────────────────────────────
function broadcast() {
  io.emit('queue:update', queue);
}

function addNotification(userId, title, body) {
  if (!notifications.has(userId)) notifications.set(userId, []);
  notifications.get(userId).unshift({
    id: Date.now().toString(), title, body,
    time: new Date().toISOString(), read: false
  });
  const list = notifications.get(userId);
  if (list.length > 50) list.splice(50);
  io.emit(`notif:${userId}`, list);
}

async function sendPush(userId, payload) {
  const sub = subscriptions.get(userId);
  if (!sub) return;
  try { await webpush.sendNotification(sub, JSON.stringify(payload)); }
  catch { subscriptions.delete(userId); }
}

function normalizePhone(phone) {
  // Strip spaces and ensure +998 prefix
  return phone.replace(/\s/g, '');
}

// ── Auth middleware for admin routes ──────────────────────
function adminAuth(req, res, next) {
  const token = req.headers['x-admin-token'];
  if (token !== 'gazqueue-admin-token') {
    return res.status(401).json({ error: 'Ruxsat yo\'q' });
  }
  next();
}

// ── REST API ──────────────────────────────────────────────

app.get('/api/vapid-public-key', (req, res) => res.json({ key: VAPID_PUBLIC }));
app.get('/api/queue', (req, res) => res.json(queue));

// POST /api/auth/register
app.post('/api/auth/register', (req, res) => {
  const { name, phone, carNumber, password } = req.body;
  if (!name || !phone || !carNumber || !password)
    return res.status(400).json({ error: 'Barcha maydonlarni to\'ldiring' });

  const normalized = normalizePhone(phone);
  if (users.find(u => normalizePhone(u.phone) === normalized))
    return res.status(409).json({ error: 'Bu telefon raqam allaqachon ro\'yxatdan o\'tgan' });

  const user = {
    id: Date.now().toString(),
    name: name.trim(),
    phone: normalized,
    carNumber: carNumber.trim().toUpperCase(),
    password, // plain text (demo — use bcrypt in production)
    createdAt: new Date().toISOString()
  };
  users.push(user);
  saveUsers();

  const { password: _, ...safeUser } = user;
  res.json({ user: safeUser });
});

// POST /api/auth/login
app.post('/api/auth/login', (req, res) => {
  const { phone, password } = req.body;
  if (!phone || !password)
    return res.status(400).json({ error: 'Telefon va parolni kiriting' });

  const normalized = normalizePhone(phone);
  const user = users.find(u => normalizePhone(u.phone) === normalized && u.password === password);
  if (!user) return res.status(401).json({ error: 'Telefon yoki parol noto\'g\'ri' });

  const { password: _, ...safeUser } = user;
  res.json({ user: safeUser });
});

// POST /api/auth/admin-login — returns admin token if credentials match
app.post('/api/auth/admin-login', (req, res) => {
  const { phone, password } = req.body;
  if (normalizePhone(phone) === ADMIN_PHONE && password === ADMIN_PASSWORD) {
    return res.json({ token: 'gazqueue-admin-token' });
  }
  res.status(401).json({ error: 'Noto\'g\'ri ma\'lumotlar' });
});

// GET /api/users — admin only
app.get('/api/users', adminAuth, (req, res) => {
  const safe = users.map(({ password: _, ...u }) => u);
  res.json(safe);
});

// POST /api/join  { name, userId? }
app.post('/api/join', (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Ism kiritilmagan' });
  if (name.length > 30) return res.status(400).json({ error: 'Ism juda uzun' });
  if (queue.find(u => u.name.toLowerCase() === name.toLowerCase()))
    return res.status(409).json({ error: 'Bu ism allaqachon navbatda' });

  const id = req.body.userId || Date.now().toString();
  const user = { id, name, phone: req.body.phone || null, carNumber: req.body.carNumber || null, joinedAt: new Date().toISOString() };
  queue.push(user);
  broadcast();
  addNotification(id, 'GazQueue', `Siz navbatga yozildingiz 🎫 — #${queue.length} o'rin`);
  res.json({ user, position: queue.length });
});

// POST /api/leave
app.post('/api/leave', (req, res) => {
  const { id } = req.body;
  queue = queue.filter(u => u.id !== id);
  subscriptions.delete(id);
  broadcast();
  res.json({ ok: true });
});

// POST /api/subscribe
app.post('/api/subscribe', (req, res) => {
  const { userId, subscription } = req.body;
  if (!userId || !subscription) return res.status(400).json({ error: 'Invalid' });
  subscriptions.set(userId, subscription);
  res.json({ ok: true });
});

// GET /api/notifications/:userId
app.get('/api/notifications/:userId', (req, res) => {
  res.json(notifications.get(req.params.userId) || []);
});

// POST /api/notifications/:userId/read-all
app.post('/api/notifications/:userId/read-all', (req, res) => {
  (notifications.get(req.params.userId) || []).forEach(n => n.read = true);
  res.json({ ok: true });
});

// POST /api/admin/next — protected
app.post('/api/admin/next', adminAuth, async (req, res) => {
  if (queue.length === 0) return res.status(400).json({ error: "Navbat bo'sh" });
  const served = queue.shift();
  broadcast();
  io.emit('queue:served', served);

  const servedMsg = { title: 'GazQueue', body: 'Ваша очередь пришла ✅', icon: '/favicon.svg' };
  addNotification(served.id, servedMsg.title, servedMsg.body);
  await sendPush(served.id, servedMsg);

  if (queue.length > 0) {
    const nextMsg = { title: 'GazQueue', body: 'Siz navbatdasiz! Iltimos yaqinlashing 🚗', icon: '/favicon.svg' };
    addNotification(queue[0].id, nextMsg.title, nextMsg.body);
    await sendPush(queue[0].id, nextMsg);
  }
  res.json({ served });
});

// POST /api/admin/clear — protected
app.post('/api/admin/clear', adminAuth, (req, res) => {
  queue = [];
  subscriptions.clear();
  broadcast();
  res.json({ ok: true });
});

// ── Socket.IO ─────────────────────────────────────────────
io.on('connection', socket => {
  socket.emit('queue:update', queue);
});

// ── Start ─────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => {
  console.log(`GazQueue running → http://localhost:${PORT}`);
});
