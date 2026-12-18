'use strict';

const crypto = require('crypto');
const validator = require('validator');
const sanitizeHtml = require('sanitize-html');

// ─── Constants ─────────────────────────────────────────────────────────────────
const MAX_MESSAGE_LENGTH = 4000;
const MAX_USERNAME_LENGTH = 32;
const MIN_USERNAME_LENGTH = 2;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;
const MAX_GROUP_NAME_LENGTH = 64;
const MAX_URL_LENGTH = 2048;

const ALLOWED_URL_PROTOCOLS = ['https:'];
const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
const ALLOWED_VIDEO_DOMAINS = [];
const DANGEROUS_PATTERNS = [
  /javascript:/i,
  /data:/i,
  /vbscript:/i,
  /<script/i,
  /&#/i,
];

// ─── Rate Limiting ─────────────────────────────────────────────────────────────
const rateLimitMap = new Map();

function rateLimit(key, maxRequests, windowMs) {
  const now = Date.now();
  const entry = rateLimitMap.get(key) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count++;
  rateLimitMap.set(key, entry);
  return entry.count <= maxRequests;
}

// Cleanup old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, val] of rateLimitMap.entries()) {
    if (now > val.resetAt) rateLimitMap.delete(key);
  }
}, 5 * 60 * 1000);

// Express middleware factory
function createRateLimiter(maxRequests, windowMs, keyFn) {
  return (req, res, next) => {
    const key = keyFn ? keyFn(req) : req.ip;
    if (!rateLimit(key, maxRequests, windowMs)) {
      return res.status(429).json({ error: 'Trop de requêtes. Veuillez patienter.' });
    }
    next();
  };
}

const authLimiter = createRateLimiter(10, 15 * 60 * 1000, (r) => r.ip + ':auth');
const messageLimiter = createRateLimiter(60, 60 * 1000, (r) => (r.session?.userId || r.ip) + ':msg');
// Limiteur API : avant, 200 requêtes/min pour TOUTE une IP. Derrière une IP partagée (réseaux mobiles, Wi-Fi),
// le quota sautait et les requêtes (envoi, « vu », rafraîchissements) recevaient un 429 jusqu'à 60 s.
// Désormais : quota PAR session connectée, plus un plafond IP large contre les abus (cookies aléatoires).
// Les visiteurs sans session gardent exactement l'ancien quota (200/min par IP).
function apiLimiter(req, res, next) {
  const tok = req.cookies?.jexchat_session || req.headers['x-session-token'];
  const ok = tok
    ? rateLimit(req.ip + ':apiip', 3000, 60 * 1000) && rateLimit('t:' + tok + ':api', 240, 60 * 1000)
    : rateLimit(req.ip + ':api', 200, 60 * 1000);
  if (!ok) return res.status(429).json({ error: 'Trop de requêtes. Veuillez patienter.' });
  next();
}
const searchLimiter = createRateLimiter(30, 60 * 1000, (r) => (r.session?.userId || r.ip) + ':search');

// Socket rate limit
function socketRateLimit(socketId, action, max, windowMs) {
  const key = `${socketId}:${action}`;
  return rateLimit(key, max, windowMs);
}

// ─── Input Validation ──────────────────────────────────────────────────────────
function validateUsername(username) {
  if (typeof username !== 'string') return { valid: false, error: 'Pseudo invalide.' };
  const u = username.trim();
  if (u.length < MIN_USERNAME_LENGTH)
    return { valid: false, error: `Le pseudo doit contenir au moins ${MIN_USERNAME_LENGTH} caractères.` };
  if (u.length > MAX_USERNAME_LENGTH)
    return { valid: false, error: `Le pseudo ne peut pas dépasser ${MAX_USERNAME_LENGTH} caractères.` };
  if (!/^[a-zA-Z0-9_\-\.]+$/.test(u))
    return { valid: false, error: 'Le pseudo ne peut contenir que des lettres, chiffres, _, - et .' };
  if (/^\.|^-/.test(u))
    return { valid: false, error: 'Le pseudo ne peut pas commencer par . ou -' };
  return { valid: true, value: u };
}

function validatePassword(password) {
  if (typeof password !== 'string')
    return { valid: false, error: 'Mot de passe invalide.' };
  if (password.length < MIN_PASSWORD_LENGTH)
    return { valid: false, error: `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.` };
  if (password.length > MAX_PASSWORD_LENGTH)
    return { valid: false, error: `Le mot de passe est trop long.` };
  return { valid: true };
}

function validateMessage(content) {
  if (typeof content !== 'string') return { valid: false, error: 'Message invalide.' };
  const c = content.trim();
  if (c.length === 0) return { valid: false, error: 'Le message ne peut pas être vide.' };
  if (c.length > MAX_MESSAGE_LENGTH)
    return { valid: false, error: `Le message ne peut pas dépasser ${MAX_MESSAGE_LENGTH} caractères.` };
  return { valid: true, value: c };
}

