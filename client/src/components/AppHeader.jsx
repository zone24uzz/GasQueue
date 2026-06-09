import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import { useLanguage } from '../context/LanguageContext';

export default function AppHeader({ rightContent, maxWidth = '1200px' }) {
  const { lang, setLang, t, languages } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <header className="app-header" style={{ height:64, display:'flex', alignItems:'center' }}>
      <div style={{ maxWidth, margin:'0 auto', width:'100%', padding:'0 20px',
        display:'flex', alignItems:'center', justifyContent:'space-between', gap:16 }}>
        {/* Logo */}
        <Link to="/" style={{ display:'flex', alignItems:'center', gap:10, textDecoration:'none' }}>
          <div style={{ width:34, height:34, borderRadius:10, background:'var(--grad)',
            display:'flex', alignItems:'center', justifyContent:'center', fontSize:16,
            boxShadow:'0 4px 14px var(--accent-glow)', flexShrink:0 }}>⛽</div>
          <span style={{ fontWeight:800, fontSize:17, color:'var(--text)', letterSpacing:'-0.5px' }}>{t('app.name')}</span>
        </Link>

        {/* Right */}
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          {/* Language switcher */}
          {/* Language switcher - full version with dropdown */}
          <div ref={ref} style={{ position:'relative' }}>
            <button onClick={() => setOpen(!open)}
              className="theme-toggle"
              title={languages[lang]?.label}
              style={{ fontSize:13, fontWeight:700, width:'auto', padding:'0 8px', gap:4 }}>
              {languages[lang]?.flag} {languages[lang]?.label}
            </button>
            {open && (
              <div style={{ position:'absolute', top:'100%', right:0, marginTop:4,
                background:'var(--surface)', border:'1px solid var(--border)',
                borderRadius:'var(--radius-sm)', boxShadow:'var(--shadow)',
                overflow:'hidden', minWidth:140, zIndex:999 }}>
                {Object.entries(languages).map(([code, l]) => (
                  <button key={code} onClick={() => { setLang(code); setOpen(false); }}
                    style={{ display:'flex', alignItems:'center', gap:8, width:'100%',
                      padding:'10px 14px', border:'none', background: lang===code ? 'var(--surface3)' : 'transparent',
                      color: lang===code ? 'var(--accent)' : 'var(--text2)',
                      fontSize:13, fontWeight: lang===code ? 700 : 500, cursor:'pointer',
                      fontFamily:'inherit', transition:'all 0.15s',
                      borderBottom:'1px solid var(--border)' }}>
                    <span>{l.flag}</span>
                    <span>{l.label}</span>
                    {lang === code && <span style={{ marginLeft:'auto', fontSize:11 }}>✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
          <ThemeToggle />
          {rightContent}
        </div>
      </div>
    </header>
  );
}
