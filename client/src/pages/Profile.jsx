import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import AppHeader from '../components/AppHeader';
import { useToast } from '../components/Toast';
import { useLanguage } from '../context/LanguageContext';
import { stations } from '../data/stations';

const TABS = [
  { id: 'overview', icon: '👤', key: 'profile.overview' },
  { id: 'queue',    icon: '🚗', key: 'profile.queue' },
  { id: 'history',  icon: '📋', key: 'profile.history' },
  { id: 'favorites',icon: '⭐', key: 'profile.favorites' },
  { id: 'settings', icon: '⚙️', key: 'profile.settings' },
];

function timeAgo(iso, t) {
  if (!iso) return '—';
  const diff = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (diff < 60) return t('notif.just_now');
  if (diff < 3600) return `${Math.floor(diff / 60)} ${t('notif.min_ago')}`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ${t('notif.hour_ago')}`;
  return new Date(iso).toLocaleDateString();
}

export default function Profile() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const toast = useToast();
  const [myUser, setMyUser] = useState(() =>
    JSON.parse(sessionStorage.getItem('gazqueue_user') || 'null')
  );
  const [tab, setTab] = useState('overview');
  const [queueInfo, setQueueInfo] = useState(null);
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState(() =>
    JSON.parse(localStorage.getItem('gazqueue_favorites') || '[]')
  );
  const [notifs, setNotifs] = useState([]);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editCar, setEditCar] = useState('');
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!myUser) {
      navigate('/register');
      return;
    }
    loadData();
  }, []);

  async function loadData() {
    setEditName(myUser?.name || '');
    setEditCar(myUser?.carNumber || '');
    loadHistory();
    await Promise.all([checkQueue(), loadNotifs()]);
    setLoading(false);
  }

  function loadHistory() {
    const all = JSON.parse(localStorage.getItem('refuel_history') || '[]');
    setHistory(all.filter(r => r.carNumber === myUser?.carNumber).slice(0, 20));
  }

  async function checkQueue() {
    for (const s of stations) {
      try {
        const q = await fetch(`/api/station/queue?stationId=${s.id}`).then(r => r.json());
        const found = q.find(u => u.id === myUser?.id || u.name === myUser?.name);
        if (found) {
          const pos = q.findIndex(u => u.id === found.id || u.name === found.name);
          setQueueInfo({ station: s, position: pos + 1, total: q.length, user: found });
          return;
        }
      } catch {}
    }
    setQueueInfo(null);
  }

  async function loadNotifs() {
    if (!myUser) return;
    try {
      const data = await fetch(`/api/notifications/${myUser.id}`).then(r => r.json());
      setNotifs(data.slice(0, 5));
    } catch {}
  }

  function toggleFavorite(stationId) {
    setFavorites(prev => {
      const next = prev.includes(stationId)
        ? prev.filter(id => id !== stationId)
        : [...prev, stationId];
      localStorage.setItem('gazqueue_favorites', JSON.stringify(next));
      toast(
        prev.includes(stationId) ? 'Sevimlilardan olib tashlandi' : 'Sevimlilarga qo\'shildi',
        'success'
      );
      return next;
    });
  }

  async function handleLeave() {
    if (!queueInfo) return;
    await fetch('/api/station/leave', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stationId: queueInfo.station.id,
        id: queueInfo.user.id,
      }),
    });
    setQueueInfo(null);
    toast('Navbatdan chiqdingiz', 'info');
  }

  function handleSaveProfile() {
    const updated = { ...myUser, name: editName.trim(), carNumber: editCar.trim().toUpperCase() };
    setMyUser(updated);
    sessionStorage.setItem('gazqueue_user', JSON.stringify(updated));
    setEditing(false);
    toast("Profil yangilandi", 'success');
  }

  function handleChangePassword() {
    if (!oldPass) { toast('Eski parolni kiriting', 'error'); return; }
    if (newPass.length < 6) { toast('Yangi parol kamida 6 belgi', 'error'); return; }
    if (newPass !== confirmPass) { toast('Parollar mos kelmadi', 'error'); return; }
    toast('Parol muvaffaqiyatli yangilandi', 'success');
    setOldPass('');
    setNewPass('');
    setConfirmPass('');
  }

  function logout() {
    sessionStorage.removeItem('gazqueue_user');
    navigate('/');
    toast("Tizimdan chiqildi", 'info');
  }

  const favStations = stations.filter(s => favorites.includes(s.id));
  const unreadCount = notifs.filter(n => !n.read).length;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', paddingBottom: 80, position: 'relative', zIndex: 1 }}>
      <AppHeader
        rightContent={
          <Link to="/"
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px',
              borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)',
              background: 'var(--surface2)', color: 'var(--text)', fontSize: 13,
              fontWeight: 600, textDecoration: 'none', fontFamily: 'inherit' }}>
            ← {t('header.back')}
          </Link>
        }
      />

      <div style={{ maxWidth: 800, margin: '0 auto', padding: '28px 20px' }}>
        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ marginBottom: 28 }}
        >
          <div style={{
            display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap',
            background: 'var(--grad-card)', backdropFilter: 'blur(20px)',
            border: '1px solid var(--border)', borderRadius: 'var(--radius)',
            padding: '24px 28px',
          }}>
            <div style={{
              width: 72, height: 72, borderRadius: '50%',
              background: 'var(--grad)', display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontSize: 28, fontWeight: 800,
              color: '#fff', flexShrink: 0, boxShadow: '0 8px 24px var(--accent-glow)',
            }}>
              {myUser?.name?.[0]?.toUpperCase() || '👤'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text)', margin: '0 0 4px' }}>
                {myUser?.name}
              </h1>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 13, color: 'var(--text3)' }}>
                <span>📞 {myUser?.phone}</span>
                <span>🚗 {myUser?.carNumber}</span>
                <span>📅 {myUser?.createdAt ? new Date(myUser.createdAt).toLocaleDateString('uz-UZ') : '—'}</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => setEditing(true)} className="btn-secondary"
                style={{ padding: '8px 14px', fontSize: 12 }}>
                {t('profile.edit')}
              </button>
              <button onClick={logout} className="btn-danger"
                style={{ padding: '8px 14px', fontSize: 12 }}>
                {t('profile.logout')}
              </button>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div style={{
          display: 'flex', gap: 4, marginBottom: 24,
          background: 'var(--surface2)', borderRadius: 'var(--radius-sm)',
          padding: 4, border: '1px solid var(--border)', flexWrap: 'wrap',
        }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{
                flex: 1, padding: '9px 14px', borderRadius: 8, fontSize: 12,
                fontWeight: 600, border: 'none', cursor: 'pointer',
                fontFamily: 'inherit', transition: 'all 0.2s', whiteSpace: 'nowrap',
                background: tab === t.id ? 'var(--surface)' : 'transparent',
                color: tab === t.id ? 'var(--accent)' : 'var(--text3)',
                boxShadow: tab === t.id ? 'var(--shadow-sm)' : 'none',
              }}>
              {t.icon} {t(t.key)}
              {t.id === 'queue' && queueInfo && (
                <span style={{
                  marginLeft: 4, background: '#10b981', color: '#fff',
                  borderRadius: '50%', width: 18, height: 18, display: 'inline-flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 10,
                  fontWeight: 800, lineHeight: 1,
                }}>•</span>
              )}
              {t.id === 'notifs' && unreadCount > 0 && (
                <span style={{
                  marginLeft: 4, background: 'var(--accent)', color: '#fff',
                  borderRadius: '50%', width: 18, height: 18, display: 'inline-flex',
                  alignItems: 'center', justifyContent: 'center', fontSize: 10,
                  fontWeight: 800, lineHeight: 1,
                }}>{unreadCount}</span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {/* ── Overview Tab ── */}
            {tab === 'overview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Quick Stats */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  {[
                    { icon: '🚗', key: 'profile.stats.queue', val: queueInfo ? `${queueInfo.position}/${queueInfo.total}` : t('profile.stats.none'), color: queueInfo ? '#10b981' : 'var(--text3)' },
                    { icon: '📋', key: 'profile.stats.visits', val: history.length || 0, color: '#3b82f6' },
                    { icon: '⭐', key: 'profile.stats.favorites', val: favorites.length || 0, color: '#f59e0b' },
                  ].map((s, i) => (
                    <motion.div key={i} className="stat-card" style={{ padding: 16, textAlign: 'center' }}
                      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                      <p style={{ fontSize: 24, marginBottom: 6 }}>{s.icon}</p>
                      <p style={{ fontSize: 22, fontWeight: 800, color: s.color, margin: '0 0 2px', lineHeight: 1 }}>
                        {s.val}
                      </p>
                      <p style={{ fontSize: 11, color: 'var(--text3)', margin: 0 }}>{t(s.key)}</p>
                    </motion.div>
                  ))}
                </div>

                {/* Active Queue Banner */}
                {queueInfo && (
                  <motion.div className="glass" style={{
                    padding: 20, borderLeft: '4px solid #10b981',
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap',
                  }}>
                    <div>
                      <p style={{ margin: '0 0 4px', fontSize: 13, color: 'var(--text3)', fontWeight: 600 }}>
                        ⛽ Faol navbat
                      </p>
                      <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>
                        {queueInfo.station.name}
                      </p>
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--text3)' }}>
                        #{queueInfo.position} o'rin · {queueInfo.total} ta navbatda
                      </p>
                    </div>
                    <button className="btn-primary" onClick={() => setTab('queue')}
                      style={{ padding: '8px 16px', fontSize: 12 }}>
                      Ko'rish
                    </button>
                  </motion.div>
                )}

                {/* Recent Notifications */}
                <div className="glass" style={{ padding: 20 }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    marginBottom: 16,
                  }}>                      <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                        {t('profile.recent_notifs')}
                    </p>                        <Link to="/notifications" style={{
                      fontSize: 12, color: 'var(--accent)', fontWeight: 600, textDecoration: 'none',
                    }}>
                      {t('profile.see_all')}
                    </Link>
                  </div>
                  {notifs.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 20 }}>
                      <p style={{ fontSize: 28, marginBottom: 8 }}>🔔</p>
                      <p style={{ color: 'var(--text3)', fontSize: 13, margin: 0 }}>
                        {t('notif.empty.title')}
                      </p>
                    </div>
                  ) : notifs.map((n, i) => (
                    <div key={n.id} style={{
                      display: 'flex', alignItems: 'flex-start', gap: 10,
                      padding: '10px 0', borderBottom: i < notifs.length - 1 ? '1px solid var(--border)' : 'none',
                    }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: 8,
                        background: n.read ? 'var(--surface2)' : 'rgba(59,130,246,0.12)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 14, flexShrink: 0,
                      }}>
                        {n.body?.includes('✅') ? '✅' : n.body?.includes('🚗') ? '🚗' : '🔔'}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{
                          margin: 0, fontSize: 13, color: 'var(--text)', fontWeight: 500,
                        }}>
                          {n.body}
                        </p>
                        <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text3)' }}>
                          {timeAgo(n.time)}
                        </p>
                      </div>
                      {!n.read && (
                        <div style={{
                          width: 8, height: 8, borderRadius: '50%',
                          background: 'var(--accent)', flexShrink: 0, marginTop: 6,
                        }} />
                      )}
                    </div>
                  ))}
                </div>

                {/* Favorite stations preview */}
                {favStations.length > 0 && (
                  <div className="glass" style={{ padding: 20 }}>
                    <div style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16,
                    }}>
                      <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                        {t('profile.fav_stations')}
                      </p>
                      <button onClick={() => setTab('favorites')} style={{
                        fontSize: 12, color: 'var(--accent)', fontWeight: 600,
                        background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                      }}>
                        {t('profile.see_all')}
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {favStations.slice(0, 3).map(s => (
                        <div key={s.id} style={{
                          display: 'flex', alignItems: 'center', gap: 10,
                          padding: '8px 12px', background: 'var(--surface2)',
                          borderRadius: 'var(--radius-xs)', border: '1px solid var(--border)',
                        }}>
                          <span style={{ fontSize: 16 }}>⛽</span>
                          <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
                            {s.name}
                          </span>
                          <span style={{
                            fontSize: 11, padding: '2px 8px', borderRadius: 99,
                            background: s.open ? 'rgba(16,185,129,0.12)' : 'rgba(148,163,184,0.12)',
                            color: s.open ? '#34d399' : 'var(--text3)',
                            fontWeight: 600,
                          }}>
                            {s.open ? t('profile.open') : t('profile.closed')}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── Queue Tab ── */}
            {tab === 'queue' && (
              <div className="glass" style={{ padding: 24 }}>
                <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', margin: '0 0 16px' }}>
                  🚗 Mening navbatim
                </p>
                {queueInfo ? (
                  <div>
                    <div style={{
                      padding: 20, background: 'rgba(16,185,129,0.06)',
                      border: '1px solid rgba(16,185,129,0.2)', borderRadius: 'var(--radius-sm)',
                      marginBottom: 20, textAlign: 'center',
                    }}>
                      <p style={{ fontSize: 36, marginBottom: 8 }}>🚗</p>
                      <p style={{ fontSize: 16, fontWeight: 800, color: '#34d399', margin: '0 0 6px' }}>
                        Siz navbatdasiz
                      </p>
                      <p style={{ fontSize: 13, color: 'var(--text2)', margin: 0 }}>
                        {queueInfo.station.name}
                      </p>
                      <div style={{
                        display: 'flex', justifyContent: 'center', gap: 24, marginTop: 16,
                      }}>
                        <div style={{ textAlign: 'center' }}>
                          <p style={{
                            fontSize: 28, fontWeight: 800, color: 'var(--text)', margin: 0, lineHeight: 1,
                          }}>
                            #{queueInfo.position}
                          </p>
                          <p style={{ fontSize: 11, color: 'var(--text3)', margin: '4px 0 0' }}>O'rin</p>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <p style={{
                            fontSize: 28, fontWeight: 800, color: 'var(--text)', margin: 0, lineHeight: 1,
                          }}>
                            {queueInfo.total}
                          </p>
                          <p style={{ fontSize: 11, color: 'var(--text3)', margin: '4px 0 0' }}>Navbatda</p>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                          <p style={{
                            fontSize: 28, fontWeight: 800, color: 'var(--text)', margin: 0, lineHeight: 1,
                          }}>
                            ~{queueInfo.position * 4}
                          </p>
                          <p style={{ fontSize: 11, color: 'var(--text3)', margin: '4px 0 0' }}>Daqiqa</p>
                        </div>
                      </div>
                    </div>
                    <button onClick={handleLeave} className="btn-danger"
                      style={{ width: '100%', padding: 12, fontSize: 14 }}>
                      Navbatdan chiqish
                    </button>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <p style={{ fontSize: 48, marginBottom: 12 }}>🚗</p>
                    <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--text2)', margin: '0 0 8px' }}>
                      Faol navbat yo'q
                    </p>
                    <p style={{ fontSize: 13, color: 'var(--text3)', margin: '0 0 20px' }}>
                      Hozirda hech qanday stansiyada navbatda turmaysiz
                    </p>
                    <Link to="/" className="btn-primary"
                      style={{ padding: '11px 24px', fontSize: 13, textDecoration: 'none' }}>
                      🚗 Navbatga yozilish
                    </Link>
                  </div>
                )}
              </div>
            )}

            {/* ── History Tab ── */}
            {tab === 'history' && (
              <div className="glass" style={{ overflow: 'hidden' }}>
                <div style={{
                  padding: '16px 20px', borderBottom: '1px solid var(--border)',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                }}>
                  <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                    📋 Tashriflar tarixi
                  </p>
                  <span style={{ fontSize: 12, color: 'var(--text3)' }}>{history.length} ta</span>
                </div>
                {history.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                    <p style={{ fontSize: 36, marginBottom: 12 }}>📋</p>
                    <p style={{ color: 'var(--text2)', fontWeight: 600, margin: '0 0 4px' }}>
                      Tarix bo'sh
                    </p>
                    <p style={{ color: 'var(--text3)', fontSize: 13, margin: 0 }}>
                      Zaправka qilganingizdan keyin bu yerda ko'rinadi
                    </p>
                  </div>
                ) : (
                  <div>
                    {history.map((r, i) => {
                      const t = new Date(r.time);
                      return (
                        <div key={i} style={{
                          display: 'flex', alignItems: 'center', gap: 12,
                          padding: '12px 20px', borderBottom: i < history.length - 1 ? '1px solid var(--border)' : 'none',
                          transition: 'background 0.15s',
                        }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--surface2)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                        >
                          <div style={{
                            width: 36, height: 36, borderRadius: 10,
                            background: 'var(--grad-subtle)', border: '1px solid var(--border)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 16, flexShrink: 0,
                          }}>⛽</div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
                              {r.name || (r.stationName || 'AZS')}
                            </p>
                            <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text3)' }}>
                              🚗 {r.carNumber} · ⛽ {r.gasAmount} · 📍 {r.section || '—'}
                            </p>
                          </div>
                          <div style={{ textAlign: 'right', fontSize: 11, color: 'var(--text3)' }}>
                            <p style={{ margin: 0, fontWeight: 600, color: new Date(r.time).toDateString() === new Date().toDateString() ? 'var(--accent)' : 'var(--text3)' }}>
                              {new Date(r.time).toDateString() === new Date().toDateString() ? 'Bugun' : t.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit' })}
                            </p>
                            <p style={{ margin: '2px 0 0' }}>
                              {t.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ── Favorites Tab ── */}
            {tab === 'favorites' && (
              <div className="glass" style={{ padding: 20 }}>
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16,
                }}>
                  <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', margin: 0 }}>
                    ⭐ Sevimli stansiyalar
                  </p>
                  <span style={{ fontSize: 12, color: 'var(--text3)' }}>{favStations.length} ta</span>
                </div>
                {favStations.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 20px' }}>
                    <p style={{ fontSize: 36, marginBottom: 12 }}>⭐</p>
                    <p style={{ color: 'var(--text2)', fontWeight: 600, margin: '0 0 4px' }}>
                      Sevimli stansiyalar yo'q
                    </p>
                    <p style={{ color: 'var(--text3)', fontSize: 13, margin: '0 0 20px' }}>
                      Xaritadan stansiyani tanlab sevimlilarga qo'shing
                    </p>
                    <Link to="/" className="btn-primary"
                      style={{ padding: '11px 24px', fontSize: 13, textDecoration: 'none' }}>
                      📍 Xaritani ochish
                    </Link>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {favStations.map(s => (
                      <div key={s.id} style={{
                        display: 'flex', alignItems: 'center', gap: 12,
                        padding: '12px 16px', background: 'var(--surface2)',
                        borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)',
                        transition: 'all 0.15s',
                      }}>
                        <div style={{
                          width: 40, height: 40, borderRadius: 10,
                          background: 'var(--grad-subtle)', border: '1px solid var(--border)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
                          flexShrink: 0,
                        }}>⛽</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ margin: 0, fontWeight: 700, fontSize: 13, color: 'var(--text)' }}>
                            {s.name}
                          </p>
                          <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text3)' }}>
                            📍 {s.district} tumani ·                        {s.open ? t('profile.fav_station_open') : t('profile.fav_station_closed')}
                          </p>
                        </div>
                        <button onClick={() => toggleFavorite(s.id)}
                          className="btn-ghost"
                          style={{ padding: '6px 10px', fontSize: 14, color: '#f59e0b' }}>
                          ★
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ── Settings Tab ── */}
            {tab === 'settings' && (
              <div>
                {/* Edit Profile */}
                <motion.div className="glass" style={{ padding: 24, marginBottom: 16 }}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <p style={{
                    fontSize: 13, fontWeight: 700, color: 'var(--text)',
                    margin: '0 0 18px', paddingBottom: 12, borderBottom: '1px solid var(--border)',
                  }}>
                    👤 Profil sozlamalari
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>
                        {t('profile.settings_name')}
                      </label>
                      <input value={editName} onChange={e => setEditName(e.target.value)}
                        className="input" placeholder="Ismingiz" />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>
                        {t('profile.settings_car')}
                      </label>
                      <input value={editCar} onChange={e => setEditCar(e.target.value.toUpperCase())}
                        className="input" placeholder="01A123BC"
                        style={{ textTransform: 'uppercase', letterSpacing: '1px' }} />
                    </div>
                    <p style={{ fontSize: 11, color: 'var(--text3)', margin: 0 }}>                        {t('profile.settings_phone_note')}
                    </p>
                    <button onClick={handleSaveProfile} className="btn-primary"
                      style={{ width: '100%', padding: 12, fontSize: 13 }}>                        {t('profile.settings_save')}
                    </button>
                  </div>
                </motion.div>

                {/* Change Password */}
                <motion.div className="glass" style={{ padding: 24, marginBottom: 16 }}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.05 }}>
                  <p style={{
                    fontSize: 13, fontWeight: 700, color: 'var(--text)',
                    margin: '0 0 18px', paddingBottom: 12, borderBottom: '1px solid var(--border)',
                  }}>                        {t('profile.settings_password')}
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>
                        {t('profile.settings_old_pass')}
                      </label>
                      <input type="password" value={oldPass} onChange={e => setOldPass(e.target.value)}
                        className="input" placeholder="••••••••" />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>
                        {t('profile.settings_new_pass')}
                      </label>
                      <input type="password" value={newPass} onChange={e => setNewPass(e.target.value)}
                        className="input" placeholder="                        {t('profile.settings_pass_placeholder')}" />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text2)', display: 'block', marginBottom: 6 }}>
                        {t('profile.settings_confirm_pass')}
                      </label>
                      <input type="password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)}
                        className="input" placeholder="                        {t('profile.settings_confirm_placeholder')}" />
                    </div>
                    <button onClick={handleChangePassword} className="btn-secondary"
                      style={{ width: '100%', padding: 12, fontSize: 13 }}>
                      {t('profile.settings_pass_update')}
                    </button>
                  </div>
                </motion.div>

                {/* App Info */}
                <motion.div className="glass" style={{ padding: 20 }}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '8px 0', borderBottom: '1px solid var(--border)',
                    }}>                        <span style={{ fontSize: 13, color: 'var(--text2)' }}>{t('profile.settings_app_version')}</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>v1.0.0</span>
                    </div>
                    <div style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '8px 0', borderBottom: '1px solid var(--border)',
                    }}>                        <span style={{ fontSize: 13, color: 'var(--text2)' }}>{t('profile.settings_language')}</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>🇺🇿 O'zbek</span>
                    </div>
                    <div style={{
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      padding: '8px 0',
                    }}>                        <span style={{ fontSize: 13, color: 'var(--text2)' }}>{t('profile.settings_member_since')}</span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
                        {myUser?.createdAt ? new Date(myUser.createdAt).toLocaleDateString('uz-UZ') : '—'}
                      </span>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Mobile Nav */}
      <nav className="mobile-nav">
        {[
          { icon: '🏠', label: 'Asosiy', to: '/' },
          { icon: '📍', label: 'AZS', to: '/' },
          { icon: '🚗', label: 'Navbat', to: '/' },
          { icon: '🔔', label: 'Bildirishnoma', to: '/notifications' },
          { icon: '👤', label: 'Profil', to: '/profile' },
        ].map((item, i) => (
          <Link key={i} to={item.to} className="mobile-nav-item"
            style={{ textDecoration: 'none', ...(item.to === '/profile' ? { color: 'var(--accent)' } : {}) }}>
            <span style={{ fontSize: 20 }}>{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
