import React from 'react';
import { Outlet, Navigate, NavLink, useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import ThemeToggle from '../../components/ThemeToggle';

const MOB_NAV = [
  { to:'/admin',           icon:'📊', label:'Panel' },
  { to:'/admin/stations',  icon:'⛽', label:'AZS' },
  { to:'/admin/queues',    icon:'🚗', label:'Navbat' },
  { to:'/admin/analytics', icon:'📈', label:'Analitika' },
  { to:'/admin/config',    icon:'⚙️', label:'Sozlama' },
];

export default function AdminLayout() {
  const token = sessionStorage.getItem('admin_token');
  const navigate = useNavigate();
  if (!token) return <Navigate to="/admin-login" replace />;

  return (
    <div className="admin-layout" style={{ position:'relative', zIndex:1 }}>
      <Sidebar />
      <main className="admin-main">
        <Outlet />
      </main>
      {/* Mobile nav */}
      <nav className="mobile-nav">
        {MOB_NAV.map(item => (
          <NavLink key={item.to} to={item.to} end={item.to==='/admin'}
            className={({ isActive }) => `mobile-nav-item ${isActive?'active':''}`}>
            <span style={{ fontSize:20 }}>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
