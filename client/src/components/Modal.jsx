import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function Modal({ open, onClose, title, children, maxWidth = 480 }) {
  if (!open) return null;
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', display:'flex',
          alignItems:'center', justifyContent:'center', zIndex:9000, padding:16, backdropFilter:'blur(4px)' }}
      >
        <motion.div
          initial={{ opacity:0, scale:0.95, y:20 }}
          animate={{ opacity:1, scale:1, y:0 }}
          exit={{ opacity:0, scale:0.95, y:20 }}
          transition={{ duration:0.25 }}
          onClick={e => e.stopPropagation()}
          style={{ background:'var(--bg2)', border:'1px solid var(--border2)', borderRadius:'var(--radius)',
            width:'100%', maxWidth, boxShadow:'var(--shadow)' }}
        >
          {/* Header */}
          <div style={{ padding:'20px 24px 0', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <h3 style={{ fontSize:16, fontWeight:700, color:'var(--text)', margin:0 }}>{title}</h3>
            <button onClick={onClose}
              style={{ background:'var(--surface2)', border:'1px solid var(--border)', borderRadius:8,
                width:28, height:28, display:'flex', alignItems:'center', justifyContent:'center',
                cursor:'pointer', color:'var(--text2)', fontSize:14, flexShrink:0 }}>✕</button>
          </div>
          <div style={{ padding:'20px 24px 24px' }}>{children}</div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
