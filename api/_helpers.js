// Shared helpers
export const ADMIN_PHONE    = '+998909995526';
export const ADMIN_PASSWORD = 'komron2013';
export const ADMIN_TOKEN    = 'gazqueue-admin-token';

export const VAPID_PUBLIC  = 'BFv2gHyM-ILVNIDQBMbEThm4OO5eXWjvebp9UA0M_Jl7YOzIYdJPdeHAPGVk1f9jld5UQxBAyG0g1Kv4a-vmIp8';
export const VAPID_PRIVATE = 'hBY4j5qJAsxKgiw6DkCxLOnbnJe-0thNuUEhG68BbTU';

export function normalizePhone(phone) {
  return phone.replace(/\s/g, '');
}

export function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,x-admin-token');
}

export function adminAuth(req, res) {
  const token = req.headers['x-admin-token'];
  if (token !== ADMIN_TOKEN) {
    res.status(401).json({ error: "Ruxsat yo'q" });
    return false;
  }
  return true;
}