function validateGroupName(name) {
  if (typeof name !== 'string') return { valid: false, error: 'Nom invalide.' };
  const n = name.trim();
  if (n.length < 1) return { valid: false, error: 'Le nom du groupe ne peut pas être vide.' };
  if (n.length > MAX_GROUP_NAME_LENGTH)
    return { valid: false, error: `Le nom ne peut pas dépasser ${MAX_GROUP_NAME_LENGTH} caractères.` };
  return { valid: true, value: n };
}

function validateUrl(url) {
  if (typeof url !== 'string') return { valid: false, error: 'URL invalide.' };
  const u = url.trim();
  if (u.length > MAX_URL_LENGTH) return { valid: false, error: 'URL trop longue.' };

  for (const pattern of DANGEROUS_PATTERNS) {
    if (pattern.test(u)) return { valid: false, error: 'URL non autorisée.' };
  }
  // Espaces, guillemets et chevrons interdits : c'est ce qui permettait réellement
  // d'injecter un attribut (x" onerror=…). L'ancien motif /on\w+\s*=/ rejetait en plus
  // des URL légitimes (paramètres "conf=", "fonts=", "only="…).
  if (/[\s"'`<>\\]/.test(u)) return { valid: false, error: 'URL non autorisée.' };

  try {
    const parsed = new URL(u);
    if (!ALLOWED_URL_PROTOCOLS.includes(parsed.protocol)) {
      return { valid: false, error: 'Seules les URLs HTTPS sont autorisées.' };
    }
    if (!parsed.hostname || parsed.hostname.length < 3) {
      return { valid: false, error: 'URL invalide.' };
    }
    return { valid: true, value: u };
  } catch {
    return { valid: false, error: 'URL malformée.' };
  }
}

function validateImageUrl(url) {
  const base = validateUrl(url);
  if (!base.valid) return base;
  return base;
}

function validateReactionType(type) {
  const allowed = ['heart', 'thumbsup', 'thumbsdown', 'laugh', 'wow', 'sad', 'angry'];
  const emoji = typeof type === 'string' && type.length <= 24 && /^[\p{Extended_Pictographic}\u200d\ufe0f\u20e3\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}#*0-9]+$/u.test(type) && /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u.test(type);
  if (!allowed.includes(type) && !emoji) return { valid: false, error: 'Réaction invalide.' };
  return { valid: true };
}

function validateMessageType(type) {
  const allowed = ['text', 'link', 'image', 'video', 'audio', 'sticker', 'note', 'shared_post', 'file'];
  if (!allowed.includes(type)) return { valid: false, error: 'Type de message invalide.' };
  return { valid: true };
}

function validateReportReason(reason) {
  if (typeof reason !== 'string') return { valid: false, error: 'Raison invalide.' };
  const r = reason.trim();
  if (r.length < 5) return { valid: false, error: 'Veuillez préciser la raison.' };
  if (r.length > 500) return { valid: false, error: 'Raison trop longue.' };
  return { valid: true, value: r };
}

function validatePostContent(content) {
  if (content === undefined || content === null) return { valid: true, value: '' };
  if (typeof content !== 'string') return { valid: false, error: 'Contenu invalide.' };
  const c = sanitizeText(content).trim();
  if (c.length > 2000) return { valid: false, error: 'Le texte de la publication est trop long (2000 caractères max).' };
  return { valid: true, value: c };
}

function validatePostDescription(description) {
  if (description === undefined || description === null) return { valid: true, value: '' };
  if (typeof description !== 'string') return { valid: false, error: 'Description invalide.' };
  const d = sanitizeText(description).trim();
  if (d.length > 300) return { valid: false, error: 'La description ne peut pas dépasser 300 caractères.' };
  return { valid: true, value: d };
}

function validatePostMediaType(type) {
  const allowed = ['none', 'image', 'video', 'link'];
  if (!allowed.includes(type)) return { valid: false, error: 'Type de publication invalide.' };
  return { valid: true };
}

// ─── XSS / Sanitization ────────────────────────────────────────────────────────
function sanitizeText(str) {
  if (typeof str !== 'string') return '';
  return sanitizeHtml(str, { allowedTags: [], allowedAttributes: {} }).trim();
}

function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ─── Token Generation ──────────────────────────────────────────────────────────
function generateSecureToken() {
  return crypto.randomBytes(48).toString('hex');
}

function generateShortToken() {
  return crypto.randomBytes(16).toString('hex');
}

// ─── Security Headers Middleware ───────────────────────────────────────────────
function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // SAMEORIGIN (et non DENY) : la page News est affichée en iframe depuis le même site.
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://www.gstatic.com https://cdn.jsdelivr.net https://unpkg.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://cdn.jsdelivr.net https://unpkg.com",
      "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net",
      "img-src 'self' data: blob: https:",
      "media-src 'self' https: blob:",
      "connect-src 'self' wss: ws: https://www.googleapis.com https://firebaseinstallations.googleapis.com https://fcmregistrations.googleapis.com https://fcm.googleapis.com",
      "worker-src 'self' blob:",
      "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com",
    ].join('; ')
  );
  next();
}

