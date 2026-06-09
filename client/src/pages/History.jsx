import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import { useLanguage } from '../context/LanguageContext';

export default function History() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const token = sessionStorage.getItem('admin_token');
    if (!token) navigate('/admin-login');
    loadHistory();
  }, []);

  function loadHistory() {
    setHistory(JSON.parse(localStorage.getItem('refuel_history') || '[]'));
  }

  function isToday(iso) { return new Date(iso).toDateString() === new Date().toDateString(); }
  function isThisWeek(iso) { return new Date(iso) >= new Date(Date.now() - 7*86400000); }

  function clearHistory() {                if (!confirm(t('history.confirm_clear'))) return;
    localStorage.removeItem('refuel_history');
    loadHistory();
  }

  const filtered = history.filter(r => {
    if (filter === 'today' && !isToday(r.time)) return false;
    if (filter === 'week' && !isThisWeek(r.time)) return false;
    if (search && !r.name.toLowerCase().includes(search.toLowerCase()) && !r.carNumber.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const todayCount = history.filter(r => isToday(r.time)).length;
  const topAmount = (() => {
    if (!history.length) return '—';
    const counts = {};
    history.forEach(r => { counts[r.gasAmount] = (counts[r.gasAmount]||0)+1; });
    const top = Object.entries(counts).sort((a,b) => b[1]-a[1])[0];
    return top ? top[0].split('(')[0].trim() : '—';
  })();

  return (
    <div style={{ paddingBottom:32 }}>
      <AppHeader
        title={t('history.title')}
        backTo="/admin"
        maxWidth="900px"
        rightContent={
          <button onClick={clearHistory} style={{ color:'rgba(255,255,255,0.8)', fontSize:12, fontWeight:600, background:'rgba(255,255,255,0.15)', border:'none', padding:'7px 12px', borderRadius:9, cursor:'pointer' }}>
            {t('history.clear')}
          </button>
        }
      />

      <div style={{ maxWidth:900, margin:'0 auto', padding:'20px 16px', display:'flex', flexDirection:'column', gap:16 }}>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
          {[
            { val:todayCount, key:'history.stats.today', color:'var(--accent)' },
            { val:history.length, key:'history.stats.total', color:'var(--accent2)' },
            { val:topAmount, key:'history.stats.top', color:'#f97316', small:true },
          ].map((s,i) => (
            <div key={i} className="card" style={{ padding:18, textAlign:'center' }}>
              <p style={{ fontSize:s.small?20:32, fontWeight:800, color:s.color, margin:'0 0 4px', lineHeight:1 }}>{s.val}</p>
              <p style={{ color:'var(--text3)', fontSize:12, fontWeight:600, margin:0 }}>{t(s.key)}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="card" style={{ padding:'16px 20px' }}>
          <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
            <span style={{ fontSize:13, fontWeight:600, color:'var(--text2)' }}>{t('history.filter')}</span>
            {[['all','history.filter.all'],['today','history.filter.today'],['week','history.filter.week']].map(([v,k]) => (
              <button key={v} onClick={() => setFilter(v)}
                style={{ padding:'7px 14px', borderRadius:9, border:'1.5px solid var(--border)', background: filter===v?'var(--accent-bg)':'var(--surface2)', fontSize:12, fontWeight:600, color: filter===v?'var(--accent)':'var(--text2)', cursor:'pointer', transition:'all 0.15s' }}>
                {t(k)}
              </button>
            ))}
            <div style={{ flex:1 }}></div>
            <input value={search} onChange={e => setSearch(e.target.value)} type="text" placeholder={t('history.search')}
              style={{ border:'1.5px solid var(--border)', borderRadius:9, padding:'7px 12px', fontSize:13, fontFamily:'inherit', outline:'none', color:'var(--text)', background:'var(--surface2)', width:200 }}
              onFocus={e => e.target.style.borderColor='var(--accent)'} onBlur={e => e.target.style.borderColor='var(--border)'} />
          </div>
        </div>

        {/* Table */}
        <div className="card" style={{ overflow:'hidden' }}>
          <div style={{ overflowX:'auto' }}>
            {filtered.length === 0 ? (
              <div style={{ padding:'48px 20px', textAlign:'center' }}>
                <div style={{ fontSize:48, marginBottom:12 }}>📋</div>
                <p style={{ fontWeight:700, color:'var(--text)', margin:'0 0 6px' }}>{t('history.empty.title')}</p>
                <p style={{ color:'var(--text3)', fontSize:13, margin:0 }}>{t('history.empty.desc')}</p>
              </div>
            ) : (
              <table style={{ width:'100%', borderCollapse:'collapse', fontFamily:'inherit' }}>
                <thead>
                  <tr style={{ background:'var(--surface2)' }}>
                    {['history.table.number','history.table.name','history.table.car','history.table.gas','history.table.section','history.table.time'].map(h => (
                      <th key={h} style={{ padding:'11px 14px', textAlign:'left', fontSize:11, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.5px', whiteSpace:'nowrap' }}>{t(h)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r,i) => {
                    const t = new Date(r.time);
                    const today = isToday(r.time);
                    const dateStr = today ? t('history.today') : t.toLocaleDateString('uz-UZ', { day:'2-digit', month:'2-digit', year:'2-digit' });
                    const timeStr = t.toLocaleTimeString('uz-UZ', { hour:'2-digit', minute:'2-digit' });
                    return (
                      <tr key={i} style={{ borderBottom:'1px solid var(--border)', background: today?'rgba(79,110,247,0.03)':'' }}>
                        <td style={{ padding:'11px 14px', fontSize:13, color:'var(--text3)', fontWeight:500 }}>{filtered.length-i}</td>
                        <td style={{ padding:'11px 14px', fontSize:13, fontWeight:600, color:'var(--text)' }}>{r.name}</td>
                        <td style={{ padding:'11px 14px', fontSize:13, fontWeight:700, color:'var(--text2)' }}>🚗 {r.carNumber}</td>
                        <td style={{ padding:'11px 14px', fontSize:12, color:'#f97316', fontWeight:600 }}>⛽ {r.gasAmount}</td>
                        <td style={{ padding:'11px 14px', fontSize:13, color:'var(--text3)' }}>{r.section||'—'}</td>
                        <td style={{ padding:'11px 14px', fontSize:12 }}>
                          <span style={{ color: today?'var(--accent)':'var(--text3)', fontWeight: today?700:400 }}>{dateStr}</span>
                          <span style={{ color:'var(--text3)' }}> · {timeStr}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
