import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import AppHeader from '../components/AppHeader';
import LeafletMap from '../components/LeafletMap';
import ReviewModal from '../components/ReviewModal';
import { stations, haversine } from '../data/stations';
import { useToast } from '../components/Toast';
import { useLanguage } from '../context/LanguageContext';

const GAS_OPTS = [
  { val:'Yarim balon (~20L)',      icon:'🔋', labelKey:'gas.half',  priceKey:'gas.half_sub', col:'#f97316' },
  { val:"To'liq balon (~40L)",     icon:'⚡', labelKey:'gas.full',  priceKey:'gas.full_sub', col:'#10b981' },
  { val:"Miqdorni ko'rsataman",    icon:'✏️', labelKey:'gas.custom', priceKey:'gas.custom_sub', col:'var(--text3)' },
  { val:'Shoshilinch (ozgina)',     icon:'🚀', labelKey:'gas.urgent', priceKey:'gas.urgent_sub', col:'var(--accent)' },
];



const STAT_LABELS = {
  'Jami stansiyalar': 'stats.total',
  'Ochiq stansiyalar': 'stats.open',
  'Onlayn foydalanuvchilar': 'stats.online',
  'Aktiv navbatlar': 'stats.active',
  "O'rtacha kutish": 'stats.avgwait',
  'Bugun xizmat': 'stats.today',
};

const DEFAULT_STATS = [
  { icon:'⛽', label:'Jami stansiyalar', val:18, color:'#3b82f6' },
  { icon:'🟢', label:'Ochiq stansiyalar', val:10, color:'#10b981' },
  { icon:'👥', label:'Onlayn foydalanuvchilar', val:47, color:'#06b6d4' },
  { icon:'🚗', label:'Aktiv navbatlar', val:null, color:'#f59e0b' },
  { icon:'⏱️', label:"O'rtacha kutish", val:'12 min', color:'#8b5cf6' },
  { icon:'✅', label:'Bugun xizmat', val:247, color:'#ec4899' },
];