// ─── Auth Middleware ───────────────────────────────────────────────────────────
const db = require('./database.js');

// « Dernière activité » de session : une écriture par minute et par session au lieu d'une à CHAQUE requête,
// et sans attendre la fin de l'écriture (elle ne bloque plus la réponse).
const touchedAt = new Map();
function touchSessionThrottled(token) {
  const now = Date.now();
  if (now - (touchedAt.get(token) || 0) < 60000) return;
  touchedAt.set(token, now);
  db.touchSession(token).catch(() => {});
}
setInterval(() => {
  const limit = Date.now() - 10 * 60 * 1000;
  for (const [k, v] of touchedAt) if (v < limit) touchedAt.delete(k);
}, 5 * 60 * 1000);

async function requireAuth(req, res, next) {
  const token = req.cookies?.jexchat_session || req.headers['x-session-token'];
  if (!token) return res.status(401).json({ error: 'Non authentifié.' });

  // Cache 8 s (session + utilisateur) : avant, CHAQUE appel API faisait 2 allers-retours base (lent si la base est distante).
  let hit = authCache.get(token);
  if (!hit || hit.exp < Date.now()) {
    const session = await db.findSession(token);
    if (!session) { authCache.delete(token); return res.status(401).json({ error: 'Session expirée ou invalide.' }); }
    const user = await db.findUserById(session.userId);
    if (!user) return res.status(401).json({ error: 'Utilisateur introuvable.' });
    hit = { user, exp: Date.now() + 8000 };
    authCache.set(token, hit);
    if (authCache.size > 2000) { const now = Date.now(); for (const [k, v] of authCache) if (v.exp < now) authCache.delete(k); }
  }
  const user = hit.user;
  if (user.isBanned) return res.status(403).json({ error: 'Compte banni.' });
  if (user.isSuspended) return res.status(403).json({ error: 'Compte suspendu.' });

  req.session = { userId: user._id.toString(), username: user.username, roles: user.roles, token };
  req.user = user;
  touchSessionThrottled(token);
  next();
}
const authCache = new Map(); // token -> { user, exp }

// Comme requireAuth, mais laisse passer les visiteurs non connectés au lieu
// de renvoyer 401 : req.user reste undefined pour eux. Utilisé uniquement
// pour les routes dont le contenu est public (profil/publication via lien
// partagé) mais qui personnalisent leur réponse quand un utilisateur est
// connecté (ex. likedByMe).
async function optionalAuth(req, res, next) {
  const token = req.cookies?.jexchat_session || req.headers['x-session-token'];
  if (!token) return next();
  try {
    const session = await db.findSession(token);
    if (!session) return next();
    const user = await db.findUserById(session.userId);
    if (!user || user.isBanned || user.isSuspended) return next();
    req.session = { userId: user._id.toString(), username: user.username, roles: user.roles, token };
    req.user = user;
    touchSessionThrottled(token);
  } catch {}
  next();
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Non authentifié.' });
    const userRoles = req.user.roles || [];
    const allowed = Array.isArray(roles) ? roles : [roles];
    const hasRole = userRoles.some((r) => allowed.includes(r));
    if (!hasRole) return res.status(403).json({ error: 'Accès non autorisé.' });
    next();
  };
}

async function authenticateSocket(socket, token) {
  if (!token) return null;
  const session = await db.findSession(token);
  if (!session) return null;
  const user = await db.findUserById(session.userId);
  if (!user || user.isBanned || user.isSuspended) return null;
  return user;
}

// ─── MongoDB ID Validation ─────────────────────────────────────────────────────
function isValidObjectId(id) {
  return /^[a-f\d]{24}$/i.test(String(id));
}

module.exports = {
  validateUsername,
  validatePassword,
  validateMessage,
  validateGroupName,
  validateUrl,
  validateImageUrl,
  validateReactionType,
  validateMessageType,
  validateReportReason,
  validatePostContent,
  validatePostDescription,
  validatePostMediaType,
  sanitizeText,
  escapeHtml,
  generateSecureToken,
  generateShortToken,
  rateLimit,
  socketRateLimit,
  createRateLimiter,
  authLimiter,
  messageLimiter,
  apiLimiter,
  searchLimiter,
  securityHeaders,
  requireAuth,
  optionalAuth,
  requireRole,
  authenticateSocket,
  isValidObjectId,
  MAX_MESSAGE_LENGTH,
};
