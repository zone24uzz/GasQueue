import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import { useLanguage } from '../context/LanguageContext';

const NAV = [
  { to:'/admin',          icon:'📊', key:'admin.nav.dashboard' },
  { to:'/admin/stations', icon:'⛽', key:'admin.nav.stations' },
  { to:'/admin/queues',   icon:'🚗', key:'admin.nav.queues' },
  { to:'/admin/users',    icon:'👥', key:'admin.nav.users' },
  { to:'/admin/analytics',icon:'📈', key:'admin.nav.analytics' },
  { to:'/admin/config',   icon:'⚙️', key:'admin.nav.settings' },
];

export default function Sidebar() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  function logout() {
    sessionStorage.removeItem('admin_token');
    sessionStorage.removeItem('station_token');
    navigate('/admin-login');
  }

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div style={{ padding:'20px 16px 16px', borderBottom:'1px solid var(--border)' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ width:34, height:34, borderRadius:10, background:'var(--grad)',
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, flexShrink:0,
            boxShadow:'0 4px 14px var(--accent-glow)' }}>⛽</div>
          <div>
            <p style={{ fontWeight:800, fontSize:15, color:'var(--text)', margin:0, lineHeight:1.2 }}>{t('app.name')}</p>
            <p style={{ fontSize:10, color:'var(--text3)', margin:0, fontWeight:500 }}>{t('admin.panel')}</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex:1, padding:'12px 8px', display:'flex', flexDirection:'column', gap:2, overflowY:'auto' }}>
        <p style={{ fontSize:10, fontWeight:700, color:'var(--text3)', textTransform:'uppercase',
          letterSpacing:'1px', padding:'6px 8px 4px', marginTop:4 }}>{t('admin.nav.main')}</p>
        {NAV.map(item => (
          <NavLink key={item.to} to={item.to} end={item.to==='/admin'}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <span style={{ fontSize:15, width:20, textAlign:'center' }}>{item.icon}</span>
            {t(item.key)}
          </NavLink>
        ))}

        <div style={{ flex:1 }} />
        <div className="divider" style={{ margin:'8px 0' }} />
        <p style={{ fontSize:10, fontWeight:700, color:'var(--text3)', textTransform:'uppercase',
          letterSpacing:'1px', padding:'4px 8px' }}>{t('admin.nav.account')}</p>
        <div style={{ padding:'8px', display:'flex', alignItems:'center', gap:8 }}>
          <ThemeToggle />
          <button onClick={logout} className="btn-ghost" style={{ flex:1, padding:'8px 12px', fontSize:12 }}>
            {t('admin.logout')}
          </button>
        </div>
      </nav>
    </aside>
  );
}