export default function Home() {
  const toast = useToast();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [myUser]  = useState(() => JSON.parse(sessionStorage.getItem('gazqueue_user') || 'null'));
  const [queue, setQueue]   = useState([]);
  const [selectedGas, setSelectedGas] = useState(null);
  const [name, setName]     = useState('');
  const [carNumber, setCar] = useState('');
  const [joinErr, setJoinErr] = useState('');
  const [joining, setJoining] = useState(false);
  const [gasStatus, setGasStatus] = useState(null);
  const [reviewReq, setReviewReq] = useState(null);
  const [activeUser, setActiveUser] = useState(myUser);
  const [station, setStation] = useState({
    id:   localStorage.getItem('selected_station_id') || '',
    name: localStorage.getItem('selected_station_name') || '',
  });
  const [liveStats, setLiveStats] = useState(DEFAULT_STATS);
  const [userLoc, setUserLoc]     = useState(null);
  const [nearestDist, setNearestDist] = useState('—');
  const [nearestTime, setNearestTime] = useState('—');
  const queueRef = useRef(null);
  const pollRef  = useRef(null);

  // Geolocation
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(pos => {
      const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setUserLoc(loc); window._userLocation = loc;
      const sorted = [...stations].map(s => ({ ...s, dist: haversine(loc.lat,loc.lng,s.lat,s.lng) })).sort((a,b)=>a.dist-b.dist);
      const n = sorted[0];
      const d = n.dist;
      setNearestDist(d<1?`${Math.round(d*1000)} m`:`${d.toFixed(1)} km`);
      setNearestTime(`~${Math.round(d/40*60)} min`);
    });
  }, []);

  const pollQueue = useCallback(async () => {
    if (!station.id) return;
    try {
      const q = await fetch(`/api/station/queue?stationId=${station.id}`).then(r=>r.json());
      setQueue(q);
      setLiveStats(prev => prev.map(s => s.label === 'Aktiv navbatlar' ? { ...s, val: q.length } : s));
      if (activeUser) {
        const rev = await fetch(`/api/review-check/${activeUser.id}`).then(r=>r.json());
        if (rev) setReviewReq(rev);
      }
    } catch {}
  }, [station.id, activeUser]);

  useEffect(() => {
    if (!station.id) return;
    fetch(`/api/station/gas-status?stationId=${station.id}`).then(r=>r.json()).then(setGasStatus).catch(()=>{});
  }, [station.id]);

  useEffect(() => {
    pollQueue();
    clearInterval(pollRef.current);
    pollRef.current = setInterval(pollQueue, 3000);
    return () => clearInterval(pollRef.current);
  }, [pollQueue]);

  // Live stats counter animation
  useEffect(() => {
    const t = setInterval(() => {
      setLiveStats(prev => prev.map(s => {
        if (s.label === 'Onlayn foydalanuvchilar' && typeof s.val === 'number')
          return { ...s, val: Math.max(30, s.val + (Math.random()>0.5?1:-1)) };
        return s;
      }));
    }, 4000);
    return () => clearInterval(t);
  }, []);

  function selectStation(id, name) {
    localStorage.setItem('selected_station_id', id);
    localStorage.setItem('selected_station_name', name);
    setStation({ id, name });
    setTimeout(() => queueRef.current?.scrollIntoView({ behavior:'smooth' }), 150);
    toast(`${name} tanlandi`, 'success');
  }

  async function handleJoin() {
    if (!station.id) { toast("Avval xaritadan stansiya tanlang", 'error'); return; }
    if (!name.trim()) { toast('Ismingizni kiriting', 'error'); return; }
    if (!carNumber.trim()) { toast('Mashina raqamini kiriting', 'error'); return; }
    if (!selectedGas) { toast('Gaz miqdorini tanlang', 'error'); return; }
    setJoining(true);
    try {
      const res = await fetch('/api/station/join', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ stationId:station.id, name:name.trim(), carNumber:carNumber.trim().toUpperCase(), gasAmount:selectedGas }),
      });
      const data = await res.json();
      if (!res.ok) { toast(data.error, 'error'); return; }
      data.user.stationId = station.id;
      setActiveUser(data.user);
      sessionStorage.setItem('gazqueue_user', JSON.stringify(data.user));
      toast("Navbatga muvaffaqiyatli yozildingiz! 🎉", 'success');
      pollQueue();
    } catch { toast('Xatolik yuz berdi', 'error'); }
    finally { setJoining(false); }
  }

  async function handleLeave() {
    if (!activeUser) return;
    await fetch('/api/station/leave', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ stationId: activeUser.stationId || station.id, id: activeUser.id }),
    });
    setActiveUser(null);
    sessionStorage.removeItem('gazqueue_user');
    toast("Navbatdan chiqdingiz", 'info');
    pollQueue();
  }

  const myPos = activeUser ? queue.findIndex(u => u.id === activeUser.id) : -1;

  return (
    <div style={{ minHeight:'100vh', background:'var(--bg)', position:'relative', zIndex:1, paddingBottom:80 }}>
      {/* Header */}
      <AppHeader
        rightContent={
          <div style={{ display:'flex', alignItems:'center', gap:8 }}>
            {myUser ? (
              <button onClick={() => navigate('/profile')}
                style={{ display:'flex', alignItems:'center', gap:8, background:'var(--surface2)', border:'1px solid var(--border)',
                  borderRadius:'var(--radius-sm)', padding:'7px 14px', cursor:'pointer', color:'var(--text)', fontSize:13, fontWeight:600, fontFamily:'inherit' }}>
                <div style={{ width:24, height:24, borderRadius:'50%', background:'var(--grad)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, color:'#fff', fontWeight:800 }}>
                  {myUser.name?.[0]?.toUpperCase()}
                </div>
                {myUser.name}
              </button>
            ) : (
              <Link to="/register" className="btn-primary" style={{ padding:'8px 18px', fontSize:13 }}>
                Kirish
              </Link>
            )}
          </div>
        }
      />

      {/* Hero Section */}
      <section style={{ padding:'80px 20px 0', position:'relative', overflow:'hidden' }}>
        {/* Glow */}
        <div style={{ position:'absolute', top:'10%', left:'5%', width:500, height:500,
          background:'radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%)', pointerEvents:'none' }} />
        <div style={{ position:'absolute', top:'20%', right:'5%', width:400, height:400,
          background:'radial-gradient(circle, rgba(16,185,129,0.10) 0%, transparent 70%)', pointerEvents:'none' }} />

        <div style={{ maxWidth:1200, margin:'0 auto', display:'grid', gridTemplateColumns:'1fr 1fr', gap:60, alignItems:'center' }}>
          {/* Left */}
          <motion.div initial={{ opacity:0, x:-40 }} animate={{ opacity:1, x:0 }} transition={{ duration:0.6 }}>
            <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.1 }}
              style={{ display:'inline-flex', alignItems:'center', gap:8, background:'rgba(59,130,246,0.1)',
                border:'1px solid rgba(59,130,246,0.25)', borderRadius:99, padding:'6px 16px', marginBottom:24 }}>
              <span className="glow-dot glow-dot-green" />
              <span style={{ fontSize:12, fontWeight:600, color:'var(--accent)' }}>{t('hero.badge')}</span>
            </motion.div>

            <motion.h1 initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.2 }}
              style={{ fontSize:'clamp(36px,5vw,60px)', fontWeight:900, lineHeight:1.1, margin:'0 0 20px', letterSpacing:'-2px' }}>
              {t('hero.title1')}
              <br />
              <span className="gradient-text">{t('hero.title2')}</span>
            </motion.h1>

            <motion.p initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.3 }}
              style={{ fontSize:17, color:'var(--text2)', lineHeight:1.7, margin:'0 0 36px', maxWidth:480 }}>
              {t('hero.desc')}
            </motion.p>

            <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay:0.4 }}
              style={{ display:'flex', gap:14, flexWrap:'wrap', marginBottom:48 }}>
              <button className="btn-primary" onClick={() => queueRef.current?.scrollIntoView({ behavior:'smooth' })}
                style={{ padding:'14px 28px', fontSize:15, gap:10, borderRadius:12 }}>
                {t('hero.btn.queue')}
              </button>
              <button className="btn-secondary" onClick={() => document.getElementById('map-section')?.scrollIntoView({ behavior:'smooth' })}
                style={{ padding:'14px 28px', fontSize:15, borderRadius:12 }}>
                {t('hero.btn.find')}
              </button>
            </motion.div>

            {/* Trust badges */}
            <motion.div initial={{ opacity:0 }} animate={{ opacity:1 }} transition={{ delay:0.5 }}
              style={{ display:'flex', gap:24, flexWrap:'wrap' }}>
              {[
                { icon:'⚡', key:'hero.trust.realtime' },
                { icon:'🔒', key:'hero.trust.secure' },
                { icon:'📱', key:'hero.trust.mobile' },
              ].map(b => (
                <div key={b.key} style={{ display:'flex', alignItems:'center', gap:8, fontSize:13, color:'var(--text3)' }}>
                  <span>{b.icon}</span> {t(b.key)}
                </div>
              ))}
            </motion.div>
          </motion.div>

          {/* Right - Live Stats */}
          <motion.div initial={{ opacity:0, x:40 }} animate={{ opacity:1, x:0 }} transition={{ duration:0.6, delay:0.2 }}>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
              {liveStats.map((s, i) => (
                <motion.div key={i} className="stat-card"
                  initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }} transition={{ delay:0.3+i*0.05 }}
                  style={{ padding:18 }}>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10 }}>
                    <span style={{ fontSize:20 }}>{s.icon}</span>
                    <div className="glow-dot glow-dot-green" />
                  </div>
                  <p style={{ fontSize:28, fontWeight:800, color:'var(--text)', margin:'0 0 4px', lineHeight:1, letterSpacing:'-1px' }}>
                    {s.val ?? <span style={{ fontSize:20 }}>—</span>}
                  </p>
                  <p style={{ fontSize:11, color:'var(--text3)', margin:0, fontWeight:500 }}>{t(STAT_LABELS[s.label] || s.label)}</p>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Map Section */}
      <section id="map-section" style={{ padding:'80px 20px 0' }}>
        <div style={{ maxWidth:1200, margin:'0 auto' }}>
          <motion.div initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }}
            style={{ marginBottom:28 }}>
            <p className="section-label">📍 {t('map.title')}</p>
            <h2 style={{ fontSize:28, fontWeight:800, color:'var(--text)', margin:'0 0 8px' }}>{t('map.title')}</h2>
            <p style={{ fontSize:14, color:'var(--text2)', margin:0 }}>
              {t('map.desc')}
            </p>
          </motion.div>

          <motion.div className="glass" style={{ overflow:'hidden', borderRadius:'var(--radius)' }}
            initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }}>
            {/* Map filters */}
            <div style={{ padding:'14px 20px', borderBottom:'1px solid var(--border)', display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
              <span style={{ fontSize:11, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'1px', marginRight:4 }}>{t('map.filter')}</span>
              {[
                { key:'map.free', color:'#10b981' },
                { key:'map.medium', color:'#f59e0b' },
                { key:'map.busy', color:'#ef4444' },
              ].map(f => (
                <div key={f.label} style={{ display:'flex', alignItems:'center', gap:6, padding:'5px 12px',
                  background:'var(--surface2)', borderRadius:99, border:'1px solid var(--border)', fontSize:12, fontWeight:600, color:'var(--text2)' }}>
                  <span style={{ width:8, height:8, borderRadius:'50%', background:f.color, display:'inline-block' }} />
                  {t(f.key)}
                </div>
              ))}
              <div style={{ marginLeft:'auto', display:'flex', gap:8, fontSize:12, color:'var(--text3)' }}>
                <span>{t('map.nearest_label')} <b style={{ color:'var(--text)' }}>{nearestDist}</b></span>
                <span>·</span>
                <span>{t('map.route_label')} <b style={{ color:'var(--text)' }}>{nearestTime}</b></span>
              </div>
            </div>
            <div style={{ height:420 }}>
              <LeafletMap onSelectStation={selectStation} userLocation={userLoc} />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Station Cards */}
      <section style={{ padding:'80px 20px 0' }}>
        <div style={{ maxWidth:1200, margin:'0 auto' }}>
          <motion.div initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }}
            style={{ marginBottom:28 }}>
            <p className="section-label">⛽ {t('stations.title')}</p>
            <h2 style={{ fontSize:28, fontWeight:800, color:'var(--text)', margin:'0 0 8px' }}>{t('stations.title')}</h2>
          </motion.div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:16 }}>
            {stations.slice(0,6).map((s,i) => {
              const colors = { free:'#10b981', medium:'#f59e0b', busy:'#ef4444' };
              const labels = { free:t('map.free'), medium:t('map.medium'), busy:t('map.busy') };
              const queues = { free: Math.floor(Math.random()*5), medium: Math.floor(Math.random()*10+5), busy: Math.floor(Math.random()*15+10) };
              const c = colors[s.load]; const q = queues[s.load];
              return (
                <motion.div key={s.id} className="glass" style={{ padding:20, cursor:'pointer' }}
                  initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }} transition={{ delay:i*0.06 }}
                  whileHover={{ y:-4 }}
                  onClick={() => { selectStation(s.id, s.name); queueRef.current?.scrollIntoView({ behavior:'smooth' }); }}>
                  {/* Top */}
                  <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:16 }}>
                    <div style={{ width:44, height:44, borderRadius:12, background:'var(--grad-subtle)',
                      border:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22 }}>⛽</div>
                    <span style={{ fontSize:11, fontWeight:700, padding:'4px 10px', borderRadius:99,
                      background:`${c}18`, color:c, border:`1px solid ${c}30` }}>
                      {s.open ? labels[s.load] : t('stations.closed')}
                    </span>
                  </div>
                  <p style={{ fontWeight:700, fontSize:14, color:'var(--text)', margin:'0 0 4px' }}>{s.name}</p>
                  <p style={{ fontSize:12, color:'var(--text3)', margin:'0 0 16px' }}>📍 {s.district} tumani</p>
                  <div style={{ display:'flex', gap:16, fontSize:12, color:'var(--text3)', marginBottom:16 }}>
                    <span>🚗 {q} {t('stations.queue')}</span>
                    <span>⏱ {q*3+2} {t('stations.wait')}</span>
                    <span>{t('stations.rating')} {(3.5+Math.random()*1.5).toFixed(1)}</span>
                  </div>
                  <button className="btn-secondary" style={{ width:'100%', padding:'9px', fontSize:12 }}>
                    {t('stations.join')}
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Queue Section */}
      <section style={{ padding:'80px 20px 0' }} ref={queueRef}>
        <div style={{ maxWidth:640, margin:'0 auto' }}>
          <motion.div initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }}
            style={{ marginBottom:24 }}>
            <p className="section-label">🚗 {t('queue.title')}</p>
            <h2 style={{ fontSize:28, fontWeight:800, color:'var(--text)', margin:'0 0 8px' }}>{t('queue.title')}</h2>
          </motion.div>

          <motion.div className="glass" style={{ padding:28 }}
            initial={{ opacity:0, y:20 }} whileInView={{ opacity:1, y:0 }} viewport={{ once:true }}>

            {/* Station selected */}
            {station.id ? (
              <div style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 16px',
                background:'rgba(59,130,246,0.08)', border:'1px solid rgba(59,130,246,0.2)',
                borderRadius:'var(--radius-sm)', marginBottom:20 }}>
                <span style={{ fontSize:18 }}>⛽</span>
                <div>
                  <p style={{ margin:0, fontSize:11, color:'var(--accent)', fontWeight:600 }}>{t('queue.selected')}</p>
                  <p style={{ margin:0, fontSize:13, fontWeight:700, color:'var(--text)' }}>{station.name}</p>
                </div>
                <button onClick={() => { setStation({id:'',name:''}); localStorage.removeItem('selected_station_id'); localStorage.removeItem('selected_station_name'); }}
                  style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'var(--text3)', fontSize:18 }}>✕</button>
              </div>
            ) : (
              <div style={{ padding:'14px 16px', background:'rgba(245,158,11,0.08)', border:'1px solid rgba(245,158,11,0.2)',
                borderRadius:'var(--radius-sm)', marginBottom:20, textAlign:'center', fontSize:13, color:'#fbbf24', fontWeight:600 }}>
                {t('queue.select_prompt')}
              </div>
            )}

            {/* Gas status */}
            {gasStatus && station.id && (
              <div style={{ padding:'12px 16px', marginBottom:20, borderRadius:'var(--radius-sm)',
                background: gasStatus.available ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
                border: `1px solid ${gasStatus.available ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}` }}>
                <p style={{ margin:0, fontSize:13, fontWeight:700, color: gasStatus.available ? '#34d399' : '#f87171' }}>
                  {gasStatus.available ? t('queue.gas_yes') : t('queue.gas_no')}
                  {!gasStatus.available && gasStatus.eta && ` · ${gasStatus.eta} da keladi`}
                </p>
                {gasStatus.message && <p style={{ margin:'4px 0 0', fontSize:12, color:'var(--text3)' }}>{gasStatus.message}</p>}
              </div>
            )}

            {/* My position banner */}
            <AnimatePresence>
              {activeUser && myPos !== -1 && (
                <motion.div initial={{ opacity:0, y:-10 }} animate={{ opacity:1, y:0 }} exit={{ opacity:0 }}
                  style={{ padding:'14px 18px', marginBottom:20, borderRadius:'var(--radius-sm)',
                    background: myPos===0?'rgba(16,185,129,0.10)':'rgba(59,130,246,0.08)',
                    border:`1px solid ${myPos===0?'rgba(16,185,129,0.25)':'rgba(59,130,246,0.2)'}`,
                    textAlign:'center' }}>
                  <p style={{ margin:0, fontSize:14, fontWeight:700, color: myPos===0?'#34d399':'var(--accent)' }}>
                    {myPos===0 ? `🎉 ${t('queue.you')} ${t('queue.first')}!` : `🚗 ${t('queue.you')} #${myPos+1} ${t('queue.position')} — ${myPos} ${t('queue.ahead')}`}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Queue list */}
            <div style={{ marginBottom:20 }}>
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:12 }}>
                <p style={{ margin:0, fontSize:13, fontWeight:700, color:'var(--text)' }}>{t('queue.status')}</p>
                <span className="badge badge-blue">{queue.length} {t('stations.queue')}</span>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:8, maxHeight:280, overflowY:'auto' }}>
                {queue.length === 0 ? (
                  <div style={{ padding:'32px', textAlign:'center' }}>
                    <p style={{ fontSize:32, marginBottom:8 }}>🚗</p>
                    <p style={{ color:'var(--text3)', fontSize:13 }}>{t('queue.empty')}</p>
                  </div>
                ) : queue.map((u,i) => {
                  const isMe = activeUser && u.id === activeUser.id;
                  return (
                    <motion.div key={u.id} initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }} transition={{ delay:i*0.04 }}
                      style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px',
                        borderRadius:'var(--radius-sm)', border:`1px solid ${isMe?'var(--accent)':i===0?'rgba(16,185,129,0.3)':'var(--border)'}`,
                        background: isMe?'rgba(59,130,246,0.08)':i===0?'rgba(16,185,129,0.06)':'var(--surface2)' }}>
                      <div style={{ width:26, height:26, borderRadius:'50%', background: i===0?'var(--grad)':'var(--surface3)',
                        display:'flex', alignItems:'center', justifyContent:'center', fontSize:11, fontWeight:800,
                        color: i===0?'#fff':'var(--text3)', flexShrink:0 }}>{i+1}</div>
                      <span style={{ flex:1, fontWeight:600, fontSize:13, color:'var(--text)' }}>{u.name}</span>
                      {isMe && <span className="badge badge-blue">{t('queue.you')}</span>}
                      {i===0 && !isMe && <span className="badge badge-green">{t('queue.first')}</span>}
                    </motion.div>
                  );
                })}
              </div>
            </div>

            <div className="divider" style={{ marginBottom:20 }} />

            {/* Join / Leave */}
            {!activeUser ? (
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  <div>
                    <label style={{ fontSize:11, fontWeight:600, color:'var(--text3)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.5px' }}>{t('queue.name')}</label>
                    <input value={name} onChange={e => setName(e.target.value)} className="input" placeholder={t('queue.name')} />
                  </div>
                  <div>
                    <label style={{ fontSize:11, fontWeight:600, color:'var(--text3)', display:'block', marginBottom:6, textTransform:'uppercase', letterSpacing:'0.5px' }}>{t('queue.car')}</label>
                    <input value={carNumber} onChange={e => setCar(e.target.value.toUpperCase())} className="input" placeholder="01A123BC" />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize:11, fontWeight:600, color:'var(--text3)', display:'block', marginBottom:10, textTransform:'uppercase', letterSpacing:'0.5px' }}>{t('queue.gas_amount')} <span style={{ color:'#ef4444' }}>*</span></label>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
                    {GAS_OPTS.map(opt => (
                      <button key={opt.val} onClick={() => setSelectedGas(opt.val)}
                        style={{ padding:'12px', borderRadius:'var(--radius-sm)', textAlign:'left', cursor:'pointer', fontFamily:'inherit',
                          border:`1px solid ${selectedGas===opt.val?'var(--accent)':'var(--border)'}`,
                          background: selectedGas===opt.val?'rgba(59,130,246,0.10)':'var(--surface2)',
                          transition:'all 0.15s' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
                          <span style={{ fontSize:16 }}>{opt.icon}</span>
                          <span style={{ fontSize:12, fontWeight:700, color:'var(--text)' }}>{t(opt.labelKey)}</span>
                        </div>
                        <p style={{ margin:0, fontSize:11, color:opt.col, fontWeight:600 }}>{t(opt.priceKey)}</p>
                      </button>
                    ))}
                  </div>
                </div>
                <button className="btn-primary" onClick={handleJoin} disabled={joining}
                  style={{ width:'100%', padding:14, fontSize:15, borderRadius:'var(--radius-sm)' }}>
                  {joining ? t('queue.loading') : t('queue.join_btn')}
                </button>
              </div>
            ) : (
              <div style={{ textAlign:'center' }}>
                <p style={{ color:'var(--text2)', fontSize:13, marginBottom:16 }}>
                  {station.name} {t('queue.at_station')}
                </p>
                <button className="btn-danger" onClick={handleLeave} style={{ width:'100%', padding:13, fontSize:14 }}>
                  {t('queue.leave_btn')}
                </button>
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Mobile nav */}
      <nav className="mobile-nav">
        {[
          { icon:'🏠', key:'mob.home', action: () => window.scrollTo({ top:0, behavior:'smooth' }) },
          { icon:'📍', key:'mob.azs', action: () => document.getElementById('map-section')?.scrollIntoView({ behavior:'smooth' }) },
          { icon:'🚗', key:'mob.queue', action: () => queueRef.current?.scrollIntoView({ behavior:'smooth' }) },
          { icon:'🔔', key:'mob.notif', action: () => navigate('/notifications') },
          { icon:'👤', key:'mob.profile', action: () => navigate(myUser ? '/profile' : '/register') },
        ].map((item,i) => (
          <button key={i} className="mobile-nav-item" onClick={item.action}>
            <span style={{ fontSize:20 }}>{item.icon}</span>
            {t(item.key)}
          </button>
        ))}
      </nav>

      {reviewReq && activeUser && (
        <ReviewModal section={reviewReq.section||'Sektsiya'} stationId={activeUser.stationId||station.id}
          userId={activeUser.id} onClose={() => setReviewReq(null)} />
      )}
    </div>
  );
}
