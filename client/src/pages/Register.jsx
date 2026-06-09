import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ThemeToggle from '../components/ThemeToggle';
import { useLanguage } from '../context/LanguageContext';

export default function Register() {
  const navigate = useNavigate();
  const { t, lang, setLang, languages } = useLanguage();
  const [tab, setTab] = useState('register');

  // Register fields
  const [fullname, setFullname] = useState('');
  const [phone, setPhone] = useState('');
  const [carnum, setCarnum] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [terms, setTerms] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [regError, setRegError] = useState('');
  const [success, setSuccess] = useState(false);

  // Login fields
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loading, setLoading] = useState(false);

  function getStrength(val) {
    if (!val) return null;
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    const levels = [
      { w:'25%', color:'#ef4444', label: t('reg.password_strength.very_weak') },
      { w:'50%', color:'#f97316', label: t('reg.password_strength.weak') },
      { w:'75%', color:'#eab308', label: t('reg.password_strength.medium') },
      { w:'100%', color:'#22c55e', label: t('reg.password_strength.strong') },
    ];
    return levels[score - 1] || levels[0];
  }

  function formatPhone(val) {
    let v = val.replace(/\D/g, '');
    if (v.length > 9) v = v.slice(0, 9);
    let result = '';
    if (v.length > 0) result = v.slice(0, 2);
    if (v.length > 2) result += ' ' + v.slice(2, 5);
    if (v.length > 5) result += ' ' + v.slice(5, 7);
    if (v.length > 7) result += ' ' + v.slice(7, 9);
    return result;
  }

  async function handleRegister() {
    if (!fullname.trim()) return setRegError(t('reg.error.name'));
    if (phone.replace(/\s/g,'').length < 9) return setRegError(t('reg.error.phone'));
    if (!carnum.trim()) return setRegError(t('reg.error.car'));
    if (password.length < 8) return setRegError(t('reg.error.password'));
    if (password !== confirm) return setRegError(t('reg.error.confirm'));
    if (!terms) return setRegError(t('reg.error.terms'));
    setLoading(true); setRegError('');
    try {
      const res = await fetch('/api/auth/register', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ name:fullname.trim(), phone:'+998'+phone.replace(/\s/g,''), carNumber:carnum.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) { setRegError(data.error); return; }
      sessionStorage.setItem('gazqueue_user', JSON.stringify(data.user));
      setSuccess(true);
    } catch { setRegError('Server bilan boglanishda xatolik'); }
    finally { setLoading(false); }
  }

  async function handleLogin() {
    if (loginPhone.replace(/\s/g,'').length < 9) return setLoginError(t('reg.error.phone'));
    if (!loginPass) return setLoginError(t('reg.error.password'));
    setLoading(true); setLoginError('');
    const phone = '+998'+loginPhone.replace(/\s/g,'');
    try {
      // Try admin login first
      const adminRes = await fetch('/api/auth/admin-login', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ phone, password:loginPass }),
      });
      if (adminRes.ok) {
        const data = await adminRes.json();
        sessionStorage.setItem('admin_token', data.token);
        navigate('/admin');
        return;
      }

      // Try station login
      const stRes = await fetch('/api/auth/station-login', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ phone, password:loginPass }),
      });
      if (stRes.ok) {
        const data = await stRes.json();
        sessionStorage.setItem('station_token', data.token);
        sessionStorage.setItem('station_id', data.stationId);
        sessionStorage.setItem('station_name', data.stationName);
        navigate('/station-admin');
        return;
      }

      // Try regular user login
      const res = await fetch('/api/auth/login', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ phone, password:loginPass }),
      });
      const data = await res.json();
      if (!res.ok) { setLoginError(t('reg.login_error')); return; }
      sessionStorage.setItem('gazqueue_user', JSON.stringify(data.user));
      navigate('/');
    } catch { setLoginError(t('reg.login_network_error')); }
    finally { setLoading(false); }
  }

  const strength = getStrength(password);

  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', background:'var(--bg)' }}>
      {/* Header */}
      {/* Top bar */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', maxWidth:896, margin:'0 auto', padding:'16px 20px', width:'100%' }}>
        <Link to="/" style={{ display:'flex', alignItems:'center', gap:10, textDecoration:'none' }}>
          <div style={{ width:34, height:34, borderRadius:10, background:'var(--grad)',
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:16,
            boxShadow:'0 4px 14px var(--accent-glow)', flexShrink:0 }}>⛽</div>
          <span style={{ fontWeight:800, fontSize:17, color:'var(--text)', letterSpacing:'-0.5px' }}>{t('app.name')}</span>
        </Link>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          {/* Language switcher */}
          <div style={{ position:'relative' }}>
            <button onClick={() => setLang(lang === 'uz' ? 'ru' : lang === 'ru' ? 'en' : 'uz')}
              className="theme-toggle"
              style={{ fontSize:13, fontWeight:700, width:'auto', padding:'0 8px', gap:4, cursor:'pointer' }}
              title={languages[lang]?.label}
            >
              {languages[lang]?.flag} {languages[lang]?.label}
            </button>
          </div>
          <ThemeToggle />
          <Link to="/" style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 12px', borderRadius:8,
            border:'1px solid var(--border)', background:'var(--surface2)', color:'var(--text)', fontSize:12, fontWeight:600, textDecoration:'none' }}>
            ← {t('header.back')}
          </Link>
        </div>
      </div>
      <header style={{ paddingTop:24, paddingBottom:40, textAlign:'center' }}>
        <h1 style={{ fontSize:'clamp(24px,5vw,36px)', fontWeight:800, color:'var(--text)', margin:'0 0 8px' }}>{t('reg.title')}</h1>
        <p style={{ color:'var(--text2)', fontSize:15, margin:0 }}>{t('reg.subtitle')}</p>
      </header>

      <main style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', padding:'0 16px 40px', marginTop:-24 }}>
        <div style={{ width:'100%', maxWidth:448 }}>
          <div style={{ background:'var(--surface)', borderRadius:16, boxShadow:'var(--shadow)', overflow:'hidden', border:'1px solid var(--border)' }}>

            {/* Tabs */}
            <div style={{ display:'flex', padding:'6px', background:'var(--surface2)', margin:'24px 24px 0', borderRadius:12, gap:4 }}>
              {['register','login'].map(tabId => (
                <button key={tabId} onClick={() => setTab(tabId)}
                  style={{ flex:1, padding:'10px', borderRadius:8, fontSize:14, fontWeight:600, border:'none', cursor:'pointer',
                    background: tab===tabId ? 'var(--surface)' : 'transparent',
                    color: tab===tabId ? 'var(--accent)' : 'var(--text3)',
                    boxShadow: tab===tabId ? 'var(--shadow-sm)' : 'none',
                    transition:'all 0.2s' }}>
                  {tabId === 'register' ? t('reg.tab.register') : t('reg.tab.login')}
                </button>
              ))}
            </div>

            {/* Register form */}
            {tab === 'register' && (
              <div className="fade-in" style={{ padding:'20px 24px 24px', display:'flex', flexDirection:'column', gap:16 }}>
                {/* Fullname */}
                <div>
                  <label className="reg-card-label">{t('reg.fullname')} <span style={{ color:'#ef4444' }}>*</span></label>
                  <input value={fullname} onChange={e => setFullname(e.target.value)} type="text" placeholder="Alisher Yusupov" className="reg-input" />
                </div>

                {/* Phone */}
                <div>
                  <label className="reg-card-label">{t('reg.phone')} <span style={{ color:'#ef4444' }}>*</span></label>
                  <div className="reg-phone-wrap">
                    <div className="reg-phone-prefix">🇺🇿 +998</div>
                    <input value={phone} onChange={e => setPhone(formatPhone(e.target.value))} type="tel" placeholder="90 123 45 67" maxLength={12} className="reg-phone-input" />
                  </div>
                </div>

                {/* Car number */}
                <div>
                  <label className="reg-card-label">{t('reg.carnumber')} <span style={{ color:'#ef4444' }}>*</span></label>
                  <input value={carnum} onChange={e => setCarnum(e.target.value.toUpperCase())} type="text" placeholder="01 A 123 BC" className="reg-input" style={{ textTransform:'uppercase', letterSpacing:'2px' }} />
                  <p style={{ fontSize:12, color:'var(--text3)', marginTop:4, marginLeft:4 }}>{t('reg.car_example')}</p>
                </div>

                {/* Password */}
                <div>
                  <label className="reg-card-label">{t('reg.password')} <span style={{ color:'#ef4444' }}>*</span></label>
                  <div style={{ position:'relative' }}>
                    <input value={password} onChange={e => setPassword(e.target.value)} type={showPass?'text':'password'} placeholder={t('reg.password_hint')} className="reg-input" style={{ paddingRight:44 }} />
                    <button type="button" onClick={() => setShowPass(!showPass)} style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--text3)', padding:4 }}>
                      <svg xmlns="http://www.w3.org/2000/svg" style={{ width:18, height:18 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                      </svg>
                    </button>
                  </div>
                  {strength && (
                    <>
                      <div style={{ marginTop:8, height:6, background:'var(--surface2)', borderRadius:99, overflow:'hidden' }}>
                        <div style={{ height:'100%', borderRadius:99, width:strength.w, background:strength.color, transition:'width 0.3s, background 0.3s' }}></div>
                      </div>
                      <p style={{ fontSize:12, marginTop:4, marginLeft:4, color:strength.color }}>{strength.label}</p>
                    </>
                  )}
                </div>

                {/* Confirm password */}
                <div>
                  <label className="reg-card-label">{t('reg.confirm')} <span style={{ color:'#ef4444' }}>*</span></label>
                  <div style={{ position:'relative' }}>
                    <input value={confirm} onChange={e => setConfirm(e.target.value)} type={showConfirm?'text':'password'} placeholder={t('reg.confirm_hint')}
                      className="reg-input" style={{ paddingRight:44, borderColor: confirm && confirm!==password ? '#ef4444' : undefined }} />
                    <button type="button" onClick={() => setShowConfirm(!showConfirm)} style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--text3)', padding:4 }}>
                      <svg xmlns="http://www.w3.org/2000/svg" style={{ width:18, height:18 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Terms */}
                <label style={{ display:'flex', alignItems:'flex-start', gap:12, cursor:'pointer' }}>
                  <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} style={{ marginTop:2, width:16, height:16, accentColor:'var(--accent)', cursor:'pointer', flexShrink:0 }} />
                  <span style={{ fontSize:13, color:'var(--text2)', lineHeight:1.6 }}>
                    {t('reg.terms_agree')} <span style={{ color:'var(--accent)', fontWeight:500 }}>{t('reg.terms1')}</span> va <span style={{ color:'var(--accent)', fontWeight:500 }}>{t('reg.terms2')}</span>
                  </span>
                </label>

                {regError && (
                  <div style={{ background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.25)', color:'#ef4444', fontSize:13, borderRadius:12, padding:'12px 14px', display:'flex', alignItems:'center', gap:8 }}>
                    <svg xmlns="http://www.w3.org/2000/svg" style={{ width:16, height:16, flexShrink:0 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
                    </svg>
                    {regError}
                  </div>
                )}

                <button onClick={handleRegister} disabled={loading} className="btn-primary"
                  style={{ padding:'16px', borderRadius:12, fontSize:15, width:'100%', opacity: loading ? 0.7 : 1 }}>
                  {loading ? t('queue.loading') : t('reg.submit')}
                </button>
              </div>
            )}

            {/* Login form */}
            {tab === 'login' && (
              <div className="fade-in" style={{ padding:'20px 24px 24px', display:'flex', flexDirection:'column', gap:16 }}>
                <div>
                  <label className="reg-card-label">{t('reg.login_phone')}</label>
                  <div className="reg-phone-wrap">
                    <div className="reg-phone-prefix">🇺🇿 +998</div>
                    <input value={loginPhone} onChange={e => setLoginPhone(formatPhone(e.target.value))} type="tel" placeholder="90 123 45 67" maxLength={12} className="reg-phone-input" />
                  </div>
                </div>

                <div>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
                    <label style={{ fontSize:13, fontWeight:600, color:'var(--text2)' }}>{t('reg.login_password')}</label>
                    <span style={{ fontSize:12, color:'var(--accent)', fontWeight:500 }}>{t('reg.login_forgot')}</span>
                  </div>
                  <div style={{ position:'relative' }}>
                    <input value={loginPass} onChange={e => setLoginPass(e.target.value)} type={showLoginPass?'text':'password'} placeholder={t('reg.login_password')}
                      onKeyDown={e => e.key==='Enter' && handleLogin()}
                      className="reg-input" style={{ paddingRight:44 }} />
                    <button type="button" onClick={() => setShowLoginPass(!showLoginPass)} style={{ position:'absolute', right:14, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--text3)', padding:4 }}>
                      <svg xmlns="http://www.w3.org/2000/svg" style={{ width:18, height:18 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                      </svg>
                    </button>
                  </div>
                </div>

                {loginError && (
                  <div style={{ background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.25)', color:'#ef4444', fontSize:13, borderRadius:12, padding:'12px 14px' }}>
                    ❌ {loginError}
                  </div>
                )}

                <button onClick={handleLogin} disabled={loading} className="btn-primary"
                  style={{ padding:'16px', borderRadius:12, fontSize:15, width:'100%', opacity: loading ? 0.7 : 1 }}>
                  {loading ? t('reg.login_checking') : t('reg.login_submit')}
                </button>
              </div>
            )}
          </div>

          {/* Info banner */}
          <div className="reg-info-banner">
            <div style={{ width:32, height:32, borderRadius:8, background:'var(--grad)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <svg xmlns="http://www.w3.org/2000/svg" style={{ width:16, height:16, color:'#fff' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
            </div>
            <div>
              <p style={{ fontSize:13, fontWeight:600, color:'var(--text)', margin:'0 0 4px' }}>{t('reg.info_title')}</p>
              <p style={{ fontSize:12, color:'var(--text3)', margin:0, lineHeight:1.6 }}>{t('reg.info_desc')}</p>
            </div>
          </div>
        </div>
      </main>

      {/* Success modal */}
      {success && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', display:'flex', alignItems:'center', justifyContent:'center', padding:16, zIndex:50 }}>
          <div className="fade-in" style={{ background:'var(--surface)', borderRadius:16, boxShadow:'var(--shadow)', padding:'32px 24px', maxWidth:384, width:'100%', textAlign:'center', border:'1px solid var(--border)' }}>
            <div style={{ width:64, height:64, borderRadius:'50%', background:'var(--grad)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px' }}>
              <svg xmlns="http://www.w3.org/2000/svg" style={{ width:32, height:32, color:'#fff' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7"/>
              </svg>
            </div>
            <h2 style={{ fontSize:20, fontWeight:800, color:'var(--text)', margin:'0 0 8px' }}>{t('reg.success_title')}</h2>
            <p style={{ color:'var(--text3)', fontSize:14, margin:'0 0 24px' }}>{t('reg.success_desc')}</p>
            <Link to="/" className="btn-primary" style={{ display:'block', width:'100%', padding:'14px', borderRadius:12, fontSize:14, textDecoration:'none', textAlign:'center' }}>
              {t('reg.success_btn')}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
