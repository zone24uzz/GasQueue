import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import { useLanguage } from '../context/LanguageContext';

export default function AdminLogin() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (sessionStorage.getItem('admin_token')) navigate('/admin');
    if (sessionStorage.getItem('station_token')) navigate('/station-admin');
  }, []);

  async function doLogin() {
    const rawPhone = phone.replace(/\s/g, '');
    if (!rawPhone || !password) { setError(t('admin.login.empty_error')); return; }
    setLoading(true); setError('');
    try {
      // Try station login first
      const stRes = await fetch('/api/auth/station-login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+998'+rawPhone, password }),
      });
      if (stRes.ok) {
        const data = await stRes.json();
        sessionStorage.setItem('station_token', data.token);
        sessionStorage.setItem('station_id', data.stationId);
        sessionStorage.setItem('station_name', data.stationName);
        navigate('/station-admin');
        return;
      }

      // Try admin login
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+998'+rawPhone, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(t('admin.login.error')); return; }
      sessionStorage.setItem('admin_token', data.token);
      navigate('/admin');
    } catch { setError(t('admin.login.generic_error')); }
    finally { setLoading(false); }
  }

  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column' }}>
      <AppHeader />
      <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', padding:'24px 16px' }}>
        <div style={{ width:'100%', maxWidth:380 }}>
          <div style={{ textAlign:'center', marginBottom:28 }}>
            <div style={{ width:68, height:68, background:'var(--grad)', borderRadius:20, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px', boxShadow:'0 8px 24px rgba(79,110,247,0.3)' }}>
              <svg xmlns="http://www.w3.org/2000/svg" style={{ width:32, height:32, color:'#fff' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
              </svg>
            </div>
            <h1 style={{ fontSize:22, fontWeight:800, color:'var(--text)', margin:'0 0 6px' }}>{t('admin.login.title')}</h1>
            <p style={{ color:'var(--text3)', fontSize:13, margin:0 }}>{t('admin.login.subtitle')}</p>
          </div>

          <div className="card" style={{ padding:24, display:'flex', flexDirection:'column', gap:16 }}>
            <div>
              <label style={{ display:'block', fontSize:13, fontWeight:600, color:'var(--text2)', marginBottom:8 }}>{t('admin.login.phone')}</label>
              <div style={{ display:'flex', border:'1.5px solid var(--border)', borderRadius:'var(--radius-sm)', overflow:'hidden' }}>
                <div style={{ background:'var(--surface2)', borderRight:'1.5px solid var(--border)', padding:'0 14px', display:'flex', alignItems:'center', fontSize:13, fontWeight:700, color:'var(--text2)', whiteSpace:'nowrap' }}>🇺🇿 +998</div>
                <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="90 999 55 26" maxLength={12}
                  style={{ flex:1, padding:'13px 14px', fontSize:14, background:'var(--surface)', color:'var(--text)', border:'none', outline:'none', fontFamily:'inherit' }} />
              </div>
            </div>

            <div>
              <label style={{ display:'block', fontSize:13, fontWeight:600, color:'var(--text2)', marginBottom:8 }}>{t('admin.login.password')}</label>
              <div style={{ position:'relative' }}>
                <input type={showPass?'text':'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="input"
                  style={{ paddingRight:48 }} onKeyDown={e => e.key==='Enter' && doLogin()} />
                <button type="button" onClick={() => setShowPass(!showPass)} style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--text3)', padding:4 }}>
                  <svg xmlns="http://www.w3.org/2000/svg" style={{ width:18, height:18 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                  </svg>
                </button>
              </div>
            </div>

            {error && (
              <div style={{ background:'rgba(239,68,68,0.08)', border:'1.5px solid rgba(239,68,68,0.2)', color:'#ef4444', fontSize:13, borderRadius:'var(--radius-sm)', padding:'12px 14px' }}>
                ❌ {error}
              </div>
            )}

            <button className="btn-primary" onClick={doLogin} disabled={loading} style={{ width:'100%', padding:15, fontSize:15, borderRadius:'var(--radius-sm)' }}>
              {loading ? t('admin.login.checking') : t('admin.login.submit')}
            </button>
          </div>

          <p style={{ textAlign:'center', marginTop:16 }}>
            <Link to="/" style={{ color:'var(--text3)', fontSize:13, textDecoration:'none' }}>{t('admin.login.back')}</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
