import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import { useLanguage } from '../context/LanguageContext';

export default function StationAdmin() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const token = sessionStorage.getItem('station_token');
  const stationId = sessionStorage.getItem('station_id');
  const stationName = sessionStorage.getItem('station_name');
  const headers = { 'Content-Type':'application/json', 'x-station-token': token };

  const [queue, setQueue] = useState([]);
  const [sections, setSections] = useState({});
  const [reviews, setReviews] = useState([]);
  const [gasAvailable, setGasAvailable] = useState(true);
  const [gasMessage, setGasMessage] = useState('');
  const [gasEta, setGasEta] = useState('');
  const [gasSaved, setGasSaved] = useState(false);
  const [sectionCount, setSectionCount] = useState(3);
  const [servedCount, setServedCount] = useState(0);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!token || !stationId) { navigate('/station-login'); return; }
    loadAll();
    loadGasStatus();
    const t = setInterval(loadAll, 3000);
    return () => clearInterval(t);
  }, []);

  async function loadAll() {
    await Promise.all([loadQueue(), loadSections(), loadReviews()]);
    loadHistory();
  }

  async function loadQueue() {
    try {
      const q = await fetch(`/api/station/queue?stationId=${stationId}`).then(r => r.json());
      setQueue(q);
    } catch {}
  }

  async function loadSections() {
    try {
      const s = await fetch('/api/station/admin/sections', { headers }).then(r => r.json());
      setSections(s);
    } catch {}
  }

  async function loadReviews() {
    try {
      const r = await fetch('/api/station/admin/reviews', { headers }).then(r => r.json());
      setReviews(r);
    } catch {}
  }

  async function loadGasStatus() {
    try {
      const s = await fetch(`/api/station/gas-status?stationId=${stationId}`).then(r => r.json());
      setGasAvailable(s.available);
      setGasMessage(s.message || '');
      setGasEta(s.eta || '');
    } catch {}
  }

  function loadHistory() {
    const all = JSON.parse(localStorage.getItem('refuel_history') || '[]');
    setHistory(all.filter(r => r.stationName === stationName));
  }

  async function assignToSection(userId, section) {
    const res = await fetch('/api/station/admin/assign', {
      method:'POST', headers, body: JSON.stringify({ userId, section }),
    });
    if (res.ok) {
      setServedCount(c => c+1);
      await loadQueue();
      await loadSections();
    }
  }

  async function clearSection(key) {
    const user = sections[key];
    await fetch('/api/station/admin/sections', { method:'POST', headers, body: JSON.stringify({ section:key }) });
    if (user) {
      const hist = JSON.parse(localStorage.getItem('refuel_history') || '[]');
      hist.unshift({ name:user.name, carNumber:user.carNumber||'—', gasAmount:user.gasAmount||'—', section:key, stationName, time:new Date().toISOString() });
      if (hist.length > 500) hist.splice(500);
      localStorage.setItem('refuel_history', JSON.stringify(hist));
      loadHistory();
    }
    setSections(prev => { const n={...prev}; delete n[key]; return n; });
  }

  async function clearQueue() {
    if (!confirm(t('station.confirm_clear_queue'))) return;
    await fetch('/api/station/admin/clear', { method:'POST', headers });
    await loadQueue();
  }

  async function saveGasStatus() {
    await fetch('/api/station/admin/gas-status', {
      method:'POST', headers, body: JSON.stringify({ available:gasAvailable, message:gasMessage, eta:gasEta }),
    });
    setGasSaved(true);
    setTimeout(() => setGasSaved(false), 2000);
  }

  function clearHistory() {
    if (!confirm(t('station.history.confirm_clear'))) return;
    const all = JSON.parse(localStorage.getItem('refuel_history') || '[]');
    localStorage.setItem('refuel_history', JSON.stringify(all.filter(r => r.stationName !== stationName)));
    loadHistory();
  }

  function logout() {
    sessionStorage.removeItem('station_token');
    sessionStorage.removeItem('station_id');
    sessionStorage.removeItem('station_name');
    navigate('/station-login');
  }

  const busySections = Object.keys(sections).length;
  const todayCount = history.filter(r => new Date(r.time).toDateString() === new Date().toDateString()).length;
  const reviewAvg = reviews.length ? (reviews.reduce((s,r) => s+r.stars,0)/reviews.length).toFixed(1) : null;
  const recentHistory = history.slice(0,10);

  return (
    <div style={{ paddingBottom:32 }}>
      <AppHeader
        maxWidth="900px"
        rightContent={
          <div style={{ display:'flex', alignItems:'center', gap:8, flex:1, justifyContent:'space-between' }}>
            <div style={{ paddingLeft:12 }}>
              <p style={{ color:'#fff', fontWeight:800, fontSize:15, margin:0, lineHeight:1.2 }}>{stationName||'AZS Admin'}</p>
              <p style={{ color:'rgba(255,255,255,0.65)', fontSize:11, margin:0 }}>{t('station.panel')}</p>
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <span style={{ background:'rgba(255,255,255,0.2)', color:'#fff', fontSize:11, fontWeight:700, padding:'5px 10px', borderRadius:8 }}>AZS ADMIN</span>
              <button onClick={logout} style={{ color:'rgba(255,255,255,0.85)', fontSize:12, fontWeight:600, background:'rgba(255,255,255,0.15)', border:'none', padding:'7px 12px', borderRadius:9, cursor:'pointer' }}>{t('station.logout')}</button>
            </div>
          </div>
        }
      />

      <div style={{ maxWidth:900, margin:'0 auto', padding:'20px 16px', display:'flex', flexDirection:'column', gap:16 }}>

        {/* Stats */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:12 }}>
          {[
            { val:queue.length, key:'station.stats.queue', color:'var(--accent)' },
            { val:servedCount, key:'station.stats.served', color:'var(--accent2)' },
            { val:busySections, key:'station.stats.busy', color:'#f97316' },
            { val:todayCount, key:'station.stats.today', color:'#8b5cf6' },
          ].map((s,i) => (
            <div key={i} className="card" style={{ padding:18, textAlign:'center' }}>
              <p style={{ fontSize:36, fontWeight:800, color:s.color, margin:'0 0 4px', lineHeight:1 }}>{s.val}</p>
              <p style={{ color:'var(--text3)', fontSize:12, fontWeight:600, margin:0 }}>{t(s.key)}</p>
            </div>
          ))}
        </div>

        {/* Gas status */}
        <div className="card" style={{ padding:20 }}>
          <p style={{ fontSize:14, fontWeight:700, color:'var(--text)', margin:'0 0 14px' }}>{t('station.gas.title')}</p>
          <div style={{ display:'flex', gap:8, marginBottom:14 }}>
            {[true, false].map(val => (
              <button key={String(val)} onClick={() => setGasAvailable(val)}
                style={{ flex:1, padding:12, borderRadius:10, border:`2px solid ${gasAvailable===val ? (val?'#22c55e':'#ef4444') : 'var(--border)'}`, background: gasAvailable===val ? (val?'rgba(34,197,94,0.12)':'rgba(239,68,68,0.08)') : 'var(--surface2)', color: gasAvailable===val ? (val?'#15803d':'#dc2626') : 'var(--text)', fontWeight:700, fontSize:13, cursor:'pointer', transition:'all 0.15s' }}>
                {val ? t('station.gas.yes') : t('station.gas.no')}
              </button>
            ))}
          </div>
          <input value={gasMessage} onChange={e => setGasMessage(e.target.value)} type="text" placeholder={t('station.gas.message_placeholder')}
            style={{ width:'100%', border:'1.5px solid var(--border)', borderRadius:10, padding:'11px 14px', fontSize:13, fontFamily:'inherit', outline:'none', boxSizing:'border-box', marginBottom:8, color:'var(--text)', background:'var(--surface2)' }}
            onFocus={e => e.target.style.borderColor='var(--accent)'} onBlur={e => e.target.style.borderColor='var(--border)'} />
          <input value={gasEta} onChange={e => setGasEta(e.target.value)} type="text" placeholder={t('station.gas.eta_placeholder')}
            style={{ width:'100%', border:'1.5px solid var(--border)', borderRadius:10, padding:'11px 14px', fontSize:13, fontFamily:'inherit', outline:'none', boxSizing:'border-box', marginBottom:12, color:'var(--text)', background:'var(--surface2)' }}
            onFocus={e => e.target.style.borderColor='var(--accent)'} onBlur={e => e.target.style.borderColor='var(--border)'} />
          <button className="btn-primary" onClick={saveGasStatus} style={{ width:'100%', padding:12, fontSize:14, borderRadius:10 }}>{t('station.gas.save')}</button>
          {gasSaved && <p style={{ textAlign:'center', fontSize:12, color:'var(--accent2)', margin:'8px 0 0', fontWeight:600 }}>{t('station.gas.saved')}</p>}
        </div>

        {/* Sections */}
        <div className="card" style={{ padding:20 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>              <p style={{ fontSize:14, fontWeight:700, color:'var(--text)', margin:0 }}>{t('station.sections')}</p>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <span style={{ fontSize:12, color:'var(--text3)' }}>{t('station.sections.count')}</span>
              <select value={sectionCount} onChange={e => setSectionCount(Number(e.target.value))}
                style={{ border:'1.5px solid var(--border)', borderRadius:8, padding:'4px 8px', fontSize:13, fontWeight:600, color:'var(--text)', background:'var(--surface2)', outline:'none', cursor:'pointer' }}>
                {[2,3,4,5,6].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))', gap:10 }}>
            {Array.from({length:sectionCount},(_,i) => {
              const key = `Sektsiya ${i+1}`;
              const user = sections[key];
              return (
                <div key={key} className={`section-card ${user?'occupied':''}`}>
                  <div style={{ width:40, height:40, borderRadius:10, background: user?'var(--grad)':'var(--surface2)', color: user?'#fff':'var(--text3)', fontWeight:800, fontSize:15, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, border: user?'none':'1.5px solid var(--border)' }}>{i+1}</div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <p style={{ margin:0, fontSize:12, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.5px' }}>{key}</p>
                    {user ? (
                      <>
                        <p style={{ margin:'2px 0 0', fontWeight:700, fontSize:14, color:'var(--text)' }}>{user.name}</p>
                        <p style={{ margin:'1px 0 0', fontSize:12, color:'var(--text3)' }}>🚗 {user.carNumber||'—'}</p>
                      </>
                    ) : (
                      <p style={{ margin:'2px 0 0', fontSize:13, color:'var(--text3)' }}>{t('station.sections.empty')}</p>
                    )}
                  </div>
                  {user && (
                    <button onClick={() => clearSection(key)} style={{ fontSize:11, fontWeight:700, padding:'5px 10px', borderRadius:8, border:'1.5px solid rgba(239,68,68,0.3)', background:'rgba(239,68,68,0.08)', color:'#ef4444', cursor:'pointer' }}>{t('station.sections.done')}</button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Queue list */}
        <div className="card" style={{ padding:20 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>
            <p style={{ fontSize:14, fontWeight:700, color:'var(--text)', margin:0 }}>{t('station.queue')}</p>
            <div style={{ display:'flex', gap:8 }}>
              <span style={{ fontSize:12, fontWeight:700, background:'var(--accent-bg)', color:'var(--accent)', padding:'4px 10px', borderRadius:20 }}>{queue.length} {t('stations.queue')}</span>
              <button className="btn-danger" onClick={clearQueue} style={{ padding:'6px 12px', fontSize:12, borderRadius:8 }}>{t('station.queue.clear')}</button>
            </div>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {queue.length === 0 ? (
              <p style={{ textAlign:'center', color:'var(--text3)', fontSize:14, padding:'16px 0' }}>{t('station.queue.empty')}</p>
            ) : queue.map((u,i) => (
              <div key={u.id} className={`queue-item ${i===0?'first':''}`} style={{ flexWrap:'wrap', gap:8 }}>
                <span style={{ width:28, height:28, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, flexShrink:0, background: i===0?'var(--accent2)':'var(--surface)', color: i===0?'#fff':'var(--text2)', border:`1.5px solid ${i===0?'transparent':'var(--border)'}` }}>{i+1}</span>
                <div style={{ flex:1, minWidth:120 }}>
                  <p style={{ margin:0, fontWeight:600, fontSize:14, color:'var(--text)' }}>{u.name}</p>
                  <p style={{ margin:'2px 0 0', fontSize:12, color:'var(--text3)' }}>🚗 {u.carNumber||'—'} · {new Date(u.joinedAt).toLocaleTimeString('uz-UZ',{hour:'2-digit',minute:'2-digit'})}{u.gasAmount?` · ⛽ ${u.gasAmount}`:''}</p>
                </div>
                <div style={{ display:'flex', gap:6, flexWrap:'wrap', alignItems:'center' }}>
                  {Array.from({length:sectionCount},(_,s) => {
                    const key = `Sektsiya ${s+1}`;
                    const occupied = !!sections[key];
                    return (
                      <button key={key} className="assign-btn" disabled={occupied} onClick={() => assignToSection(u.id, key)}
                        style={{ opacity: occupied?0.4:1, cursor: occupied?'not-allowed':'pointer' }}>
                        {occupied ? `S${s+1} ✗` : `→ S${s+1}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* History */}
        <div className="card" style={{ padding:20 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16, flexWrap:'wrap', gap:8 }}>
            <div>
              <p style={{ fontSize:14, fontWeight:700, color:'var(--text)', margin:0 }}>{t('station.history')}</p>
              <p style={{ fontSize:12, color:'var(--text3)', margin:'4px 0 0' }}>{t('station.history.browser')}</p>
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={clearHistory} style={{ fontSize:12, fontWeight:600, padding:'6px 12px', borderRadius:8, border:'1.5px solid rgba(239,68,68,0.3)', background:'rgba(239,68,68,0.06)', color:'#ef4444', cursor:'pointer' }}>{t('station.history.clear')}</button>
            </div>
          </div>
          <div style={{ overflowX:'auto', borderRadius:10, border:'1px solid var(--border)' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontFamily:'inherit' }}>
              <thead>
                <tr style={{ background:'var(--surface2)' }}>
                  {['#','history.table.name','history.table.car','history.table.gas','history.table.time'].map(h => (                      <th key={h} style={{ padding:'10px 12px', textAlign:'left', fontSize:11, fontWeight:700, color:'var(--text3)', textTransform:'uppercase' }}>{h.startsWith('history') ? t(h) : h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentHistory.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign:'center', color:'var(--text3)', padding:24, fontSize:13 }}>{t('station.history.empty')}</td></tr>
                ) : recentHistory.map((r,i) => {
                  const t = new Date(r.time);
                  const isToday = t.toDateString() === new Date().toDateString();
                  return (
                    <tr key={i} style={{ borderBottom:'1px solid var(--border)', background: isToday?'rgba(79,110,247,0.03)':'' }}>
                      <td style={{ padding:'10px 12px', fontSize:13, color:'var(--text3)' }}>{recentHistory.length-i}</td>
                      <td style={{ padding:'10px 12px', fontSize:13, fontWeight:600, color:'var(--text)' }}>{r.name}</td>
                      <td style={{ padding:'10px 12px', fontSize:13, fontWeight:700, color:'var(--text2)' }}>🚗 {r.carNumber}</td>
                      <td style={{ padding:'10px 12px', fontSize:12, color:'#f97316', fontWeight:600 }}>⛽ {r.gasAmount}</td>
                      <td style={{ padding:'10px 12px', fontSize:12, color:'var(--text3)' }}>
                        {isToday ? <span style={{ color:'var(--accent)', fontWeight:700 }}>{t('history.today')}</span> : t.toLocaleDateString('uz-UZ',{day:'2-digit',month:'2-digit'})} · {t.toLocaleTimeString('uz-UZ',{hour:'2-digit',minute:'2-digit'})}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Reviews */}
        <div className="card" style={{ padding:20 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14 }}>              <p style={{ fontSize:14, fontWeight:700, color:'var(--text)', margin:0 }}>{t('station.reviews')}</p>
            {reviewAvg && <span style={{ fontSize:12, fontWeight:700, background:'rgba(251,191,36,0.15)', color:'#d97706', padding:'4px 10px', borderRadius:20 }}>⭐ {reviewAvg} {t('station.reviews.avg')} ({reviews.length} {t('station.reviews.ta')})</span>}
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {reviews.length === 0 ? (
              <p style={{ textAlign:'center', color:'var(--text3)', fontSize:14, padding:'16px 0' }}>{t('station.reviews.empty')}</p>
            ) : [...reviews].reverse().map((r,i) => (
              <div key={i} className="queue-item">
                <div style={{ fontSize:22, flexShrink:0 }}>{'⭐'.repeat(r.stars)}{'☆'.repeat(5-r.stars)}</div>
                <div style={{ flex:1, minWidth:0 }}>
                  {r.comment && <p style={{ margin:0, fontSize:13, color:'var(--text)' }}>"{r.comment}"</p>}
                  <p style={{ margin: r.comment?'3px 0 0':'0', fontSize:11, color:'var(--text3)' }}>{r.section||''} · {new Date(r.time).toLocaleTimeString('uz-UZ',{hour:'2-digit',minute:'2-digit'})}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
