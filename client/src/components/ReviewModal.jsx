import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

export default function ReviewModal({ section, stationId, userId, onClose }) {
  const { t } = useLanguage();
  const [selectedStar, setSelectedStar] = useState(0);
  const [hoveredStar, setHoveredStar] = useState(0);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  async function submit() {
    if (!selectedStar) return;
    const endpoint = stationId ? '/api/station/review' : '/api/review';
    const body = stationId
      ? { stationId, userId, stars: selectedStar, comment }
      : { userId, stars: selectedStar, comment };
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    setSubmitted(true);
    setTimeout(onClose, 2000);
  }

  const displayStar = hoveredStar || selectedStar;

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:9999, padding:20 }}>
      <div className="slide-up" style={{ background:'var(--surface)', borderRadius:20, padding:'28px 24px', maxWidth:360, width:'100%', boxShadow:'var(--shadow)', border:'1px solid var(--border)', textAlign:'center' }}>
        {submitted ? (
          <>
            <div style={{ fontSize:56, marginBottom:12 }}>🎉</div>
            <h2 style={{ fontSize:18, fontWeight:800, color:'#1a1f36', margin:'0 0 8px' }}>{t('review.thanks_title')}</h2>
            <p style={{ fontSize:13, color:'#9aa3bf', margin:0 }}>{t('review.thanks_desc')}</p>
          </>
        ) : (
          <>
            <div style={{ width:64, height:64, background:'linear-gradient(135deg,#4f6ef7,#22c55e)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px', fontSize:28 }}>⭐</div>
            <h2 style={{ fontSize:18, fontWeight:800, color:'#1a1f36', margin:'0 0 6px' }}>{t('review.title')}</h2>
            <p style={{ fontSize:13, color:'#9aa3bf', margin:'0 0 20px' }}>{section} · {t('review.desc')}</p>

            <div style={{ display:'flex', justifyContent:'center', gap:8, marginBottom:20 }}>
              {[1,2,3,4,5].map(n => (
                <button key={n}
                  onClick={() => setSelectedStar(n)}
                  onMouseEnter={() => setHoveredStar(n)}
                  onMouseLeave={() => setHoveredStar(0)}
                  style={{ fontSize:32, background:'none', border:'none', cursor:'pointer', lineHeight:1,
                    filter: n <= displayStar ? 'none' : 'grayscale(1)',
                    opacity: n <= displayStar ? 1 : 0.4,
                    transform: n <= selectedStar ? 'scale(1.15)' : 'scale(1)',
                    transition: 'transform 0.15s',
                  }}
                >⭐</button>
              ))}
            </div>

            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder={t('review.comment_placeholder')}
              style={{ width:'100%', border:'1.5px solid var(--border)', borderRadius:12, padding:12, fontSize:13, fontFamily:'inherit', resize:'none', height:80, outline:'none', boxSizing:'border-box', color:'var(--text)', background:'var(--surface2)' }}
            />

            <button
              onClick={submit}
              disabled={!selectedStar}
              className="btn-primary"
              style={{ width:'100%', marginTop:12, padding:14, fontSize:15, borderRadius:12, opacity: selectedStar ? 1 : 0.4, cursor: selectedStar ? 'pointer' : 'not-allowed' }}
            >
              {t('review.submit')}
            </button>
            <button
              onClick={onClose}
              style={{ width:'100%', marginTop:8, padding:11, background:'none', color:'#9aa3bf', fontSize:13, fontWeight:600, border:'none', cursor:'pointer' }}
            >
              {t('review.skip')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
