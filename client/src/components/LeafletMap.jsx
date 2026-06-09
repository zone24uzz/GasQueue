import React, { useEffect, useRef } from 'react';
import { stations, LOAD_CONFIG } from '../data/stations';

export default function LeafletMap({ onSelectStation, userLocation }) {
  const mapRef = useRef(null);
  const leafletRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    if (!window.L || leafletRef.current) return;

    const map = window.L.map(mapRef.current, { zoomControl: true, scrollWheelZoom: true })
      .setView([41.3111, 69.2797], 11);

    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap', maxZoom: 18,
    }).addTo(map);

    stations.forEach(s => {
      const cfg = LOAD_CONFIG[s.load];
      const markerColor = s.open ? cfg.color : '#94a3b8';
      const icon = window.L.divIcon({
        className: '',
        html: `<div style="width:28px;height:28px;border-radius:50%;background:${markerColor};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.25);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;color:#fff;opacity:${s.open?1:0.55};">${s.open?'⛽':'🔒'}</div>`,
        iconSize: [28,28], iconAnchor: [14,14], popupAnchor: [0,-16],
      });

      const popup = buildPopupHtml(s, onSelectStation);
      const marker = window.L.marker([s.lat, s.lng], { icon }).addTo(map);
      marker.bindPopup(popup, { maxWidth: 240 });
      marker._stationData = s;
      markersRef.current.push(marker);
    });

    leafletRef.current = map;
    window._leafletMap = map;

    return () => {
      map.remove();
      leafletRef.current = null;
      window._leafletMap = null;
      markersRef.current = [];
    };
  }, []);

  // Add user location marker
  useEffect(() => {
    if (!leafletRef.current || !userLocation) return;
    const icon = window.L.divIcon({
      className: '',
      html: `<div style="width:16px;height:16px;border-radius:50%;background:#4f6ef7;border:3px solid #fff;box-shadow:0 0 0 4px rgba(79,110,247,0.3);"></div>`,
      iconSize: [16,16], iconAnchor: [8,8],
    });
    window.L.marker([userLocation.lat, userLocation.lng], { icon })
      .addTo(leafletRef.current)
      .bindPopup('<b>Siz shu yerdasiz</b>');
  }, [userLocation]);    return <div ref={mapRef} id="leaflet-map" style={{ height:'100%', width:'100%', zIndex:0 }} />;
}

function buildPopupHtml(s, onSelectStation) {
  const cfg = LOAD_CONFIG[s.load];
  const statusBadge = s.open
    ? `<span style="display:inline-block;padding:3px 9px;border-radius:20px;font-size:11px;font-weight:700;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.4);color:#15803d;margin-right:6px;">✅ Ochiq</span>`
    : `<span style="display:inline-block;padding:3px 9px;border-radius:20px;font-size:11px;font-weight:700;background:rgba(148,163,184,0.15);border:1px solid rgba(148,163,184,0.4);color:#64748b;margin-right:6px;">🔒 Yopiq</span>`;

  const div = document.createElement('div');
  div.style.cssText = 'font-family:system-ui,sans-serif;min-width:200px;';

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const surface = isDark ? '#1a1d27' : '#fff';
  const text    = isDark ? '#e8eaf6' : '#1e293b';
  const subtext = isDark ? '#8b92b8' : '#64748b';
  const inputBg = isDark ? '#12141e' : '#f8fafc';
  const borderC = isDark ? '#2a2e42' : '#e2e8f0';

  div.innerHTML = `
    <p style="margin:0 0 4px;font-size:14px;font-weight:800;color:${text};">${s.name}</p>
    <p style="margin:0 0 8px;font-size:12px;color:${subtext};">📍 ${s.district} tumani</p>
    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px;">
      ${statusBadge}
      ${s.open ? `<span style="display:inline-block;padding:3px 9px;border-radius:20px;font-size:11px;font-weight:700;background:${cfg.bg};border:1px solid ${cfg.border};color:${cfg.color};">${cfg.label}</span>` : ''}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">
      <div style="background:${inputBg};border-radius:8px;padding:8px;text-align:center;border:1px solid ${borderC};">
        <p style="margin:0;font-size:16px;font-weight:800;color:#f97316;">25 000</p>
        <p style="margin:0;font-size:10px;color:${subtext};">Yarim balon</p>
      </div>
      <div style="background:${inputBg};border-radius:8px;padding:8px;text-align:center;border:1px solid ${borderC};">
        <p style="margin:0;font-size:16px;font-weight:800;color:#22c55e;">50 000</p>
        <p style="margin:0;font-size:10px;color:${subtext};">To'liq balon</p>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
      <button id="popup-route-${s.id}" style="padding:8px;border-radius:8px;border:1.5px solid ${borderC};background:${inputBg};color:${subtext};font-size:12px;font-weight:700;cursor:pointer;">🗺 Yo'l</button>
      ${s.open
        ? `<button id="popup-select-${s.id}" style="padding:8px;border-radius:8px;border:none;background:#4f6ef7;color:#fff;font-size:12px;font-weight:700;cursor:pointer;">✅ Navbat</button>`
        : `<button disabled style="padding:8px;border-radius:8px;border:none;background:${borderC};color:${subtext};font-size:12px;font-weight:700;cursor:not-allowed;">Yopiq</button>`
      }
    </div>`;

  setTimeout(() => {
    const routeBtn = document.getElementById(`popup-route-${s.id}`);
    if (routeBtn) {
      routeBtn.addEventListener('click', () => {
        const ul = window._userLocation;
        if (ul) window.open(`https://www.google.com/maps/dir/${ul.lat},${ul.lng}/${s.lat},${s.lng}`, '_blank');
        else window.open(`https://www.google.com/maps/dir//${s.lat},${s.lng}`, '_blank');
      });
    }
    const selectBtn = document.getElementById(`popup-select-${s.id}`);
    if (selectBtn) {
      selectBtn.addEventListener('click', () => {
        onSelectStation(s.id, s.name);
        window._leafletMap?.closePopup();
      });
    }
  }, 100);

  return div;
}
