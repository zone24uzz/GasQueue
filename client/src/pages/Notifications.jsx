import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import AppFooter from '../components/AppFooter';
import { useLanguage } from '../context/LanguageContext';

function timeAgo(iso, t) {
  const diff = Math.floor((Date.now() - new Date(iso)) / 1000);
  if (diff < 60) return t('notif.just_now');
  if (diff < 3600) return `${Math.floor(diff/60)} ${t('notif.min_ago')}`;
  if (diff < 86400) return `${Math.floor(diff/3600)} ${t('notif.hour_ago')}`;
  return new Date(iso).toLocaleDateString('uz-UZ');
}

function iconFor(body) {
  if (body.includes('✅')) return { bg:'rgba(34,197,94,0.12)', emoji:'✅' };
  if (body.includes('🚗')) return { bg:'rgba(79,110,247,0.12)', emoji:'🚗' };
  if (body.includes('🎫')) return { bg:'rgba(139,92,246,0.12)', emoji:'🎫' };
  return { bg:'var(--surface2)', emoji:'🔔' };
}

export default function Notifications() {
  const { t } = useLanguage();
  const [myUser] = useState(() => JSON.parse(sessionStorage.getItem('gazqueue_user') || 'null'));
  const [notifs, setNotifs] = useState([]);

  async function loadNotifs() {
    if (!myUser) return;
    try {
      const data = await fetch(`/api/notifications/${myUser.id}`).then(r => r.json());
      setNotifs(data);
    } catch {}
  }

  useEffect(() => {
    loadNotifs();
    const t = setInterval(loadNotifs, 5000);
    return () => clearInterval(t);
  }, []);

  async function readAll() {
    if (!myUser) return;
    await fetch(`/api/notifications/${myUser.id}/read-all`, { method:'POST' });
    loadNotifs();
  }

  return (
    <div style={{ paddingBottom:'calc(68px + 16px)' }}>
      <AppHeader
        title={t('notif.title')}
        backTo="/"
        maxWidth="640px"
        rightContent={
          <button onClick={readAll} style={{ color:'rgba(255,255,255,0.85)', fontSize:12, fontWeight:600, background:'rgba(255,255,255,0.15)', border:'none', padding:'7px 12px', borderRadius:9, cursor:'pointer' }}>
            {t('notif.read_all')}
          </button>
        }
      />

      <div style={{ maxWidth:640, margin:'0 auto', padding:'20px 16px', display:'flex', flexDirection:'column', gap:12 }}>
        {!myUser ? (
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'60px 20px', textAlign:'center' }}>
            <div style={{ width:72, height:72, background:'var(--accent-bg)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:16 }}>
              <svg xmlns="http://www.w3.org/2000/svg" style={{ width:32, height:32, color:'var(--accent)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
              </svg>
            </div>
            <p style={{ fontWeight:700, color:'var(--text)', margin:'0 0 6px' }}>{t('notif.login.title')}</p>
            <Link to="/" className="btn-primary" style={{ marginTop:12, padding:'11px 24px', fontSize:14, borderRadius:'var(--radius-sm)', textDecoration:'none' }}>
              {t('notif.login.btn')}
            </Link>
          </div>
        ) : notifs.length === 0 ? (
          <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'60px 20px', textAlign:'center' }}>
            <div style={{ width:72, height:72, background:'var(--surface2)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:16, border:'1.5px solid var(--border)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" style={{ width:32, height:32, color:'var(--text3)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
              </svg>
            </div>
            <p style={{ fontWeight:700, color:'var(--text)', margin:'0 0 6px' }}>{t('notif.empty.title')}</p>
            <p style={{ color:'var(--text3)', fontSize:13, margin:0 }}>{t('notif.empty.desc')}</p>
          </div>
        ) : (
          notifs.map(n => {
            const ic = iconFor(n.body);
            return (
              <div key={n.id} style={{ display:'flex', alignItems:'flex-start', gap:12, padding:'14px 16px', borderRadius:'var(--radius-sm)', background: n.read?'var(--surface)':'var(--accent-bg)', border:`1.5px solid ${n.read?'var(--border)':'var(--accent)'}`, transition:'background 0.2s' }}>
                <div style={{ width:42, height:42, borderRadius:12, background:ic.bg, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, fontSize:20 }}>{ic.emoji}</div>
                <div style={{ flex:1, minWidth:0 }}>
                  <p style={{ fontWeight:700, color:'var(--text)', fontSize:14, margin:'0 0 3px' }}>{n.title}</p>
                  <p style={{ color:'var(--text2)', fontSize:13, margin:'0 0 5px' }}>{n.body}</p>
                  <p style={{ color:'var(--text3)', fontSize:11, margin:0 }}>{timeAgo(n.time, t)}</p>
                </div>
                {!n.read && <div style={{ width:8, height:8, borderRadius:'50%', background:'var(--accent)', flexShrink:0, marginTop:4 }}></div>}
              </div>
            );
          })
        )}
      </div>

      <AppFooter />
    </div>
  );
}
