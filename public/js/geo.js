// Geolocation + nearest AZS logic
const stations = [
  { name: "Gaz Station 1", lat: 41.3716, lng: 69.3104 },
  { name: "Gaz Station 2", lat: 41.3650, lng: 69.3200 },
  { name: "Gaz Station 3", lat: 41.3780, lng: 69.2980 },
];

function haversine(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

let nearestStation = null;
let userLocation = null;

function openRoute() {
  if (nearestStation && userLocation) {
    window.open(
      `https://www.google.com/maps/dir/${userLocation.lat},${userLocation.lng}/${nearestStation.lat},${nearestStation.lng}`,
      '_blank'
    );
    return;
  }
  if (!navigator.geolocation) {
    alert("Brauzeringiz geolokatsiyani qo'llab-quvvatlamaydi");
    return;
  }
  navigator.geolocation.getCurrentPosition(pos => {
    const { latitude, longitude } = pos.coords;
    const sorted = stations
      .map(s => ({ ...s, dist: haversine(latitude, longitude, s.lat, s.lng) }))
      .sort((a, b) => a.dist - b.dist);
    window.open(
      `https://www.google.com/maps/dir/${latitude},${longitude}/${sorted[0].lat},${sorted[0].lng}`,
      '_blank'
    );
  }, () => alert("Geolokatsiya ruxsat berilmagan"));
}

// Attach to both map buttons
document.getElementById('btn-nearest-azs')?.addEventListener('click', openRoute);
document.getElementById('btn-footer-azs')?.addEventListener('click', openRoute);

// Auto-detect on load
if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(pos => {
    const { latitude, longitude } = pos.coords;
    userLocation = { lat: latitude, lng: longitude };
    const sorted = stations
      .map(s => ({ ...s, dist: haversine(latitude, longitude, s.lat, s.lng) }))
      .sort((a, b) => a.dist - b.dist);
    nearestStation = sorted[0];
    const d = nearestStation.dist;
    document.getElementById('nearest-dist').textContent =
      d < 1 ? `${Math.round(d * 1000)} m` : `${d.toFixed(1)} km`;
    document.getElementById('nearest-time').textContent =
      `~${Math.round(d / 40 * 60)} min`;
  }, () => {
    document.getElementById('nearest-dist').textContent = '?';
    document.getElementById('nearest-time').textContent = '?';
  });
}
